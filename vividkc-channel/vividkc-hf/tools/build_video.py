#!/usr/bin/env python3
"""Build the full #01 "Last Year Broke" video from the VO.

    python3 tools/build_video.py            (run from vividkc-hf/)

The on-screen script below is what KC actually says (cleaned of transcription errors). Each word is
aligned to the real audio (assets/voice/vo_full.words.json), so every word, card, graphic and sound
lands on the frame it is spoken. Re-record -> re-transcribe -> re-run: the whole film retimes itself.

Markup in lines:  *word* red   _word_ italic   ~word~ red italic   [word] hand-drawn circle
Writes compositions/v-*.html and index.html.
"""
import json, re, difflib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RED, INK, GREY = "#C92A20", "#141414", "#6f6f6b"

# ============================================================== the script, as spoken
LINES = [
    # ---- hook
    ("h1", "If you've ever gone *all* *in* on something,"),
    ("h2", "gotten *hyped,* grinded,"),
    ("h3", "and then [~quit~] right before it worked,"),
    ("h4", "this video is about ~you.~"),
    ("h5", "Because I've done it *every* *single* *time.*"),
    ("h6", "This year, I lost a *monetized* channel,"),
    ("h7", "got another one [*terminated,*]"),
    ("h8", "then I paid people to teach me how to make *money,*"),
    ("h9", "and they *scammed* me."),
    ("h10", "~lol.~"),
    ("h11", "But the one thing that actually [*worked*] this year?"),
    ("h12", "It wasn't a channel, a course, or a strategy."),
    ("h13", "It was something way more [*boring.*]"),
    ("h14", "And it's the reason"),
    ("h15", "is my last year being [*broke.*]"),
    # ---- who
    ("b1", "I'm ~Vivid~ ~KC.~"),
    ("b2", "I stream, I make videos,"),
    ("b3", "and for *two* *years* now, I've tried basically every way to make money online."),
    ("b4", "And here's where I _actually_ am."),
    # ---- the automation bet
    ("b5", "I started with *YouTube* *automation,*"),
    ("b6", "faceless channels you try to get monetized."),
    ("b7", "At the start of the year, I got into *two* *partnerships.*"),
    ("b8", "One channel was already *monetized,*"),
    ("b9", "the other was _really_ close, in terms of subscriber count."),
    ("b10", "I genuinely thought this is it. This is ~the~ ~year.~"),
    # ---- the loss
    ("b11", "But one got *demonetized,*"),
    ("b12", "and the other got terminated."),
    ("b13", "Not demonetized. [~Terminated.~]"),
    ("b14", "Every video, every subscriber, everything, *gone* *overnight.*"),
    # ---- the low
    ("b15", "That broke me a bit. I can't lie."),
    ("b16", "When months of work disappears in a day,"),
    ("b17", "you start asking if you're just not good for this."),
    ("b18", "Whether it's better to just quit."),
    ("b19", "Most of the first half of the year, I was in a really bad headspace."),
    # ---- the clue, the laptop
    ("b20", "But there was _one_ thing I kept doing quietly, even then."),
    ("b21", "I was *saving* a little every month,"),
    ("b22", "no plans, I just didn't _touch_ it."),
    ("b23", "on my birthday, when I got a huge sum of birthday money,"),
    ("b24", "I bought my *gaming* *laptop* somewhere around June, later that year."),
    ("b25", "And by August, my whole setup was done."),
    ("b26", "That laptop wasn't just any laptop."),
    ("b27", "It was the first goal this year I set, and I had actually [~hit.~]"),
    ("b28", "I felt really great."),
    # ---- the cycle again
    ("b29", "Which would have been better."),
    ("b30", "Except I did what I _always_ do."),
    ("b31", "Went back to automation with full energy."),
    ("b32", "New plan, new hopes, new expectations, _the_ _usual._"),
    ("b33", "I had a goal. I was going to make that bag this time."),
    ("b34", "I burned myself out *again,* same cycle, every time."),
    ("b35", "Hype, grind, nothing, no result, and then I *quit,* as usual."),
    # ---- the scam
    ("b36", "That's when things got kind of _embarrassing._"),
    ("b37", "I was so demotivated, I started looking for *shortcuts.*"),
    ("b38", "The kind of stuff that shows up in your DMs."),
    ("b39", "I found some people who said they'd teach me something rather ~dubious.~"),
    ("b40", "I paid them 20K in naira for _tools._"),
    ("b41", "That's about *$14.*"),
    ("b42", "And they *scammed* me. Yeah, no surprise."),
    ("b43", "The people who were supposed to teach me how to make money,"),
    ("b44", "took *my* *money.*"),
    # ---- the payoff
    ("b45", "That one really humbled me, but it also made something obvious."),
    ("b46", "Looking at my whole year, every shortcut *failed.*"),
    ("b47", "Partnerships, hype, the direct messaging guys."),
    ("b48", "The only thing that worked was the *slow,* *boring* one,"),
    ("b49", "saving a little every month until something was mine."),
    ("b50", "Shortcuts don't exist."),
    ("b51", "Anybody selling one is the one getting rich ~off~ ~of~ ~you.~"),
    # ---- now: a new run
    ("b52", "So where am I now?"),
    ("b53", "Still kind of _broke._"),
    ("b54", "Still doing automation on the side."),
    ("b55", "But I'm done doing this *quietly.*"),
    ("b56", "From now on, this channel documents everything,"),
    ("b57", "wins, losses, the *embarrassing* stuff."),
    ("b58", "Kind of like TOGI. Watch someone actually try to turn their life around."),
    ("b59", "In ~real~ ~time.~"),
    # ---- why roblox
    ("b60", "And the latest update is *Roblox* *game* *development.*"),
    ("b61", "Well, latest update to me."),
    ("b62", "Why Roblox, you may _ask?_"),
    ("b63", "Because I've been a *gamer* my whole life."),
    ("b64", "And automation taught me how to build *systems* that work."),
    ("b65", "Roblox is the first place where both of those actually _stuck_ for me."),
    ("b66", "And unlike a faceless channel, a *skill* can't get terminated."),
    ("b67", "And unlike YouTube automation, it has a harder *barrier* *to* *entry,*"),
    ("b68", "which is why my fellow Nigerians can't get their grubby hands on this."),
    ("b69", "It's not easy slop. They can't attempt to replicate."),
    # ---- the team
    ("b70", "I'm making and assembling a *team* right now."),
    ("b71", "Our first project is looking like a *horror* *game.*"),
    ("b72", "And we're not making _slop._"),
    ("b73", "So many Roblox games look rushed and cheap. The work of AI."),
    ("b74", "We want ours to feel like someone actually ~cared.~"),
    ("b75", "My job on the team, the *lead* *game* *dev,*"),
    ("b76", "~the~ ~boss.~"),
    # ---- the deadline, the out
    ("b77", "Here's my bargain. A *deadline.*"),
    ("b78", "By *December* *15th,* I show you something with progress."),
    ("b79", "If I miss it, you see that _too._"),
    ("b80", "So subscribe and watch me either *make* *it* or absolutely _embarrass_ _myself._"),
    ("b81", "Either way, it'll be entertaining."),
    ("b82", "All updates go here and on TikTok and maybe X or Insta or anywhere."),
    ("b83", "Well, just check my link, you'll find out there."),
    ("b84", "Tell me in the comments."),
    ("b85", "What's the *scariest* Roblox game you've ever played?"),
    ("b86", "Me and my team will be taking _notes._"),
    ("b87", "Next video, I'll show you the first thing we built"),
    ("b88", "and the first thing that ~broke.~"),
]

# ============================================================== align script words to the audio
W = json.loads((ROOT / "assets/voice/vo_full.words.json").read_text())
FIX = {"2006": "2026", "2016": "2026"}


def norm(s):
    s = re.sub(r"[\[\]*_~]", "", s).lower()
    s = FIX.get(re.sub(r"[^a-z0-9]", "", s), re.sub(r"[^a-z0-9]", "", s))
    return s


def parse(tok):
    circ = tok.startswith("[") and tok.rstrip(",.?!").endswith("]") or (tok.startswith("[") and "]" in tok)
    t = tok.replace("[", "").replace("]", "")
    acc = 2 if t.startswith("~") else 1 if t.startswith("*") else 3 if t.startswith("_") else 0
    return t.strip("*_~"), acc, circ


DISPLAY = []  # (lid, k, text, acc, circle)
for lid, text in LINES:
    for k, tok in enumerate(text.split()):
        txt, acc, circ = parse(tok)
        DISPLAY.append((lid, k, txt, acc, circ))
# the hook's year is said but shown as the big number, not in the line
dn = [norm(d[2]) for d in DISPLAY]
wn = [norm(w["w"]) for w in W]
times = [None] * len(DISPLAY)
for a, b, n in difflib.SequenceMatcher(None, dn, wn, autojunk=False).get_matching_blocks():
    for i in range(n):
        times[a + i] = W[b + i]["s"]
# unmatched display words: spread between their matched neighbours
i = 0
while i < len(times):
    if times[i] is None:
        j = i
        while j < len(times) and times[j] is None:
            j += 1
        lo = times[i - 1] if i else 0.0
        hi = times[j] if j < len(times) else W[-1]["e"]
        for k in range(i, j):
            times[k] = round(lo + (hi - lo) * (k - i + 1) / (j - i + 1), 3)
        i = j
    i += 1
TIME = {(d[0], d[1]): t for d, t in zip(DISPLAY, times)}
LINE_WORDS = {}
for d, t in zip(DISPLAY, times):
    LINE_WORDS.setdefault(d[0], []).append((d[2], t, d[3], d[4]))
matched = sum(1 for a, b, n in difflib.SequenceMatcher(None, dn, wn, autojunk=False).get_matching_blocks() for _ in range(n))
YEAR_T = next(w["s"] for w in W if norm(w["w"]) == "2026")


def T(lid, k=0):
    return TIME[(lid, k)]


def TW(lid, word):
    """time of the first word in line lid containing `word`."""
    for k, (txt, t, _, _) in enumerate(LINE_WORDS[lid]):
        if word.lower() in txt.lower():
            return t
    raise KeyError((lid, word))


def r(x):
    return round(x, 3)


END = r(W[-1]["e"] + 2.4)

