#!/usr/bin/env python3
"""Build the #01 hook compositions from the VO word timings.

    python3 tools/build_hook.py        (run from vividkc-hf/)

Every on-screen word appears on the exact frame KC says it (assets/voice/vo_hook.words.json).
Re-record the VO -> re-transcribe -> re-run this script, and the whole edit retimes itself.
Writes compositions/s1-hook.html, s2-damage.html, s3-turn.html. index.html is hand-written.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = json.loads((ROOT / "assets/voice/vo_hook.words.json").read_text())
T = [w["s"] for w in W]  # absolute start time of each word

RED = "#C92A20"
INK = "#141414"
END = round(W[-1]["e"] + 2.2, 2)                     # final card holds ~2 s after the last word
S1_END = round(T[30] - 0.07, 2)                      # cut to scene 2 just before "This year"
S2_END = round(T[57], 2)                             # whip into scene 3 on "But"
SCENES = {"s1": (0.0, S1_END), "s2": (S1_END, S2_END), "s3": (S2_END, END)}


def r(x):
    return round(x, 3)


# ---------------------------------------------------------------- shared CSS
BASE_CSS = f"""
    @font-face {{ font-family: "Bodoni Moda"; font-weight: 500; src: url("assets/fonts/bodoni-moda-latin-500-normal.woff2") format("woff2"); }}
    @font-face {{ font-family: "Bodoni Moda"; font-weight: 400; font-style: italic; src: url("assets/fonts/bodoni-moda-latin-400-italic.woff2") format("woff2"); }}
    #root {{ position: absolute; inset: 0; color: {INK}; font-family: "Inter", sans-serif; }}
    .cam {{ position: absolute; inset: 0; transform-origin: 50% 45%; }}
    /* kinetic lines: the current line sits low and centred, the previous one shrinks above it */
    .ln {{ position: absolute; left: 80px; right: 80px; top: 790px; text-align: center; white-space: nowrap;
           font-family: "Bodoni Moda", serif; font-weight: 500; font-size: 84px; line-height: 1.1;
           letter-spacing: -0.01em; transform-origin: 50% 100%; }}
    .w {{ display: inline-block; margin: 0 0.12em; opacity: 0; }}
    .acc {{ color: {RED}; }}
    .circ {{ position: relative; }}
    .circ svg {{ position: absolute; left: -16%; top: -22%; width: 132%; height: 144%; overflow: visible; }}
    /* media cards: white border, layered shadow, rounded */
    .cp {{ position: absolute; }}
    .ci {{ position: absolute; inset: 0; background: #fff; padding: 12px; border-radius: 30px;
           box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 14px 28px rgba(0,0,0,0.10), 0 40px 80px rgba(0,0,0,0.16); opacity: 0; }}
    .ci video {{ display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 20px; }}
    .ui {{ font-family: "Inter", sans-serif; }}
    .naira {{ position: relative; display: inline-block; }}
    .naira::before, .naira::after {{ content: ""; position: absolute; left: -0.06em; right: -0.06em; height: 0.055em; background: currentColor; }}
    .naira::before {{ top: 0.42em; }}
    .naira::after {{ top: 0.58em; }}
