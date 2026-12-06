// PLAY-DOH cast (video 4) — five NEW characters, none shares a head shape, build, hair or outfit with defs/defs2/defs3.
// KAY: 1950s nursery teacher. Long oval head, auburn wave bob + red clip, mint cardigan, Peter-Pan collar, navy plaid skirt.
// JOE: salesman brother-in-law. Wide square jaw, balding comb-over, wire glasses, walrus moustache, brown 3-piece suit.
// TOMMY: small round head, ginger cowlick, freckles, gap grin, blue-white striped tee + red suspenders.
// LUCY: pear head, black hair with two puff pigtails + yellow ribbons, yellow pinafore over white shirt.
// BENNY: broad chubby head, blond bowl cut, thick round glasses, orange sweater with green chest stripe.
import { INK, lighten, darken, spline, f } from "./char.js";
const J = (s1, s2) => s1 + s2.replace(/^M/, " L") + "Z";

const kayHair = "#8a3a1e";
export const kay = {
  name: "Kay", headW: 212, headH: 266, chinTaper: 0.22, chinDrop: 0.03, overlap: 0.14, faceShift: 0.02,
  torsoProfile: [0.54, 0.72, 0.66, 0.84, 1.02, 1.12], torsoH: 268, leg: 206, stance: 0.14, knee: 0.01,
  skin: "#f1c9a5", cloth: "#5fae8e", shoe: "#b8283a", sole: "#f3e6cc",
  eyes: { style: "ring", rx: 0.064, pr: 0.03, lid: 0.12, sp: 0.15, y: 0.55, browY: 0.42, browLen: 0.15, browT: 0.03, browCol: "#5a2414", mw: 0.13, mt: 0.034, mouthCol: "#a8283c", lash: true },
  arms: { L: { e: [-0.16, 0.4], h: [-0.08, 0.78], hr: 1.4 }, R: { e: [0.16, 0.4], h: [0.08, 0.78], hr: 1.4 } },
  hairBack: ({ a, b, hx, hy, spline, lwHead, INK, f }) => {
    const pts = []; const n = 20; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; const s = Math.sin(t); const r = 1.12 + 0.05 * Math.sin(i * 3.1) + (s > 0.3 ? 0.06 : 0); pts.push([hx + a * r * Math.cos(t), hy - b * 0.02 + b * (s > 0 ? 0.74 : 1.06) * s * r]); }
    return `<path d="${spline(pts, true)}" fill="${kayHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>`;
  },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const outer = "M" + [[hx + a * 1.06, hy + b * 0.05], ...[350, 320, 290, 262, 236, 212, 190].map((d, i) => ph(rad(d), 1.09 + 0.05 * (i % 2))), [hx - a * 1.06, hy + b * 0.08]].map((p) => f(p[0]) + "," + f(p[1])).join(" L");
    const line = [[hx - a * 1.0, hy + b * 0.02], [hx - a * 0.7, hy - b * 0.46], [hx - a * 0.1, hy - b * 0.6], [hx + a * 0.3, hy - b * 0.5], [hx + a * 0.55, hy - b * 0.62], [hx + a * 1.0, hy - b * 0.18]];
    let s = `<path d="${J(outer, spline(line, false))}" fill="${kayHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(hx - a * 0.6)},${f(hy - b * 0.78)} Q${f(hx - a * 0.1)},${f(hy - b * 0.95)} ${f(hx + a * 0.35)},${f(hy - b * 0.72)}" fill="none" stroke="#c0623a" stroke-width="${f(lwHead * 0.45)}" stroke-linecap="round" opacity="0.8"/>`;
    s += `<rect x="${f(hx + a * 0.42)}" y="${f(hy - b * 0.72)}" width="${f(a * 0.34)}" height="${f(b * 0.1)}" rx="${f(b * 0.04)}" transform="rotate(-24 ${f(hx + a * 0.6)} ${f(hy - b * 0.67)})" fill="#d8344a" stroke="${INK}" stroke-width="${f(lwHead * 0.45)}"/>`;
    return s;
  },
  faceExtra: ({ W, H, hx, hy }) => `<ellipse cx="${f(hx - 0.25 * W)}" cy="${f(hy + 0.12 * H)}" rx="${f(0.055 * W)}" ry="${f(0.03 * W)}" fill="#e98b8b" opacity="0.45"/><ellipse cx="${f(hx + 0.29 * W)}" cy="${f(hy + 0.12 * H)}" rx="${f(0.055 * W)}" ry="${f(0.03 * W)}" fill="#e98b8b" opacity="0.45"/>`,
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, lighten, P }) => {
    const sk = torsoTop + 0.58 * torsoH; // skirt starts at the waist
    let s = `<rect x="${f(-0.2 * W)}" y="${f(torsoTop - 8)}" width="${f(0.4 * W)}" height="${f(0.58 * torsoH)}" fill="#fbf6ea" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    for (const k of [0.18, 0.3, 0.42]) s += `<circle cx="0" cy="${f(torsoTop + k * torsoH)}" r="${f(0.022 * W)}" fill="#fffdf6" stroke="${INK}" stroke-width="${f(lwBody * 0.35)}"/>`;
    for (const s2 of [-1, 1]) {
      s += `<path d="M${f(s2 * 0.2 * W)},${f(torsoTop - 8)} L${f(s2 * 0.13 * W)},${f(sk)} L${f(s2 * 0.6 * W)},${f(sk)} L${f(s2 * 0.6 * W)},${f(torsoTop - 8)}Z" fill="${P.cloth}" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
      s += `<rect x="${f(s2 * 0.3 * W - 0.07 * W)}" y="${f(torsoTop + 0.42 * torsoH)}" width="${f(0.14 * W)}" height="${f(0.1 * torsoH)}" rx="3" fill="${darken(P.cloth, 0.12)}" stroke="${INK}" stroke-width="${f(lwBody * 0.45)}"/>`;
      for (const k of [0.16, 0.3, 0.44]) s += `<circle cx="${f(s2 * 0.15 * W)}" cy="${f(torsoTop + k * torsoH)}" r="${f(0.016 * W)}" fill="#f6efe0" stroke="${INK}" stroke-width="${f(lwBody * 0.3)}"/>`;
      s += `<path d="M${f(s2 * 0.02 * W)},${f(torsoTop - 6)} Q${f(s2 * 0.14 * W)},${f(torsoTop + 0.13 * torsoH)} ${f(s2 * 0.22 * W)},${f(torsoTop - 2)}" fill="#ffffff" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    }
    s += `<rect x="${f(-2 * W)}" y="${f(sk)}" width="${f(4 * W)}" height="${f(torsoH)}" fill="#2b3a6b"/>`;
    for (let i = -6; i <= 6; i++) s += `<path d="M${f(i * 0.09 * W)},${f(sk)} L${f(i * 0.11 * W)},${f(torsoBottom + 20)}" stroke="#4a5d9a" stroke-width="${f(lwBody * 0.45)}" opacity="0.8"/>`;
    for (const k of [0.15, 0.5, 0.85]) s += `<path d="M${f(-W)},${f(sk + k * 0.42 * torsoH)} H${f(W)}" stroke="#b8283a" stroke-width="${f(lwBody * 0.35)}" opacity="0.65"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(sk - 0.035 * torsoH)}" width="${f(4 * W)}" height="${f(0.05 * torsoH)}" fill="#1d2748" stroke="${INK}" stroke-width="${f(lwBody * 0.45)}"/>`;
    s += `<circle cx="${f(-0.27 * W)}" cy="${f(torsoTop + 0.12 * torsoH)}" r="${f(0.03 * W)}" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.35)}"/>`;
    return s;
  },
};