# ============================================================== scene machinery
BASE_CSS = f"""
    #root {{ position: absolute; inset: 0; color: {INK}; font-family: "Montserrat", sans-serif; }}
    .cam {{ position: absolute; inset: 0; transform-origin: 50% 45%; }}
    .ln {{ position: absolute; left: 80px; right: 80px; top: 800px; text-align: center; white-space: nowrap;
           font-family: "Montserrat", sans-serif; font-weight: 600; font-size: 72px; line-height: 1.15;
           letter-spacing: -0.02em; transform-origin: 50% 100%; }}
    .w {{ display: inline-block; margin: 0 0.12em; opacity: 0; }}
    .acc {{ color: {RED}; }}
    .it {{ font-style: italic; font-weight: 700; }}
    .circ {{ position: relative; }}
    .circ svg {{ position: absolute; left: -14%; top: -20%; width: 128%; height: 140%; overflow: visible; }}
    .cp {{ position: absolute; }}
    .ci {{ position: absolute; inset: 0; background: #fff; padding: 12px; border-radius: 30px; opacity: 0;
           box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 14px 28px rgba(0,0,0,0.10), 0 40px 80px rgba(0,0,0,0.16); }}
    .ci video {{ display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 20px; }}
    .ui {{ font-family: "Montserrat", sans-serif; }}
    .pane {{ position: absolute; inset: 0; border-radius: 20px; overflow: hidden; }}
    .blurbar {{ background: #d9d9d5; border-radius: 10px; filter: blur(4px); }}
    .naira {{ position: relative; display: inline-block; }}
    .naira::before, .naira::after {{ content: ""; position: absolute; left: -0.06em; right: -0.06em; height: 0.055em; background: currentColor; }}
    .naira::before {{ top: 0.42em; }} .naira::after {{ top: 0.58em; }}
    .big {{ position: absolute; left: 0; right: 0; text-align: center; font-weight: 800; letter-spacing: -0.03em; opacity: 0; }}
    .lab {{ position: absolute; left: 0; right: 0; text-align: center; font-style: italic; font-weight: 500; font-size: 46px; color: {GREY}; opacity: 0; }}
    .pill {{ position: absolute; padding: 18px 34px; border-radius: 60px; background: #fff; font-weight: 700; font-size: 40px;
             box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 14px 30px rgba(0,0,0,0.12); opacity: 0; white-space: nowrap; }}
    .chip {{ position: absolute; width: 405px; height: 180px; }}
    .chipi {{ position: absolute; inset: 0; background: #fbf9f3; border-radius: 16px; padding: 22px 30px; opacity: 0;
              box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 16px 34px rgba(0,0,0,0.12); }}
    .chipno {{ font-size: 28px; font-weight: 700; color: #75736e; letter-spacing: 0.08em; }}
    .chiptx {{ position: relative; display: inline-block; font-weight: 600; font-size: 56px; line-height: 1.1; margin-top: 10px; white-space: nowrap; }}
    .strike {{ position: absolute; left: -8px; right: -8px; top: 52%; height: 6px; background: {RED}; border-radius: 3px; transform-origin: left center; }}
"""
ELLIPSE = (f'<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">'
           f'<path class="circ-path" pathLength="100" d="M22 58 C14 22 92 6 152 13 C200 20 204 72 150 88 '
           f'C96 103 18 94 11 62 C7 41 40 22 74 17" fill="none" stroke="{RED}" stroke-width="6" '
           f'stroke-linecap="butt" vector-effect="non-scaling-stroke" stroke-dasharray="100" stroke-dashoffset="100"/></svg>')
CURSOR = ('<svg viewBox="0 0 28 36" aria-hidden="true" style="width:100%;height:100%"><path d="M2 2 L2 30 L9 23 L14 34 L19 32 L14 21 L24 21 Z" '
          'fill="#141414" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>')

SCENES = []   # filled by Scene()
SFX = []      # (id, file, picture_time, volume)
ONSET = {"pop": 0.11, "impact-bass-1": 0.045, "impact-bass-2": 0.015, "whoosh-short": 0.065, "click": 0.045,
         "notification": 0.08, "glitch-1": 0.095, "error": 0.05}


def sfx(name, t, vol=0.2):
    SFX.append((f"sfx-{len(SFX)}", name, t, vol))


class Scene:
    def __init__(self, sid, first_line, whip=True):
        self.sid, self.first, self.whip = sid, first_line, whip
        self.html, self.js, self.css, self.lines = [], [], [], []
        self.n = 0
        SCENES.append(self)

    # set by finalize()
    def L(self, t):
        return r(t - self.t0)

    def uid(self, p):
        self.n += 1
        return f"{self.sid}-{p}{self.n}"

    def tw(self, sel, frm, to, t, dur=0.4, ease="expo.out", ir=True):
        extra = "" if ir else ", immediateRender: false"
        self.js.append(f'tl.fromTo("{sel}", {frm}, {{ ...{to}, duration: {dur}, ease: "{ease}"{extra} }}, {r(t)});')

    # ---- kinetic lines --------------------------------------------------------------
    def line(self, lid, size=None):
        words = LINE_WORDS[lid]
        spans, start = [], None
        chars = sum(len(w[0]) + 1 for w in words)
        if not size and chars > 44:
            size = int(72 * 44 / chars)
        for k, (txt, t_abs, acc, circ) in enumerate(words):
            t = self.L(t_abs)
            start = t if start is None else start
            wid = f"{self.sid}-{lid}-w{k}"
            cls = {0: "w", 1: "w acc", 2: "w acc it", 3: "w it"}[acc]
            inner = txt
            if circ:
                inner = f'<span class="circ" id="{wid}-c">{txt}{ELLIPSE}</span>'
                self.js.append(f'tl.fromTo("#{wid}-c .circ-path", {{ strokeDashoffset: 100 }}, {{ strokeDashoffset: 0, duration: 0.4, ease: "power2.inOut" }}, {r(t + 0.3)});')
            spans.append(f'<span class="{cls}" id="{wid}">{inner}</span>')
            if t <= 0.01 and self.sid == "v01":
                self.js.append(f'tl.set("#{wid}", {{ opacity: 1 }}, 0);')
            else:
                self.js.append(f'tl.fromTo("#{wid}", {{ opacity: 0, filter: "blur(8px)", y: 10 }}, {{ opacity: 1, filter: "blur(0px)", y: 0, duration: 0.16, ease: "power3.out" }}, {max(t, 0.02)});')
        lnid = f"{self.sid}-{lid}"
        style = f' style="font-size: {size}px"' if size else ""
        self.html.append(f'<div class="ln" id="{lnid}" data-layout-allow-overlap{style}>{"".join(spans)}</div>')
        if self.lines:
            prev = self.lines[-1]
            self.js.append(f'tl.fromTo("#{prev}", {{ y: 0, scale: 1, opacity: 1 }}, {{ y: -108, scale: 0.56, opacity: 0.38, duration: 0.35, ease: "power3.out", immediateRender: false }}, {start});')
            if len(self.lines) > 1:
                self.js.append(f'tl.to("#{self.lines[-2]}", {{ opacity: 0, duration: 0.1 }}, {r(max(0, start - 0.05))});')
        self.lines.append(lnid)

    def lines_all(self, *lids):
        for lid in lids:
            self.line(lid)

    # ---- media and UI cards ---------------------------------------------------------
    def card(self, x, y, w, h, rot, t_in, t_out, media=None, inner="", hard=False, ms=None, rate=None, tilt=0, cid=None, pad=True):
        cid = cid or self.uid("c")
        a, b = self.L(t_in), self.L(t_out)
        vid = ""
        if media:
            dur = MEDIA_LEN.get(media, 99) - (ms or 0)
            if b - a > dur / 0.5:            # never freeze: at most half speed, then the card leaves
                b = r(a + dur / 0.5)
            if rate is None and dur < b - a:
                rate = round(dur / (b - a), 2)
            extra = (f' data-media-start="{ms}"' if ms else "") + (f' data-playback-rate="{rate}"' if rate and rate != 1 else "")
            vid = f'<video id="{cid}-v" class="clip" src="assets/memes/{media}" data-start="{a}" data-duration="{r(b - a)}"{extra} muted playsinline></video>'
        style = f"left: {x}px; top: {y}px; width: {w}px; height: {h}px; transform: rotate({rot}deg);"
        padcss = "" if pad else ' style="padding: 0"'
        self.html.append(f'<div class="cp" style="{style}"><div class="ci" id="{cid}"{padcss}>{vid}{inner}</div></div>')
        if hard:
            self.js.append(f'tl.fromTo("#{cid}", {{ opacity: 0, scale: 1.08, rotationY: {tilt}, transformPerspective: 1400 }}, {{ opacity: 1, scale: 1, rotationY: {tilt}, duration: 0.13, ease: "expo.out" }}, {a});')
        else:
            self.js.append(f'tl.fromTo("#{cid}", {{ opacity: 0, scale: 0.8, y: 50, rotationY: {tilt * 2}, transformPerspective: 1400, filter: "blur(14px)" }}, '
                           f'{{ opacity: 1, scale: 1, y: 0, rotationY: {tilt}, filter: "blur(0px)", duration: 0.55, ease: "back.out(1.5)" }}, {a});')
        hold = r(b - a - 0.75)
        if hold > 0.2:
            self.js.append(f'tl.fromTo("#{cid}", {{ y: 0 }}, {{ y: -16, duration: {hold}, ease: "none", immediateRender: false }}, {r(a + 0.55)});')
        self.js.append(f'tl.to("#{cid}", {{ opacity: 0, scale: 0.94, filter: "blur(10px)", duration: 0.18, ease: "power3.in" }}, {r(b - 0.18)});')
        return cid

    def meme(self, media, t_in, t_out, where="c", rot=None, hard=False, ms=None):
        """a reaction clip card, sized to its aspect, in one of a few compositions."""
        w0, h0 = MEDIA_WH[media]
        box = {"c": (960, 380, 720), "l": (560, 380, 640), "r": (1360, 380, 640), "big": (960, 390, 860)}[where]
        cx, cy, size = box
        s = size / max(w0, h0)
        w, h = int(w0 * s) + 24, int(h0 * s) + 24
        rot = rot if rot is not None else {"c": -2, "l": -3.5, "r": 3, "big": 1.5}[where]
        return self.card(cx - w // 2, cy - h // 2, w, h, rot, t_in, t_out, media, hard=hard, ms=ms, tilt=0 if hard else 6)

    # ---- motion graphics ------------------------------------------------------------
    def big(self, text, t_in, t_out, y=170, size=220, color=RED, italic=False, lab=None, lab_y=None):
        bid = self.uid("big")
        st = f"top: {y}px; font-size: {size}px; color: {color};" + (" font-style: italic;" if italic else "")
        self.html.append(f'<div class="big" id="{bid}" style="{st}" data-layout-allow-overlap>{text}</div>')
        a, b = self.L(t_in), self.L(t_out)
        self.js.append(f'tl.fromTo("#{bid}", {{ opacity: 0, scale: 1.25, filter: "blur(10px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }}, {a});')
        self.js.append(f'tl.to("#{bid}", {{ opacity: 0, y: -30, filter: "blur(8px)", duration: 0.2, ease: "power3.in" }}, {r(b - 0.2)});')
        if lab:
            lid = self.uid("lab")
            self.html.append(f'<div class="lab" id="{lid}" style="top: {lab_y or y + size + 20}px">{lab}</div>')
            self.js.append(f'tl.fromTo("#{lid}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.25 }}, {r(a + 0.15)});')
            self.js.append(f'tl.to("#{lid}", {{ opacity: 0, duration: 0.15 }}, {r(b - 0.2)});')
        return bid

    def count(self, frm, to, t_in, t_out, y=170, size=220, prefix="", suffix="", lab=None, dur=0.9, step=1):
        vid = self.uid("cv")
        self.big(f'{prefix}<span id="{vid}">{frm:,}</span>{suffix}', t_in, t_out, y, size, lab=lab)
        o = vid.replace("-", "_")
        self.js.append(f'const {o} = {{ v: {frm} }};')
        self.js.append(f'tl.fromTo({o}, {{ v: {frm} }}, {{ v: {to}, duration: {dur}, ease: "power2.out", onUpdate: () => {{ document.querySelector("#{vid}").textContent = (Math.round({o}.v / {step}) * {step}).toLocaleString("en-US"); }} }}, {self.L(t_in) + 0.1});')
        return vid

    def pills(self, items, y, t_out, x0=None, gap=30, size=40, red_last=False):
        """items: [(text, t)] popping in left to right, centred as a row."""
        est = [len(t) * size * 0.62 + 68 for t, _ in items]
        x = x0 if x0 is not None else (1920 - sum(est) - gap * (len(items) - 1)) / 2
        for i, ((txt, t), wd) in enumerate(zip(items, est)):
            pid = self.uid("pill")
            col = f" color: {RED};" if red_last and i == len(items) - 1 else ""
            self.html.append(f'<div class="pill ui" id="{pid}" style="left: {int(x)}px; top: {y}px; font-size: {size}px;{col}">{txt}</div>')
            self.js.append(f'tl.fromTo("#{pid}", {{ opacity: 0, scale: 0.6, y: 30 }}, {{ opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "back.out(1.8)" }}, {self.L(t)});')
            self.js.append(f'tl.to("#{pid}", {{ opacity: 0, scale: 0.9, filter: "blur(8px)", duration: 0.18, ease: "power3.in" }}, {r(self.L(t_out) - 0.18)});')
            x += wd + gap

    def chips(self, items, y, t_out, strike=True):
        """note-paper chips: items [(no, text, t, kind)], kind: 'x' struck, 'blur' hidden, 'ok' unlocked."""
        n = len(items)
        x0 = (1920 - (n * 405 + (n - 1) * 40)) / 2
        for i, (no, tx, t, kind) in enumerate(items):
            cid = self.uid("chip")
            rot = [-2, 1.5, -1, 2, -1.5][i % 5]
            blur = ' style="filter: blur(11px)"' if kind == "blur" else ""
            st = f'<div class="strike" id="{cid}-s"></div>' if kind == "x" else ""
            col = f' style="color: {RED}"' if kind == "ok" else ""
            self.html.append(f'<div class="chip" style="left: {int(x0 + i * 445)}px; top: {y}px; transform: rotate({rot}deg)"><div class="chipi ui" id="{cid}">'
                             f'<div class="chipno"{col}>{no}</div><div class="chiptx"{blur or col}>{tx}{st}</div></div></div>')
            a = self.L(t)
            self.js.append(f'tl.fromTo("#{cid}", {{ opacity: 0, y: 40, scale: 0.85 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" }}, {a});')
            if kind == "x":
                self.js.append(f'tl.fromTo("#{cid}-s", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.2, ease: "power3.out" }}, {r(a + 0.35)});')
                self.js.append(f'tl.fromTo("#{cid} .chiptx", {{ color: "{INK}" }}, {{ color: "#a9a7a2", duration: 0.2, immediateRender: false }}, {r(a + 0.35)});')
            self.js.append(f'tl.to("#{cid}", {{ opacity: 0, y: -30, filter: "blur(8px)", duration: 0.2, ease: "power3.in" }}, {r(self.L(t_out) - 0.2)});')

    def bar(self, x, y, w, frac_steps, t_in, t_out, label="", h=26, goal=None):
        """a progress bar: frac_steps [(fraction, t)]. goal: fraction where a goal line sits."""
        bid = self.uid("bar")
        g = f'<div style="position:absolute;left:{int(w * goal)}px;top:-18px;width:4px;height:{h + 36}px;background:{INK}"></div>' if goal else ""
        self.html.append(f'<div id="{bid}" style="position:absolute;left:{x}px;top:{y}px;width:{w}px;opacity:0" class="ui">'
                         f'<div style="font-weight:700;font-size:32px;margin-bottom:16px">{label}</div>'
                         f'<div style="position:relative;height:{h}px;border-radius:{h}px;background:#dcdbd6">'
                         f'<div id="{bid}-f" style="position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:{h}px;background:{RED};transform-origin:left center"></div>{g}</div></div>')
        self.js.append(f'tl.set("#{bid}-f", {{ scaleX: 0 }}, 0);')
        self.js.append(f'tl.fromTo("#{bid}", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "expo.out" }}, {self.L(t_in)});')
        prev = 0
        for f, t in frac_steps:
            self.js.append(f'tl.fromTo("#{bid}-f", {{ scaleX: {prev} }}, {{ scaleX: {f}, duration: 0.5, ease: "power3.out", immediateRender: false }}, {self.L(t)});')
            prev = f
        self.js.append(f'tl.to("#{bid}", {{ opacity: 0, filter: "blur(8px)", duration: 0.18 }}, {r(self.L(t_out) - 0.18)});')
        return bid

    def button(self, label, t_in, t_click, t_out, label2=None, y=380, w=440, x=960):
        bid = self.uid("btn")
        lab = f'<span id="{bid}-a">{label}</span>' + (f'<span id="{bid}-b" style="position:absolute;opacity:0">{label2}</span>' if label2 else "")
        self.html.append(f'<div id="{bid}" class="ui" style="position:absolute;left:{x - w // 2}px;top:{y}px;width:{w}px;height:116px;border-radius:58px;background:{RED};color:#fff;'
                         f'display:flex;align-items:center;justify-content:center;font-weight:700;font-size:48px;opacity:0;'
                         f'box-shadow:0 2px 4px rgba(0,0,0,0.08),0 18px 40px rgba(201,42,32,0.35)">{lab}</div>'
                         f'<div id="{bid}-cur" style="position:absolute;left:{x + w // 2 - 80}px;top:{y + 80}px;width:56px;height:72px;opacity:0">{CURSOR}</div>')
        a, c, b = self.L(t_in), self.L(t_click), self.L(t_out)
        self.js += [f'tl.fromTo("#{bid}", {{ scale: 0.6, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }}, {a});',
                    f'tl.fromTo("#{bid}-cur", {{ x: 240, y: 160, opacity: 0 }}, {{ x: 0, y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }}, {r(a + 0.15)});',
                    f'tl.fromTo("#{bid}", {{ scale: 0.9 }}, {{ scale: 1, duration: 0.25, ease: "back.out(2)", immediateRender: false }}, {c});',
                    f'tl.fromTo("#{bid}-cur", {{ scale: 0.8 }}, {{ scale: 1, duration: 0.2, immediateRender: false }}, {c});',
                    f'tl.to(["#{bid}", "#{bid}-cur"], {{ opacity: 0, filter: "blur(8px)", duration: 0.2 }}, {r(b - 0.2)});']
        if label2:
            self.js += [f'tl.set("#{bid}-a", {{ opacity: 0 }}, {c});', f'tl.set("#{bid}-b", {{ opacity: 1 }}, {c});']
        sfx("click", t_click, 0.2)

    def veil(self, t_in, t_out, color="rgba(20,20,20,0.16)"):
        vid = self.uid("veil")
        self.html.insert(0, f'<div id="{vid}" style="position:absolute;inset:-200px;background:{color};opacity:0" data-layout-ignore></div>')
        self.js.append(f'tl.fromTo("#{vid}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.6, ease: "power2.inOut" }}, {self.L(t_in)});')
        self.js.append(f'tl.to("#{vid}", {{ opacity: 0, duration: 0.5, ease: "power2.inOut" }}, {r(self.L(t_out) - 0.5)});')

    def write(self):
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
        (ROOT / "compositions" / f"{self.sid}.html").write_text(out)


def media_info():
    import subprocess
    wh, ln = {}, {}
    for p in (ROOT / "assets/memes").glob("*.mp4"):
        o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height:format=duration", "-of", "json", str(p)],
                           capture_output=True, text=True).stdout
        j = json.loads(o)
        s = j["streams"][0]
        wh[p.name], ln[p.name] = (s["width"], s["height"]), float(j["format"]["duration"])
    return wh, ln