"""

ELLIPSE = (f'<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">'
           f'<path class="circ-path" pathLength="100" d="M22 58 C14 22 92 6 152 13 C200 20 204 72 150 88 '
           f'C96 103 18 94 11 62 C7 41 40 22 74 17" fill="none" stroke="{RED}" stroke-width="6" '
           f'stroke-linecap="butt" vector-effect="non-scaling-stroke" stroke-dasharray="100" stroke-dashoffset="100"/></svg>')


class Scene:
    def __init__(self, sid):
        self.sid = sid
        self.t0, self.t1 = SCENES[sid]
        self.dur = r(self.t1 - self.t0)
        self.html, self.js, self.css = [], [], []
        self.lines = []  # (line_id, start_local)

    def L(self, abs_t):
        return r(abs_t - self.t0)

    # -- kinetic text --------------------------------------------------------
    def line(self, lid, words, circle=None, size=None):
        """words: [(text, word_index_or_abs_time, accent)], circle: text of the word to circle."""
        spans, start = [], None
        for k, (txt, when, acc) in enumerate(words):
            t = self.L(T[when] if isinstance(when, int) else when)
            start = t if start is None else start
            wid = f"{lid}-w{k}"
            inner = txt
            cls = "w acc" if acc else "w"
            if circle == txt:
                inner = f'<span class="circ" id="{lid}-c">{txt}{ELLIPSE}</span>'
                self.js.append(f'tl.fromTo("#{lid}-c .circ-path", {{ strokeDashoffset: 100 }}, {{ strokeDashoffset: 0, duration: 0.4, ease: "power2.inOut" }}, {r(t + 0.3)});')
            spans.append(f'<span class="{cls}" id="{wid}">{inner}</span>')
            if t == 0:  # frame 0 is the thumbnail on social players: the first word is already there
                self.js.append(f'tl.set("#{wid}", {{ opacity: 1 }}, 0);')
            else:
                self.js.append(f'tl.fromTo("#{wid}", {{ opacity: 0, filter: "blur(8px)", y: 10 }}, {{ opacity: 1, filter: "blur(0px)", y: 0, duration: 0.16, ease: "power3.out" }}, {t});')
        chars = sum(len(w[0]) + 1 for w in words)
        if not size and chars > 40:  # long lines shrink to stay inside title-safe, even with the camera push
            size = int(84 * 40 / chars)
        style = f' style="font-size: {size}px"' if size else ""
        self.html.append(f'<div class="ln" id="{lid}" data-layout-allow-overlap{style}>{"".join(spans)}</div>')
        # stack: previous line shrinks up, the one before fades away
        if self.lines:
            prev = self.lines[-1][0]
            self.js.append(f'tl.fromTo("#{prev}", {{ y: 0, scale: 1, opacity: 1 }}, {{ y: -112, scale: 0.56, opacity: 0.38, duration: 0.35, ease: "power3.out", immediateRender: false }}, {start});')
            if len(self.lines) > 1:
                pp = self.lines[-2][0]
                self.js.append(f'tl.to("#{pp}", {{ opacity: 0, duration: 0.1, ease: "power2.in" }}, {r(max(0, start - 0.05))});')
        self.lines.append((lid, start))

    def clear_lines(self, t_abs):
        t = self.L(t_abs)
        for lid, _ in self.lines[-2:]:
            self.js.append(f'tl.to("#{lid}", {{ opacity: 0, filter: "blur(6px)", duration: 0.15, ease: "power2.in" }}, {r(t - 0.15)});')
        self.lines = []

    # -- cards ---------------------------------------------------------------
    def card(self, cid, x, y, w, h, rot, t_in, t_out, media=None, inner="", hard=False,
             media_start=None, rate=None, tilt3d=0):
        a, b = self.L(t_in), self.L(t_out)
        style = f"left: {x}px; top: {y}px; width: {w}px; height: {h}px; transform: rotate({rot}deg);"
        vid = ""
        if media:
            extra = (f' data-media-start="{media_start}"' if media_start else "") + (f' data-playback-rate="{rate}"' if rate else "")
            vid = (f'<video id="{cid}-v" class="clip" src="assets/memes/{media}" data-start="{a}" '
                   f'data-duration="{r(b - a)}"{extra} muted playsinline></video>')
        self.html.append(f'<div class="cp" style="{style}"><div class="ci" id="{cid}">{vid}{inner}</div></div>')
        if hard:   # punchline: lands in 4 frames, no overshoot
            self.js.append(f'tl.fromTo("#{cid}", {{ opacity: 0, scale: 1.08, rotationY: {tilt3d}, transformPerspective: 1400 }}, {{ opacity: 1, scale: 1, rotationY: {tilt3d}, duration: 0.13, ease: "expo.out" }}, {a});')
        else:      # lands with weight: slight overshoot, blur resolving
            self.js.append(f'tl.fromTo("#{cid}", {{ opacity: 0, scale: 0.8, y: 50, rotationY: {tilt3d * 2}, transformPerspective: 1400, filter: "blur(14px)" }}, '
                           f'{{ opacity: 1, scale: 1, y: 0, rotationY: {tilt3d}, filter: "blur(0px)", duration: 0.55, ease: "back.out(1.5)" }}, {a});')
        # slow float while on screen (one tween, not a loop), then a clean exit
        hold = r(b - a - 0.75)
        if hold > 0.2:
            self.js.append(f'tl.fromTo("#{cid}", {{ y: 0 }}, {{ y: -16, duration: {hold}, ease: "none", immediateRender: false }}, {r(a + 0.55)});')
        self.js.append(f'tl.to("#{cid}", {{ opacity: 0, scale: 0.94, filter: "blur(10px)", duration: 0.18, ease: "power3.in" }}, {r(b - 0.18)});')

    # -- camera --------------------------------------------------------------
    def camera(self, whip_in, whip_out, push=0.06, drift=-40):
        self.js.insert(0, f'tl.fromTo("#{self.sid}-cam", {{ scale: 1 }}, {{ scale: {1 + push}, duration: {self.dur}, ease: "none" }}, 0);')
        self.js.insert(1, f'tl.fromTo("#{self.sid}-cam", {{ x: 0 }}, {{ x: {drift}, duration: {self.dur}, ease: "sine.inOut" }}, 0);')
        if whip_in:
            self.js.append(f'tl.fromTo("#{self.sid}-whip", {{ x: 380, filter: "blur(22px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.24, ease: "power3.out" }}, 0);')
        if whip_out:
            self.js.append(f'tl.fromTo("#{self.sid}-whip", {{ x: 0, filter: "blur(0px)" }}, {{ x: -380, filter: "blur(22px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {r(self.dur - 0.16)});')

    def write(self, name):
        body = "\n        ".join(self.html)
        js = "\n    ".join(self.js)
        out = f"""<template>
  <style>{BASE_CSS}{"".join(self.css)}
  </style>
  <div id="root" data-composition-id="{self.sid}" data-width="1920" data-height="1080">
    <div class="cam" id="{self.sid}-cam"><div class="cam" id="{self.sid}-whip" data-layout-allow-overflow>
        {body}
    </div></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    {js}
    window.__timelines["{self.sid}"] = tl;
  </script>
