#!/usr/bin/env python3
"""Devlog 2 (#03): build the full index.html from the approved opener (tools/opener.html) + KC's VO lines placed on footage.

Timeline: VO time -> video time. Opener 0-5.42 (VO 0-5.42), roar 5.42-8.72, TikTok line at +3.35,
lock-in line at +3.35, the "Devlog 2 / Devlog 1 in bio" line (VO 18.5-23.8) is cut, everything from VO 24.6 on at -3.1.
src.mp4 = KC's 2:00 cut (1080p, muted); parkour-long.mp4 = KC's parkour, PC crop, starts at clip 0:52.
"""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / "tools/opener.html").read_text()
END = 86.2

# --- opener fixes -----------------------------------------------------------------------------------------------
html = html.replace('muted playsinline style="left:1400px"></video></div>', 'muted playsinline style="left:1400px"></video>')
html = html.replace('data-duration="13.8" data-width', f'data-duration="{END}" data-width')
html = html.replace('<div id="set2" class="scene clip" data-start="8.72" data-duration="5.08"', '<div id="set2" class="scene clip" data-start="8.72" data-duration="8.58"')
html = html.replace('src="assets/footage/parkour-pc.mp4" data-start="8.72" data-duration="5.08"',
                    'src="assets/footage/parkour-long.mp4" data-start="8.72" data-duration="8.58" data-media-start="6"')
for i, t in [(1, 10.0), (2, 10.8), (3, 11.4), (4, 12.2)]:
    html = re.sub(rf'(id="tt{i}"[^>]*data-duration=")[0-9.]+', lambda m: m.group(1) + f"{round(14.1 - t, 2)}", html)
html = html.replace("tl.fromTo(\"#pcwin, #parkour\", { scale: 1.0 }, { scale: 1.06, duration: 5.08",
                    "tl.fromTo(\"#pcwin, #parkour\", { scale: 1.0 }, { scale: 1.06, duration: 8.58")

els, tws, aud = [], [], []
track = [20]
def tr():
    track[0] += 1
    return track[0]

def clip(cid, t0, t1, media, push=1.06, src="assets/footage/src.mp4", extra=""):
    els.append(f'<video id="{cid}" class="clip full" src="{src}" data-start="{t0}" data-duration="{round(t1-t0,2)}" '
               f'data-media-start="{media}" data-track-index="{tr()}" muted playsinline {extra}></video>')
    if push:
        tws.append(f'tl.fromTo("#{cid}", {{ scale: 1.0 }}, {{ scale: {push}, duration: {round(t1-t0,2)}, ease: "none" }}, {t0});')

def div(did, t0, t1, inner, cls="ov", style=""):
    els.append(f'<div id="{did}" class="clip {cls}" data-start="{t0}" data-duration="{round(t1-t0,2)}" data-track-index="{tr()}" style="{style}">{inner}</div>')

def sfx(name, t, vol=0.2, dur=1.0):
    aud.append(f'<audio id="sx{len(aud)}" class="clip" src="assets/sfx/{name}.mp3" data-start="{t}" data-duration="{dur}" data-track-index="{tr()}" data-volume="{vol}"></audio>')

def vo(vid, t0, m0, m1):
    aud.append(f'<audio id="{vid}" class="clip" src="assets/voice/vo-chain.wav" data-start="{t0}" data-media-start="{m0}" data-duration="{round(m1-m0,2)}" data-track-index="3" data-volume="1"></audio>')

def chip(cid, t0, t1, text, left=90, top=900, dark=True):
    div(cid, t0, t1, f'<div class="chip{" dark" if dark else ""}" id="{cid}-c" style="left:{left}px;top:{top}px">{text}</div>')
    tws.append(f'tl.fromTo("#{cid}-c", {{ opacity: 0, y: 30, scale: 0.9 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(2)" }}, {t0});')
    sfx("pop", t0, 0.14, 0.5)

