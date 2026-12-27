"""Devlog 2 shorts: 6 vertical (1080x1920) cuts, ~45 s each, from KC's cut. No VO: on-screen text + the cut's own sound.

    python3 devlog2-kc/shorts03.py [N ...]      -> devlog2-kc/shorts/0N-*.mp4  (all six when no N)

Layout: blurred, darkened full-frame copy behind; the shot in the middle (zoom z = how far it is cropped in;
z 1.5+ also crops out KC's burned-in bottom-left labels so our own text replaces them); text in the top band.
Spoiler-safe: never uses 53.5-56.0 ("It hunts by sound") or the SPLIT/MAUL/CRADLE animations (38-44 s) except
blurred as a tease (the death animations get their own shorts, 7-10). No end cards: every short loops; the
Discord call goes in the post caption.
Audio: each clip keeps its own synced sound (slowed clips are slowed with it), loudness -14 LUFS, peaks < -1 dBTP.
"""
import os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "devlog2-source-hevc.mp4")
OUT = os.path.join(HERE, "shorts")
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
FONT_I = "/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf"
RED = "0xE0262B"

FACE = dict(s=114.5, e=115.6, z=1.4)
def END(l1, l2="Join the Discord. Link in bio."):
    return dict(s=116.5, e=119.6, z=1.0, t=[l1, l2])