</template>
"""
        (ROOT / "compositions" / name).write_text(out)


# ======================================================================= S1
s = Scene("s1")
s.camera(whip_in=False, whip_out=True)
s.line("s1-l1", [("If", 0, 0), ("you've", 1, 0), ("ever", 2, 0), ("gone", 3, 0), ("all", 4, 1), ("in", 5, 1), ("on", 6, 0), ("something,", 7, 0)])
s.card("s1-c-allin", 240, 150, 560, 386, -4, T[4], T[13] - 0.12, "allin.mp4")
s.line("s1-l2", [("gotten", 8, 0), ("hyped,", 9, 1), ("grinded,", 10, 0)])
s.card("s1-c-hyped", 760, 110, 430, 430, 3, T[9], T[13] - 0.12, "hyped.mp4")
s.card("s1-c-grind", 1180, 190, 540, 334, -2.5, T[10], T[13] - 0.12, "grind.mp4", rate=round(min(1.0, 0.78 / (T[13] - 0.12 - T[10])), 2))
s.line("s1-l3", [("and", 11, 0), ("then", 12, 0), ("quit", 13, 1), ("right", 14, 0), ("before", 15, 0), ("it", 16, 0), ("worked,", 17, 0)], circle="quit")
s.card("s1-c-quit", 430, 90, 1060, 600, 1.5, T[13], T[18] - 0.1, "ragequit.mp4", hard=True, tilt3d=-6)
s.line("s1-l4", [("this", 18, 0), ("video", 19, 0), ("is", 20, 0), ("about", 21, 0), ("you.", 22, 1)])
s.card("s1-c-you", 700, 80, 500, 512, -2, T[18], T[23] - 0.1, "pointyou.mp4", media_start=1.6)
# the symbol: a "Try again" button the cursor keeps pressing; the counter is the number of runs
s.css.append(f"""
    #s1-sym {{ position: absolute; left: 0; right: 0; top: 70px; height: 560px; }}
    #s1-count {{ position: absolute; left: 0; right: 0; top: 0; text-align: center; font-family: "Bodoni Moda", serif;
                 font-weight: 500; font-size: 230px; line-height: 1; color: {RED}; }}
    .s1-n {{ position: absolute; left: 0; right: 0; opacity: 0; }}
    #s1-count-label {{ position: absolute; left: 0; right: 0; top: 250px; text-align: center; font-family: "Bodoni Moda", serif;
                       font-style: italic; font-weight: 400; font-size: 44px; color: #6b6b6b; }}
    #s1-btn-wrap {{ position: absolute; left: 760px; top: 350px; width: 400px; height: 116px; }}
    #s1-btn {{ position: absolute; inset: 0; border-radius: 58px; background: {RED}; color: #fff; display: flex;
               align-items: center; justify-content: center; font-weight: 700; font-size: 50px;
               box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 18px 40px rgba(224,54,44,0.35); }}
    #s1-cursor {{ position: absolute; left: 1080px; top: 430px; width: 56px; height: 72px; }}