def pc(pid, t0, t1, media, blur=False):
    div(f"{pid}-set", t0, t1, f'<div class="pcwin" id="{pid}-win"><div class="pcbar"><div class="dot" style="left:20px;background:#ff5f57"></div>'
        f'<div class="dot" style="left:46px;background:#febc2e"></div><div class="dot" style="left:72px;background:#28c840"></div>'
        f'<div class="pctitle" data-layout-ignore>VividKC1</div></div></div>', cls="scene setbg")
    els.append(f'<video id="{pid}-v" class="clip pcvid" src="assets/footage/parkour-long.mp4" data-start="{t0}" data-duration="{round(t1-t0,2)}" '
               f'data-media-start="{media}" data-track-index="{tr()}" muted playsinline></video>')
    tws.append(f'tl.fromTo("#{pid}-win, #{pid}-v", {{ scale: 1.0 }}, {{ scale: 1.06, duration: {round(t1-t0,2)}, ease: "none" }}, {t0});')
    if blur:
        tws.append(f'tl.set("#{pid}-win, #{pid}-v", {{ filter: "brightness(0.8) blur(4px)" }}, {t0});')

VO2 = -3.1  # offset for everything from VO 24.6 on

# --- 13.9-17.3  "lock in for 2027" over the parkour ---------------------------------------------------------------
vo("voC", 13.85, 10.45, 17.95)
tws.append('tl.to("#tt1, #tt2, #tt3, #tt4", { y: -1200, rotation: "+=12", duration: 0.35, ease: "power3.in", stagger: 0.04 }, 13.6);')
div("lockin", 14.1, 17.3, '<div class="kt" id="lk1">Lock in for</div><div class="kt huge" id="lk2"><em>2027</em></div>', cls="ov kwrap")
tws.append('tl.fromTo("#lk1", { opacity: 0, y: 60, scale: 0.7 }, { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "back.out(2.4)" }, 14.6);')
tws.append('tl.fromTo("#lk2", { opacity: 0, scale: 2.2, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.3, ease: "back.out(1.8)" }, 15.35);')
tws.append('tl.to("#pcwin, #parkour", { filter: "brightness(0.75) blur(5px)", duration: 0.3 }, 14.1);')
sfx("whoosh-short", 13.55, 0.25, 0.6); sfx("click", 14.6, 0.16, 0.4); sfx("impact-bass-1", 15.35, 0.32)

# --- 17.3-21.5  Apostates Studios sting lands on "Apostates" -------------------------------------------------------
els.append(f'<video id="apos" class="clip full" src="assets/footage/apostates-logo.mp4" data-start="17.3" data-duration="4.2" data-track-index="{tr()}" data-has-audio="true" data-volume="0.6" playsinline></video>')

# --- 21.5-24.9  "animated the Monster Rig" ---------------------------------------------------------------------------
vo("voE", 21.5, 24.55, 77.95)
clip("a1", 21.5, 22.6, 6.0); clip("a2", 22.6, 23.7, 9.0); clip("a3", 23.7, 24.9, 10.0)
sfx("whoosh-short", 21.42, 0.25, 0.6)
# --- 24.9-30.4  "The monster is a skinwalker with over 20 animations, why not?" -- fast montage + 24 slam
for k, (t0, t1, m) in enumerate([(24.9, 25.75, 14.0), (25.75, 26.6, 22.0), (26.6, 27.35, 26.2), (27.35, 28.1, 30.0),
                                  (28.1, 28.75, 38.0), (28.75, 29.35, 41.0), (29.35, 30.4, 42.2)]):
    clip(f"m{k}", t0, t1, m, push=1.1)
    sfx("click", t0, 0.12, 0.4)
div("n24", 27.4, 30.4, '<div id="n24n">24</div><div id="n24t">animations. <em>why not?</em></div>', cls="ov n24wrap")
tws.append('tl.fromTo("#n24n", { opacity: 0, scale: 3, rotation: -8 }, { opacity: 1, scale: 1, rotation: -4, duration: 0.3, ease: "back.out(1.6)" }, 27.4);')
tws.append('tl.fromTo("#n24t", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }, 29.1);')
sfx("impact-bass-2", 27.4, 0.35, 1.5)