const joeSuit = "#7b5133";
export const joe = {
  name: "Joe", headW: 250, headH: 232, chinTaper: -0.1, chinDrop: 0.06, overlap: 0.15, faceShift: -0.02,
  torsoProfile: [0.72, 0.96, 1.1, 1.12, 1.0, 0.78], torsoH: 262, leg: 220, stance: 0.2, knee: -0.01,
  skin: "#e3a888", cloth: joeSuit, shoe: "#231b17", sole: "#3a2f28",
  eyes: { style: "solid", sp: 0.16, y: 0.5, browY: 0.38, browLen: 0.2, browT: 0.055, browCol: "#5a5450", mw: 0.16, mt: 0.036, mouthY: 0.76,
    mustache: ({ mx, my, W, INK }) => `<path d="M${f(mx)},${f(my - 0.06 * W)} C${f(mx - 0.1 * W)},${f(my - 0.11 * W)} ${f(mx - 0.22 * W)},${f(my - 0.06 * W)} ${f(mx - 0.25 * W)},${f(my + 0.02 * W)} C${f(mx - 0.16 * W)},${f(my - 0.01 * W)} ${f(mx - 0.06 * W)},${f(my - 0.0 * W)} ${f(mx)},${f(my - 0.02 * W)} C${f(mx + 0.06 * W)},${f(my - 0.0 * W)} ${f(mx + 0.16 * W)},${f(my - 0.01 * W)} ${f(mx + 0.25 * W)},${f(my + 0.02 * W)} C${f(mx + 0.22 * W)},${f(my - 0.06 * W)} ${f(mx + 0.1 * W)},${f(my - 0.11 * W)} ${f(mx)},${f(my - 0.06 * W)}Z" fill="#6e6660" stroke="${INK}" stroke-width="${f(0.012 * W)}" stroke-linejoin="round"/>` },
  glasses: { color: "#c9a24a" },
  arms: { L: { e: [-0.24, 0.36], h: [-0.14, 0.72], hr: 1.6 }, R: { e: [0.24, 0.36], h: [0.14, 0.72], hr: 1.6 } },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    let s = "";
    for (const sd of [-1, 1]) { const pts = [ph(rad(sd < 0 ? 200 : 340), 1.0), ph(rad(sd < 0 ? 186 : 354), 1.1), ph(rad(sd < 0 ? 172 : 8), 1.08), ph(rad(sd < 0 ? 160 : 20), 0.98), ph(rad(sd < 0 ? 176 : 4), 0.9), ph(rad(sd < 0 ? 198 : 342), 0.92)]; s += `<path d="${spline(pts, true)}" fill="#7d7570" stroke="${INK}" stroke-width="${f(lwHead * 0.8)}" stroke-linejoin="round"/>`; }
    for (const k of [-0.1, 0.05, 0.2]) s += `<path d="M${f(hx - a * 0.75)},${f(hy - b * (0.6 - k * 0.3))} Q${f(hx)},${f(hy - b * (1.02 - k * 0.2))} ${f(hx + a * 0.7)},${f(hy - b * (0.66 - k * 0.3))}" fill="none" stroke="#5e5752" stroke-width="${f(lwHead * 0.32)}" stroke-linecap="round"/>`;
    s += `<path d="M${f(hx - a * 0.35)},${f(hy - b * 0.78)} q${f(a * 0.12)},${f(-b * 0.05)} ${f(a * 0.25)},0" stroke="#fff3df" stroke-width="${f(lwHead * 0.5)}" stroke-linecap="round" opacity="0.55" fill="none"/>`;
    return s;
  },
  faceExtra: ({ W, H, hx, hy, INK }) => `<path d="M${f(hx - 0.04 * W)},${f(hy + 0.0 * H)} q${f(-0.035 * W)},${f(0.09 * H)} ${f(0.02 * W)},${f(0.1 * H)}" fill="none" stroke="#b3725a" stroke-width="${f(0.016 * W)}" stroke-linecap="round"/><ellipse cx="${f(hx)}" cy="${f(hy + 0.45 * H)}" rx="${f(0.12 * W)}" ry="${f(0.02 * W)}" fill="#c98c70" opacity="0.5"/>`,
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, lighten, P }) => {
    let s = `<path d="M${f(-0.2 * W)},${f(torsoTop - 8)} L0,${f(torsoTop + 0.42 * torsoH)} L${f(0.2 * W)},${f(torsoTop - 8)}Z" fill="#fbf7ee" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<path d="M${f(-0.045 * W)},${f(torsoTop + 0.04 * torsoH)} L${f(0.045 * W)},${f(torsoTop + 0.04 * torsoH)} L${f(0.07 * W)},${f(torsoTop + 0.36 * torsoH)} L0,${f(torsoTop + 0.42 * torsoH)} L${f(-0.07 * W)},${f(torsoTop + 0.36 * torsoH)}Z" fill="#b8283a" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    for (const k of [0.12, 0.22, 0.32]) s += `<path d="M${f(-0.05 * W)},${f(torsoTop + k * torsoH)} l${f(0.1 * W)},${f(0.04 * torsoH)}" stroke="#f2c14e" stroke-width="${f(lwBody * 0.45)}"/>`;
    s += `<path d="M${f(-0.24 * W)},${f(torsoTop + 0.1 * torsoH)} L0,${f(torsoTop + 0.44 * torsoH)} L${f(0.24 * W)},${f(torsoTop + 0.1 * torsoH)} L${f(0.3 * W)},${f(torsoBottom - 0.12 * torsoH)} L0,${f(torsoBottom - 0.04 * torsoH)} L${f(-0.3 * W)},${f(torsoBottom - 0.12 * torsoH)}Z" fill="#c8a46a" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}" stroke-linejoin="round"/>`;
    for (const k of [0.55, 0.67, 0.79]) s += `<circle cx="0" cy="${f(torsoTop + k * torsoH)}" r="${f(0.022 * W)}" fill="#5a3d24" stroke="${INK}" stroke-width="${f(lwBody * 0.3)}"/>`;
    s += `<path d="M${f(0.02 * W)},${f(torsoTop + 0.62 * torsoH)} Q${f(0.16 * W)},${f(torsoTop + 0.72 * torsoH)} ${f(0.26 * W)},${f(torsoTop + 0.64 * torsoH)}" fill="none" stroke="#e8c04a" stroke-width="${f(lwBody * 0.5)}"/>`;
    for (const s2 of [-1, 1]) {
      s += `<path d="M${f(s2 * 0.2 * W)},${f(torsoTop - 8)} L${f(s2 * 0.38 * W)},${f(torsoTop + 0.22 * torsoH)} L${f(s2 * 0.27 * W)},${f(torsoTop + 0.3 * torsoH)} L${f(s2 * 0.34 * W)},${f(torsoTop + 0.36 * torsoH)} L${f(s2 * 0.08 * W)},${f(torsoTop + 0.66 * torsoH)} L${f(s2 * 0.08 * W)},${f(torsoBottom + 20)} L${f(s2 * 0.8 * W)},${f(torsoBottom + 20)} L${f(s2 * 0.8 * W)},${f(torsoTop - 8)}Z" fill="${P.cloth}" stroke="${INK}" stroke-width="${f(lwBody * 0.65)}" stroke-linejoin="round"/>`;
      s += `<path d="M${f(s2 * 0.3 * W)},${f(torsoBottom - 0.26 * torsoH)} h${f(s2 * 0.24 * W)}" stroke="${darken(P.cloth, 0.4)}" stroke-width="${f(lwBody * 0.7)}" stroke-linecap="round"/>`;
    }
    s += `<path d="M${f(-0.42 * W)},${f(torsoTop + 0.3 * torsoH)} l${f(0.14 * W)},${f(-0.02 * torsoH)} l${f(-0.02 * W)},${f(0.07 * torsoH)}Z" fill="#f2c14e" stroke="${INK}" stroke-width="${f(lwBody * 0.4)}"/>`;
    for (let i = -8; i <= 8; i++) s += `<path d="M${f(i * 0.1 * W)},${f(torsoTop)} v${f(torsoH)}" stroke="${darken(P.cloth, 0.2)}" stroke-width="${f(lwBody * 0.18)}" opacity="0.5"/>`;
    return s;
  },
};