MEDIA_WH, MEDIA_LEN = media_info()


def scene_bounds():
    starts = [0.0] + [r(T(s.first) - 0.07) for s in SCENES[1:]]
    ends = starts[1:] + [END]
    for s, a, b in zip(SCENES, starts, ends):
        s.t0, s.t1, s.dur = a, b, r(b - a)


# ============================================================== the film
# scenes are declared first (so their clocks exist), then filled
v01, v02, v03 = Scene("v01", "h1", whip=False), Scene("v02", "h6"), Scene("v03", "h11")
v04, v05, v06 = Scene("v04", "b1"), Scene("v05", "b5"), Scene("v06", "b11")
v07, v08, v09 = Scene("v07", "b15"), Scene("v08", "b20"), Scene("v09", "b29")
v10, v11, v12 = Scene("v10", "b36"), Scene("v11", "b45"), Scene("v12", "b52")
v13, v14, v15 = Scene("v13", "b60"), Scene("v14", "b70"), Scene("v15", "b77")
scene_bounds()

# ---------------------------------------------------------------- v01 hook: the loop
s = v01
s.line("h1"); s.card(240, 150, 560, 386, -4, TW("h1", "all"), T("h3", 2) - 0.12, "allin.mp4")
s.line("h2"); s.card(760, 110, 430, 430, 3, TW("h2", "hyped"), T("h3", 2) - 0.12, "hyped.mp4")
s.card(1180, 190, 540, 334, -2.5, TW("h2", "grinded"), T("h3", 2) - 0.12, "grind.mp4")
s.line("h3"); s.card(430, 90, 1060, 600, 1.5, T("h3", 2), T("h4") - 0.1, "ragequit.mp4", hard=True, tilt=-6)
s.line("h4"); s.card(700, 80, 500, 512, -2, T("h4"), T("h5") - 0.1, "pointyou.mp4", ms=1.6)
# symbol: "Try again" + attempts counter
s.css.append(f"""
    .tag-n {{ position: absolute; left: 0; right: 0; top: 0; opacity: 0; }}
    #v01-btn {{ position: absolute; left: 760px; top: 420px; width: 400px; height: 116px; border-radius: 58px; background: {RED}; color: #fff;
                display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 50px; opacity: 0;
                box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 18px 40px rgba(201,42,32,0.35); }}
    #v01-cur {{ position: absolute; left: 1080px; top: 500px; width: 56px; height: 72px; opacity: 0; }}
    #v01-cnt {{ position: absolute; left: 0; right: 0; top: 70px; height: 240px; text-align: center; font-weight: 800; font-size: 230px; line-height: 1; color: {RED}; }}
""")
s.html.append('<div id="v01-cnt">' + "".join(f'<div class="tag-n" id="v01-n{i}">{i}</div>' for i in range(1, 8)) + '</div>'
              f'<div class="lab" id="v01-lab" style="top: 320px">attempts this year</div><div id="v01-btn" class="ui">Try again</div><div id="v01-cur">{CURSOR}</div>')
a = s.L(T("h5"))
s.js += [f'tl.fromTo("#v01-btn", {{ scale: 0.6, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }}, {a});',
         f'tl.fromTo("#v01-cur", {{ x: 260, y: 160, opacity: 0 }}, {{ x: 0, y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }}, {r(a + 0.2)});',
         f'tl.fromTo("#v01-lab", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2 }}, {r(a + 0.3)});',
         f'tl.set("#v01-n1", {{ opacity: 1 }}, {a});']