# --- 30.4-37.9  "you walk a night shift at a camp... something goes terribly wrong" -------------------------------
clip("fp", 30.4, 35.9, 106.0, push=1.08)
chip("c-shift", 33.0, 35.9, 'Night shift. <em>Pinewood Camp.</em>', left=640, top=860)
clip("wrong", 35.9, 37.9, 44.8, push=1.15)
sfx("impact-bass-2", 36.6, 0.4, 1.5); sfx("whoosh-short", 30.32, 0.22, 0.6)
tws.append('tl.fromTo("#wrong", { x: 0 }, { x: 0, keyframes: { x: [0, 16, -12, 8, -4, 0] }, duration: 0.4, ease: "none" }, 36.6);')

# --- 37.9-40.6  Fears to Fathom card (no trailer clip: text card) -----------------------------------------------
div("f2f", 37.9, 40.6, '<div class="card fcard" id="f2f-img"><img src="assets/richard.jpg" alt=""></div>'
    '<div id="f2f-t"><div class="small">inspired by</div><div class="f2fbig"><em>Fears to Fathom</em></div>'
    '<div class="small">the realistic character look</div><div class="credit">Fears to Fathom by Rayll</div></div>', cls="scene setbg")
tws.append('tl.fromTo("#f2f-img", { opacity: 0, x: -200, rotation: -8 }, { opacity: 1, x: 0, rotation: -3, duration: 0.4, ease: "expo.out" }, 37.9);')
tws.append('tl.fromTo("#f2f-t", { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: 0.4, ease: "expo.out" }, 38.2);')
sfx("whoosh-short", 37.82, 0.25, 0.6)

# --- 40.6-43.6  NPCs -------------------------------------------------------------------------------------------------
for k, (t0, t1, m) in enumerate([(40.6, 41.05, 82.2), (41.05, 41.5, 85.0), (41.5, 41.95, 89.6), (41.95, 42.4, 96.6)]):
    clip(f"npc{k}", t0, t1, m, push=1.04); sfx("click", t0, 0.12, 0.4)
clip("lineup", 42.4, 43.6, 102.0)
# --- 43.6-46.9  graphics and textures: BEFORE -> THE CAMP NOW --------------------------------------------------------
clip("before", 43.6, 45.1, 56.2)
clip("campnow", 45.1, 46.9, 59.2, push=1.08)
sfx("whoosh-short", 45.02, 0.28, 0.6)

# --- 46.9-60.6  AI section, over the camp the team built -------------------------------------------------------------
clip("ai1", 46.9, 50.7, 64.0); clip("ai2", 50.7, 53.0, 68.2); clip("ai3", 53.0, 54.8, 72.0)
clip("ai4", 54.8, 58.6, 74.0); clip("ai5", 58.6, 60.6, 78.0)
chip("c-ai1", 47.5, 50.6, 'Yes, we use <em>AI</em> as a dev tool.', top=70)
chip("c-ai2", 50.9, 53.0, 'We tried it on other stuff.', top=70)
chip("c-ai3", 53.0, 54.7, 'People didn\'t like that. <em>Fair.</em>', top=70)
chip("c-ai4", 55.0, 60.5, 'A real dev builds it. <em>AI makes him faster.</em>', top=70)

# --- 60.6-65.2  "lucky if it comes out in January" -- calendar over parkour ----------------------------------------
pc("pc2", 60.6, 65.2, 22.0, blur=True)
days = "".join(f'<div class="d">{d}</div>' for d in range(1, 32))
div("cal", 60.6, 65.2, f'<div class="card calcard" id="calc"><div class="calh">JANUARY <em>2027</em></div><div class="grid">{days}</div>'
    '<div class="stamp" id="calq">?</div></div>', cls="ov")
tws.append('tl.fromTo("#calc", { opacity: 0, y: 300, rotation: 6 }, { opacity: 1, y: 0, rotation: -2, duration: 0.4, ease: "back.out(1.5)" }, 61.0);')
tws.append('tl.fromTo("#calq", { opacity: 0, scale: 3, rotation: -30 }, { opacity: 1, scale: 1, rotation: -12, duration: 0.25, ease: "back.out(2)" }, 64.2);')
sfx("whoosh-short", 60.52, 0.25, 0.6); sfx("pop", 61.0, 0.14, 0.5); sfx("impact-bass-1", 64.2, 0.3)