export const tommy = {
  name: "Tommy", headW: 236, headH: 224, chinTaper: 0.04, chinDrop: 0.0, overlap: 0.12, faceShift: 0.03,
  torsoProfile: [0.6, 0.78, 0.82, 0.8, 0.74, 0.6], torsoH: 198, leg: 152, stance: 0.15, knee: 0.0,
  skin: "#f3cfae", cloth: "#2f6fc0", shoe: "#c8302f", sole: "#ffffff",
  eyes: { style: "ring", rx: 0.08, pr: 0.036, sp: 0.16, y: 0.56, browY: 0.42, browLen: 0.15, browT: 0.045, browCol: "#b4501e", mw: 0.16, mt: 0.036 },
  arms: { L: { e: [-0.16, 0.34], h: [-0.08, 0.66], hr: 1.4 }, R: { e: [0.16, 0.34], h: [0.08, 0.66], hr: 1.4 } },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const pts = [ph(rad(196), 1.0)]; for (let i = 0; i <= 10; i++) pts.push(ph(rad(200 + i * 14), i % 2 ? 1.08 : 1.18));
    pts.push(ph(rad(344), 1.0)); pts.push([hx + a * 0.5, hy - b * 0.55]); pts.push([hx, hy - b * 0.42]); pts.push([hx - a * 0.6, hy - b * 0.5]);
    let s = `<path d="${"M" + pts.map((p) => f(p[0]) + "," + f(p[1])).join(" L") + "Z"}" fill="#d9631f" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(hx + a * 0.1)},${f(hy - b * 1.0)} q${f(a * 0.1)},${f(-b * 0.32)} ${f(a * 0.34)},${f(-b * 0.22)} q${f(-a * 0.16)},${f(b * 0.04)} ${f(-a * 0.2)},${f(b * 0.26)}Z" fill="#d9631f" stroke="${INK}" stroke-width="${f(lwHead * 0.7)}" stroke-linejoin="round"/>`;
    return s;
  },
  faceExtra: ({ W, H, hx, hy }) => { let s = ""; for (const [dx, dy] of [[-0.3, 0.08], [-0.24, 0.12], [-0.33, 0.14], [0.28, 0.08], [0.34, 0.12], [0.26, 0.14]]) s += `<circle cx="${f(hx + dx * W)}" cy="${f(hy + dy * H)}" r="${f(0.012 * W)}" fill="#c0703c" opacity="0.8"/>`; return s; },
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, P }) => {
    let s = ""; for (let i = 0; i < 7; i++) s += `<rect x="${f(-2 * W)}" y="${f(torsoTop + i * 0.16 * torsoH)}" width="${f(4 * W)}" height="${f(0.075 * torsoH)}" fill="#f4f1e8"/>`;
    s += `<path d="M${f(-0.14 * W)},${f(torsoTop - 6)} Q0,${f(torsoTop + 0.1 * torsoH)} ${f(0.14 * W)},${f(torsoTop - 6)}" fill="none" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    for (const s2 of [-1, 1]) s += `<path d="M${f(s2 * 0.2 * W)},${f(torsoTop - 6)} L${f(s2 * 0.15 * W)},${f(torsoBottom + 10)}" stroke="#c8302f" stroke-width="${f(0.055 * W)}"/><circle cx="${f(s2 * 0.19 * W)}" cy="${f(torsoTop + 0.62 * torsoH)}" r="${f(0.028 * W)}" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.35)}"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.22 * torsoH)}" width="${f(4 * W)}" height="${f(0.3 * torsoH)}" fill="#6b5a44" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    return s;
  },
};