# clip: s/e source seconds, z zoom, sp speed (<1 = slow-mo), t [white line, red line], blur
SHORTS = {
 1: ("24-animations", [
    dict(s=0.0, e=3.0, z=1.4, t=["Our Roblox monster", "has 24 animations"]),
    dict(s=6.0, e=38.0, z=1.0, t=["24 animations.", "Count them."]),
    dict(s=38.0, e=42.0, z=1.0, blur=True, t=["The last 3?", "Not telling."]),
    FACE]),
 2: ("pov-first-night-shift", [
    dict(s=105.0, e=114.0, z=1.4, t=["POV: your first night", "shift at a Roblox camp"]),
    dict(s=101.1, e=105.0, z=1.4, t=["Your coworkers.", "Don't trust all of them."]),
    dict(s=64.0, e=68.0, z=1.5, t=["Cabin street.", "Lights off at midnight."]),
    dict(s=68.0, e=72.0, z=1.5, t=["The lounge.", "Nobody's in it."]),
    dict(s=72.0, e=74.0, z=1.5, t=["The hotel.", "Some rooms are locked."]),
    dict(s=74.0, e=78.0, z=1.5, t=["The dock.", "Don't look at the water."]),
    dict(s=78.0, e=79.4, z=1.5, t=["The watch tower.", "Someone used to be up there."]),
    dict(s=44.0, e=51.0, z=1.5, t=["Something is waiting", "in the woods."]),
    dict(s=51.0, e=53.4, z=1.8, t=["It climbs walls.", ""]),
    FACE]),
 3: ("we-deleted-half-the-map", [
    dict(s=56.0, e=58.0, z=1.5, t=["We deleted half", "our Roblox map"]),
    dict(s=58.0, e=61.0, z=1.5, t=["Too big. Too empty.", "Too much walking."]),
    dict(s=61.0, e=64.0, z=1.5, t=["And empty", "isn't scary."]),
    dict(s=64.0, e=68.0, z=1.5, t=["Now everything", "is close."]),
    dict(s=68.0, e=72.0, z=1.5, t=["Cabins. Lounge.", ""]),
    dict(s=72.0, e=74.0, z=1.5, t=["Hotel.", ""]),
    dict(s=74.0, e=80.0, z=1.5, t=["Dock. Watch tower.", ""]),
    dict(s=105.0, e=111.0, z=1.4, t=["You walk it at night.", "With one flashlight."]),
    dict(s=44.0, e=50.0, z=1.5, t=["Which means", "IT is close too."]),
    dict(s=51.0, e=53.4, z=1.8, t=["Everywhere.", ""]),
    FACE]),
 4: ("meet-your-coworkers", [
    dict(s=105.0, e=109.0, z=1.4, t=["New night worker at", "a Roblox horror camp?"]),
    dict(s=79.6, e=82.3, z=1.6, t=["Meet your coworkers.", "The boss."]),
    dict(s=82.4, e=84.3, z=1.6, t=["Richard Cole.", "Veteran ranger."]),
    dict(s=84.4, e=86.6, z=1.6, t=["The homeless man.", "Knows the forest."]),
    dict(s=86.7, e=89.0, z=1.6, t=["Mr. Zhang.", "Runs the canteen."]),
    dict(s=89.1, e=91.4, z=1.6, t=["Chef Li Wei.", "His cousin."]),
    dict(s=91.5, e=93.8, z=1.6, t=["Mrs. Hartman.", ""]),
    dict(s=93.9, e=96.2, z=1.6, t=["Mr. Davis.", "Here to fish."]),
    dict(s=96.3, e=98.6, z=1.6, t=["Junior Davis.", "His son."]),
    dict(s=98.7, e=101.0, z=1.6, t=["Emily. Age 7.", "Purple jacket."]),
    dict(s=101.1, e=105.0, z=1.3, t=["Every one of them", "knows something."]),
    dict(s=44.0, e=51.0, z=1.5, t=["Not all of them", "will tell you."]),
    FACE]),
 5: ("slowmo-watcher", [
    dict(s=3.0, e=6.0, z=1.2, t=["", ""]),
    dict(s=6.0, e=8.0, z=1.7, sp=0.6, t=["It tilts its head", "when something moves."]),
    dict(s=10.0, e=12.0, z=1.7, sp=0.6, t=["It sniffs.", ""]),
    dict(s=16.0, e=18.0, z=1.7, sp=0.6, t=["It crawls.", ""]),
    dict(s=22.0, e=24.0, z=1.7, sp=0.6, t=["It leaps...", ""]),
    dict(s=24.0, e=26.0, z=1.7, sp=0.6, t=["...and lands", "without a sound."]),
    dict(s=26.0, e=28.0, z=1.7, sp=0.6, t=["It climbs.", ""]),
    dict(s=30.0, e=32.0, z=1.7, sp=0.6, t=["It waits up high.", ""]),
    dict(s=44.0, e=51.0, z=1.5, sp=0.75, t=["And now it's in", "our Roblox game."]),
    dict(s=114.5, e=115.6, z=1.4, sp=0.6)]),
 6: ("robux-journey-week-2", [
    dict(s=0.0, e=6.0, z=1.4, t=["Goal: R$100,000 from", "one Roblox horror game"]),
    dict(s=6.0, e=8.0, z=1.0, t=["Week 2: our monster", "got 24 animations"]),
    dict(s=14.0, e=16.0, z=1.0, t=["Week 2: our monster", "got 24 animations"]),
    dict(s=22.0, e=24.0, z=1.0, t=["Week 2: our monster", "got 24 animations"]),
    dict(s=26.0, e=28.0, z=1.0, t=["Week 2: our monster", "got 24 animations"]),
    dict(s=34.0, e=36.0, z=1.0, t=["Week 2: our monster", "got 24 animations"]),
    dict(s=56.0, e=58.0, z=1.5, t=["We rebuilt", "the whole map"]),
    dict(s=58.0, e=62.0, z=1.5, t=["We rebuilt", "the whole map"]),
    dict(s=79.6, e=86.6, z=1.6, t=["9 characters", "with real faces"]),
    dict(s=44.0, e=50.0, z=1.5, t=["The monster works", "in the actual game"]),
    dict(s=105.0, e=111.0, z=1.4, t=["First person.", "Flashlight. Paper map."]),
    FACE]),
}

# death animations: one short each, "Too much for Roblox?", built to loop (no end card). No music baked in:
# KC adds the trending sound in-app (TikTok/IG/Shorts sound libraries are licensed; ripped audio is not).
TMR = ["Too much", "for Roblox?"]
def DEATH(s, e):
    return [dict(s=s, e=e, z=1.5, t=TMR), dict(s=s, e=e, z=1.7, sp=0.5, t=TMR),
            dict(s=s + (e - s) * 0.4, e=e, z=2.0, sp=0.35, t=TMR), dict(s=s, e=e, z=1.5, t=TMR)]
