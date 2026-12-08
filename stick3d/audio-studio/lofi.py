"""lofi — procedural, royalty-free lo-fi / light-electronic bed (the genre's music: measured 106-137 BPM, soft, not orchestral).
Every seed gives a different key, progression, groove and melody, so no two videos share a track and nothing can be claimed.

usage: python3 -I lofi.py <out.wav> <dur_s> [--seed N] [--bpm 112] [--mood warm|bright|tense] [--hits t1,t2,...]
  --hits   optional times (s) of big moments: drums drop out 1 beat before and slam back on the hit (the "glint/flash" beats).
Output: stereo 44.1 kHz WAV at about -20 LUFS; mix_playdoh.py sets the final level (music -24 dB under the voice, ducked under words).
Layers: FM electric piano 7th/9th chords (tremolo), round sub bass, swung kick/snare/hat kit with kick sidechain,
sparse pentatonic pluck melody, vinyl crackle + tape wobble + gentle low-pass.
"""
import sys, argparse, numpy as np
from scipy.signal import butter, sosfilt
SR = 44100

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("dur", type=float)
    ap.add_argument("--seed", type=int, default=7); ap.add_argument("--bpm", type=float, default=0)
    ap.add_argument("--mood", default="warm"); ap.add_argument("--hits", default="")
    a = ap.parse_args(); r = np.random.default_rng(a.seed)
    bpm = a.bpm or float(r.choice([106, 110, 112, 116, 120])); beat = 60 / bpm; bar = 4 * beat
    D = a.dur + 1.5; n = int(D * SR); L = np.zeros(n); R = np.zeros(n)
    hits = [float(x) for x in a.hits.split(",") if x.strip()]

    def T(d): return np.arange(int(d * SR)) / SR
    def put(buf, t, x, g=1.0):
        i = int(t * SR)
        if i >= n or i + len(x) <= 0: return
        m = min(len(x), n - i); buf[i:i + m] += x[:m] * g
    def st(t, x, g=1.0, pan=0.0):
        th = (pan + 1) * np.pi / 4; put(L, t, x, g * np.cos(th)); put(R, t, x, g * np.sin(th))
    def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
    def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
    def mtof(m): return 440 * 2 ** ((m - 69) / 12)

    # ---- harmony -------------------------------------------------------------------------------------
    key = int(r.integers(55, 63))  # G3..D4 tonic area
    progs = {"warm": [[2, 5, 1, 6], [4, 3, 2, 1], [1, 6, 4, 5], [6, 4, 1, 5]],
             "bright": [[1, 5, 6, 4], [4, 5, 3, 6], [1, 4, 6, 5]],
             "tense": [[6, 4, 5, 3], [2, 3, 6, 6], [6, 7, 1, 5]]}
    prog = progs.get(a.mood, progs["warm"])[int(r.integers(0, len(progs.get(a.mood, progs["warm"]))))]
    major = [0, 2, 4, 5, 7, 9, 11]
    def chord(deg):  # diatonic 7th + 9th, voiced close around the tonic
        idx = deg - 1; notes = [major[(idx + k) % 7] + 12 * ((idx + k) // 7) for k in (0, 2, 4, 6, 8)]
        return [key + x - (12 if x > 9 else 0) for x in notes]

    def epiano(f, d, vel=0.5):  # FM Rhodes-ish: carrier + decaying modulator + tine bell
        t = T(d); I = 1.6 * np.exp(-t / 0.35) + 0.25
        x = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t)) * np.exp(-t / 1.6)
        x += 0.18 * np.sin(2 * np.pi * f * 14 * t) * np.exp(-t / 0.04)
        x *= np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.08)
        return x * vel
    def bass(f, d):
        t = T(d); x = np.tanh(1.6 * np.sin(2 * np.pi * f * t)) * np.minimum(1, t / 0.01) * np.exp(-t / (d * 1.4))
        return lp(x * np.minimum(1, (d - t) / 0.05), 400)
    def kick():
        t = T(0.45); return np.sin(2 * np.pi * (48 + 90 * np.exp(-t * 35)) * t) * np.exp(-t / 0.16) * 0.9
    def snare():
        t = T(0.3); nz = hp(lp(r.standard_normal(len(t)), 6000), 900) * np.exp(-t / 0.07)
        return (nz * 0.5 + 0.25 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05))
    def hat(open_=False):
        d = 0.25 if open_ else 0.06; t = T(d); return hp(r.standard_normal(len(t)), 7000) * np.exp(-t / (0.08 if open_ else 0.015)) * 0.22
    def pluck(f, d=0.6):
        t = T(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / 0.22) * np.minimum(1, t / 0.003)

    # ---- arrangement -----------------------------------------------------------------------------------
    swing = beat * 0.11; kickenv = np.ones(n)
    nb = int(np.ceil(D / bar)) + 1
    pat_k = [[0, 2.5], [0, 1.75, 2.5], [0, 2.25, 2.75]][int(r.integers(0, 3))]
    pent = [0, 2, 4, 7, 9]
    def muted(t):  # drum break before each hit
        return any(h - beat * 1.0 <= t < h for h in hits)
    for b in range(nb):
        t0 = b * bar; deg = prog[b % 4]; ch = chord(deg); intro = b == 0
        # chords: on 1 (long) + a soft push on the "and" of 3
        for j, m in enumerate(ch):
            st(t0 + j * 0.012, epiano(mtof(m), bar * 0.95, 0.16), 1.0, pan=-0.3 + 0.15 * j)
        if r.random() < 0.6: st(t0 + 2.5 * beat + swing, epiano(mtof(ch[1]), beat * 1.2, 0.08), 1.0, 0.25)
        # bass
        root = key - 12 + major[(deg - 1) % 7] - (12 if major[(deg - 1) % 7] > 7 else 0)
        if not intro:
            st(t0, bass(mtof(root), beat * 1.8), 0.55); st(t0 + 2.5 * beat, bass(mtof(root + (7 if r.random() < 0.5 else 12)), beat * 1.2), 0.4)
        # drums (enter after a 1-bar piano intro)
        if not intro:
            for k in pat_k:
                tk = t0 + k * beat
                if not muted(tk):
                    st(tk, kick(), 0.8); i = int(tk * SR); m = min(int(0.3 * SR), n - i)
                    if m > 0: kickenv[i:i + m] = np.minimum(kickenv[i:i + m], 0.72 + 0.28 * (np.arange(m) / m))
            for s in (1, 3):
                if not muted(t0 + s * beat): st(t0 + s * beat + 0.01, snare(), 0.5, 0.05)
            for e in range(8):
                th = t0 + e * beat / 2 + (swing if e % 2 else 0)
                if not muted(th): st(th, hat(e == 7 and r.random() < 0.4), 0.8 if e % 2 == 0 else 0.55, 0.35)
        # melody: sparse pentatonic plucks, every other bar
        if b % 2 == 1:
            for _ in range(int(r.integers(2, 5))):
                tm = t0 + float(r.choice([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5])) * beat + swing * 0.5
                note = key + 12 + pent[int(r.integers(0, 5))] + (12 if r.random() < 0.3 else 0)
                st(tm, pluck(mtof(note)), 0.12, float(r.uniform(-0.5, 0.5)))
    for h in hits:  # slam back on the hit: crash-ish air + kick
        st(h, kick(), 0.9); st(h, hp(r.standard_normal(int(1.2 * SR)), 5000) * np.exp(-T(1.2) / 0.4) * 0.12, 1.0)

    # ---- sidechain, lo-fi treatment ------------------------------------------------------------------
    sm = int(0.01 * SR); kickenv = np.convolve(kickenv, np.ones(sm) / sm, "same")
    L *= kickenv; R *= kickenv
    t = np.arange(n) / SR; wob = 0.0022 * np.sin(2 * np.pi * 0.55 * t) + 0.0008 * np.sin(2 * np.pi * 5.1 * t)  # tape wow/flutter
    idx = np.clip(np.arange(n) - wob * SR, 0, n - 1)
    L = np.interp(idx, np.arange(n), L); R = np.interp(idx, np.arange(n), R)
    L = lp(L, 7000); R = lp(R, 7000)
    crack = np.zeros(n); pos = r.integers(0, n, int(D * 9)); crack[pos] = r.uniform(-1, 1, len(pos)) * 0.06
    crack = hp(crack, 1500) + hp(lp(r.standard_normal(n), 3000), 300) * 0.004
    L += crack; R += np.roll(crack, 37)
    fade = np.minimum(1, t / 0.8) * np.clip((a.dur - t) / 1.2, 0, 1); L *= fade; R *= fade
    out = np.stack([L, R])[:, :int(a.dur * SR)]
    out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.6
    import wave
    w = wave.open(a.out, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1).T * 32767).astype(np.int16).tobytes()); w.close()
    print(f"lofi: {a.dur:.1f}s  bpm {bpm:.0f}  key midi {key}  prog {prog}  mood {a.mood}  seed {a.seed}")

if __name__ == "__main__":
    main()