const lucyHair = "#1c1214";
export const lucy = {
  name: "Lucy", headW: 226, headH: 240, chinTaper: -0.12, chinDrop: 0.04, overlap: 0.12, faceShift: -0.03,
  torsoProfile: [0.5, 0.66, 0.7, 0.88, 1.04, 1.1], torsoH: 204, leg: 156, stance: 0.12, knee: 0.01,
  skin: "#93603f", cloth: "#f2c230", shoe: "#3a2a5a", sole: "#f1e6d0",
  eyes: { style: "solid", lash: true, sp: 0.16, y: 0.56, browY: 0.43, browLen: 0.14, browT: 0.04, browCol: "#1c1214", mw: 0.14, mt: 0.036, mouthCol: "#4a1420" },
  arms: { L: { e: [-0.14, 0.36], h: [-0.06, 0.68], hr: 1.35 }, R: { e: [0.14, 0.36], h: [0.06, 0.68], hr: 1.35 } },
  hairBack: ({ a, b, hx, hy, spline, lwHead, INK, f }) => {
    let s = ""; for (const sd of [-1, 1]) { const cx = hx + sd * a * 1.18, cy = hy - b * 0.28; const pts = []; for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; const r = a * (0.36 + 0.04 * Math.sin(i * 3)); pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } s += `<path d="${spline(pts, true)}" fill="${lucyHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}"/>`; s += `<path d="M${f(cx - sd * a * 0.3)},${f(cy - b * 0.12)} l${f(sd * -a * 0.16)},${f(-b * 0.12)} l0,${f(b * 0.26)}Z M${f(cx - sd * a * 0.3)},${f(cy - b * 0.12)} l${f(sd * -a * 0.02)},${f(b * 0.26)} l${f(sd * a * 0.16)},${f(-b * 0.04)}Z" fill="#f2c230" stroke="${INK}" stroke-width="${f(lwHead * 0.5)}" stroke-linejoin="round"/>`; }
    return s;
  },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const outer = spline([ph(rad(182), 1.05), ph(rad(220), 1.1), ph(rad(270), 1.12), ph(rad(320), 1.1), ph(rad(358), 1.05)], false);
    const line = [[hx + a * 1.02, hy - b * 0.1], [hx + a * 0.45, hy - b * 0.5], [hx, hy - b * 0.6], [hx - a * 0.45, hy - b * 0.5], [hx - a * 1.02, hy - b * 0.1]];
    return `<path d="${J(outer, spline(line, false))}" fill="${lucyHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}" stroke-linejoin="round"/><path d="M${f(hx)},${f(hy - b * 0.6)} L${f(hx)},${f(hy - b * 1.08)}" stroke="#3b2a2c" stroke-width="${f(lwHead * 0.35)}"/>`;
  },
  faceExtra: ({ W, H, hx, hy }) => `<ellipse cx="${f(hx - 0.28 * W)}" cy="${f(hy + 0.12 * H)}" rx="${f(0.05 * W)}" ry="${f(0.028 * W)}" fill="#c0505a" opacity="0.4"/><ellipse cx="${f(hx + 0.24 * W)}" cy="${f(hy + 0.12 * H)}" rx="${f(0.05 * W)}" ry="${f(0.028 * W)}" fill="#c0505a" opacity="0.4"/>`,
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, P }) => {
    let s = `<rect x="${f(-2 * W)}" y="${f(torsoTop - 8)}" width="${f(4 * W)}" height="${f(0.36 * torsoH)}" fill="#fbf8f0"/>`;
    s += `<path d="M${f(-0.2 * W)},${f(torsoTop + 0.2 * torsoH)} L${f(0.2 * W)},${f(torsoTop + 0.2 * torsoH)} L${f(0.26 * W)},${f(torsoTop + 0.55 * torsoH)} L${f(-0.26 * W)},${f(torsoTop + 0.55 * torsoH)}Z" fill="${P.cloth}" stroke="${INK}" stroke-width="${f(lwBody * 0.55)}"/>`;
    for (const s2 of [-1, 1]) s += `<path d="M${f(s2 * 0.17 * W)},${f(torsoTop + 0.2 * torsoH)} L${f(s2 * 0.26 * W)},${f(torsoTop - 8)}" stroke="${P.cloth}" stroke-width="${f(0.06 * W)}"/><circle cx="${f(s2 * 0.15 * W)}" cy="${f(torsoTop + 0.25 * torsoH)}" r="${f(0.022 * W)}" fill="#fff" stroke="${INK}" stroke-width="${f(lwBody * 0.3)}"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(torsoTop + 0.55 * torsoH)}" width="${f(4 * W)}" height="${f(torsoH)}" fill="${P.cloth}" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<rect x="${f(-0.14 * W)}" y="${f(torsoTop + 0.66 * torsoH)}" width="${f(0.28 * W)}" height="${f(0.16 * torsoH)}" rx="4" fill="${darken(P.cloth, 0.12)}" stroke="${INK}" stroke-width="${f(lwBody * 0.45)}"/>`;
    for (let i = -5; i <= 5; i++) s += `<path d="M${f(i * 0.12 * W)},${f(torsoBottom - 0.05 * torsoH)} q${f(0.06 * W)},${f(0.05 * torsoH)} ${f(0.12 * W)},0" fill="none" stroke="#fff6d0" stroke-width="${f(lwBody * 0.5)}"/>`;
    return s;
  },
};