c0, c1 = s.L(T("h5", 1)) + 0.2, s.dur - 0.5
for i in range(6):
    c = r(c0 + i * (c1 - c0) / 5)
    s.js += [f'tl.fromTo("#v01-btn", {{ scale: 0.92 }}, {{ scale: 1, duration: 0.22, ease: "back.out(2)", immediateRender: false }}, {c});',
             f'tl.set("#v01-n{i + 1}", {{ opacity: 0 }}, {c});',
             f'tl.fromTo("#v01-n{i + 2}", {{ opacity: 1, scale: 1.25 }}, {{ opacity: 1, scale: 1, duration: 0.2, ease: "expo.out", immediateRender: false }}, {c});']
    sfx("click", s.t0 + c, 0.15)
s.line("h5")
sfx("pop", TW("h1", "all"), 0.18); sfx("impact-bass-1", T("h3", 2), 0.22)

# ---------------------------------------------------------------- v02 hook: the damage
s = v02
s.line("h6")
mon = (f'<div class="pane ui" style="padding:46px 54px"><div style="display:flex;align-items:center;gap:26px;margin-bottom:44px">'
       f'<div class="blurbar" style="width:96px;height:96px;border-radius:50%"></div><div><div class="blurbar" style="width:300px;height:34px"></div>'
       f'<div class="blurbar" style="width:190px;height:22px;margin-top:14px"></div></div></div>'
       f'<div style="display:flex;align-items:center;justify-content:space-between;border-top:2px solid #ececea;padding-top:34px">'
       f'<div><div style="font-weight:700;font-size:40px">Monetization</div><div style="position:relative;height:40px;width:320px;font-size:32px;margin-top:8px">'
       f'<span id="v02-on" style="position:absolute;color:{GREY}">Earning</span><span id="v02-off" style="position:absolute;color:{RED};opacity:0;font-weight:700">Demonetized</span></div></div>'
       f'<div id="v02-tg" style="position:relative;width:120px;height:66px;border-radius:33px;background:{INK}"><div id="v02-kn" style="position:absolute;left:60px;top:6px;width:54px;height:54px;border-radius:50%;background:#fff"></div></div></div></div>')
s.card(560, 130, 800, 470, -1.5, T("h6"), T("h7") - 0.1, inner=mon, tilt=8)
off = s.L(TW("h6", "channel"))
s.js += [f'tl.fromTo("#v02-kn", {{ x: 0 }}, {{ x: -54, duration: 0.25, ease: "power3.inOut", immediateRender: false }}, {off});',
         f'tl.fromTo("#v02-tg", {{ backgroundColor: "{INK}" }}, {{ backgroundColor: "#d6d6d2", duration: 0.25, immediateRender: false }}, {off});',
         f'tl.set("#v02-on", {{ opacity: 0 }}, {r(off + 0.1)});', f'tl.set("#v02-off", {{ opacity: 1 }}, {r(off + 0.1)});']
s.line("h7")
mail = ('<div class="pane ui" style="padding:48px 56px"><div style="font-size:28px;color:#6f6f6b;letter-spacing:0.1em">NOTICE</div>'
        '<div style="font-weight:700;font-size:50px;line-height:1.15;margin-top:18px">Your channel has been terminated.</div>'
        '<div style="height:18px;background:#e3e3df;border-radius:6px;margin-top:34px;width:92%"></div><div style="height:18px;background:#e3e3df;border-radius:6px;margin-top:16px;width:70%"></div></div>')
s.card(300, 150, 760, 400, -3, T("h7"), T("h8") - 0.1, inner=mail, tilt=10)
s.card(1060, 120, 620, 418, 4, TW("h7", "terminated"), T("h8") - 0.1, "terminated.mp4", hard=True, tilt=-8)
sfx("impact-bass-2", TW("h7", "terminated"), 0.25)
s.line("h8")
dm = ('<div class="pane ui"><div style="display:flex;align-items:center;gap:20px;padding:26px 34px;border-bottom:2px solid #efefec">'
      '<div class="blurbar" style="width:72px;height:72px;border-radius:50%"></div><div><div class="blurbar" style="width:220px;height:28px"></div>'
      '<div style="font-size:28px;color:#6f6f6b;margin-top:8px">Active now</div></div></div><div style="padding:30px 34px;display:flex;flex-direction:column;gap:22px">'
      + "".join(f'<div id="v02-b{i}" style="align-self:flex-start;background:#efefec;border-radius:28px 28px 28px 8px;padding:20px 28px;font-size:34px;font-weight:500;line-height:1.25;max-width:560px">{t}</div>'
                for i, t in enumerate(["bro i can teach u how to make 10k a month", "send 20k first for the tools", "trust me bro"])) + '</div></div>')
s.card(610, 70, 700, 600, 0, T("h8"), T("h9", 2) - 0.1, inner=dm, tilt=-12)
for i, w in enumerate(("paid", "teach", "money")):
    s.tw(f"#v02-b{i}", "{ opacity: 0, y: 24, scale: 0.9 }", "{ opacity: 1, y: 0, scale: 1 }", s.L(TW("h8", w)), 0.3, "back.out(1.6)")
    sfx("click", TW("h8", w), 0.17)
s.line("h9")
s.card(150, 100, 560, 418, -3, T("h9", 2), T("h10"), "scam.mp4", hard=True, tilt=8)
sfx("impact-bass-1", T("h9", 2), 0.25)
s.html.append(f'<div class="big" id="v02-num" style="top: 540px; left: 150px; right: auto; font-size: 150px; color: {RED}; white-space: nowrap" data-layout-allow-overlap>&minus;<span class="naira">N</span><span id="v02-nv">0</span></div>')
na, nb = s.L(T("h9", 2) + 0.1), s.L(T("h10"))
s.js += [f'tl.fromTo("#v02-num", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, ease: "expo.out" }}, {na});', 'const amt = { v: 0 };',
         f'tl.fromTo(amt, {{ v: 0 }}, {{ v: 20000, duration: 0.8, ease: "power2.out", onUpdate: () => {{ document.querySelector("#v02-nv").textContent = (Math.round(amt.v / 100) * 100).toLocaleString("en-US"); }} }}, {na});',
         f'tl.to("#v02-num", {{ opacity: 0, duration: 0.08 }}, {r(nb - 0.08)});']
msgs = [("kayo_88", "LMAOOO"), ("midnightrun", "bro paid for TOOLS"), ("tobi.exe", "the tools were the friends we made"), ("notabot", "20k naira is crazy"),
        ("lagosgamer", "he really said lol"), ("zee", "Ls in 4K"), ("rx_04", "W honesty tho"), ("pixelpapi", "scammed by the scammers"),
        ("ayo", "nah this is cinema"), ("f_bot", "F"), ("kayo_88", "F in chat")]
chat = ('<div class="pane ui"><div style="display:flex;align-items:center;justify-content:space-between;padding:24px 32px;border-bottom:2px solid #efefec;font-weight:700;font-size:30px">'
        f'Live chat<span style="color:{RED};font-size:28px;letter-spacing:0.08em">&#9679; LIVE</span></div>'
        '<div style="position:absolute;left:0;right:0;top:84px;bottom:0;overflow:hidden" data-layout-allow-overflow><div id="v02-cl" style="position:absolute;left:0;right:0;top:0;padding:12px 32px">'
        + "".join(f'<div id="v02-m{i}" style="height:86px;display:flex;flex-direction:column;justify-content:center"><div style="font-size:28px;font-weight:700;color:#6f6f6b">{u}</div>'
                  f'<div style="font-size:29px;font-weight:500;white-space:nowrap">{t}</div></div>' for i, (u, t) in enumerate(msgs)) + '</div></div></div>')
s.card(1150, 70, 600, 640, 2, T("h9", 2), s.t1, inner=chat, tilt=-10)
c0 = s.L(T("h9", 2) + 0.15)
step = min(0.2, (s.dur - c0 - 0.2) / len(msgs))
for i in range(len(msgs)):
    t = r(c0 + i * step)
    s.tw(f"#v02-m{i}", "{ opacity: 0, x: 30 }", "{ opacity: 1, x: 0 }", t, 0.14, "power3.out")
    if i >= 6:
        s.js.append(f'tl.fromTo("#v02-cl", {{ y: {-(i - 7) * 86 if i > 6 else 0} }}, {{ y: {-(i - 6) * 86}, duration: 0.14, ease: "power2.out", immediateRender: false }}, {t});')
s.line("h10", size=110)
s.card(430, 90, 600, 600, -2, T("h10"), s.t1, "smile_in_pain.mp4", hard=True)

# ---------------------------------------------------------------- v03 hook: the turn
s = v03
s.line("h11")
s.html.append(f'<div class="big" id="v03-n7" style="top: 120px; font-size: 260px; color: {RED}">7</div><div class="big" id="v03-n1" style="top: 120px; font-size: 260px; color: {RED}">1</div>'
              f'<div class="lab" id="v03-l7" style="top: 410px">attempts this year</div><div class="lab" id="v03-l1" style="top: 410px">thing actually worked</div>')
wk = s.L(TW("h11", "worked"))
s.js += [f'tl.fromTo(["#v03-n7", "#v03-l7"], {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.4, ease: "expo.out" }}, 0.12);',
         f'tl.set(["#v03-n7", "#v03-l7"], {{ opacity: 0 }}, {wk});',
         f'tl.fromTo("#v03-n1", {{ opacity: 1, scale: 1.3, filter: "blur(8px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out", immediateRender: false }}, {wk});',
         f'tl.fromTo("#v03-l1", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {r(wk + 0.05)});',
         f'tl.to(["#v03-n1", "#v03-l1"], {{ opacity: 0, y: -30, duration: 0.2 }}, {r(s.L(T("h12")) - 0.05)});']
s.line("h12")
s.chips([("01", "a channel", TW("h12", "channel"), "x"), ("02", "a course", TW("h12", "course"), "x"),
         ("03", "a strategy", TW("h12", "strategy"), "x"), ("04", "the boring one", TW("h13", "something"), "blur")], 300, T("h14"))
s.line("h13"); s.line("h14")
s.html.append(f'<div id="v03-yr" style="position:absolute;left:0;right:0;top:150px;height:330px;text-align:center;font-weight:800;font-size:300px;line-height:1;color:{RED}" data-layout-allow-overlap>'
              + "".join(f'<div class="tag-n" id="v03-y{y}">{y}</div>' for y in (2023, 2024, 2025, 2026)) + '</div>')
s.css.append(".tag-n { position: absolute; left: 0; right: 0; top: 0; opacity: 0; }")
y0 = s.L(YEAR_T)
for k, y in enumerate((2023, 2024, 2025, 2026)):
    t = r(y0 + k * 0.09)
    if k:
        s.js.append(f'tl.set("#v03-y{y - 1}", {{ opacity: 0 }}, {t});')
    s.js.append(f'tl.fromTo("#v03-y{y}", {{ opacity: 1, scale: {1.12 if y == 2026 else 1}, y: {0 if y == 2026 else 40} }}, {{ opacity: 1, scale: 1, y: 0, duration: {0.35 if y == 2026 else 0.08}, ease: "expo.out", immediateRender: false }}, {t});')