# --- 65.2-68.2  "all our December progress" rapid recap ---------------------------------------------------------------
for k, (t0, t1, m) in enumerate([(65.2, 65.7, 4.0), (65.7, 66.15, 27.0), (66.15, 66.6, 60.5), (66.6, 67.05, 69.0),
                                  (67.05, 67.5, 103.0), (67.5, 68.2, 108.0)]):
    clip(f"rc{k}", t0, t1, m, push=1.08); sfx("click", t0, 0.12, 0.4)
chip("c-dec", 65.8, 68.2, 'December, <em>done.</em>', top=70)

# --- 68.2-74.2  suggestions + Discord over the parkour ---------------------------------------------------------------
pc("pc3", 68.2, 74.2, 13.0, blur=True)
div("cmt", 69.6, 74.2, '<div class="card cmtcard" id="cmtc"><div class="cmth">Comments</div><div class="cmtl">Drop your <em>suggestions</em> here</div></div>', cls="ov")
div("dsc", 72.1, 74.2, '<div class="card dsccard" id="dscc"><div class="dsch">Join the <em>Discord</em></div><div class="dscl">Apostates Studios · link in the description</div></div>', cls="ov")
tws.append('tl.fromTo("#cmtc", { opacity: 0, y: 200, rotation: -6 }, { opacity: 1, y: 0, rotation: -3, duration: 0.35, ease: "back.out(1.6)" }, 69.6);')
tws.append('tl.fromTo("#dscc", { opacity: 0, y: 200, rotation: 6 }, { opacity: 1, y: 0, rotation: 2, duration: 0.35, ease: "back.out(1.6)" }, 72.1);')
sfx("whoosh-short", 68.12, 0.25, 0.6); sfx("pop", 69.6, 0.16, 0.5); sfx("pop", 72.1, 0.16, 0.5)

# --- 74.2-80.2  The Last Shift flashlight sting ("Bye!" at 74.44) --------------------------------------------------
els.append(f'<video id="lsl" class="clip full" src="assets/footage/lastshift-logo.mp4" data-start="74.2" data-duration="6" data-track-index="{tr()}" data-has-audio="true" data-volume="0.7" playsinline></video>')

# --- 80.2-86.2  end screen (YouTube end-screen elements go on the empty slots) ------------------------------------
div("end", 80.2, END, '<div class="slot" id="slot1"><span>Devlog 1</span></div><div class="slot round" id="slot2"><span>Subscribe</span></div>'
    '<div id="endt">Join the <em>Discord</em> · link in the description</div>', cls="scene setbg")
tws.append('tl.fromTo("#slot1, #slot2, #endt", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.1 }, 80.3);')