SHORTS.update({
 7: ("death-split", DEATH(37.6, 39.2)),
 8: ("death-toss", DEATH(39.2, 40.8)),
 9: ("death-maul", DEATH(40.8, 42.33)),
 10: ("death-cradle", DEATH(42.33, 44.0)),
})


def esc(p):
    return p.replace("\\", "/").replace(":", "\\:")


def build(n, tmp):
    name, clips = SHORTS[n]
    fc, vlab, alab, texts, t = [], [], [], [], 0.0
    for i, c in enumerate(clips):
        sp, z = c.get("sp", 1.0), c["z"]
        d = (c["e"] - c["s"]) / sp
        full = int(round(1080 / 1920 * 1080 * z / 2)) * 2
        # zoomed shots: also trim the top 13% / bottom 17% strips where KC's burned-in titles and labels sit
        top, h = (int(full * 0.13) // 2 * 2, int(full * 0.70) // 2 * 2) if z >= 1.3 else (0, full)
        fy = (1920 - h) // 2 + 90
        bg = "scale=-2:1920,crop=1080:1920,boxblur=30:3,eq=brightness=-0.22:saturation=0.8"
        fg = f"scale={int(1080 * z) // 2 * 2}:-2:flags=lanczos,crop=1080:{h}:(iw-1080)/2:{top}"
        if c.get("blur"):
            fg += ",boxblur=40:4"
        fc.append(f"[0:v]trim={c['s']}:{c['e']},setpts=(PTS-STARTPTS)/{sp},fps=30,split[b{i}][f{i}];"
                  f"[b{i}]{bg}[bb{i}];[f{i}]{fg}[ff{i}];[bb{i}][ff{i}]overlay=0:{fy},setsar=1[v{i}]")
        at, r = "", sp
        while r < 0.5 - 1e-9:          # atempo floor is 0.5: chain it
            at += ",atempo=0.5"; r /= 0.5
        if abs(r - 1.0) > 1e-9:
            at += f",atempo={r:.4f}"
        fc.append(f"[0:a]atrim={c['s']}:{c['e']},asetpts=PTS-STARTPTS{at},aresample=48000,"
                  f"afade=t=in:d=0.04,afade=t=out:st={max(0, d - 0.06):.3f}:d=0.06[a{i}]")
        vlab.append(f"[v{i}][a{i}]")
        for j, line in enumerate(c.get("t", [])):
            if line:
                texts.append((t, t + d, j, line, fy))
        t += d
    fc.append("".join(vlab) + f"concat=n={len(clips)}:v=1:a=1[vc][ac]")
    # merge identical consecutive text so it doesn't re-fade
    merged = []
    for x in texts:
        if merged and merged[-1][2:4] == x[2:4] and abs(merged[-1][1] - x[0]) < 0.01:
            merged[-1] = (merged[-1][0], x[1], *x[2:])
        else:
            merged.append(x)
    dt = []
    for k, (t0, t1, j, line, fy) in enumerate(merged):
        f = os.path.join(tmp, f"t{n}_{k}.txt")
        open(f, "w").write(line)
        y = 250 + j * 105
        col = "white" if j == 0 else RED
        font = FONT if j == 0 else FONT_I
        dt.append(f"drawtext=fontfile={esc(font)}:textfile={esc(f)}:fontsize=80:fontcolor={col}:"
                  f"x=(w-text_w)/2:y={y}:shadowcolor=black@0.85:shadowx=0:shadowy=6:"
                  f"alpha='min(1,(t-{t0:.3f})/0.15)':enable='between(t,{t0:.3f},{t1 - 0.001:.3f})'")
    fc.append("[vc]" + (",".join(dt) if dt else "null") + ",format=yuv420p[v]")
    fc.append("[ac]loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.89:level=false,aresample=48000[a]")
    out = os.path.join(OUT, f"{n:02d}-{name}.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex", ";".join(fc), "-map", "[v]",
                    "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", "30",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out], check=True)
    print(f"{out}  {t:.1f}s")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp()
    for n in [int(a) for a in sys.argv[1:]] or sorted(SHORTS):
        build(n, tmp)