s.js.append(f'tl.to("#v03-yr", {{ opacity: 0, filter: "blur(10px)", duration: 0.2 }}, {r(s.dur - 0.25)});')
sfx("impact-bass-2", YEAR_T + 0.27, 0.22)
s.line("h15")

# ---------------------------------------------------------------- v04 who
s = v04
s.line("b1")
s.css.append(f"""
    #v04-card {{ position: absolute; left: 610px; top: 90px; width: 700px; height: 330px; }}
    #v04-av {{ position: absolute; left: 44px; top: 44px; width: 220px; height: 220px; border-radius: 50%; background: {INK}; color: #fff;
               display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 96px; letter-spacing: -0.04em; }}
""")
player = (f'<div class="pane ui"><div id="v04-av"><img src="assets/img/kc.jpg" alt="Vivid KC" style="display:block;width:100%;height:100%;border-radius:50%;object-fit:cover"></div><div style="position:absolute;left:300px;top:70px;font-weight:800;font-size:64px;letter-spacing:-0.03em">Vivid KC</div>'
          f'<div style="position:absolute;left:300px;top:150px;font-size:30px;color:{GREY};font-weight:600">PLAYER 01 &middot; RUN 2026</div>'
          f'<div style="position:absolute;left:300px;top:210px;width:340px;height:14px;border-radius:7px;background:#e3e2dd"><div id="v04-hp" style="width:100%;height:100%;border-radius:7px;background:{RED};transform-origin:left"></div></div></div>')