export const benny = {
  name: "Benny", headW: 262, headH: 222, chinTaper: -0.06, chinDrop: 0.08, overlap: 0.12, faceShift: 0.0,
  torsoProfile: [0.66, 0.92, 1.06, 1.1, 1.0, 0.76], torsoH: 196, leg: 150, stance: 0.18, knee: -0.01,
  skin: "#f6d6b8", cloth: "#e8792a", shoe: "#2d5a3a", sole: "#e8e1d2",
  eyes: { style: "solid", sp: 0.15, y: 0.55, browY: 0.42, browLen: 0.13, browT: 0.035, browCol: "#a77d2c", mw: 0.12, mt: 0.034, rx: 0.05 },
  glasses: { color: "#2a2230" },
  arms: { L: { e: [-0.22, 0.3], h: [-0.12, 0.6], hr: 1.5 }, R: { e: [0.22, 0.3], h: [0.12, 0.6], hr: 1.5 } },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const outer = spline([ph(rad(178), 1.06), ph(rad(205), 1.12), ph(rad(240), 1.14), ph(rad(270), 1.15), ph(rad(300), 1.14), ph(rad(335), 1.12), ph(rad(362), 1.06)], false);
    const line = [[hx + a * 1.04, hy - b * 0.02], [hx + a * 0.6, hy - b * 0.38], [hx, hy - b * 0.4], [hx - a * 0.6, hy - b * 0.38], [hx - a * 1.04, hy - b * 0.02]];
    let s = `<path d="${J(outer, spline(line, false))}" fill="#e9c25a" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}" stroke-linejoin="round"/>`;
    for (let i = -4; i <= 4; i++) s += `<path d="M${f(hx + i * a * 0.2)},${f(hy - b * 0.4 + Math.abs(i) * b * 0.04)} l${f(a * 0.02)},${f(-b * 0.18)}" stroke="#b88d2a" stroke-width="${f(lwHead * 0.3)}"/>`;
    return s;
  },
  faceExtra: ({ W, H, hx, hy }) => `<ellipse cx="${f(hx - 0.3 * W)}" cy="${f(hy + 0.16 * H)}" rx="${f(0.07 * W)}" ry="${f(0.04 * W)}" fill="#f08a7a" opacity="0.5"/><ellipse cx="${f(hx + 0.3 * W)}" cy="${f(hy + 0.16 * H)}" rx="${f(0.07 * W)}" ry="${f(0.04 * W)}" fill="#f08a7a" opacity="0.5"/>`,
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, lighten, P }) => {
    let s = `<rect x="${f(-2 * W)}" y="${f(torsoTop + 0.3 * torsoH)}" width="${f(4 * W)}" height="${f(0.12 * torsoH)}" fill="#2f8a4e"/><rect x="${f(-2 * W)}" y="${f(torsoTop + 0.45 * torsoH)}" width="${f(4 * W)}" height="${f(0.04 * torsoH)}" fill="#f4e7c8"/>`;
    s += `<path d="M${f(-0.18 * W)},${f(torsoTop - 6)} Q0,${f(torsoTop + 0.14 * torsoH)} ${f(0.18 * W)},${f(torsoTop - 6)}" fill="#f4e7c8" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.16 * torsoH)}" width="${f(4 * W)}" height="${f(0.2 * torsoH)}" fill="${darken(P.cloth, 0.2)}"/>`;
    for (let i = -10; i <= 10; i++) s += `<path d="M${f(i * 0.08 * W)},${f(torsoBottom - 0.16 * torsoH)} v${f(0.16 * torsoH)}" stroke="${darken(P.cloth, 0.38)}" stroke-width="${f(lwBody * 0.3)}"/>`;
    return s;
  },
};
export const CAST = { kay, joe, tommy, lucy, benny };
