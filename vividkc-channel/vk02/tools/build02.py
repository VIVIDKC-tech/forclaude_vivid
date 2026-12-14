"""Vivid KC #02, "The Last Shift: Devlog 1". Generates index.html + compositions/*.html, word-aligned to the VO.

    python3 tools/build02.py

Look: Dekosophy's (off-white set, Montserrat + italic highlights, red accent, shadowed cards, constant push, whips)
+ KC's devlog frame (DEVLOG 1 label, footage in a hand-drawn frame, caption under it) + full-bleed game footage
every 30-45 s. No spoilers (CLAUDE.md). Music: tools in ../vividkc-hf/tools/score02.py (Grieg, public domain piece).
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = json.load(open(ROOT / "assets/voice/vo02.words.json"))
VO_LEN = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                               str(ROOT / "assets/voice/vo02.wav")], capture_output=True, text=True).stdout)
MUSIC_LEN = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                  str(ROOT / "assets/music/score02.mp3")], capture_output=True, text=True).stdout)
END = round(min(MUSIC_LEN, VO_LEN + 6.0), 2)
RED, INK, GREY, PAPER, CARD = "#C92A20", "#141414", "#6f6f6b", "#ecebe7", "#fbf9f3"


def r(x):
    return round(x, 3)


def T(prefix, after=0.0, end=False):
    p = prefix.lower().strip(",.?!")
    for w in W:
        if w["s"] >= after and w["w"].lower().strip(",.?!").startswith(p):
            return w["e"] if end else w["s"]
    raise KeyError(prefix)


# ------------------------------------------------------------------ shared CSS
BASE_CSS = f"""
    #root {{ position: absolute; inset: 0; color: {INK}; font-family: "Montserrat", sans-serif; }}
    .cam, .whip {{ position: absolute; inset: 0; transform-origin: 50% 45%; }}
    .black {{ position: absolute; inset: 0; background: #050505; }}
    .full {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }}
    .label {{ position: absolute; left: 92px; top: 58px; font-weight: 800; font-size: 46px; letter-spacing: -0.01em; }}
    .label i {{ color: {RED}; font-style: normal; }}
    .fbox {{ position: absolute; left: 330px; top: 150px; width: 1260px; height: 709px; border-radius: 22px; overflow: hidden;
             background: #0c0c0c; box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 18px 40px rgba(0,0,0,0.14), 0 50px 100px rgba(0,0,0,0.16); }}
    .fbox img, .fbox video {{ position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }}
    .fbox .contain {{ object-fit: contain; }}
    .fsvg {{ position: absolute; left: 300px; top: 120px; width: 1320px; height: 769px; overflow: visible; }}
    .cap {{ position: absolute; left: 0; right: 0; top: 905px; text-align: center; font-weight: 400; font-size: 46px; color: {INK}; }}
    .cap em {{ font-style: italic; font-weight: 700; color: {RED}; }}
    .card {{ position: absolute; background: {CARD}; border-radius: 26px; padding: 34px 44px;
             box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 16px 34px rgba(0,0,0,0.12), 0 44px 90px rgba(0,0,0,0.14); }}
    .big {{ position: absolute; left: 0; right: 0; text-align: center; font-weight: 800; letter-spacing: -0.03em; }}
    .big em {{ font-style: italic; color: {RED}; }}
    .chip {{ position: absolute; padding: 16px 30px; border-radius: 60px; background: #fff; font-weight: 700; font-size: 36px; white-space: nowrap;
             box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 14px 30px rgba(0,0,0,0.18); }}
    .chip.dark {{ background: rgba(10,10,10,0.82); color: #fff; }}
    .meme {{ position: absolute; background: #fff; padding: 14px; border-radius: 26px;
             box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 18px 40px rgba(0,0,0,0.2), 0 50px 100px rgba(0,0,0,0.18); }}
    .meme video {{ width: 100%; height: 100%; border-radius: 16px; }}
    .stamp {{ position: absolute; border: 9px solid {RED}; color: {RED}; border-radius: 18px; padding: 10px 30px; font-weight: 900;
              letter-spacing: 0.04em; transform-origin: 50% 50%; }}
"""


def frame_svg(fid):
    """hand-drawn rounded rectangle around the devlog frame box (draws itself on)"""
    d = ("M60 22 C300 14 900 18 1262 24 C1298 26 1300 46 1300 80 C1302 300 1298 520 1296 690 C1295 736 1280 748 1240 748 "
         "C900 752 400 750 66 744 C34 743 22 728 22 696 C18 500 20 260 24 70 C25 38 34 24 72 22")
    return (f'<svg class="fsvg" id="{fid}" viewBox="0 0 1320 769" aria-hidden="true">'
            f'<path id="{fid}-p" d="{d}" pathLength="100" fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round" '
            f'stroke-dasharray="100 120" stroke-dashoffset="100"/></svg>')


SCENES = []
SFX = []  # (file, global time, volume)


def sfx(name, t, vol=0.22):
    SFX.append((name, t, vol))


class Scene:
    def __init__(self, sid, t0, t1, bg="set", whip=False, label=True, push=0.05):
        self.sid, self.t0, self.t1, self.bg, self.whip = sid, r(t0), r(t1), bg, whip
        self.dur = r(t1 - t0)
        self.html, self.js, self.css, self.n = [], [], [], 0
        self.push = push
        if bg == "black":
            self.html.append(f'<div class="black" id="{sid}-bk"></div>')
        if label and bg == "set":
            self.html.append(f'<div class="label" id="{sid}-lab">DEVLOG <i>1</i></div>')
        SCENES.append(self)

    def L(self, t):
        return r(max(0.0, min(self.dur, t - self.t0)))

    def uid(self, p):
        self.n += 1
        return f"{self.sid}-{p}{self.n}"

    def add(self, html):
        self.html.append(html)

    def tw(self, js):
        self.js.append(js)

    # ---- fades
    def show(self, el, t_in, t_out=None, dur=0.35, frm="{ opacity: 0, y: 30, filter: \"blur(10px)\" }",
             to="{ opacity: 1, y: 0, filter: \"blur(0px)\" }", ease="power3.out"):
        a = self.L(t_in)
        self.tw(f'tl.fromTo("#{el}", {frm}, {{ ...{to}, duration: {dur}, ease: "{ease}" }}, {a});')
        if t_out is not None:
            b = self.L(t_out)
            self.tw(f'tl.to("#{el}", {{ opacity: 0, filter: "blur(8px)", duration: 0.2, ease: "power2.in" }}, {r(max(a + dur, b - 0.2))});')

    # ---- media
    def full_video(self, src, t_in, t_out, ms=0.0, rate=None, push=(1.0, 1.06), vid=None):
        vid = vid or self.uid("fv")
        a, b = self.L(t_in), self.L(t_out)
        extra = (f' data-media-start="{ms}"' if ms else "") + (f' data-playback-rate="{rate}"' if rate else "")
        self.add(f'<video id="{vid}" class="clip full" src="assets/footage/{src}" data-start="{a}" data-duration="{r(b - a)}"{extra} muted playsinline></video>')
        self.tw(f'tl.fromTo("#{vid}", {{ scale: {push[0]} }}, {{ scale: {push[1]}, duration: {r(b - a)}, ease: "none" }}, {a});')
        return vid

    def full_img(self, src, t_in, t_out, push=(1.0, 1.07), x=(0, -30), origin="50% 50%", fade=0.0, iid=None):
        iid = iid or self.uid("fi")
        a, b = self.L(t_in), self.L(t_out)
        self.add(f'<img id="{iid}" class="full" src="assets/img/{src}" style="opacity: 0; transform-origin: {origin}" alt="">')
        self.tw(f'tl.set("#{iid}", {{ opacity: 1 }}, {a});')
        if fade:
            self.tw(f'tl.fromTo("#{iid}", {{ opacity: 0 }}, {{ opacity: 1, duration: {fade}, ease: "power2.out", immediateRender: false }}, {a});')
        self.tw(f'tl.fromTo("#{iid}", {{ scale: {push[0]}, x: {x[0]} }}, {{ scale: {push[1]}, x: {x[1]}, duration: {r(b - a)}, ease: "none" }}, {a});')
        self.tw(f'tl.set("#{iid}", {{ opacity: 0 }}, {b});')
        return iid

    def frame(self, t_in, t_out, img=None, video=None, ms=0.0, rate=None, caption="", contain=False, bgc="#0c0c0c",
              push=(1.0, 1.07), origin="50% 50%", xy=None, draw=True, fid=None, vmax=None):
        """KC's devlog frame: media in a rounded box, hand-drawn outline, caption under it"""
        fid = fid or self.uid("fr")
        a, b = self.L(t_in), self.L(t_out)
        cls = ' class="contain"' if contain else ""
        if video:
            extra = (f' data-media-start="{ms}"' if ms else "") + (f' data-playback-rate="{rate}"' if rate else "")
            inner = (f'<video id="{fid}-m" class="clip" src="assets/footage/{video}" data-start="{a}" data-duration="{r(min(b - a, vmax) if vmax else b - a)}"{extra} '
                     f'muted playsinline style="transform-origin: {origin}"></video>')
        else:
            inner = f'<img id="{fid}-m"{cls} src="assets/img/{img}" style="transform-origin: {origin}" alt="">'
        self.add(f'<div class="fbox" id="{fid}" style="opacity: 0; background: {bgc}">{inner}</div>')
        self.tw(f'tl.fromTo("#{fid}", {{ opacity: 0, scale: 0.92, y: 40, rotation: -1.2 }}, {{ opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.5, ease: "back.out(1.4)" }}, {a});')
        if xy:
            self.tw(f'tl.fromTo("#{fid}-m", {{ scale: {push[0]}, x: 0, y: 0 }}, {{ scale: {push[1]}, x: {xy[0]}, y: {xy[1]}, duration: {r(b - a)}, ease: "power1.inOut" }}, {a});')
        else:
            self.tw(f'tl.fromTo("#{fid}-m", {{ scale: {push[0]} }}, {{ scale: {push[1]}, duration: {r(b - a)}, ease: "none" }}, {a});')
        self.tw(f'tl.to("#{fid}", {{ opacity: 0, scale: 0.96, duration: 0.2, ease: "power2.in" }}, {r(b - 0.2)});')
        if draw:
            self.add(frame_svg(f"{fid}-s"))
            self.tw(f'tl.fromTo("#{fid}-s-p", {{ strokeDashoffset: 100 }}, {{ strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" }}, {r(a + 0.1)});')
            self.tw(f'tl.to("#{fid}-s", {{ opacity: 0, duration: 0.2 }}, {r(b - 0.2)});')
        if caption:
            self.add(f'<div class="cap" id="{fid}-c" style="opacity: 0">{caption}</div>')
            self.show(f"{fid}-c", t_in + 0.35, t_out)
        return fid

    def caption_swap(self, fid, t, html):
        cid = self.uid("cs")
        self.add(f'<div class="cap" id="{cid}" style="opacity: 0">{html}</div>')
        self.tw(f'tl.to("#{fid}-c", {{ opacity: 0, duration: 0.15 }}, {r(self.L(t) - 0.15)});')
        return cid

    def chip(self, text, t_in, t_out, x=90, y=930, dark=True):
        cid = self.uid("ch")
        self.add(f'<div class="chip{" dark" if dark else ""}" id="{cid}" style="left: {x}px; top: {y}px; opacity: 0">{text}</div>')
        self.show(cid, t_in, t_out, frm='{ opacity: 0, x: -30 }', to='{ opacity: 1, x: 0 }')
        return cid

    def meme(self, src, t_in, t_out, x, y, w, h, rot=-3, ms=0.0, crop=None):
        """KLIPY reaction clip on a white card (checked: no burned-in captions)"""
        mid = self.uid("mm")
        a, b = self.L(t_in), self.L(t_out)
        extra = f' data-media-start="{ms}"' if ms else ""
        fit = f"object-fit: cover; object-position: {crop}" if crop else "object-fit: cover"
        self.add(f'<div class="meme" id="{mid}" style="left: {x}px; top: {y}px; width: {w}px; height: {h}px; opacity: 0">'
                 f'<video id="{mid}-v" class="clip" src="assets/memes/{src}" data-start="{a}" data-duration="{r(b - a)}"{extra} muted playsinline '
                 f'style="{fit}"></video></div>')
        self.tw(f'tl.fromTo("#{mid}", {{ opacity: 0, scale: 0.7, rotation: {rot * 3}, y: 60 }}, {{ opacity: 1, scale: 1, rotation: {rot}, y: 0, duration: 0.4, ease: "back.out(1.8)" }}, {a});')
        self.tw(f'tl.to("#{mid}", {{ opacity: 0, scale: 0.92, duration: 0.18, ease: "power3.in" }}, {r(b - 0.18)});')
        sfx("pop", t_in, 0.2)
        return mid

    def write(self):
        body = "\n        ".join(self.html)
        js = "\n    ".join(self.js)
        out = f"""<template>
  <style>{BASE_CSS}{"".join(self.css)}
  </style>
  <div id="root" data-composition-id="{self.sid}" data-width="1920" data-height="1080">
    <div class="cam" id="{self.sid}-cam"><div class="whip" id="{self.sid}-whip" data-layout-allow-overflow data-layout-allow-overlap>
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
        (ROOT / "compositions" / f"{self.sid}.html").write_text(out)


# ================================================================== anchors
t_scary = T("actually")          # "aren't actually scary"
t_so = T("so", 5)
t_its = T("it's", 8)
t_thing = T("thing")
t_last = T("last", 12)
t_15 = T("15th")
t_devlog = T("devlog")
t_rule = T("rule")
t_with = 23.3
t_clock = T("clock")
t_seven = T("seven")
t_every = T("every", 31)
t_but = T("but", 36)
t_question = T("question")
t_what = T("what", 43)
t_scary_q = T("scary?")
t_so2 = T("so", 45.5)
t_like = T("like", 48)
t_one_dino = T("one", 52.5)
t_just = T("just", 56.5)
t_first = 60.40
t_got = T("got")
t_every2 = T("everything")
t_sci = T("scientists")
t_shock1 = T("shop", 66) if any(w["w"].lower().startswith("shop") for w in W) else 69.2
t_wait1 = T("wait.", 70)
t_lot = T("lot", 72)
t_bigger = T("bigger")
t_stop = T("stop", 75)
t_waiting = T("waiting", 77)
t_rule2 = T("rule.", 78)
t_there = T("therefore")
t_wait2 = T("wait,", 82)
t_so3 = T("so", 84.4)
t_tried = T("i", 86.5)
t_so4 = T("so", 90.3)
t_final = T("final")
t_mon = T("monster", 93.8)
t_map = T("this", 96.8)
t_gen = T("generator")
t_cabin = T("cabin")
t_still = T("still")
t_light = T("but", 109.8)
t_watch = T("watching")
t_then = T("then", 114.8)
t_boss = T("boss")
t_home = T("homeless")
t_woman = T("woman")
t_child = T("child")
t_chefs = T("two", 124)
t_father = T("father")
t_son = T("son", 125.5)
t_as = T("as", 127)
t_because = T("because", 131)
t_actual_team = T("the", 134.3)
t_creative = T("creative")
t_builder = T("builder")
t_ui = T("ui")
t_social = T("social")
t_sofar = T("so", 145.8)
t_creature = T("creature", 146)
t_chars = T("characters", 148)
t_logo = T("logo")
t_discord = T("discord", 150)
t_layout = T("layout")
t_but2 = T("but", 152.8)
t_design = T("design", 154)
t_which = T("which", 155)
t_by = T("by", 159.9)
t_dec = T("december", 159)
t_consists = T("consists")
t_design2 = T("design", 166)
t_chars2 = T("characters", 167)
t_monster2 = T("monster", 169)
t_if = T("if", 169.6)
t_join = T("join", 173)
t_see = T("see", 178)
t_intro = T("introducing")
t_end = W[-1]["e"]

# ================================================================== S01 hook: kinetic type + stickers (KC: "do it the way you did the first")
t_its = T("it's", 8)
s = Scene("s01", 0, t_its - 0.05, bg="set", label=False, push=0.07)
s.css.append(f"""
    .kl {{ position: absolute; left: 60px; right: 60px; top: 450px; text-align: center; white-space: nowrap; font-weight: 800; font-size: 104px;
           letter-spacing: -0.025em; line-height: 1.1; transform-origin: 50% 100%; }}
    .kl .w {{ display: inline-block; margin: 0 0.12em; opacity: 0; position: relative; }}
    .kl .acc {{ color: {RED}; }}
    .kl .it {{ color: {RED}; font-style: italic; }}
    .kl .strike {{ position: absolute; left: -10px; right: -10px; top: 52%; height: 12px; background: {INK}; border-radius: 6px; transform-origin: 0 50%; }}
    .kl .circ svg {{ position: absolute; left: -22%; top: -24%; width: 144%; height: 150%; overflow: visible; }}
    .stk {{ position: absolute; opacity: 0; transform-origin: 50% 80%; }}
    .stk img, .stk video {{ width: 100%; height: 100%; object-fit: contain; }}
    #s01-loud {{ position: absolute; inset: -60px; opacity: 0; background: #000; }}
    #s01-loud video {{ position: absolute; left: 60px; top: 60px; width: 1920px; height: 1080px; object-fit: cover; }}
    #s01-wash {{ position: absolute; inset: 0; background: rgba(201,42,32,0.42); }}
    #s01-lw {{ position: absolute; left: 0; right: 0; top: 400px; text-align: center; font-weight: 900; font-size: 360px; color: #fff; letter-spacing: -0.03em; -webkit-text-stroke: 8px #141414; }}
    .bar {{ position: absolute; bottom: 200px; width: 46px; border-radius: 8px; transform-origin: 50% 100%; }}""")
CIRC = (f'<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path id="s01-cp" pathLength="100" '
        f'd="M22 58 C14 22 92 6 152 13 C200 20 204 72 150 88 C96 103 18 94 11 62 C7 41 40 22 74 17" fill="none" stroke="{RED}" '
        f'stroke-width="7" stroke-linecap="butt" vector-effect="non-scaling-stroke" stroke-dasharray="100 120" stroke-dashoffset="100"/></svg>')
LINES = [  # (word indices, {index: (css class, extra html)})
    ([0, 1, 2, 3], {1: ("acc", "")}),
    ([4, 5, 6], {6: ("it", '<span class="strike" id="s01-st"></span>')}),
    ([7, 8], {}),
    ([10, 11, 12, 13, 14], {14: ("acc circ", CIRC)}),
    ([15, 16, 17, 18, 19, 20], {19: ("it", ""), 20: ("it", "")}),
]
line_ids = []
for li, (idx, sty) in enumerate(LINES):
    lid = f"s01-l{li}"
    spans = []
    for k in idx:
        cls, extra = sty.get(k, ("", ""))
        spans.append(f'<span class="w {cls}" id="s01-w{k}">{W[k]["w"].strip(",.")}{extra}</span>')
    s.add(f'<div class="kl" id="{lid}">{"".join(spans)}</div>')
    t0 = W[idx[0]]["s"]
    if line_ids:   # previous line moves up and shrinks; the one before it fades
        s.tw(f'tl.fromTo("#{line_ids[-1]}", {{ y: 0, scale: 1, opacity: 1 }}, {{ y: -150, scale: 0.55, opacity: 0.35, duration: 0.3, ease: "power3.out", immediateRender: false }}, {s.L(t0 - 0.05)});')
        if len(line_ids) > 1:
            s.tw(f'tl.to("#{line_ids[-2]}", {{ opacity: 0, duration: 0.12 }}, {s.L(t0 - 0.05)});')
    for k in idx:
        s.tw(f'tl.fromTo("#s01-w{k}", {{ opacity: 0, y: 46, scale: 0.7 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "back.out(2.4)" }}, {s.L(W[k]["s"])});')
    line_ids.append(lid)
# strike through "scary", circle round "four"
s.tw(f'tl.fromTo("#s01-st", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.18, ease: "power3.out" }}, {s.L(W[6]["e"] + 0.05)});')
sfx("error", W[6]["e"] + 0.05, 0.2)
s.tw(f'tl.fromTo("#s01-cp", {{ strokeDashoffset: 100 }}, {{ strokeDashoffset: 0, duration: 0.35, ease: "power2.out" }}, {s.L(W[14]["s"] + 0.1)});')
sfx("whoosh-short", W[14]["s"] + 0.05, 0.16)


def sticker(sid, src, t_in, t_out, x, y, w, h, rot=-8, video=False, dur=None):
    a, b = s.L(t_in), s.L(t_out)
    if video:
        inner = f'<video id="{sid}-v" class="clip" src="assets/memes/{src}" data-start="{a}" data-duration="{r(min(b - a, dur or 9))}" muted playsinline></video>'
    else:
        inner = f'<img src="assets/memes/{src}" alt="">'
    s.add(f'<div class="stk" id="{sid}" style="left: {x}px; top: {y}px; width: {w}px; height: {h}px">{inner}</div>')
    s.tw(f'tl.fromTo("#{sid}", {{ opacity: 0, scale: 0.2, rotation: {rot * 3} }}, {{ opacity: 1, scale: 1, rotation: {rot}, duration: 0.3, ease: "back.out(2.6)" }}, {a});')
    s.tw(f'tl.to("#{sid}", {{ opacity: 0, scale: 0.6, duration: 0.14, ease: "power3.in" }}, {r(b - 0.14)});')
    sfx("pop", t_in, 0.22)


sticker("s01-seal", "st_seal.webm", W[5]["s"], W[5]["s"] + 1.15, 1520, 80, 300, 300, rot=-6, video=True, dur=1.2)

# real Roblox horror clips on screen from frame 1 (KLIPY, checked: no captions)
s.css.append(""".rbc {{ position: absolute; top: 690px; width: 400px; height: 225px; border-radius: 18px; overflow: hidden; background: #000; opacity: 0;
           box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 16px 34px rgba(0,0,0,0.18); }}
    .rbc video {{ width: 100%; height: 100%; object-fit: cover; }}""".replace("{{", "{").replace("}}", "}"))
t_row_out = W[7]["s"]
for k, (src, ms, rot) in enumerate([("rb_pressure.mp4", 0.0, -2), ("rb_ambush.mp4", 0.0, 1.5), ("rb_pillar.mp4", 0.0, -1.5), ("rb_slender.mp4", 0.0, 2)]):
    cid = f"s01-rb{k}"
    x = 105 + k * 440
    t_in = r(0.02 + k * 0.12)
    # play only the calm part of each clip (no spoiling the jumpscare), slowed so it lasts the whole line
    calm = {"rb_pressure.mp4": 1.7, "rb_ambush.mp4": 3.8, "rb_pillar.mp4": 3.5, "rb_slender.mp4": 1.8}[src]
    span = t_row_out - t_in
    rate = round(min(1.0, calm / span), 2)
    s.add(f'<div class="rbc" id="{cid}" style="left: {x}px"><video id="{cid}-v" class="clip" src="assets/memes/{src}" data-start="{t_in}" '
          f'data-duration="{r(min(span, calm / rate - 0.05))}" data-playback-rate="{rate}" muted playsinline></video></div>')
    s.tw(f'tl.fromTo("#{cid}", {{ opacity: 0, y: 120, rotation: {rot * 4} }}, {{ opacity: 1, y: 0, rotation: {rot}, duration: 0.35, ease: "back.out(1.8)" }}, {t_in});')
    s.tw(f'tl.to("#{cid}", {{ filter: "grayscale(1) brightness(0.55)", scale: 0.94, duration: 0.3 }}, {s.L(W[5]["s"])});')
    s.tw(f'tl.to("#{cid}", {{ opacity: 0, y: 80, duration: 0.2, ease: "power3.in" }}, {s.L(t_row_out - 0.2)});')
    sfx("pop", t_in + 0.02, 0.14)
s.chip("Roblox horror, today", W[1]["s"] + 0.2, W[5]["s"], x=105, y=615, dark=True)

# LOUD: a real Roblox jumpscare blasts full-screen, LOUD slams over it, meter, camera shake
bars = "".join(f'<div class="bar" id="s01-b{i}" style="left: {1560 + i * 32}px; height: {60 + i * 40}px; background: {"#3bd16f" if i < 5 else ("#f2c230" if i < 8 else "#fff")}"></div>' for i in range(10))
t_loud = W[9]["s"] - 0.04
la = s.L(t_loud)
t_jump = W[8]["s"] - 0.15                       # the jumpscare hits just before "loud"
ja = s.L(t_jump)
s.add(f'<div id="s01-loud"><video id="s01-js" class="clip" src="assets/memes/rb_pressure.mp4" data-start="{ja}" data-duration="{r(s.L(W[10]["s"] - 0.06) - ja)}" '
      f'data-media-start="2.05" muted playsinline></video><div id="s01-wash" style="opacity: 0"></div>{bars}<div id="s01-lw">LOUD</div></div>')
s.tw(f'tl.fromTo("#s01-js", {{ scale: 1.25 }}, {{ scale: 1.05, duration: 0.25, ease: "expo.out" }}, {ja});')
s.tw(f'tl.set("#s01-wash", {{ opacity: 1 }}, {la});')
s.tw(f'tl.set("#s01-loud", {{ opacity: 1 }}, {ja});')
s.tw(f'tl.fromTo(".bar", {{ scaleY: 0 }}, {{ scaleY: 1, duration: 0.22, stagger: 0.02, ease: "power4.out" }}, {la});')
s.tw(f'tl.fromTo("#s01-lw", {{ scale: 1.8, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.12, ease: "expo.out" }}, {la});')
sfx("impact-bass-2", t_jump, 0.35)
for k, (dx, dy) in enumerate([(-26, 12), (22, -14), (-18, -8), (20, 14), (-12, 6), (8, -8), (-4, 4), (0, 0)]):
    s.tw(f'tl.set("#s01-whip", {{ x: {dx}, y: {dy} }}, {r(la + 0.04 + k * 0.045)});')
s.tw(f'tl.set("#s01-loud", {{ opacity: 0 }}, {s.L(W[10]["s"] - 0.06)});')
s.tw(f'tl.set("#s01-l0, #s01-l1, #s01-l2", {{ opacity: 0 }}, {s.L(W[10]["s"] - 0.06)});')
sfx("glitch-1", t_loud, 0.4)
sfx("impact-bass-1", t_loud + 0.02, 0.35)

# KC's actual Studio session behind "my team of four is building one that actually is"
t_team = W[10]["s"] - 0.06
s.add(f'<video id="s01-studio" class="clip full" src="assets/footage/studio_full.mp4" data-start="{s.L(t_team)}" data-duration="{r(s.dur - s.L(t_team))}" '
      f'data-media-start="8" data-playback-rate="2" muted playsinline style="opacity: 0"></video>')
s.add('<div id="s01-dim" style="position: absolute; inset: 0; background: rgba(8,8,8,0.62); opacity: 0"></div>')
s.tw(f'tl.set("#s01-studio, #s01-dim", {{ opacity: 1 }}, {s.L(t_team)});')
s.tw(f'tl.fromTo("#s01-studio", {{ scale: 1.0 }}, {{ scale: 1.08, duration: {r(s.dur - s.L(t_team))}, ease: "none" }}, {s.L(t_team)});')
s.css.append("#s01-l3, #s01-l4 { color: #fff; z-index: 3; } #s01-ham { z-index: 4; }")
s.chip("our game in Roblox Studio", W[12]["s"], t_its - 0.2, x=90, y=950, dark=False)
# the hammer bonks on "building"
sticker("s01-ham", "st_hammer.png", W[16]["s"] - 0.5, t_its - 0.15, 1430, 170, 300, 300, rot=-35)
s.tw(f'tl.to("#s01-ham", {{ rotation: 25, duration: 0.12, ease: "power4.in" }}, {s.L(W[16]["s"])});')
s.tw(f'tl.to("#s01-ham", {{ rotation: -10, duration: 0.3, ease: "back.out(3)" }}, {s.L(W[16]["s"] + 0.12)});')
s.tw(f'tl.to("#s01-l4", {{ y: 10, duration: 0.06, yoyo: true, repeat: 1 }}, {s.L(W[16]["s"] + 0.12)});')
sfx("impact-bass-2", W[16]["s"] + 0.12, 0.3)

# ================================================================== S02 flashlight title -> "this thing" (binocular jump cut)
s = Scene("s02", t_its - 0.05, t_last - 0.1, bg="black", label=False)
s.css.append("""
    #s02-title { position: absolute; left: 510px; top: 90px; width: 900px; height: 900px; opacity: 0; }
    #s02-title img { position: absolute; inset: 0; width: 100%; height: 100%; }
    #s02-dark { position: absolute; inset: -2px; --x: 8%; --y: 70%;
                background: radial-gradient(circle at var(--x) var(--y), rgba(0,0,0,0) 0px, rgba(0,0,0,0) 150px, rgba(5,5,5,0.97) 430px); }""")
s.add('<div id="s02-title"><img src="assets/img/ls/title-logo.jpg" alt=""><div id="s02-dark"></div></div>')
a = s.L(t_its)
s.tw(f'tl.set("#s02-title", {{ opacity: 1 }}, {a});')
s.tw(f'tl.fromTo("#s02-dark", {{ "--x": "8%", "--y": "78%" }}, {{ "--x": "55%", "--y": "48%", duration: 1.6, ease: "power2.inOut" }}, {a});')
s.tw(f'tl.fromTo("#s02-title", {{ scale: 1 }}, {{ scale: 1.05, duration: {r(s.L(t_thing) - a)}, ease: "none" }}, {a});')
s.tw(f'tl.set("#s02-title", {{ opacity: 0 }}, {s.L(t_thing - 0.05)});')
t_its2 = T("its", 12)
s.full_img("ls/creature-binoc-1.jpg", t_thing - 0.05, t_its2, push=(1.0, 1.06))
s.full_img("ls/creature-binoc-2.jpg", t_its2, t_last - 0.1, push=(1.1, 1.18))
sfx("impact-bass-2", t_its + 0.4, 0.3)
sfx("impact-bass-1", t_thing, 0.3)
sfx("impact-bass-2", t_its2, 0.35)

# ================================================================== S03 the promise (set)
s = Scene("s03", t_last - 0.1, 23.25, whip=True)
s.css.append(f"""
    #s03-q {{ left: 560px; top: 300px; width: 800px; }}
    #s03-q .k {{ font-size: 30px; font-weight: 700; letter-spacing: 0.12em; color: {GREY}; }}
    #s03-q .v {{ font-size: 76px; font-weight: 800; margin-top: 8px; letter-spacing: -0.02em; }}
    #s03-q .v em {{ color: {RED}; font-style: italic; }}
    #s03-st {{ left: 1150px; top: 520px; font-size: 64px; }}
    #s03-dl {{ top: 330px; font-size: 230px; }}
    #s03-rule {{ left: 380px; top: 420px; width: 1160px; text-align: center; }}
    #s03-rule .k {{ font-size: 34px; font-weight: 700; letter-spacing: 0.14em; color: {RED}; }}
    #s03-rule .v {{ font-size: 92px; font-weight: 800; margin-top: 10px; filter: blur(18px); }}""")
s.add('<div class="card" id="s03-q" style="opacity: 0"><div class="k">LAST VIDEO\'S PROMISE</div><div class="v">Real progress by <em>Dec 15</em></div></div>')
s.add('<div class="stamp" id="s03-st" style="opacity: 0">KEPT ✓</div>')
s.add('<div class="big" id="s03-dl" style="opacity: 0">DEVLOG <em>1</em></div>')
s.add('<div class="card" id="s03-rule" style="opacity: 0"><div class="k">THE ONE RULE</div><div class="v" id="s03-rv">Waiting is the horror</div></div>')
s.show("s03-q", t_last, t_devlog - 0.1, frm='{ opacity: 0, y: 60, rotation: -3 }', to='{ opacity: 1, y: 0, rotation: -1.5 }', dur=0.5, ease="back.out(1.6)")
st = s.L(t_15)
s.tw(f'tl.fromTo("#s03-st", {{ opacity: 0, scale: 2.2, rotation: -18 }}, {{ opacity: 1, scale: 1, rotation: -12, duration: 0.18, ease: "expo.in" }}, {st});')
s.tw(f'tl.to("#s03-st", {{ opacity: 0, duration: 0.2 }}, {r(s.L(t_devlog) - 0.25)});')
sfx("impact-bass-2", t_15 + 0.18, 0.3)
s.show("s03-dl", t_devlog, t_rule - 0.9, frm='{ opacity: 0, scale: 1.3, filter: "blur(16px)" }', to='{ opacity: 1, scale: 1, filter: "blur(0px)" }', dur=0.4)
s.show("s03-rule", t_rule - 0.6, 23.25, frm='{ opacity: 0, y: 60 }', to='{ opacity: 1, y: 0 }', dur=0.5, ease="back.out(1.4)")
s.tw(f'tl.fromTo("#s03-rv", {{ filter: "blur(18px)" }}, {{ filter: "blur(14px)", duration: 1.5, ease: "none" }}, {s.L(t_rule)});')
sfx("pop", t_rule - 0.6, 0.18)

# ================================================================== S04 the game: map art -> seven nights -> footage
s = Scene("s04", 23.25, t_but - 0.1, whip=True)
fid = s.frame(23.35, t_seven - 0.1, img="ls/map-art.jpg", caption="Pinewood Camp, <em>est. 1963</em>", push=(1.0, 2.1),
              origin="78% 64%", xy=(-120, -40))
s.css.append(f"""
    #s04-clock {{ left: 1180px; top: 560px; font-size: 40px; padding: 12px 24px; border-width: 6px; }}
    .night {{ position: absolute; top: 330px; width: 200px; height: 280px; background: {CARD}; border-radius: 22px; text-align: center;
              box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 14px 30px rgba(0,0,0,0.12); }}
    .night .k {{ margin-top: 54px; font-size: 30px; font-weight: 700; letter-spacing: 0.14em; color: {GREY}; }}
    .night .v {{ font-size: 120px; font-weight: 800; line-height: 1.1; }}
    .night.last .v {{ color: {RED}; font-style: italic; }}
    #s04-7t {{ top: 700px; font-size: 64px; }}""")
s.add('<div class="stamp" id="s04-clock" style="opacity: 0">CLOCK IN HERE</div>')
s.tw(f'tl.fromTo("#s04-clock", {{ opacity: 0, scale: 1.8 }}, {{ opacity: 1, scale: 1, duration: 0.18, ease: "expo.in" }}, {s.L(t_clock)});')
s.tw(f'tl.to("#s04-clock", {{ opacity: 0, duration: 0.2 }}, {r(s.L(t_seven) - 0.3)});')
sfx("click", t_clock + 0.15, 0.3)
for i in range(7):
    s.add(f'<div class="night{" last" if i == 6 else ""}" id="s04-n{i}" style="left: {155 + i * 230}px; opacity: 0"><div class="k">NIGHT</div><div class="v">{i + 1}</div></div>')
    s.show(f"s04-n{i}", t_seven + i * 0.09, t_every + 1.1, frm='{ opacity: 0, y: -80, rotation: -6 }', to='{ opacity: 1, y: 0, rotation: 0 }', dur=0.35, ease="back.out(2)")
s.add('<div class="big" id="s04-7t" style="opacity: 0">seven <em>nights</em></div>')
s.show("s04-7t", t_seven + 0.5, t_every + 1.1)
sfx("pop", t_seven, 0.2)
s.full_video("map_view.mp4", t_every + 1.1, t_but - 0.1, ms=40.0, push=(1.0, 1.05))   # cabins under the moon

# ================================================================== S05 the question
s = Scene("s05", t_but - 0.1, t_so2 - 0.1, whip=False)
s.full_video("map_view.mp4", t_but - 0.1, t_question - 1.0, ms=26.0, push=(1.04, 1.1))   # the off-limits cabin
q1, q2 = "What actually makes a game ", "scary?"
spans = "".join(f'<span class="ch" id="s05-c{i}">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate(q1))
spans += "".join(f'<span class="ch it" id="s05-c{len(q1) + i}">{c}</span>' for i, c in enumerate(q2))
s.css.append(f"""
    #s05-q {{ position: absolute; left: 0; right: 0; top: 440px; text-align: center; font-weight: 800; font-size: 80px; letter-spacing: -0.02em; opacity: 0; }}
    #s05-q .ch {{ opacity: 0; }}
    #s05-q .it {{ color: {RED}; font-style: italic; }}
    #s05-cur {{ display: inline-block; width: 8px; height: 78px; background: {RED}; margin-left: 10px; vertical-align: -8px; }}
    #s05-pre {{ position: absolute; left: 0; right: 0; top: 350px; text-align: center; font-size: 40px; font-weight: 600; color: {GREY}; opacity: 0;
               letter-spacing: 0.12em; }}""")
s.add('<div id="s05-pre">ONE QUESTION</div>')
s.add(f'<div id="s05-q">{spans}<span id="s05-cur"></span></div>')
s.show("s05-pre", t_question - 0.9, t_so2 - 0.1)
a = s.L(t_what)
s.tw(f'tl.set("#s05-q", {{ opacity: 1 }}, {r(a - 0.3)});')
n = len(q1) + len(q2)
step = r(min(0.055, (s.L(t_scary_q) + 0.3 - a) / n))
for i in range(n):
    s.tw(f'tl.set("#s05-c{i}", {{ opacity: 1 }}, {r(a + i * step)});')
for k in range(8):
    s.tw(f'tl.set("#s05-cur", {{ opacity: {0 if k % 2 == 0 else 1} }}, {r(a + n * step + 0.25 + k * 0.25)});')
for i in range(0, n, 3):
    sfx("click", T("what", 43) + i * step, 0.08)

# ================================================================== S06 Saurus (full-bleed, KC's run)
s = Scene("s06", t_so2 - 0.1, t_first, bg="black", label=False)
s.full_video("saurus_full.mp4", t_so2 - 0.1, t_like, ms=0.2, push=(1.0, 1.05))
s.full_video("saurus_full.mp4", t_like, t_one_dino, ms=16.6, rate=0.8, push=(1.02, 1.08))
s.full_video("saurus_full.mp4", t_one_dino, t_just, ms=79.0, push=(1.0, 1.06))
s.full_video("saurus_full.mp4", t_just, t_first, ms=95.5, push=(1.04, 1.12))
s.chip("Saurus · <span style='font-weight:400'>Pegasi Games (Roblox)</span>", t_like + 0.2, t_one_dino, x=90, y=940)
s.chip("6 fuses · 1 dinosaur", t_like + 1.6, t_one_dino, x=90, y=860, dark=False)

# ================================================================== S07 it got me
s = Scene("s07", t_first, t_sci - 0.1, bg="black", label=False)
s.full_video("saurus_full.mp4", t_first, t_sci - 0.1, ms=108.0, rate=1.6, push=(1.0, 1.0))
s.chip("my run: 1 of 6 fuses", t_got + 1.2, t_sci - 0.2, x=90, y=940)
sfx("impact-bass-1", t_got + 0.05, 0.35)

# ================================================================== S08 the dread study + the rule
s = Scene("s08", t_sci - 0.1, t_there - 0.1, whip=True)
s.css.append(f"""
    #s08-paper {{ left: 520px; top: 250px; width: 880px; }}
    #s08-paper .k {{ font-size: 28px; font-weight: 700; letter-spacing: 0.14em; color: {RED}; }}
    #s08-paper .v {{ font-size: 56px; font-weight: 700; margin-top: 12px; line-height: 1.15; }}
    #s08-paper .m {{ font-size: 30px; color: {GREY}; margin-top: 18px; font-style: italic; }}
    .opt {{ position: absolute; top: 300px; width: 560px; height: 440px; text-align: center; padding-top: 60px; }}
    .opt .k {{ font-size: 36px; font-weight: 800; letter-spacing: 0.12em; }}
    .opt .z {{ font-size: 130px; margin-top: 20px; color: {RED}; letter-spacing: -0.05em; }}
    .opt .m {{ font-size: 36px; margin-top: 16px; color: {GREY}; }}
    #s08-timer {{ font-size: 54px; font-weight: 800; margin-top: 4px; }}
    #s08-cur {{ position: absolute; left: 1300px; top: 900px; width: 56px; height: 72px; }}
    #s08-ring {{ position: absolute; left: 380px; top: 280px; width: 600px; height: 480px; border: 8px solid {RED}; border-radius: 34px; opacity: 0; }}
    #s08-cite {{ top: 905px; }}
    #s08-rule {{ position: absolute; inset: 0; background: #050505; opacity: 0; }}
    #s08-rw {{ position: absolute; left: 0; right: 0; top: 380px; text-align: center; font-weight: 900; font-size: 150px; color: #fff; letter-spacing: -0.02em; }}
    #s08-rw em {{ color: {RED}; font-style: italic; }}
    #s08-rs {{ position: absolute; left: 0; right: 0; top: 590px; text-align: center; font-size: 46px; font-weight: 600; color: #bdbdbd; letter-spacing: 0.2em; opacity: 0; }}""")
s.add('<div class="card" id="s08-paper" style="opacity: 0"><div class="k">SCIENCE · 2006</div><div class="v">Neurobiological substrates of dread</div><div class="m">Berns et al.</div></div>')
s.add('<div class="card opt" id="s08-now" style="left: 400px; opacity: 0"><div class="k">TAKE IT NOW</div><div class="z">⚡⚡⚡</div><div class="m">bigger shock</div></div>')
s.add('<div class="card opt" id="s08-later" style="left: 960px; opacity: 0"><div class="k">WAIT FOR IT</div><div class="z" style="opacity:0.55">⚡</div><div class="m">smaller shock</div><div id="s08-timer">0:10</div></div>')
s.add('<div id="s08-ring"></div>')
s.add('<svg id="s08-cur" viewBox="0 0 28 36" aria-hidden="true"><path d="M2 2 L2 30 L9 23 L14 34 L19 32 L14 21 L24 21 Z" fill="#141414" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>')
s.add(f'<div class="cap" id="s08-cite" style="opacity: 0">Berns et al., <em>Science</em> (2006)</div>')
s.add('<div id="s08-rule"><div id="s08-rw"><em>WAITING</em> IS THE HORROR.</div><div id="s08-rs">THAT\'S THE RULE.</div></div>')
s.show("s08-paper", t_sci, t_shock1 + 0.3, frm='{ opacity: 0, y: 60, rotation: 2 }', to='{ opacity: 1, y: 0, rotation: 0 }', dur=0.5, ease="back.out(1.4)")
t_now = t_wait1 - 1.0
s.show("s08-now", t_now, t_waiting - 0.15, frm='{ opacity: 0, y: 60 }', to='{ opacity: 1, y: 0 }', dur=0.4, ease="back.out(1.6)")
s.show("s08-later", t_wait1 - 0.15, t_waiting - 0.15, frm='{ opacity: 0, y: 60 }', to='{ opacity: 1, y: 0 }', dur=0.4, ease="back.out(1.6)")
s.show("s08-cite", t_now + 0.3, t_waiting - 0.15)
for k in range(8):
    s.tw(f'tl.set("#s08-timer", {{ innerText: "0:{10 - k:02d}" }}, {r(s.L(t_wait1) + k * 0.55)});')
s.tw(f'tl.fromTo("#s08-cur", {{ x: 0, y: 0, opacity: 0 }}, {{ x: -620, y: -360, opacity: 1, duration: 0.7, ease: "power3.inOut" }}, {s.L(t_lot - 0.2)});')
s.tw(f'tl.to("#s08-cur", {{ scale: 0.85, duration: 0.07, yoyo: true, repeat: 1 }}, {s.L(t_bigger)});')
s.tw(f'tl.fromTo("#s08-ring", {{ opacity: 0, scale: 1.15 }}, {{ opacity: 1, scale: 1, duration: 0.2, ease: "expo.out" }}, {s.L(t_bigger + 0.05)});')
s.tw(f'tl.to("#s08-now", {{ scale: 1.05, duration: 0.2, ease: "power2.out" }}, {s.L(t_bigger + 0.05)});')
s.tw(f'tl.to("#s08-later", {{ opacity: 0.3, filter: "grayscale(1)", duration: 0.3 }}, {s.L(t_stop)});')
s.tw(f'tl.to("#s08-ring, #s08-cur", {{ opacity: 0, duration: 0.15 }}, {r(s.L(t_waiting) - 0.15)});')
sfx("click", t_bigger + 0.05, 0.3)
a = s.L(t_waiting - 0.05)
s.tw(f'tl.set("#s08-rule", {{ opacity: 1 }}, {a});')
s.tw(f'tl.fromTo("#s08-rw", {{ scale: 1.5, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.16, ease: "expo.in" }}, {a});')
s.tw(f'tl.fromTo("#s08-rw", {{ scale: 1 }}, {{ scale: 1.04, duration: {r(s.dur - a - 0.2)}, ease: "none", immediateRender: false }}, {r(a + 0.16)});')
s.tw(f'tl.fromTo("#s08-rs", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.3 }}, {s.L(t_rule2 - 0.5)});')
sfx("impact-bass-2", t_waiting + 0.12, 0.4)

# ================================================================== S09 the Watcher's eyes (drawn)
s = Scene("s09", t_there - 0.1, t_so3 - 0.1, bg="black", label=False)
trunks = [(140, 120, 0.9), (420, 70, 0.7), (650, 150, 1.0), (1180, 110, 0.8), (1460, 160, 1.0), (1760, 90, 0.75)]
s.css.append("""
    .trunk { position: absolute; top: -40px; height: 1160px; border-radius: 30px;
             background: linear-gradient(90deg, #0b0c0b 0%, #1b1d1a 45%, #0b0c0b 100%); }
    #s09-fog { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 70%, rgba(110,120,115,0.22) 0%, rgba(0,0,0,0) 60%); }
    #s09-eyes { position: absolute; left: 900px; top: 470px; width: 120px; height: 30px; transform-origin: 50% 50%; }
    .eye { position: absolute; top: 0; width: 34px; height: 22px; border-radius: 50%; background: #e9efe9;
           box-shadow: 0 0 18px 6px rgba(220,240,225,0.45); transform-origin: 50% 50%; }""")
s.add('<div id="s09-fog"></div>')
s.add('<div id="s09-eyes"><div class="eye" id="s09-e1" style="left: 0"></div><div class="eye" id="s09-e2" style="left: 78px"></div></div>')
for i, (x, w, depth) in enumerate(trunks):
    s.add(f'<div class="trunk" id="s09-t{i}" style="left: {x}px; width: {w}px; opacity: {depth}"></div>')
    s.tw(f'tl.fromTo("#s09-t{i}", {{ x: 0 }}, {{ x: {int(-60 * depth)}, duration: {s.dur}, ease: "none" }}, 0);')
s.tw(f'tl.fromTo("#s09-eyes", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.8, ease: "power2.in" }}, 0.3);')
for tb in [s.L(t_there + 1.3), s.L(t_wait2 + 0.1)]:
    s.tw(f'tl.to("#s09-e1, #s09-e2", {{ scaleY: 0.08, duration: 0.07, yoyo: true, repeat: 1 }}, {tb});')
s.tw(f'tl.set("#s09-eyes", {{ scale: 2.6, x: -40, y: 30 }}, {s.L(t_wait2 + 0.4)});')
s.tw(f'tl.fromTo("#s09-eyes", {{ scale: 2.6 }}, {{ scale: 3.0, duration: {r(s.dur - s.L(t_wait2 + 0.4))}, ease: "none", immediateRender: false }}, {s.L(t_wait2 + 0.4)});')
sfx("impact-bass-1", t_wait2 + 0.4, 0.3)

# ================================================================== S10 references -> my sketch -> AI -> THE WATCHER
s = Scene("s10", t_so3 - 0.1, t_mon - 0.1, whip=True)
f1 = s.frame(t_so3, t_tried - 0.05, img="ls/creature-refs-moodboard.jpg", contain=True, bgc="#f4f3ef",
             caption="references <em>(not our art)</em>", push=(1.0, 1.1))
f2 = s.frame(t_tried, t_so4 - 0.05, img="ls/creature-sketch-kc.jpg", contain=True, bgc="#ffffff",
             caption="my sketch", push=(1.0, 1.06), draw=False)
t_great = T("great", 88)
s.meme("spongebob_draw.mp4", t_great - 0.9, t_so4 - 0.05, x=1180, y=420, w=620, h=438, rot=4, ms=2.3)
f3 = s.frame(t_so4, t_mon - 0.1, img="ls/creature-turnaround.jpg", bgc="#000", caption="AI render from <em>my sketch</em>",
             push=(1.0, 1.12), origin="45% 40%", draw=False)
s.css.append(f"#s10-name {{ position: absolute; left: 0; right: 0; top: 890px; text-align: center; font-weight: 900; font-size: 74px; letter-spacing: 0.08em; color: {RED}; opacity: 0; }}")
s.add('<div id="s10-name">THE WATCHER</div>')
s.tw(f'tl.to("#{f3}-c", {{ opacity: 0, duration: 0.15 }}, {s.L(t_final + 0.5)});')
s.tw(f'tl.fromTo("#s10-name", {{ opacity: 0, scale: 1.4, filter: "blur(12px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }}, {s.L(t_final + 0.6)});')
s.tw(f'tl.to("#s10-name", {{ opacity: 0, duration: 0.2 }}, {r(s.dur - 0.2)});')
sfx("whoosh-short", t_so4, 0.25)
sfx("impact-bass-2", t_final + 0.6, 0.3)

# ================================================================== S11 this was the plan
s = Scene("s11", t_mon - 0.1, t_map - 0.05, whip=True)
s.frame(t_mon, t_map - 0.05, img="ls/map-art.jpg", caption="the <em>plan</em>", push=(1.0, 1.1))

# ================================================================== S12 this is the map right now (full-bleed Studio)
s = Scene("s12", t_map - 0.05, t_still - 0.1, bg="black", label=False)
s.full_video("map_view.mp4", t_map - 0.05, t_gen - 0.2, ms=0.0, push=(1.0, 1.05))
s.full_video("map_view.mp4", t_gen - 0.2, t_cabin - 0.3, ms=12.0, push=(1.02, 1.06))
s.full_video("map_view.mp4", t_cabin - 0.3, t_still - 0.1, ms=27.4, rate=0.85, push=(1.04, 1.12))
s.chip("the map <span style='font-weight:400'>right now</span>", t_map + 0.3, t_gen - 0.3, x=90, y=940)
s.chip("off-limits", t_cabin + 0.2, t_still - 0.2, x=90, y=940)
sfx("impact-bass-1", t_map, 0.25)

# ================================================================== S13 blockout in Studio
s = Scene("s13", t_still - 0.1, t_light - 0.1, whip=True)
s.frame(t_still, t_light - 0.1, video="studio_full.mp4", ms=6.0, caption="blockout · <em>week 1</em>", push=(1.0, 1.15), origin="50% 50%")

# ================================================================== S14 at night it feels like something is watching
s = Scene("s14", t_light - 0.1, t_then - 0.1, bg="black", label=False)
s.full_video("map_view.mp4", t_light - 0.1, t_then - 0.1, ms=41.0, rate=0.75, push=(1.0, 1.1))
s.css.append("#s14-eyes { position: absolute; left: 1560px; top: 520px; width: 30px; height: 8px; opacity: 0; }"
             "#s14-eyes i { position: absolute; top: 0; width: 9px; height: 6px; border-radius: 50%; background: #e9efe9; box-shadow: 0 0 8px 3px rgba(220,240,225,0.5); }")
s.add('<div id="s14-eyes"><i style="left:0"></i><i style="left:19px"></i></div>')
s.tw(f'tl.fromTo("#s14-eyes", {{ opacity: 0 }}, {{ opacity: 0.85, duration: 0.6 }}, {s.L(t_watch - 0.5)});')
s.tw(f'tl.set("#s14-eyes", {{ opacity: 0 }}, {r(s.dur - 0.35)});')

# ================================================================== S15 the characters
s = Scene("s15", t_then - 0.1, t_as - 0.1, whip=True)
cast = [("boss", "the boss", t_boss), ("homeless", "the homeless man", t_home), ("hartman", "a woman", t_woman),
        ("emily", "her daughter", t_child), ("liwei", "chef", t_chefs), ("zhang", "chef", t_chefs + 0.35),
        ("davis", "a father", t_father), ("junior", "his son", t_son)]
s.css.append(f"""
    #s15-pop {{ position: absolute; left: 0; right: 0; top: 160px; text-align: center; font-size: 40px; font-weight: 700; letter-spacing: 0.14em; color: {GREY}; opacity: 0; }}
    #s15-pop b {{ color: {RED}; font-size: 60px; }}
    .face {{ position: absolute; top: 330px; width: 196px; height: 250px; border-radius: 18px; background: #111; overflow: hidden;
             box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 16px 34px rgba(0,0,0,0.18); }}
    .face img {{ width: 100%; height: 100%; object-fit: cover; }}
    .tag {{ position: absolute; top: 605px; width: 196px; text-align: center; font-size: 28px; font-weight: 600; }}""")
s.add('<div id="s15-pop">PINEWOOD CAMP · POPULATION <b id="s15-n">0</b></div>')
s.show("s15-pop", t_then, t_as - 0.2)
for i, (img, name, t) in enumerate(cast):
    x = 122 + i * 212
    rot = [-3, 2, -1.5, 2.5, -2, 1.5, -2.5, 2][i]
    s.add(f'<div class="face" id="s15-f{i}" style="left: {x}px; opacity: 0"><img src="assets/img/faces/{img}.jpg" alt=""></div>')
    s.add(f'<div class="tag" id="s15-t{i}" style="left: {x}px; opacity: 0">{name}</div>')
    s.tw(f'tl.fromTo("#s15-f{i}", {{ opacity: 0, y: -120, rotation: {rot * 4} }}, {{ opacity: 1, y: 0, rotation: {rot}, duration: 0.4, ease: "back.out(1.8)" }}, {s.L(t)});')
    s.show(f"s15-t{i}", t + 0.15, None, dur=0.25)
    s.tw(f'tl.set("#s15-n", {{ innerText: "{i + 1}" }}, {s.L(t + 0.1)});')
    sfx("pop", t, 0.16)
s.tw(f'tl.to(".face, .tag", {{ opacity: 0, duration: 0.2 }}, {r(s.dur - 0.2)});')

# ================================================================== S16 the faces: Fears to Fathom -> real face on a Roblox head
s = Scene("s16", t_as - 0.1, t_actual_team - 0.1, bg="black", label=False)
s.full_video("woodbury.mp4", t_as - 0.1, t_as + 2.7, ms=56.0, push=(1.0, 1.06))
s.chip("Fears to Fathom · <span style='font-weight:400'>Rayll (official trailer)</span>", t_as + 0.1, t_as + 2.6, x=90, y=940)
s.css.append(f"""
    #s16-set {{ position: absolute; inset: 0; background: {PAPER}; opacity: 0; }}
    .tx {{ position: absolute; top: 230px; width: 520px; height: 600px; border-radius: 24px; overflow: hidden; background: #0c0c0c;
           box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 18px 40px rgba(0,0,0,0.16); }}
    .tx img {{ width: 100%; height: 100%; object-fit: cover; }}
    #s16-arrow {{ position: absolute; left: 905px; top: 470px; font-size: 110px; font-weight: 800; color: {RED}; }}
    #s16-cap {{ top: 880px; }}""")
s.add('<div id="s16-set"></div>')
s.add('<div class="tx" id="s16-a" style="left: 330px; opacity: 0"><img src="assets/img/ls/boss-face-texture.jpg" alt=""></div>')
s.add('<div id="s16-arrow" style="opacity: 0">→</div>')
s.add('<div class="tx" id="s16-b" style="left: 1070px; opacity: 0; background: #1a1a1a"><img src="assets/img/faces/boss-roblox.jpg" style="object-fit: contain" alt=""></div>')
s.add('<div class="cap" id="s16-cap" style="opacity: 0">a real face → <em>a Roblox head</em></div>')
a = s.L(t_as + 2.7)
s.tw(f'tl.set("#s16-set", {{ opacity: 1 }}, {a});')
s.show("s16-a", t_as + 2.75, None, frm='{ opacity: 0, x: -60 }', to='{ opacity: 1, x: 0 }')
s.show("s16-arrow", t_as + 3.3, None)
s.show("s16-b", t_as + 3.6, None, frm='{ opacity: 0, x: 60 }', to='{ opacity: 1, x: 0 }')
s.show("s16-cap", t_as + 3.9, None)
s.tw(f'tl.fromTo("#s16-a img", {{ scale: 1 }}, {{ scale: 1.15, duration: {r(s.dur - a)}, ease: "none" }}, {a});')
s.tw(f'tl.to("#s16-a, #s16-b, #s16-arrow, #s16-cap", {{ opacity: 0, duration: 0.2 }}, {r(s.dur - 0.2)});')
sfx("whoosh-short", t_as + 2.7, 0.22)

# ================================================================== S17 the team (real photo of KC's screen, then roles)
s = Scene("s17", t_actual_team - 0.1, t_sofar - 0.1, bg="black", label=False)
s.full_img("ls/obsidian-graph.jpg", t_actual_team - 0.1, t_creative - 0.3, push=(1.05, 1.14), x=(0, -40), origin="45% 45%")
s.css.append(f"""
    #s17-set {{ position: absolute; inset: 0; background: {PAPER}; opacity: 0; }}
    .role {{ position: absolute; top: 330px; width: 390px; height: 420px; text-align: center; padding: 40px 26px; }}
    .role .ic {{ width: 170px; height: 170px; margin: 0 auto; border-radius: 50%; background: #e2e0da; overflow: hidden;
                 display: flex; align-items: center; justify-content: center; font-size: 76px; }}
    .role .ic img {{ width: 100%; height: 100%; object-fit: cover; }}
    .role .k {{ margin-top: 34px; font-size: 32px; font-weight: 800; letter-spacing: 0.06em; }}
    .role .m {{ margin-top: 10px; font-size: 28px; color: {GREY}; }}
    #s17-four {{ top: 170px; font-size: 64px; }}""")
s.add('<div id="s17-set"></div>')
s.add('<div class="big" id="s17-four" style="opacity: 0">a team of <em>four</em></div>')
roles = [("kc", "CREATIVE DIRECTOR", "KC", t_creative), ("🧱", "BUILDER + SCRIPTER", "", t_builder),
         ("🎛️", "UI / UX", "", t_ui), ("📣", "SOCIAL + RESEARCH", "", t_social)]
for i, (ic, k, m, t) in enumerate(roles):
    icon = '<img src="assets/img/kc.jpg" alt="">' if ic == "kc" else ic
    s.add(f'<div class="card role" id="s17-r{i}" style="left: {95 + i * 440}px; opacity: 0"><div class="ic">{icon}</div><div class="k">{k}</div><div class="m">{m}</div></div>')
    s.tw(f'tl.fromTo("#s17-r{i}", {{ opacity: 0, y: 80, rotation: {(-1) ** i * 4} }}, {{ opacity: 1, y: 0, rotation: {(-1) ** i * 1.2}, duration: 0.45, ease: "back.out(1.6)" }}, {s.L(t)});')
    sfx("pop", t, 0.16)
s.tw(f'tl.set("#s17-set", {{ opacity: 1 }}, {s.L(t_creative - 0.3)});')
s.show("s17-four", t_creative - 0.25, None)
s.tw(f'tl.to(".role, #s17-four", {{ opacity: 0, duration: 0.2 }}, {r(s.dur - 0.2)});')

# ================================================================== S18 scorecard
s = Scene("s18", t_sofar - 0.1, t_by - 0.1, whip=True)
items = [("the creature", t_creature, True), ("the characters", t_chars, True), ("the logo", t_logo, True),
         ("the Discord", t_discord, True), ("the camp layout", t_layout, True), ("the actual game design", t_design, False)]
s.css.append(f"""
    #s18-card {{ left: 520px; top: 150px; width: 880px; height: 780px; }}
    #s18-card .h {{ font-size: 34px; font-weight: 800; letter-spacing: 0.12em; color: {GREY}; }}
    .row {{ position: absolute; left: 50px; font-size: 52px; font-weight: 600; }}
    .row .bx {{ display: inline-block; width: 62px; height: 62px; border: 5px solid {INK}; border-radius: 12px; margin-right: 30px;
               vertical-align: -12px; text-align: center; line-height: 52px; font-size: 50px; font-weight: 900; }}
    .row.no {{ color: {RED}; }}
    .row.no .bx {{ border-color: {RED}; }}""")
rows = "".join(f'<div class="row{"" if ok else " no"}" id="s18-i{i}" style="top: {130 + i * 100}px; opacity: 0"><span class="bx" id="s18-x{i}">'
               f'<span id="s18-m{i}" style="opacity:0">{"✓" if ok else "✗"}</span></span>{txt}</div>' for i, (txt, t, ok) in enumerate(items))
s.add(f'<div class="card" id="s18-card" style="opacity: 0"><div class="h">WEEK 1 · SCORECARD</div>{rows}</div>')
s.show("s18-card", t_sofar, None, frm='{ opacity: 0, y: 60 }', to='{ opacity: 1, y: 0 }', dur=0.45, ease="back.out(1.4)")
for i, (txt, t, ok) in enumerate(items):
    s.show(f"s18-i{i}", min(t - 0.25, t_sofar + 0.4 + i * 0.12) if ok else t_but2, None, frm='{ opacity: 0, x: -30 }', to='{ opacity: 1, x: 0 }', dur=0.25)
    s.tw(f'tl.fromTo("#s18-m{i}", {{ opacity: 0, scale: 2 }}, {{ opacity: 1, scale: 1, duration: 0.15, ease: "expo.in" }}, {s.L(t + 0.1)});')
    sfx("click" if ok else "error", t + 0.12, 0.22)
t_sol = T("solution")
s.meme("scooby_scared.mp4", t_which - 0.1, t_sol - 0.6, x=1415, y=420, w=470, h=370, rot=3, ms=0.5, crop="50% 50%")
s.tw(f'tl.to("#s18-card", {{ opacity: 0, duration: 0.2 }}, {s.L(t_sol - 0.8)});')
s.full_video("map_timelapse.mp4", t_sol - 0.6, t_by - 0.1, ms=4.0, push=(1.0, 1.06))

# ================================================================== S19 the new deadline
s = Scene("s19", t_by - 0.1, t_if - 0.1, whip=True)
s.css.append(f"""
    #s19-q {{ left: 470px; top: 250px; width: 980px; text-align: center; }}
    #s19-q .k {{ font-size: 32px; font-weight: 700; letter-spacing: 0.14em; color: {GREY}; }}
    #s19-q .v {{ font-size: 96px; font-weight: 800; margin-top: 8px; letter-spacing: -0.02em; }}
    #s19-q .v em {{ color: {RED}; font-style: italic; }}""")
s.add('<div class="card" id="s19-q" style="opacity: 0"><div class="k">NEXT DEADLINE</div><div class="v">Devlog 2 · <em>Dec 18</em></div></div>')
s.tw(f'tl.fromTo("#s19-q", {{ opacity: 0, scale: 1.5, rotation: -4 }}, {{ opacity: 1, scale: 1, rotation: -1.5, duration: 0.2, ease: "expo.in" }}, {s.L(t_dec)});')
sfx("impact-bass-2", t_dec + 0.2, 0.32)
for i, (txt, t) in enumerate([("game design", t_design2), ("characters in motion", t_chars2), ("the monster", t_monster2)]):
    cid = s.uid("ch")
    s.add(f'<div class="chip" id="{cid}" style="left: {[330, 760, 1300][i]}px; top: 640px; opacity: 0">{txt}</div>')
    s.show(cid, t, None, frm='{ opacity: 0, y: 40, scale: 0.8 }', to='{ opacity: 1, y: 0, scale: 1 }', dur=0.3, ease="back.out(2)")
    sfx("pop", t, 0.16)

# ================================================================== S20 Discord
s = Scene("s20", t_if - 0.1, t_end + 0.25, whip=True)
fid = s.frame(t_if, t_end + 0.25, video="discord.mp4", ms=0.0, caption="join the Discord · <em>link in the description</em>",
              push=(1.0, 1.08), origin="30% 40%", vmax=13.0)
segs = [(15.0, 17.0), (19.0, 22.0)]   # after 0-13 s: #welcome, then #faq
t_seg = t_if + 13.0
for m0, m1 in segs:
    d = min(m1 - m0, t_end + 0.25 - t_seg)
    if d <= 0.2:
        break
    vid = s.uid("dv")
    s.html.insert(next(i for i, h in enumerate(s.html) if f'id="{fid}"' in h) + 0, "")
    s.html = [h.replace('</div>', f'<video id="{vid}" class="clip" src="assets/footage/discord.mp4" data-start="{s.L(t_seg)}" data-duration="{r(d)}" data-media-start="{m0}" muted playsinline></video></div>', 1)
              if f'class="fbox" id="{fid}"' in h else h for h in s.html]
    t_seg += d

s.chip("playtesting · <span style='color:#C92A20'>soon</span>", t_intro, t_end + 0.2, x=1370, y=95, dark=False)
sfx("notification", t_join + 0.1, 0.22)

# ================================================================== S21 end card
s = Scene("s21", t_end + 0.25, END, bg="black", label=False)
s.css.append(f"""
    #s21-title {{ position: absolute; left: 610px; top: 40px; width: 700px; height: 700px; opacity: 0; }}
    #s21-title img {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    #s21-dark {{ position: absolute; inset: -2px; --x: 90%; --y: 80%;
                 background: radial-gradient(circle at var(--x) var(--y), rgba(0,0,0,0) 0px, rgba(0,0,0,0) 170px, rgba(5,5,5,0.97) 420px); }}
    #s21-tag {{ position: absolute; left: 0; right: 0; top: 790px; text-align: center; font-size: 54px; font-weight: 500; color: #e8e6e0; font-style: italic; }}
    #s21-tag .ch {{ opacity: 0; }}
    #s21-sub {{ position: absolute; left: 0; right: 0; top: 900px; text-align: center; font-size: 30px; font-weight: 700; letter-spacing: 0.16em; color: {RED}; opacity: 0; }}""")
tag = "Something is waiting in the woods."
s.add(f'<div id="s21-title"><img src="assets/img/ls/title-logo.jpg" alt=""><div id="s21-dark"></div></div>')
s.add('<div id="s21-tag">' + "".join(f'<span class="ch" id="s21-c{i}">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate(tag)) + '</div>')
s.add('<div id="s21-sub">DEVLOG 2 · DEC 18</div>')
s.tw('tl.set("#s21-title", { opacity: 1 }, 0.1);')
s.tw(f'tl.fromTo("#s21-dark", {{ "--x": "90%", "--y": "85%" }}, {{ "--x": "50%", "--y": "50%", duration: 1.4, ease: "power2.inOut" }}, 0.1);')
for i in range(len(tag)):
    s.tw(f'tl.set("#s21-c{i}", {{ opacity: 1 }}, {r(1.1 + i * 0.03)});')
s.tw(f'tl.fromTo("#s21-sub", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.4 }}, {r(1.1 + len(tag) * 0.03 + 0.15)});')
s.tw(f'tl.to("#s21-title, #s21-tag, #s21-sub", {{ opacity: 0, duration: 0.6 }}, {r(s.dur - 0.6)});')

# ================================================================== cameras, whips, write
for i, sc in enumerate(SCENES):
    push, drift = (sc.push, -36) if i % 2 == 0 else (sc.push, 30)
    sc.js.insert(0, f'tl.fromTo("#{sc.sid}-cam", {{ scale: 1, x: 0 }}, {{ scale: {1 + push}, x: {drift}, duration: {sc.dur}, ease: "none" }}, 0);')
    if sc.whip:
        sc.js.append(f'tl.fromTo("#{sc.sid}-whip", {{ x: 380, filter: "blur(22px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.24, ease: "power3.out" }}, 0);')
        sfx("whoosh-short", sc.t0, 0.18)
    if i + 1 < len(SCENES) and SCENES[i + 1].whip:
        sc.js.append(f'tl.fromTo("#{sc.sid}-whip", {{ x: 0, filter: "blur(0px)" }}, {{ x: -380, filter: "blur(22px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {r(sc.dur - 0.16)});')
    sc.write()

ONSET = {"pop": 0.11, "impact-bass-1": 0.045, "impact-bass-2": 0.015, "whoosh-short": 0.065, "click": 0.045,
         "notification": 0.08, "glitch-1": 0.095, "error": 0.05}
SFX_LEN = {"click": 0.366, "pop": 0.72, "whoosh-short": 0.575}
hosts = "\n".join(f'      <div id="{sc.sid}" data-composition-id="{sc.sid}" data-composition-src="compositions/{sc.sid}.html" data-start="{sc.t0}" '
                  f'data-duration="{sc.dur}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index: 2"></div>'
                  for sc in SCENES)
lanes, audios = [], []
for k, (name, t, vol) in enumerate(sorted(SFX, key=lambda x: x[1])):
    start = r(max(0, t + 0.033 - ONSET.get(name, 0.05)))
    dur = SFX_LEN.get(name, 1.0)
    lane = next((j for j, e in enumerate(lanes) if e <= start), None)
    if lane is None:
        lanes.append(0)
        lane = len(lanes) - 1
    lanes[lane] = start + dur
    audios.append(f'      <audio id="sfx-{k}" class="clip" src="assets/sfx/{name}.mp3" data-start="{start}" data-duration="{dur}" data-track-index="{5 + lane}" data-volume="{vol}"></audio>')
index = (ROOT / "tools/index.tmpl.html").read_text()
index = (index.replace("{{END}}", str(END)).replace("{{HOSTS}}", hosts).replace("{{SFX}}", "\n".join(audios))
         .replace("{{VOLEN}}", str(r(VO_LEN))))
(ROOT / "index.html").write_text(index)
print(f"{len(SCENES)} scenes, {len(SFX)} sfx, length {END}s")
for sc in SCENES:
    print(f"  {sc.sid}: {sc.t0:7.2f} - {sc.t1:7.2f}  ({sc.dur:5.2f}s) {sc.bg}")