s.card(610, 90, 700, 330, -1.5, T("b1"), T("b3", 2) - 0.1, inner=player, tilt=8, pad=False)
s.js.append('tl.set("#v04-hp", { scaleX: 0.18 }, 0);')
s.line("b2")
s.pills([("STREAMER", TW("b2", "stream")), ("CREATOR", TW("b2", "videos")), ("BROKE (for now)", TW("b2", "videos") + 0.4)], 470, T("b3", 2) - 0.1, red_last=True)
s.line("b3")
s.count(0, 2, TW("b3", "two"), TW("b3", "tried"), y=120, size=200, suffix=" yrs", lab="of trying to make money online", dur=0.5)
tiles = ["DROPSHIPPING", "CRYPTO", "FOREX", "AFFILIATE", "YOUTUBE AUTOMATION", "PRINT ON DEMAND", "NFTs", "SURVEYS"]
tw0 = TW("b3", "tried")
for i, t in enumerate(tiles):
    x, y = 170 + (i % 4) * 400, 110 + (i // 4) * 230
    pid = s.uid("tile")
    s.html.append(f'<div id="{pid}" class="pill ui" style="left:{x}px;top:{y}px;font-size:{34 if len(t) < 14 else 26}px;width:370px;text-align:center;border-radius:20px;padding:36px 10px">{t}'
                  f'<div id="{pid}-st" style="position:absolute;right:-14px;top:-18px;background:{RED};color:#fff;font-size:24px;padding:6px 14px;border-radius:8px;transform:rotate(8deg);opacity:0">TRIED</div></div>')
    s.tw(f"#{pid}", "{ opacity: 0, y: 30, scale: 0.8 }", "{ opacity: 1, y: 0, scale: 1 }", s.L(tw0) + i * 0.12, 0.35, "back.out(1.6)")
    s.tw(f"#{pid}-st", "{ opacity: 0, scale: 1.6 }", "{ opacity: 1, scale: 1 }", s.L(TW("b3", "money")) + i * 0.07, 0.15, "expo.out")
    s.js.append(f'tl.to("#{pid}", {{ opacity: 0, filter: "blur(8px)", duration: 0.18 }}, {r(s.L(T("b4")) - 0.1)});')
s.line("b4")
s.html.append(f'<div id="v04-rp" class="ui" style="position:absolute;left:0;right:0;top:260px;text-align:center;opacity:0"><div style="font-size:34px;font-weight:700;letter-spacing:0.3em;color:{GREY}">REPLAY</div>'
              f'<div style="font-weight:800;font-size:200px;letter-spacing:-0.03em">2026</div></div>')
s.tw("#v04-rp", '{ opacity: 0, scale: 0.9, filter: "blur(10px)" }', '{ opacity: 1, scale: 1, filter: "blur(0px)" }', s.L(TW("b4", "where")), 0.4)
sfx("whoosh-short", TW("b4", "where"), 0.2)

# ---------------------------------------------------------------- v05 the automation bet
s = v05
s.line("b5")
s.big("YouTube automation", TW("b5", "YouTube"), T("b6") + 0.3, y=200, size=120, color=INK)
s.line("b6")
for i in range(8):  # faceless thumbnails: grey frames with a play mark, no faces
    x, y = 260 + (i % 4) * 360, 130 + (i // 4) * 230
    tid = s.uid("th")
    s.html.append(f'<div id="{tid}" style="position:absolute;left:{x}px;top:{y}px;width:320px;height:180px;border-radius:18px;background:#d8d7d2;opacity:0;'
                  f'box-shadow:0 10px 24px rgba(0,0,0,0.12)"><div style="position:absolute;left:136px;top:62px;width:0;height:0;border-left:44px solid #fff;border-top:28px solid transparent;border-bottom:28px solid transparent"></div></div>')
    s.tw(f"#{tid}", "{ opacity: 0, y: 30 }", "{ opacity: 1, y: 0 }", s.L(TW("b6", "faceless")) + i * 0.08, 0.35, "back.out(1.5)")
    s.js.append(f'tl.to("#{tid}", {{ opacity: 0, filter: "blur(8px)", duration: 0.18 }}, {r(s.L(T("b7")) - 0.1)});')
s.line("b7")


def chan(n, extra=""):
    return (f'<div class="pane ui" style="padding:34px 40px"><div style="display:flex;align-items:center;gap:22px"><div class="blurbar" style="width:84px;height:84px;border-radius:50%"></div>'
            f'<div><div style="font-weight:800;font-size:40px">Channel 0{n}</div><div class="blurbar" style="width:200px;height:22px;margin-top:10px"></div></div></div>{extra}</div>')


badge = f'<div id="v05-badge" style="margin-top:40px;display:inline-block;padding:14px 28px;border-radius:40px;background:{INK};color:#fff;font-weight:700;font-size:34px;opacity:0">MONETIZED</div>'
subs = (f'<div style="margin-top:40px;font-weight:700;font-size:30px">Subscribers</div><div style="position:relative;margin-top:14px;height:26px;border-radius:13px;background:#e3e2dd">'
        f'<div id="v05-sb" style="position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:13px;background:{RED};transform-origin:left"></div>'
        f'<div style="position:absolute;right:40px;top:-14px;width:4px;height:54px;background:{INK}"></div></div><div id="v05-close" style="margin-top:14px;font-size:30px;font-weight:700;color:{RED};opacity:0">so close.</div>')
s.card(250, 150, 640, 420, -2, TW("b7", "two"), s.t1, inner=chan(1, badge), tilt=10)
s.card(1030, 150, 640, 420, 2, TW("b7", "two") + 0.15, s.t1, inner=chan(2, subs), tilt=-10)
s.js.append('tl.set("#v05-sb", { scaleX: 0 }, 0);')
s.line("b8"); s.tw("#v05-badge", "{ opacity: 0, scale: 1.4 }", "{ opacity: 1, scale: 1 }", s.L(TW("b8", "monetized")), 0.3, "back.out(2)")
sfx("pop", TW("b8", "monetized"), 0.18)
s.line("b9"); s.tw("#v05-sb", "{ scaleX: 0 }", "{ scaleX: 0.9 }", s.L(TW("b9", "close")), 1.1, "power3.out")
s.tw("#v05-close", "{ opacity: 0 }", "{ opacity: 1 }", s.L(TW("b9", "subscriber")), 0.25)
s.line("b10")

# ---------------------------------------------------------------- v06 the loss
s = v06
s.line("b11")
s.card(250, 150, 640, 420, -2, s.t0, TW("b13", "Terminated") - 0.05, inner=chan(1, f'<div id="v06-bd" style="margin-top:40px;display:inline-block;padding:14px 28px;border-radius:40px;background:{INK};color:#fff;font-weight:700;font-size:34px">MONETIZED</div>'), tilt=10)
s.card(1030, 150, 640, 420, 2, s.t0 + 0.05, TW("b13", "Terminated") - 0.05, inner=chan(2, f'<div style="margin-top:40px;font-weight:700;font-size:30px">Subscribers</div><div style="position:relative;margin-top:14px;height:26px;border-radius:13px;background:#e3e2dd">'
       f'<div id="v06-sb" style="position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:13px;background:{RED};transform-origin:left"></div></div>'
       f'<div id="v06-stamp" style="margin-top:30px;display:inline-block;border:6px solid {RED};color:{RED};font-weight:800;font-size:48px;padding:6px 20px;transform:rotate(-6deg);opacity:0">TERMINATED</div>'), tilt=-10)
dm_t = s.L(TW("b11", "demonetized"))
s.js.append('tl.set("#v06-sb", { scaleX: 0.9 }, 0);')
s.js += [f'tl.fromTo("#v06-bd", {{ backgroundColor: "{INK}" }}, {{ backgroundColor: "#cfceca", duration: 0.3, immediateRender: false }}, {dm_t});']
s.html.append(f'<div class="big" id="v06-dmx" style="top: 470px; left: 250px; right: auto; width: 640px; font-size: 54px; color: {RED}">DEMONETIZED</div>')
s.tw("#v06-dmx", "{ opacity: 0, scale: 1.3 }", "{ opacity: 1, scale: 1 }", dm_t, 0.3)
s.js.append(f'tl.to("#v06-dmx", {{ opacity: 0, filter: "blur(8px)", duration: 0.15 }}, {r(s.L(TW("b13", "Terminated")) - 0.15)});')
sfx("impact-bass-1", TW("b11", "demonetized"), 0.2)
s.line("b12")
tt = s.L(TW("b12", "terminated"))
s.tw("#v06-stamp", "{ opacity: 0, scale: 1.8 }", "{ opacity: 1, scale: 1 }", tt, 0.15)
s.js.append(f'tl.fromTo("#v06-sb", {{ scaleX: 0.9 }}, {{ scaleX: 0, duration: 0.9, ease: "power2.in", immediateRender: false }}, {r(tt + 0.2)});')
sfx("impact-bass-2", TW("b12", "terminated"), 0.25)
s.line("b13")
s.card(560, 90, 800, 530, 1.5, TW("b13", "Terminated"), T("b14") - 0.1, "terminated.mp4", hard=True, tilt=-6, ms=0.6)
s.line("b14")
s.count(184320, 0, T("b14"), s.t1, y=170, size=220, lab="views. gone.", dur=1.8, step=10)
sfx("glitch-1", TW("b14", "overnight"), 0.18)

# ---------------------------------------------------------------- v07 the low + QUIT
s = v07
s.veil(s.t0, s.t1)
s.line("b15"); s.meme("b_cry.mp4", T("b15"), T("b16") - 0.1, "c")
s.line("b16")
s.bar(460, 300, 1000, [(0.85, T("b16")), (0.0, TW("b16", "day"))], T("b16"), T("b17") - 0.1, label="months of work")
s.line("b17")
s.html.append(f'<div id="v07-q" class="ui" style="position:absolute;left:0;right:0;top:300px;text-align:center;font-style:italic;font-weight:500;font-size:64px;color:{GREY};opacity:0">am i just not built for this?</div>')
s.tw("#v07-q", "{ opacity: 0, filter: \"blur(8px)\" }", "{ opacity: 1, filter: \"blur(0px)\" }", s.L(TW("b17", "asking")), 0.5, "power2.out")
s.js.append(f'tl.to("#v07-q", {{ opacity: 0, duration: 0.2 }}, {r(s.L(T("b18")) - 0.05)});')
s.line("b18")
# THE QUIT SHOT: the only inverted frame in the film
qt = TW("b18", "quit")
s.css.append(f"""
    #v07-qs {{ position: absolute; inset: -200px; background: {INK}; opacity: 0; }}
    #v07-qbar {{ position: absolute; left: 470px; top: 330px; width: 980px; height: 330px; background: {RED}; transform-origin: left center; opacity: 0; }}
    #v07-qw {{ position: absolute; left: 0; right: 0; top: 300px; text-align: center; color: #fff; font-weight: 900; font-style: italic; font-size: 360px;
               line-height: 1; letter-spacing: -0.04em; opacity: 0; }}
""")
s.html.append('<div id="v07-qs" data-layout-ignore></div><div id="v07-qbar" data-layout-ignore></div><div id="v07-qw" data-layout-allow-overlap>quit.</div>')
q, qe = s.L(qt), s.L(qt) + 1.25
s.js += [f'tl.set("#v07-qs", {{ opacity: 1 }}, {q});', f'tl.fromTo("#v07-qbar", {{ scaleX: 0, opacity: 1 }}, {{ scaleX: 1, opacity: 1, duration: 0.14, ease: "power3.out", immediateRender: false }}, {q});',
         f'tl.set("#v07-qw", {{ opacity: 1 }}, {q});', f'tl.set(["#v07-qs", "#v07-qw"], {{ opacity: 0 }}, {r(qe)});',
         f'tl.set("#v07-qbar", {{ opacity: 0 }}, {r(qe)});']
sfx("impact-bass-2", qt, 0.3)
s.line("b19"); s.meme("b_alone.mp4", TW("b19", "bad"), s.t1, "c")
s.html.append(f'<div id="v07-mo" class="ui" style="position:absolute;left:0;right:0;top:80px;text-align:center;font-weight:700;font-size:34px;letter-spacing:0.3em;color:{GREY};opacity:0">JAN &middot; FEB &middot; MAR &middot; APR &middot; MAY &middot; JUN</div>')
s.tw("#v07-mo", "{ opacity: 0 }", "{ opacity: 1 }", s.L(T("b19")), 0.5, "power2.out")

# ---------------------------------------------------------------- v08 the clue, the laptop
s = v08
s.line("b20")
s.html.append(f'<div id="v08-dot" style="position:absolute;left:944px;top:330px;width:32px;height:32px;border-radius:50%;background:{RED};opacity:0"></div>')
s.tw("#v08-dot", "{ opacity: 0, scale: 0 }", "{ opacity: 1, scale: 1 }", s.L(TW("b20", "one")), 0.5, "back.out(2)")
s.js.append(f'tl.to("#v08-dot", {{ opacity: 0, duration: 0.2 }}, {r(s.L(T("b21")) + 0.2)});')
sfx("pop", TW("b20", "one"), 0.14)
s.line("b21")
months = ["JAN", "FEB", "MAR", "APR", "MAY"]
s.bar(460, 330, 1000, [((i + 1) / 5, TW("b21", "saving") + 0.25 + i * 0.32) for i in range(5)], TW("b21", "saving"), T("b23") - 0.1, label="savings, a little every month")
s.line("b22")
s.line("b23"); s.meme("b_bdaycash.mp4", TW("b23", "birthday"), T("b24") - 0.1, "c")
s.line("b24")
# achievement toast + drawn laptop
s.css.append(f"""
    #v08-lap {{ position: absolute; left: 660px; top: 240px; width: 600px; height: 380px; opacity: 0; }}
    #v08-scr {{ position: absolute; left: 60px; top: 0; width: 480px; height: 300px; border-radius: 18px; background: {INK}; border: 12px solid #2a2a2a; }}
    #v08-base {{ position: absolute; left: 0; top: 300px; width: 600px; height: 30px; border-radius: 0 0 22px 22px; background: #bdbcb7; }}
    #v08-toast {{ position: absolute; left: 560px; top: 60px; width: 800px; height: 120px; border-radius: 26px; background: #fff; display: flex; align-items: center; gap: 26px;
                  padding: 0 34px; opacity: 0; box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 18px 40px rgba(0,0,0,0.16); }}
""")
s.html.append(f'<div id="v08-lap"><div id="v08-scr"><div id="v08-glow" style="position:absolute;inset:0;border-radius:6px;background:linear-gradient(135deg,{RED},#ff8a5c);opacity:0"></div></div><div id="v08-base"></div></div>'
              f'<div id="v08-toast" class="ui"><div style="width:70px;height:70px;border-radius:50%;background:{RED};color:#fff;font-weight:800;font-size:40px;display:flex;align-items:center;justify-content:center">&#10003;</div>'
              f'<div><div style="font-size:26px;font-weight:700;color:{GREY};letter-spacing:0.12em">ACHIEVEMENT UNLOCKED</div><div style="font-size:38px;font-weight:800">First goal I actually hit</div></div></div>')
lt = s.L(TW("b24", "gaming"))
s.tw("#v08-lap", "{ opacity: 0, y: 60, scale: 0.85 }", "{ opacity: 1, y: 0, scale: 1 }", lt, 0.6, "back.out(1.4)")
s.tw("#v08-glow", "{ opacity: 0 }", "{ opacity: 1 }", lt + 0.4, 0.6, "power2.out")
s.js.append(f'tl.to("#v08-lap", {{ opacity: 0, filter: "blur(10px)", duration: 0.2 }}, {r(s.L(TW("b27", "hit")) + 1.0)});')
s.line("b25")
s.pills([("DESK ✓", TW("b25", "August")), ("CHAIR ✓", TW("b25", "August") + 0.25), ("MIC ✓", TW("b25", "August") + 0.5), ("SETUP DONE", TW("b25", "done"))], 600, T("b26"), red_last=True)
s.line("b26"); s.line("b27")
s.tw("#v08-toast", "{ opacity: 0, y: -80 }", "{ opacity: 1, y: 0 }", s.L(TW("b27", "first")), 0.55, "back.out(1.6)")
s.js.append(f'tl.to("#v08-toast", {{ opacity: 0, y: -60, duration: 0.25, ease: "power3.in" }}, {r(s.L(T("b28")) + 0.1)});')
sfx("notification", TW("b27", "first"), 0.2)
s.line("b28"); s.meme("b_carlton.mp4", T("b28"), s.t1, "c", hard=True)

# ---------------------------------------------------------------- v09 the cycle again
s = v09
s.line("b29"); s.line("b30")
s.button("Try again", T("b30"), TW("b30", "always") + 0.2, T("b31") + 1.0, y=330)
s.line("b31")
for i, (nm, t) in enumerate([("NEW_PLAN.txt", TW("b32", "plan")), ("hopes.txt", TW("b32", "hopes")), ("expectations.txt", TW("b32", "expectations"))]):
    s.card(360 + i * 420, 170 + (i % 2) * 60, 400, 300, [-3, 2, -1][i], t, TW("b33", "goal"),
           inner=f'<div class="pane ui" style="padding:30px"><div style="font-weight:800;font-size:30px">{nm}</div>' + "".join(
               f'<div style="height:14px;border-radius:7px;background:#e3e2dd;margin-top:22px;width:{w}%"></div>' for w in (90, 76, 84, 60)) + '</div>', tilt=8)
s.line("b32")
s.line("b33"); s.big("make that bag.", TW("b33", "make"), T("b34") - 0.05, y=230, size=130, italic=True)
s.line("b34"); s.meme("b_tired.mp4", TW("b34", "burned"), T("b35") - 0.1, "c")
s.line("b35")
# the loop, lighting each node as it's said; the run counter ticks 7 -> 8
s.css.append(f"""
    #v09-ring {{ position: absolute; left: 700px; top: 110px; width: 520px; height: 520px; border-radius: 50%; border: 4px solid #cfceca; opacity: 0; }}
    .v09-nd {{ position: absolute; font-weight: 800; font-size: 56px; color: #b8b7b2; background: #ecebe7; padding: 4px 16px; transform: translate(-50%, -50%); opacity: 0; }}
""")
s.html.append('<div id="v09-ring"></div>' + "".join(f'<div class="v09-nd" id="v09-{k}" style="left:{x}px;top:{y}px">{k}</div>' for k, x, y in
              [("hype", 960, 110), ("grind", 1220, 370), ("nothing", 960, 630), ("quit", 700, 370)]))
s.tw("#v09-ring", "{ opacity: 0, scale: 0.85 }", "{ opacity: 1, scale: 1 }", s.L(T("b35")) - 0.1, 0.4)
for k, w in [("hype", "Hype"), ("grind", "grind"), ("nothing", "nothing"), ("quit", "quit")]:
    s.tw(f"#v09-{k}", "{ opacity: 0, scale: 0.7 }", "{ opacity: 1, scale: 1 }", s.L(T("b35")), 0.3)
    s.js.append(f'tl.fromTo("#v09-{k}", {{ color: "#b8b7b2" }}, {{ color: "{RED}", duration: 0.15, immediateRender: false }}, {s.L(TW("b35", w))});')

# ---------------------------------------------------------------- v10 the scam
s = v10
s.line("b36"); s.meme("b_facepalm.mp4", TW("b36", "embarrassing"), T("b37") - 0.1, "c", hard=True)
s.line("b37"); s.big("SHORTCUTS?", TW("b37", "shortcuts"), T("b38") - 0.05, y=220, size=170)
s.line("b38")
inbox = ('<div class="pane ui"><div style="padding:24px 32px;border-bottom:2px solid #efefec;font-weight:800;font-size:34px">Messages</div>' + "".join(
    f'<div id="v10-i{i}" style="display:flex;align-items:center;gap:20px;padding:20px 32px;border-bottom:2px solid #f2f1ee"><div class="blurbar" style="width:64px;height:64px;border-radius:50%"></div>'
    f'<div><div class="blurbar" style="width:180px;height:22px"></div><div style="font-size:30px;font-weight:600;margin-top:8px">{t}</div></div></div>'
    for i, t in enumerate(["make 10k/month from your phone", "dm me START to begin", "only 3 spots left", "my students eat good"])) + '</div>')
s.card(560, 60, 800, 620, 0, T("b38"), T("b39") + 0.6, inner=inbox, tilt=-10, pad=False)
for i in range(4):
    s.tw(f"#v10-i{i}", "{ opacity: 0, x: 40 }", "{ opacity: 1, x: 0 }", s.L(T("b38")) + 0.3 + i * 0.25, 0.3, "power3.out")
    sfx("notification", T("b38") + 0.3 + i * 0.25, 0.08)
s.line("b39"); s.meme("b_sideeye.mp4", TW("b39", "dubious"), T("b40") - 0.1, "r")
s.line("b40")
slip = (f'<div class="pane ui" style="padding:44px 50px;text-align:center"><div style="font-size:28px;font-weight:700;letter-spacing:0.14em;color:{GREY}">PAYMENT SENT</div>'
        f'<div style="font-weight:800;font-size:110px;letter-spacing:-0.03em;margin-top:10px"><span class="naira">N</span>20,000</div>'
        f'<div style="font-size:36px;font-weight:600;margin-top:6px">for &ldquo;<span style="font-style:italic">tools</span>&rdquo;</div>'
        f'<div id="v10-usd" style="display:inline-block;margin-top:26px;padding:12px 26px;border-radius:40px;background:{RED};color:#fff;font-weight:800;font-size:40px;opacity:0">&asymp; $14</div></div>')
s.card(610, 90, 700, 520, -1.5, T("b40"), T("b42") - 0.1, inner=slip, tilt=8)
s.line("b41"); s.tw("#v10-usd", "{ opacity: 0, scale: 1.5 }", "{ opacity: 1, scale: 1 }", s.L(TW("b41", "14")), 0.3, "back.out(2)")
s.line("b42"); s.card(560, 90, 800, 592, -2, TW("b42", "scammed"), TW("b42", "Yeah"), "scam.mp4", hard=True, tilt=6)
sfx("impact-bass-1", TW("b42", "scammed"), 0.22)
s.meme("b_shrug.mp4", TW("b42", "Yeah"), T("b43") - 0.1, "c")
s.line("b43"); s.big("teach me money", T("b43"), TW("b44", "money") - 0.05, y=230, size=130, color=INK, italic=True)
s.line("b44"); s.meme("b_moneyfly.mp4", TW("b44", "money"), s.t1, "c", hard=True)

# ---------------------------------------------------------------- v11 the payoff
s = v11
s.line("b45"); s.meme("b_humbled.mp4", TW("b45", "humbled"), TW("b45", "obvious"), "c")
s.line("b46")
mons = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
for i, mo in enumerate(mons):
    mid = s.uid("mo")
    s.html.append(f'<div id="{mid}" class="ui" style="position:absolute;left:{150 + i * 135}px;top:330px;width:120px;height:120px;border-radius:18px;background:#fff;'
                  f'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:30px;opacity:0;box-shadow:0 10px 24px rgba(0,0,0,0.10)">{mo}</div>')
    s.tw(f"#{mid}", "{ opacity: 0, y: 30 }", "{ opacity: 1, y: 0 }", s.L(TW("b46", "year")) + i * 0.06, 0.35, "back.out(1.6)")
    s.js.append(f'tl.to("#{mid}", {{ opacity: 0, filter: "blur(8px)", duration: 0.18 }}, {r(s.L(T("b47")) - 0.18)});')
s.chips([("01", "partnerships", TW("b47", "Partnerships"), "x"), ("02", "hype", TW("b47", "hype"), "x"), ("03", "the DM guys", TW("b47", "messaging"), "x"),
         ("04", "the boring one", T("b48"), "blur")], 260, TW("b49", "saving") + 0.15)
s.line("b47"); s.line("b48")
# the hook's locked chip unlocks
s.css.append(f"#v11-un {{ position: absolute; left: 610px; top: 230px; width: 700px; height: 230px; }}")
s.html.append(f'<div id="v11-un"><div class="chipi ui" id="v11-unc" style="text-align:center;padding-top:34px"><div class="chipno" style="color:{RED}">04 &middot; UNLOCKED</div>'
              f'<div class="chiptx" style="font-size:60px;color:{RED}">save a little, every month</div></div></div>')
s.tw("#v11-unc", "{ opacity: 0, scale: 0.6, filter: \"blur(14px)\" }", "{ opacity: 1, scale: 1, filter: \"blur(0px)\" }", s.L(TW("b49", "saving")) + 0.2, 0.6, "back.out(1.6)")
s.js.append(f'tl.to("#v11-unc", {{ opacity: 0, duration: 0.15 }}, {r(s.L(T("b50")) - 0.15)});')
sfx("impact-bass-2", TW("b49", "saving") + 0.2, 0.22)
s.line("b49")
# "Shortcuts don't exist." dead still, full frame
s.css.append(f"#v11-sx {{ position: absolute; left: 0; right: 0; top: 330px; text-align: center; font-weight: 800; font-size: 150px; letter-spacing: -0.03em; opacity: 0; }}")
s.html.append(f'<div id="v11-sx" data-layout-allow-overlap>Shortcuts don&rsquo;t <span style="color:{RED};font-style:italic">exist.</span></div>')
s.js += [f'tl.set("#v11-sx", {{ opacity: 1 }}, {s.L(T("b50"))});', f'tl.to("#v11-sx", {{ opacity: 0, duration: 0.2 }}, {r(s.L(T("b51")) - 0.05)});']
s.line("b51")
s.pills([("SELLER  +$14", TW("b51", "selling")), ("YOU  \u2212$14", TW("b51", "you"))], 330, s.t1, size=60, red_last=True)

# ---------------------------------------------------------------- v12 now: a new run
s = v12
s.line("b52")
s.card(560, 150, 800, 300, -1, TW("b53", "broke"), T("b55") - 0.1, inner=f'<div class="pane ui" style="padding:50px;text-align:center"><div style="font-size:28px;font-weight:700;letter-spacing:0.14em;color:{GREY}">STATUS</div>'
       f'<div style="font-weight:800;font-size:84px;margin-top:10px">still kind of <span style="color:{RED};font-style:italic">broke</span></div></div>', tilt=6)
s.line("b53"); s.line("b54"); s.line("b55")
s.html.append(f'<div id="v12-rp" class="ui" style="position:absolute;left:0;right:0;top:210px;text-align:center;font-weight:800;font-size:120px;letter-spacing:0.08em;opacity:0">REPLAY</div>'
              f'<div id="v12-lv" class="ui" style="position:absolute;left:0;right:0;top:210px;text-align:center;font-weight:800;font-size:120px;letter-spacing:0.08em;color:{RED};opacity:0">&#9679; LIVE</div>')
lv = s.L(T("b56"))
s.tw("#v12-rp", "{ opacity: 0 }", "{ opacity: 1 }", s.L(TW("b55", "quietly")), 0.3)
s.js += [f'tl.set("#v12-rp", {{ opacity: 0 }}, {lv});', f'tl.fromTo("#v12-lv", {{ opacity: 1, scale: 1.3 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "expo.out", immediateRender: false }}, {lv});',
         f'tl.to("#v12-lv", {{ opacity: 0, duration: 0.2 }}, {r(s.L(T("b57")) - 0.1)});']
sfx("impact-bass-1", T("b56"), 0.2)
s.line("b56")
s.line("b57"); s.pills([("WINS", TW("b57", "wins")), ("LOSSES", TW("b57", "losses")), ("THE EMBARRASSING STUFF", TW("b57", "embarrassing"))], 300, T("b58"), size=48, red_last=True)
s.line("b58")
s.button("Try again", T("b58"), TW("b58", "TOGI") + 0.3, TW("b58", "turn") - 0.05, label2="Start run #08", y=330, w=560, x=1120)
togi = (f'<img src="assets/img/togi.jpg" alt="TOGI" style="display:block;width:100%;height:392px;object-fit:cover;border-radius:20px">'
        f'<div class="ui" style="text-align:center;font-weight:800;font-size:40px;margin-top:14px;letter-spacing:0.04em">TOGI</div>')
s.card(170, 110, 416, 486, -4, TW("b58", "TOGI"), TW("b58", "turn") + 0.6, inner=togi, tilt=10)
s.big("RUN #08", TW("b58", "turn"), s.t1, y=230, size=200, lab="starts now")
s.line("b59")

# ---------------------------------------------------------------- v13 why roblox
s = v13
s.line("b60"); s.big("Roblox game dev", TW("b60", "Roblox"), T("b62") - 0.1, y=240, size=140, color=INK)
s.line("b61"); s.line("b62"); s.meme("b_think.mp4", TW("b62", "Why"), T("b63") - 0.1, "c")
s.line("b63"); s.meme("b_gamer.mp4", TW("b63", "gamer"), T("b64") - 0.1, "l")
s.pills([("GAMER", TW("b63", "gamer"))], 300, TW("b65", "both"), x0=1240, size=56)
s.line("b64"); s.pills([("SYSTEMS", TW("b64", "systems"))], 460, TW("b65", "both"), x0=1240, size=56)
s.line("b65"); s.big("GAME DEV", TW("b65", "both"), T("b66") - 0.1, y=250, size=180, lab="both, finally stacked")
sfx("whoosh-short", TW("b65", "both"), 0.2)
s.line("b66")
s.css.append(f"""
    #v13-sk {{ position: absolute; left: 0; right: 0; top: 230px; text-align: center; font-weight: 800; font-size: 200px; opacity: 0; }}
    #v13-st {{ position: absolute; left: 640px; top: 250px; border: 10px solid {RED}; color: {RED}; font-weight: 800; font-size: 110px; padding: 6px 30px; transform: rotate(-8deg); opacity: 0; }}
""")
s.html.append('<div id="v13-sk">SKILL</div><div id="v13-st" data-layout-allow-overlap>TERMINATED</div>')
sk = s.L(TW("b66", "skill"))
s.tw("#v13-sk", "{ opacity: 0, scale: 1.2 }", "{ opacity: 1, scale: 1 }", sk, 0.35)
s.js += [f'tl.fromTo("#v13-st", {{ opacity: 0, scale: 2, x: 0, y: 0, rotation: -8 }}, {{ opacity: 1, scale: 1, duration: 0.18, ease: "power4.in" }}, {r(sk + 0.5)});',
         f'tl.to("#v13-st", {{ x: 700, y: -500, rotation: 40, opacity: 0, duration: 0.6, ease: "power2.out" }}, {r(sk + 0.7)});',
         f'tl.to("#v13-sk", {{ opacity: 0, duration: 0.2 }}, {r(s.L(T("b67")) - 0.1)});']
sfx("impact-bass-1", TW("b66", "skill") + 0.68, 0.2); sfx("whoosh-short", TW("b66", "skill") + 0.75, 0.18)
s.line("b67")
# barrier to entry: a wall builds, brick by brick
s.css.append("#v13-wall { position: absolute; left: 560px; top: 160px; width: 800px; height: 440px; }")
bricks = "".join(f'<div class="v13-b" id="v13-b{i}" style="position:absolute;left:{(i % 4) * 200 + (100 if (i // 4) % 2 else 0) - 100}px;top:{360 - (i // 4) * 90}px;width:190px;height:80px;'
                 f'border-radius:10px;background:{RED if i == 19 else "#cfcdc8"};box-shadow:0 8px 18px rgba(0,0,0,0.12);opacity:0"></div>' for i in range(20))
s.html.append(f'<div id="v13-wall" data-layout-allow-overflow>{bricks}</div>')
b0 = s.L(TW("b67", "barrier"))
for i in range(20):
    s.tw(f"#v13-b{i}", "{ opacity: 0, y: -60 }", "{ opacity: 1, y: 0 }", b0 + i * 0.05, 0.3, "back.out(1.6)")
s.js.append(f'tl.to("#v13-wall", {{ opacity: 0, filter: "blur(10px)", duration: 0.25 }}, {r(s.dur - 0.3)});')
s.line("b68"); s.line("b69")

# ---------------------------------------------------------------- v14 the team
s = v14
s.line("b70")
s.css.append(f"#v14-av {{ position: absolute; left: 44px; top: 44px; width: 220px; height: 220px; border-radius: 50%; background: {INK}; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 96px; letter-spacing: -0.04em; }}")
party = (f'<div class="pane ui"><div style="display:flex;justify-content:space-between;padding:26px 34px;border-bottom:2px solid #efefec;font-weight:800;font-size:34px">'
         f'Party<span style="color:{RED}">4 / 5</span></div><div style="display:flex;gap:28px;padding:40px 34px">' + "".join(
             f'<div id="v14-p{i}" style="text-align:center;opacity:0"><div style="width:130px;height:130px;border-radius:50%;background:{INK if i == 0 else "#d3d2cd"};color:#fff;'
             f'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:46px;overflow:hidden">{'<img src="assets/img/kc.jpg" alt="Vivid KC" style="display:block;width:100%;height:100%;border-radius:50%;object-fit:cover">' if i == 0 else ""}</div>'
             f'<div style="margin-top:14px;font-weight:700;font-size:28px">{"you" if i == 0 else "&middot; &middot; &middot;"}</div></div>' for i in range(4)) +
         f'<div style="text-align:center"><div style="width:130px;height:130px;border-radius:50%;border:4px dashed #bdbcb7"></div><div style="margin-top:14px;font-weight:700;font-size:28px;color:{GREY}">open</div></div></div></div>')
s.card(500, 130, 920, 420, -1, TW("b70", "team"), T("b71") + 1.2, inner=party, tilt=8)
for i in range(4):
    s.tw(f"#v14-p{i}", "{ opacity: 0, scale: 0.5 }", "{ opacity: 1, scale: 1 }", s.L(TW("b70", "team")) + 0.4 + i * 0.18, 0.4, "back.out(2)")
s.line("b71"); s.veil(TW("b71", "horror"), TW("b71", "horror") + 1.2, "rgba(10,10,10,0.55)")
sfx("glitch-1", TW("b71", "horror"), 0.15)
s.line("b72"); s.line("b73"); s.meme("b_cringe.mp4", TW("b73", "rushed"), T("b74") - 0.1, "c")
s.line("b74")
s.line("b75")
s.card(610, 150, 700, 330, -1.5, T("b75"), s.t1, inner=player.replace("v04-", "v14-"), tilt=8, pad=False, cid="v14-pc")
s.js.append('tl.set("#v14-hp", { scaleX: 0.35 }, 0);')
s.pills([("LEAD GAME DEV", TW("b75", "dev"))], 520, s.t1, size=54, red_last=True)
s.line("b76"); s.meme("b_boss.mp4", TW("b76", "boss"), s.t1, "r", hard=True)

# ---------------------------------------------------------------- v15 the deadline, the out
s = v15
s.line("b77")
quest = (f'<div class="pane ui" style="padding:40px 50px"><div style="font-size:28px;font-weight:700;letter-spacing:0.14em;color:{RED}">NEW QUEST</div>'
         f'<div style="font-weight:800;font-size:64px;margin-top:10px">Show real progress</div><div style="display:flex;align-items:baseline;gap:20px;margin-top:20px">'
         f'<div style="font-size:34px;font-weight:600;color:{GREY}">deadline</div><div style="font-weight:800;font-size:72px;color:{RED}">DEC 15</div></div></div>')
s.card(560, 140, 800, 380, -1, TW("b77", "deadline"), T("b79") + 0.8, inner=quest, tilt=8)
sfx("notification", TW("b77", "deadline"), 0.2)
s.line("b78"); s.line("b79")
s.line("b80")
s.button("Subscribe", T("b80"), TW("b80", "subscribe") + 0.25, TW("b80", "make") - 0.05, label2="Subscribed", y=300)
s.css.append(f"""
    .v15-opt {{ position: absolute; top: 260px; width: 560px; height: 160px; border-radius: 30px; background: #fff; display: flex; align-items: center; justify-content: center;
                font-weight: 800; font-size: 52px; opacity: 0; box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 18px 40px rgba(0,0,0,0.14); }}
    #v15-cur {{ position: absolute; left: 960px; top: 470px; width: 56px; height: 72px; opacity: 0; }}
""")
s.html.append(f'<div class="v15-opt ui" id="v15-o1" style="left: 330px">make it</div><div class="v15-opt ui" id="v15-o2" style="left: 1030px">embarrass myself</div><div id="v15-cur">{CURSOR}</div>')
o = s.L(TW("b80", "make"))
s.tw("#v15-o1", "{ opacity: 0, y: 40 }", "{ opacity: 1, y: 0 }", o, 0.45, "back.out(1.6)")
s.tw("#v15-o2", "{ opacity: 0, y: 40 }", "{ opacity: 1, y: 0 }", s.L(TW("b80", "embarrass")), 0.45, "back.out(1.6)")
s.js += [f'tl.fromTo("#v15-cur", {{ opacity: 0, x: 0 }}, {{ opacity: 1, x: -300, duration: 0.6, ease: "power2.inOut" }}, {r(o + 0.2)});',
         f'tl.to("#v15-cur", {{ x: 400, duration: 0.6, ease: "power2.inOut" }}, {r(s.L(TW("b80", "embarrass")) + 0.1)});',
         f'tl.to(["#v15-o1", "#v15-o2"], {{ backgroundColor: "{RED}", color: "#fff", duration: 0.2 }}, {s.L(T("b81"))});',
         f'tl.to(["#v15-o1", "#v15-o2", "#v15-cur"], {{ opacity: 0, filter: "blur(8px)", duration: 0.2 }}, {r(s.L(T("b82")) - 0.1)});']
sfx("click", T("b81"), 0.2)
s.line("b81"); s.meme("hyped.mp4", TW("b81", "entertaining"), T("b82") - 0.1, "c")
s.line("b82"); s.pills([("HERE", T("b82")), ("TIKTOK", TW("b82", "TikTok")), ("X", TW("b82", "X")), ("INSTA", TW("b82", "Insta"))], 330, T("b84") - 0.1, size=52)
s.line("b83"); s.pills([("LINK IN BIO", TW("b83", "link"))], 500, T("b84") - 0.1, size=52, red_last=True)
s.line("b84")
qcard = (f'<div class="pane ui"><div style="padding:24px 32px;border-bottom:2px solid #efefec;font-weight:800;font-size:32px">Comments</div>'
         f'<div style="padding:34px"><div style="font-size:26px;font-weight:700;color:{RED};letter-spacing:0.1em">PINNED</div>'
         f'<div style="font-weight:800;font-size:48px;line-height:1.2;margin-top:12px">What&rsquo;s the scariest Roblox game you&rsquo;ve ever played?</div></div></div>')
s.card(260, 120, 760, 470, -2, T("b84"), T("b86") + 1.2, inner=qcard, tilt=10, pad=False)
s.line("b85"); s.meme("b_scared.mp4", TW("b85", "scariest"), T("b86"), "r")
s.line("b86")
s.line("b87"); s.pills([("EP 02", T("b87")), ("THE FIRST BUILD", TW("b87", "built"))], 330, TW("b88", "first"), size=56, red_last=True)
s.card(560, 100, 800, 500, 1, TW("b88", "broke") - 1.1, TW("b88", "broke") + 0.05, "b_boom.mp4", hard=True, tilt=-6)
s.line("b88")
# the last word: hard cut to black
s.css.append(f"""#v15-end {{ position: absolute; inset: -200px; background: {INK}; opacity: 0; }}
    #v15-endw {{ position: absolute; left: 0; right: 0; top: 380px; text-align: center; color: #fff; font-weight: 900; font-style: italic; font-size: 220px; opacity: 0; }}""")
s.html.append(f'<div id="v15-end" data-layout-ignore></div><div id="v15-endw" data-layout-allow-overlap>broke<span style="color:{RED}">.</span></div>')
e = s.L(TW("b88", "broke"))
s.js += [f'tl.set(["#v15-end", "#v15-endw"], {{ opacity: 1 }}, {e});']
sfx("glitch-1", TW("b88", "broke"), 0.25)

# ============================================================== cameras, whips, write
for sc in SCENES:
    push, drift = (0.06, -40) if SCENES.index(sc) % 2 == 0 else (0.05, 30)
    sc.js.insert(0, f'tl.fromTo("#{sc.sid}-cam", {{ scale: 1, x: 0 }}, {{ scale: {1 + push}, x: {drift}, duration: {sc.dur}, ease: "none" }}, 0);')
    i = SCENES.index(sc)
    if sc.whip:
        sc.js.append(f'tl.fromTo("#{sc.sid}-whip", {{ x: 380, filter: "blur(22px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.24, ease: "power3.out" }}, 0);')
        sfx("whoosh-short", sc.t0, 0.2)
    if i + 1 < len(SCENES) and SCENES[i + 1].whip:
        sc.js.append(f'tl.fromTo("#{sc.sid}-whip", {{ x: 0, filter: "blur(0px)" }}, {{ x: -380, filter: "blur(22px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {r(sc.dur - 0.16)});')
    sc.write()

# ============================================================== index.html
hosts = "\n".join(f'      <div id="{s.sid}" data-composition-id="{s.sid}" data-composition-src="compositions/{s.sid}.html" data-start="{s.t0}" data-duration="{s.dur}" '
                  f'data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index: 2"></div>' for s in SCENES)
lanes, audios = [], []
for sid_, name, t, vol in sorted(SFX, key=lambda x: x[2]):
    start = r(max(0, t + 0.033 - ONSET.get(name, 0.05)))
    import subprocess
    dur = 1.0 if name not in ("click", "pop", "whoosh-short") else {"click": 0.366, "pop": 0.72, "whoosh-short": 0.575}[name]
    lane = next((k for k, e in enumerate(lanes) if e <= start), None)
    if lane is None:
        lanes.append(0); lane = len(lanes) - 1
    lanes[lane] = start + dur
    audios.append(f'      <audio id="{sid_}" class="clip" src="assets/sfx/{name}.mp3" data-start="{start}" data-duration="{dur}" data-track-index="{5 + lane}" data-volume="{vol}"></audio>')
music = ""
if (ROOT / "assets/music/score.mp3").exists():   # made by tools/score.py
    music = f'      <audio id="music" class="clip" src="assets/music/score.mp3" data-start="0" data-duration="{END}" data-track-index="4" data-volume="1"></audio>'
index = (ROOT / "tools/index.tmpl.html").read_text()
index = index.replace("{{END}}", str(END)).replace("{{HOSTS}}", hosts).replace("{{SFX}}", "\n".join(audios)).replace("{{MUSIC}}", music)
index = index.replace("{{VOLEN}}", str(r(W[-1]["e"] + 0.4)))
(ROOT / "index.html").write_text(index)
print(f"aligned {matched}/{len(DISPLAY)} script words to audio; {len(SCENES)} scenes; {len(SFX)} sfx; length {END}s")
for sc in SCENES:
    print(f"  {sc.sid}: {sc.t0:7.2f} - {sc.t1:7.2f}  ({sc.dur:5.2f}s)")