""")
nums = "".join(f'<div class="s1-n" id="s1-n{i}">{i}</div>' for i in range(1, 8))
s.html.append(f'<div id="s1-sym" data-layout-allow-overlap><div id="s1-count">{nums}</div>'
              f'<div id="s1-count-label">attempts this year</div>'
              f'<div id="s1-btn-wrap"><div id="s1-btn" class="ui">Try again</div></div>'
              f'<svg id="s1-cursor" viewBox="0 0 28 36" aria-hidden="true"><path d="M2 2 L2 30 L9 23 L14 34 L19 32 L14 21 L24 21 Z" fill="#141414" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div>')
a = s.L(T[23])
s.js.append(f'tl.fromTo("#s1-sym", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2 }}, {a});')
s.js.append(f'tl.fromTo("#s1-btn", {{ scale: 0.6, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }}, {a});')
s.js.append(f'tl.fromTo("#s1-cursor", {{ x: 260, y: 160, opacity: 0 }}, {{ x: 0, y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }}, {r(a + 0.2)});')
s.js.append(f'tl.fromTo("#s1-count-label", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2 }}, {r(a + 0.3)});')
_c0, _c1 = T[24] + 0.3, S1_END - 0.5               # five presses between "I've" and the cut
clicks = [r(_c0 + k * (_c1 - _c0) / 4) for k in range(5)]
s.js.append(f'tl.set("#s1-n1", {{ opacity: 1 }}, {a});')
s.js.append(f'tl.fromTo("#s1-n2", {{ opacity: 1, scale: 1.25 }}, {{ opacity: 1, scale: 1, duration: 0.2, ease: "expo.out", immediateRender: false }}, {r(a + 0.4)});')
s.js.append(f'tl.set("#s1-n1", {{ opacity: 0 }}, {r(a + 0.4)});')
for i, c in enumerate(clicks):
    n = i + 3
    s.js.append(f'tl.fromTo("#s1-btn", {{ scale: 0.92 }}, {{ scale: 1, duration: 0.22, ease: "back.out(2)", immediateRender: false }}, {c});')
    s.js.append(f'tl.fromTo("#s1-cursor", {{ scale: 0.85 }}, {{ scale: 1, duration: 0.18, immediateRender: false }}, {c});')
    s.js.append(f'tl.set("#s1-n{n - 1}", {{ opacity: 0 }}, {c});')
    s.js.append(f'tl.fromTo("#s1-n{n}", {{ opacity: 1, scale: 1.25 }}, {{ opacity: 1, scale: 1, duration: 0.2, ease: "expo.out", immediateRender: false }}, {c});')
s.line("s1-l5", [("because", 23, 0), ("I've", 24, 0), ("done", 25, 0), ("it", 26, 0), ("every", 27, 1), ("single", 28, 1), ("time.", 29, 1)])
s.write("s1-hook.html")

# ======================================================================= S2
s = Scene("s2")
s.camera(whip_in=True, whip_out=False, push=0.05, drift=30)
s.line("s2-l1", [("This", 30, 0), ("year,", 31, 0), ("I", 32, 0), ("lost", 33, 0), ("a", 34, 0), ("monetized", 35, 1), ("channel,", 36, 0)])
s.css.append(f"""
    .s2-blur {{ background: #d9d9d5; border-radius: 10px; filter: blur(4px); }}
    #s2-mon {{ padding: 46px 54px; }}
    #s2-mon-top {{ display: flex; align-items: center; gap: 26px; margin-bottom: 44px; }}
    #s2-mon-row {{ display: flex; align-items: center; justify-content: space-between; border-top: 2px solid #ececea; padding-top: 34px; }}
    #s2-mon-label {{ font-weight: 700; font-size: 40px; }}
    #s2-mon-status {{ position: relative; height: 40px; width: 300px; font-size: 32px; margin-top: 8px; }}
    .s2-st {{ position: absolute; left: 0; top: 0; }}
    #s2-toggle {{ position: relative; width: 120px; height: 66px; border-radius: 33px; background: {INK}; }}
    #s2-knob {{ position: absolute; left: 60px; top: 6px; width: 54px; height: 54px; border-radius: 50%; background: #fff; }}
    #s2-mail {{ padding: 48px 56px; }}
    .s2-mail-line {{ height: 18px; background: #e3e3df; border-radius: 6px; margin-top: 16px; }}
    #s2-dm {{ padding: 0; overflow: hidden; }}
    #s2-dm-head {{ display: flex; align-items: center; gap: 20px; padding: 26px 34px; border-bottom: 2px solid #efefec; }}
    #s2-dm-body {{ padding: 30px 34px; display: flex; flex-direction: column; gap: 22px; }}
    .s2-b {{ align-self: flex-start; background: #efefec; border-radius: 28px 28px 28px 8px; padding: 20px 28px;
             font-size: 34px; font-weight: 500; line-height: 1.25; max-width: 560px; }}
    #s2-num {{ position: absolute; left: 150px; top: 540px; font-family: "Bodoni Moda", serif; font-weight: 500;
               font-size: 150px; line-height: 1; color: {RED}; white-space: nowrap; }}
    #s2-chat {{ padding: 0; overflow: hidden; }}
    #s2-chat-head {{ display: flex; align-items: center; justify-content: space-between; padding: 24px 32px;
                     border-bottom: 2px solid #efefec; font-weight: 700; font-size: 30px; }}
    #s2-live {{ color: {RED}; font-size: 28px; letter-spacing: 0.08em; }}
    #s2-chat-win {{ position: absolute; left: 0; right: 0; top: 84px; bottom: 0; overflow: hidden; }}
    #s2-chat-list {{ position: absolute; left: 0; right: 0; top: 0; padding: 12px 32px; }}
    .s2-m {{ height: 86px; display: flex; flex-direction: column; justify-content: center; }}
    .s2-u {{ font-size: 28px; font-weight: 700; color: #6f6f6b; }}
    .s2-t {{ font-size: 29px; font-weight: 500; white-space: nowrap; }}
""")
mon = ('<div id="s2-mon" class="ui" style="position:absolute;inset:0">'
       '<div id="s2-mon-top"><div class="s2-blur" style="width:96px;height:96px;border-radius:50%"></div>'
       '<div><div class="s2-blur" style="width:300px;height:34px"></div><div class="s2-blur" style="width:190px;height:22px;margin-top:14px"></div></div></div>'
       '<div id="s2-mon-row"><div><div id="s2-mon-label">Monetization</div>'
       f'<div id="s2-mon-status"><span class="s2-st" id="s2-st-on" style="color:#6b6b6b">Earning</span>'
       f'<span class="s2-st" id="s2-st-off" style="color:{RED};opacity:0;font-weight:700">Demonetized</span></div></div>'
       '<div id="s2-toggle"><div id="s2-knob"></div></div></div></div>')
s.card("s2-c-mon", 560, 130, 800, 470, -1.5, T[30], T[37] - 0.1, inner=mon, tilt3d=8)
off = s.L(T[36])
s.js.append(f'tl.fromTo("#s2-knob", {{ x: 0 }}, {{ x: -54, duration: 0.25, ease: "power3.inOut", immediateRender: false }}, {off});')
s.js.append(f'tl.fromTo("#s2-toggle", {{ backgroundColor: "{INK}" }}, {{ backgroundColor: "#d6d6d2", duration: 0.25, immediateRender: false }}, {off});')
s.js.append(f'tl.set("#s2-st-on", {{ opacity: 0 }}, {r(off + 0.1)});')
s.js.append(f'tl.set("#s2-st-off", {{ opacity: 1 }}, {r(off + 0.1)});')
s.js.append(f'tl.fromTo("#s2-mon", {{ x: -14 }}, {{ x: 0, duration: 0.4, ease: "elastic.out(1, 0.35)", immediateRender: false }}, {r(off + 0.1)});')
s.line("s2-l2", [("got", 37, 0), ("another", 38, 0), ("one", 39, 0), ("terminated,", 40, 1)], circle="terminated,")
mail = ('<div id="s2-mail" class="ui" style="position:absolute;inset:0"><div style="font-size:28px;color:#6f6f6b;letter-spacing:0.1em">NOTICE</div>'
        '<div style="font-weight:700;font-size:50px;line-height:1.15;margin-top:18px">Your channel has been terminated.</div>'
        '<div class="s2-mail-line" style="width:92%;margin-top:34px"></div><div class="s2-mail-line" style="width:84%"></div><div class="s2-mail-line" style="width:60%"></div></div>')
s.card("s2-c-mail", 300, 150, 760, 400, -3, T[37], T[41] - 0.1, inner=mail, tilt3d=10)
s.card("s2-c-term", 1060, 120, 620, 418, 4, T[40], T[41] - 0.1, "terminated.mp4", hard=True, tilt3d=-8)
s.line("s2-l3", [("then", 41, 0), ("I", 42, 0), ("paid", 43, 0), ("people", 44, 0), ("to", 45, 0), ("teach", 46, 0), ("me", 47, 0),
                 ("how", 48, 0), ("to", 49, 0), ("make", 50, 0), ("money,", 51, 1)])
dm = ('<div id="s2-dm" class="ui" style="position:absolute;inset:0;border-radius:20px">'
      '<div id="s2-dm-head"><div class="s2-blur" style="width:72px;height:72px;border-radius:50%"></div>'
      '<div><div class="s2-blur" style="width:220px;height:28px"></div><div style="font-size:28px;color:#6f6f6b;margin-top:8px">Active now</div></div></div>'
      '<div id="s2-dm-body"><div class="s2-b" id="s2-b1">bro i can teach u how to make 10k a month</div>'
      '<div class="s2-b" id="s2-b2">send 20k first for the tools</div><div class="s2-b" id="s2-b3">trust me bro</div></div></div>')
s.card("s2-c-dm", 610, 70, 700, 600, 0, T[41], T[54] - 0.1, inner=dm, tilt3d=-12)
for i, wi in enumerate((43, 46, 51)):
    s.js.append(f'tl.fromTo("#s2-b{i + 1}", {{ opacity: 0, y: 24, scale: 0.9 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.6)" }}, {s.L(T[wi])});')
s.line("s2-l4", [("and", 52, 0), ("they", 53, 0), ("scammed", 54, 1), ("me.", 55, 0)])
# the scam: Travolta in an empty wallet, the amount counting up, and chat roasting it
s.card("s2-c-scam", 150, 100, 560, 418, -3, T[54], T[56], "scam.mp4", hard=True, tilt3d=8)
s.html.append(f'<div id="s2-num" data-layout-allow-overlap>&minus;<span class="naira">N</span><span id="s2-num-v">0</span></div>')
na, nb = s.L(T[54] + 0.1), s.L(T[56])
s.js.append(f'tl.fromTo("#s2-num", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, ease: "expo.out" }}, {na});')
s.js.append('const amt = { v: 0 };')
s.js.append(f'tl.fromTo(amt, {{ v: 0 }}, {{ v: 20000, duration: 0.8, ease: "power2.out", onUpdate: () => {{ document.querySelector("#s2-num-v").textContent = (Math.round(amt.v / 100) * 100).toLocaleString("en-US"); }} }}, {na});')
s.js.append(f'tl.to("#s2-num", {{ opacity: 0, duration: 0.08 }}, {r(nb - 0.08)});')
msgs = [("kayo_88", "LMAOOO"), ("midnightrun", "bro paid for TOOLS"), ("tobi.exe", "the tools were the friends we made"),
        ("notabot", "20k naira is crazy"), ("lagosgamer", "he really said lol"), ("zee", "Ls in 4K"),
        ("rx_04", "W honesty tho"), ("pixelpapi", "scammed by the scammers"), ("ayo", "nah this is cinema"),
        ("f_bot", "F"), ("kayo_88", "F in chat")]
rows = "".join(f'<div class="s2-m" id="s2-m{i}"><div class="s2-u">{u}</div><div class="s2-t">{t}</div></div>' for i, (u, t) in enumerate(msgs))
chat = (f'<div id="s2-chat" class="ui" style="position:absolute;inset:0;border-radius:20px"><div id="s2-chat-head">Live chat<span id="s2-live">● LIVE</span></div>'
        f'<div id="s2-chat-win" data-layout-allow-overflow><div id="s2-chat-list">{rows}</div></div></div>')
s.card("s2-c-chat", 1150, 70, 600, 640, 2, T[54], S2_END, inner=chat, tilt3d=-10)
c0 = s.L(T[54] + 0.15)
for i in range(len(msgs)):
    t = r(c0 + i * 0.19)
    s.js.append(f'tl.fromTo("#s2-m{i}", {{ opacity: 0, x: 30 }}, {{ opacity: 1, x: 0, duration: 0.14, ease: "power3.out" }}, {t});')
    if i >= 6:
        s.js.append(f'tl.fromTo("#s2-chat-list", {{ y: {-(i - 7) * 86 if i > 6 else 0} }}, {{ y: {-(i - 6) * 86}, duration: 0.14, ease: "power2.out", immediateRender: false }}, {t});')
# "Lol.": hard cut to the forced smile
s.line("s2-l5", [("lol.", 56, 1)], size=110)
s.card("s2-c-lol", 430, 90, 600, 600, -2, T[56], S2_END, "smile_in_pain.mp4", hard=True)
s.write("s2-damage.html")

# ======================================================================= S3
s = Scene("s3")
s.camera(whip_in=True, whip_out=False, push=0.07, drift=-30)
s.line("s3-l1", [("But", 57, 0), ("the", 58, 0), ("one", 59, 0), ("thing", 60, 0), ("that", 61, 0), ("actually", 62, 0), ("worked", 63, 1),
                 ("this", 64, 0), ("year?", 65, 0)], circle="worked")
# the symbol returns: 7 attempts -> 1 thing that actually worked
s.css.append(f"""
    #s3-sym {{ position: absolute; left: 0; right: 0; top: 120px; height: 420px; opacity: 0; }}
    #s3-count {{ position: absolute; left: 0; right: 0; top: 0; height: 240px; text-align: center; font-family: "Bodoni Moda", serif;
                 font-weight: 500; font-size: 260px; line-height: 1; color: {RED}; }}
    .s3-n {{ position: absolute; left: 0; right: 0; top: 0; }}
    .s3-lab {{ position: absolute; left: 0; right: 0; top: 290px; text-align: center; font-family: "Bodoni Moda", serif;
               font-style: italic; font-weight: 400; font-size: 52px; color: #5e5e5a; }}
""")
s.html.append('<div id="s3-sym" data-layout-allow-overlap><div id="s3-count"><div class="s3-n" id="s3-n7">7</div><div class="s3-n" id="s3-n1" style="opacity:0">1</div></div>'
              '<div class="s3-lab" id="s3-lab7">attempts this year</div><div class="s3-lab" id="s3-lab1" style="opacity:0">thing actually worked</div></div>')
w = s.L(T[63])
s.js.append(f'tl.fromTo("#s3-sym", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.4, ease: "expo.out" }}, 0.12);')
s.js.append(f'tl.set(["#s3-n7", "#s3-lab7"], {{ opacity: 0 }}, {w});')
s.js.append(f'tl.fromTo("#s3-n1", {{ opacity: 1, scale: 1.3, filter: "blur(8px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out", immediateRender: false }}, {w});')
s.js.append(f'tl.fromTo("#s3-lab1", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {r(w + 0.05)});')
s.js.append(f'tl.to("#s3-sym", {{ opacity: 0, y: -30, filter: "blur(8px)", duration: 0.2, ease: "power3.in" }}, {r(s.L(T[66]) - 0.05)});')
s.css.append(f"""
    .s3-chip {{ position: absolute; top: 300px; width: 405px; height: 180px; }}
    .s3-ci {{ position: absolute; inset: 0; background: #fbf9f3; border-radius: 16px; padding: 22px 30px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 16px 34px rgba(0,0,0,0.12); opacity: 0; }}
    .s3-no {{ font-size: 28px; font-weight: 700; color: #75736e; letter-spacing: 0.08em; }}
    .s3-tx {{ position: relative; display: inline-block; font-family: "Bodoni Moda", serif; font-weight: 500; font-size: 68px;
              line-height: 1.1; margin-top: 10px; white-space: nowrap; }}
    .s3-strike {{ position: absolute; left: -8px; right: -8px; top: 52%; height: 6px; background: {RED}; border-radius: 3px; transform-origin: left center; }}
    #s3-year {{ position: absolute; left: 0; right: 0; top: 150px; height: 330px; text-align: center; font-family: "Bodoni Moda", serif;
                font-weight: 500; font-size: 330px; line-height: 1; color: {RED}; }}
    .s3-y {{ position: absolute; left: 0; right: 0; top: 0; opacity: 0; }}
""")
chips = [("01", "a channel", 69, -2), ("02", "a course", 71, 1.5), ("03", "a strategy", 74, -1), ("04", "the boring one", 77, 2)]
for i, (no, tx, wi, rot) in enumerate(chips):
    x = 90 + i * 445
    blur = ' style="filter: blur(11px)"' if i == 3 else ""
    strike = '' if i == 3 else f'<div class="s3-strike" id="s3-st{i}"></div>'
    s.html.append(f'<div class="s3-chip" style="left: {x}px; transform: rotate({rot}deg)"><div class="s3-ci ui" id="s3-chip{i}">'
                  f'<div class="s3-no">{no}</div><div class="s3-tx"{blur}>{tx}{strike}</div></div></div>')
    t = s.L(T[wi])
    s.js.append(f'tl.fromTo("#s3-chip{i}", {{ opacity: 0, y: 40, scale: 0.85 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" }}, {t});')
    if i < 3:
        s.js.append(f'tl.fromTo("#s3-st{i}", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.2, ease: "power3.out" }}, {r(t + 0.35)});')
        s.js.append(f'tl.fromTo("#s3-chip{i} .s3-tx", {{ color: "{INK}" }}, {{ color: "#a9a7a2", duration: 0.2, immediateRender: false }}, {r(t + 0.35)});')
    s.js.append(f'tl.to("#s3-chip{i}", {{ opacity: 0, y: -30, filter: "blur(8px)", duration: 0.2, ease: "power3.in" }}, {r(s.L(T[81]) - 0.2)});')
s.line("s3-l2", [("It", 66, 0), ("wasn't", 67, 0), ("a", 68, 0), ("channel,", 69, 0), ("a", 70, 0), ("course,", 71, 0), ("or", 72, 0), ("a", 73, 0), ("strategy.", 74, 0)])
s.line("s3-l3", [("It", 75, 0), ("was", 76, 0), ("something", 77, 0), ("way", 78, 0), ("more", 79, 0), ("boring.", 80, 1)], circle="boring.")
s.line("s3-l4", [("And", 81, 0), ("it's", 82, 0), ("the", 83, 0), ("reason", 84, 0)])
years = "".join(f'<div class="s3-y" id="s3-y{y}">{y}</div>' for y in (2023, 2024, 2025, 2026))
s.html.append(f'<div id="s3-year" data-layout-allow-overlap>{years}</div>')
y0 = s.L(T[85])
for k, y in enumerate((2023, 2024, 2025, 2026)):
    t = r(y0 + k * 0.09)
    if k:
        s.js.append(f'tl.set("#s3-y{y - 1}", {{ opacity: 0 }}, {t});')
    if y == 2026:
        s.js.append(f'tl.fromTo("#s3-y{y}", {{ opacity: 1, scale: 1.12, filter: "blur(6px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out", immediateRender: false }}, {t});')
    else:
        s.js.append(f'tl.fromTo("#s3-y{y}", {{ opacity: 1, y: 40 }}, {{ opacity: 1, y: 0, duration: 0.08, immediateRender: false }}, {t});')
s.line("s3-l5", [("is", 86, 0), ("my", 87, 0), ("last", 88, 0), ("year", 89, 0), ("being", 90, 0), ("broke.", 91, 1)], circle="broke.")
s.write("s3-turn.html")

import re
ONSET = {"pop": 0.11, "impact-bass-1": 0.045, "impact-bass-2": 0.015, "whoosh-short": 0.065, "click": 0.045}
SFX = {"sfx-pop1": T[4], "sfx-quit": T[13], "sfx-whip1": S1_END - 0.14, "sfx-term": T[40], "sfx-dm1": T[43], "sfx-dm2": T[46],
       "sfx-dm3": T[51], "sfx-scam": T[54], "sfx-whip2": S2_END - 0.03, "sfx-2026": T[85] + 0.27}
idx = (ROOT / "index.html").read_text()
for sid, (a, b) in SCENES.items():
    idx = re.sub(rf'(id="{sid}" data-composition-id="{sid}" data-composition-src="[^"]+" data-start=")[^"]+(" data-duration=")[^"]+"',
                 rf'\g<1>{a}\g<2>{r(b - a)}"', idx)
idx = re.sub(r'(data-composition-id="main"\s+data-start="0"\s+data-duration=")[^"]+"', rf'\g<1>{END}"', idx)
vo_len = round(W[-1]["e"] + 0.4, 2)
idx = re.sub(r'(id="vo" class="clip" src="assets/voice/vo_hook.wav" data-start="0" data-duration=")[^"]+"', rf'\g<1>{vo_len}"', idx)
for k, t in SFX.items():
    m = re.search(rf'id="{k}" class="clip" src="assets/sfx/([a-z0-9-]+)\.mp3" data-start="[^"]+"', idx)
    idx = idx.replace(m.group(0), m.group(0).rsplit('data-start="', 1)[0] + f'data-start="{r(t + 0.033 - ONSET[m.group(1)])}"')
idx = re.sub(r'duration: 33\.5,', f'duration: {END},', idx)
(ROOT / "index.html").write_text(idx)
print(f"built scenes + retimed index: s1 0-{S1_END}, s2 -{S2_END}, s3 -{END}")