CSS = """
      .full { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
      .ov { position: absolute; inset: 0; z-index: 7; }
      .setbg { background: radial-gradient(ellipse at 30% 20%, #f7f5ef 0%, #ecebe7 55%, #dedcd5 100%); }
      .chip { position: absolute; padding: 18px 34px; border-radius: 60px; background: #fff; font-weight: 700; font-size: 44px; white-space: nowrap;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08), 0 14px 30px rgba(0,0,0,0.22); }
      .chip.dark { background: rgba(10,10,10,0.86); color: #fff; }
      .chip em { color: #ff5a4e; font-style: italic; }
      .card { position: absolute; background: #fbf9f3; border-radius: 26px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 16px 34px rgba(0,0,0,0.14), 0 44px 90px rgba(0,0,0,0.16); }
      .kwrap { text-align: center; }
      .kt { position: absolute; left: 0; right: 0; top: 300px; color: #fff; font-weight: 800; font-size: 110px; letter-spacing: -0.03em; text-shadow: 0 8px 40px rgba(0,0,0,0.35); }
      .kt.huge { top: 420px; font-size: 300px; line-height: 1; }
      .kt em { color: #ff3b2f; font-style: italic; }
      .n24wrap { }
      #n24n { position: absolute; right: 120px; top: 90px; font-weight: 900; font-size: 360px; line-height: 1; color: #ff3b2f; letter-spacing: -0.04em;
              text-shadow: 0 12px 50px rgba(0,0,0,0.6); }
      #n24t { position: absolute; right: 130px; top: 470px; font-weight: 800; font-size: 64px; color: #fff; text-shadow: 0 6px 30px rgba(0,0,0,0.6); }
      #n24t em { color: #ff3b2f; }
      .fcard { left: 250px; top: 150px; width: 560px; height: 700px; padding: 14px; overflow: hidden; }
      .fcard img { width: 100%; height: 100%; object-fit: cover; border-radius: 16px; }
      #f2f-t { position: absolute; left: 920px; top: 330px; color: #141414; }
      #f2f-t .small { font-weight: 500; font-size: 50px; color: #555; }
      .f2fbig { font-weight: 800; font-size: 118px; letter-spacing: -0.03em; line-height: 1.1; margin: 6px 0 14px; }
      .f2fbig em { color: #C92A20; }
      .credit { margin-top: 40px; font-weight: 500; font-size: 30px; color: #888; }
      .pcwin { position: absolute; left: 290px; top: 118px; width: 1340px; height: 800px; border-radius: 20px; overflow: hidden; background: #141414; transform-origin: 670px 422px;
               box-shadow: 0 2px 4px rgba(0,0,0,0.06), 0 18px 40px rgba(0,0,0,0.16), 0 50px 100px rgba(0,0,0,0.18); }
      .pcbar { position: absolute; left: 0; right: 0; top: 0; height: 46px; background: #1d1d1f; }
      .pctitle { position: absolute; left: 0; right: 0; top: 11px; text-align: center; color: #9a9a9e; font-weight: 600; font-size: 20px; }
      .pcvid { position: absolute; left: 290px; top: 164px; width: 1340px; height: 754px; object-fit: cover; border-radius: 0 0 20px 20px; transform-origin: 670px 376px; }
      .calcard { left: 560px; top: 150px; width: 800px; height: 760px; padding: 40px 50px; box-sizing: border-box; }
      .calh { font-weight: 800; font-size: 76px; letter-spacing: -0.02em; margin-bottom: 26px; }
      .calh em { color: #C92A20; font-style: italic; }
      .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; }
      .grid .d { height: 78px; border-radius: 12px; background: #efede6; font-weight: 700; font-size: 30px; color: #777; padding: 8px 12px; box-sizing: border-box; }
      .stamp { position: absolute; right: 60px; top: 230px; width: 300px; height: 300px; border: 14px solid #C92A20; border-radius: 50%; color: #C92A20;
               font-weight: 900; font-size: 240px; line-height: 272px; text-align: center; background: rgba(251,249,243,0.85); }
      .cmtcard { left: 240px; top: 250px; width: 700px; padding: 40px 50px; box-sizing: border-box; }
      .cmth { font-weight: 700; font-size: 34px; color: #888; margin-bottom: 14px; }
      .cmtl { font-weight: 800; font-size: 62px; letter-spacing: -0.02em; line-height: 1.1; }
      .cmtl em, .dsch em { color: #C92A20; font-style: italic; }
      .dsccard { left: 1000px; top: 460px; width: 720px; padding: 44px 50px; box-sizing: border-box; background: #1e1f22; color: #fff; }
      .dsch { font-weight: 800; font-size: 76px; letter-spacing: -0.02em; }
      .dsch em { color: #8ea1ff; }
      .dscl { margin-top: 14px; font-weight: 500; font-size: 32px; color: #b5b9c2; }
      .slot { position: absolute; left: 230px; top: 250px; width: 880px; height: 495px; border-radius: 24px; border: 6px dashed #c9c6bd;
              display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 48px; color: #aaa59a; }
      .slot.round { left: 1270px; top: 340px; width: 420px; height: 420px; border-radius: 50%; }
      #endt { position: absolute; left: 0; right: 0; top: 860px; text-align: center; font-weight: 700; font-size: 52px; color: #141414; }
      #endt em { color: #C92A20; font-style: italic; }
"""
html = html.replace("    </style>", CSS + "    </style>")
html = html.replace("      <!-- audio -->", "      " + "\n      ".join(els) + "\n\n      <!-- audio -->\n      " + "\n      ".join(aud))
html = html.replace('      window.__timelines["main"] = tl;', "      " + "\n      ".join(tws) + '\n      window.__timelines["main"] = tl;')
(ROOT / "index.html").write_text(html)
print("ok", len(els), "elements", len(aud), "audio", len(tws), "tweens")
