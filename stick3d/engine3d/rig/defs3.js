// Heist cast — three NEW characters (new head shapes, faces, hair, clothing). Names kept only because the VO says them.
import { INK, lighten, darken, spline, f } from "./char.js";
const J = (s1, s2) => s1 + s2.replace(/^M/, " L") + "Z";

// SAM: lean thief, tall rounded-square head, black beanie, black turtleneck + utility harness, sharp eyes
export const sam = {
  name: "Sam", headW: 218, headH: 262, chinTaper: 0.16, chinDrop: 0.02, overlap: 0.14, faceShift: 0.03,
  torsoProfile: [0.58, 0.76, 0.84, 0.8, 0.7, 0.52], torsoH: 226, leg: 214, stance: 0.15, knee: -0.01,
  skin: "#d9a67c", cloth: "#1b1d26", shoe: "#2c2f3a", sole: "#f0efe6",
  eyes: { style: "solid", lash: false, sp: 0.15, y: 0.55, browY: 0.42, browLen: 0.17, browT: 0.05, browCol: "#1a1412", mw: 0.12, mt: 0.034, rx: 0.06, pr: 0.03 },
  arms: { L: { e: [-0.2, 0.32], h: [-0.1, 0.5], hr: 1.5 }, R: { e: [0.2, 0.32], h: [0.1, 0.5], hr: 1.5 } },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const outer = spline([ph(rad(184), 1.08), ph(rad(214), 1.14), ph(rad(250), 1.18), ph(rad(290), 1.18), ph(rad(326), 1.14), ph(rad(356), 1.08)], false);
    const line = [[hx + a * 1.04, hy - b * 0.16], [hx + a * 0.5, hy - b * 0.3], [hx, hy - b * 0.33], [hx - a * 0.5, hy - b * 0.3], [hx - a * 1.04, hy - b * 0.16]];
    const cuff = line.map((p) => [p[0], p[1] + b * 0.16]);
    const cap = `<path d="${J(outer, spline(line, false))}" fill="#2b2e3b" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>`;
    const cf = `<path d="${spline(line, false)} L${cuff.slice().reverse().map((p) => f(p[0]) + "," + f(p[1])).join(" L")}Z" fill="#c8402f" stroke="${INK}" stroke-width="${f(lwHead * 0.7)}" stroke-linejoin="round"/>`;
    let ribs = ""; for (let i = -4; i <= 4; i++) ribs += `<path d="M${f(hx + i * a * 0.2)},${f(hy - b * 0.31 + Math.abs(i) * b * 0.012)} l0,${f(b * 0.14)}" stroke="${INK}" stroke-width="${f(lwHead * 0.25)}" opacity="0.5"/>`;
    return cap + cf + ribs;
  },
  faceExtra: ({ W, H, hx, hy, INK }) => `<path d="M${f(hx + 0.22 * W)},${f(hy + 0.1 * H)} l${f(0.12 * W)},${f(0.04 * H)}" stroke="#a9693f" stroke-width="${f(0.012 * W)}" stroke-linecap="round"/>`,
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, P }) => {
    let s = `<path d="M${f(-0.32 * W)},${f(torsoTop - 6)} L${f(0.32 * W)},${f(torsoTop - 6)} L${f(0.3 * W)},${f(torsoTop + 0.16 * torsoH)} L${f(-0.3 * W)},${f(torsoTop + 0.16 * torsoH)}Z" fill="#2c2f3d" stroke="${INK}" stroke-width="${f(lwBody * 0.7)}"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.3 * torsoH)}" width="${f(4 * W)}" height="${f(0.12 * torsoH)}" fill="#6b4a2b" stroke="${INK}" stroke-width="${f(lwBody * 0.7)}"/>`;
    s += `<rect x="${f(-0.07 * W)}" y="${f(torsoBottom - 0.31 * torsoH)}" width="${f(0.14 * W)}" height="${f(0.14 * torsoH)}" rx="3" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    for (const s2 of [-1, 1]) { const x = s2 * 0.27 * W; s += `<rect x="${f(x - 0.09 * W)}" y="${f(torsoBottom - 0.24 * torsoH)}" width="${f(0.18 * W)}" height="${f(0.22 * torsoH)}" rx="4" fill="#44485a" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/><path d="M${f(x - 0.09 * W)},${f(torsoBottom - 0.19 * torsoH)} h${f(0.18 * W)}" stroke="${INK}" stroke-width="${f(lwBody * 0.4)}"/>`; }
    for (const s2 of [-1, 1]) s += `<path d="M${f(s2 * 0.22 * W)},${f(torsoTop + 0.16 * torsoH)} L${f(s2 * 0.04 * W)},${f(torsoBottom - 0.3 * torsoH)}" stroke="#6b4a2b" stroke-width="${f(0.05 * W)}" stroke-linecap="round"/>`;
    s += `<path d="M${f(-0.3 * W)},${f(torsoTop + 0.5 * torsoH)} h${f(0.6 * W)}" stroke="#c8402f" stroke-width="${f(lwBody * 0.9)}" opacity="0"/>`;
    return s;
  },
};

// AMARA: compact, round small head, big curly purple-black bob + round glasses, mustard-red leather jacket
const amH = "#2a1636";
export const amara = {
  name: "Amara", headW: 224, headH: 214, chinTaper: -0.04, chinDrop: 0.0, overlap: 0.13, faceShift: -0.03,
  torsoProfile: [0.68, 0.9, 0.98, 0.92, 0.8, 0.58], torsoH: 212, leg: 238, stance: 0.18, knee: 0.012,
  skin: "#b97a54", cloth: "#b3262f", shoe: "#1d1a22", sole: "#e9d9a8",
  eyes: { style: "ring", rx: 0.06, pr: 0.03, lid: 0.18, sp: 0.17, y: 0.54, browY: 0.4, browLen: 0.18, browT: 0.05, browCol: "#1f1020", mw: 0.17, mt: 0.04, mouthCol: "#6e1730" },
  glasses: { color: "#e8b830" },
  arms: { L: { e: [-0.28, 0.34], h: [-0.1, 0.56], hr: 1.5 }, R: { e: [0.28, 0.34], h: [0.1, 0.56], hr: 1.5 } },
  hairBack: ({ a, b, hx, hy, spline, lwHead, INK, f }) => {
    const pts = []; const n = 22; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; const r = 1.22 + 0.07 * Math.sin(i * 2.7); pts.push([hx + a * r * Math.cos(t), hy + b * 0.05 + b * 1.12 * Math.sin(t) * (Math.sin(t) > 0 ? 0.92 : 1.0) * r / 1.22]); }
    return `<path d="${spline(pts, true)}" fill="${amH}" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>`;
  },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const pts = [[hx + a * 1.04, hy - b * 0.05]]; for (let i = 0; i <= 8; i++) { const d = 354 - i * 21; pts.push(ph(rad(d), 1.1 + 0.1 * Math.sin(i * 2.3))); }
    pts.push([hx - a * 1.04, hy - b * 0.05]);
    const line = [[hx - a * 0.97, hy - b * 0.12], [hx - a * 0.45, hy - b * 0.42], [hx + a * 0.15, hy - b * 0.5], [hx + a * 0.6, hy - b * 0.34], [hx + a * 0.97, hy - b * 0.1]];
    const outer = "M" + pts.map((p) => f(p[0]) + "," + f(p[1])).join(" L");
    return `<path d="${J(outer, spline(line, false))}" fill="${amH}" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/><path d="M${f(hx - a * 0.1)},${f(hy - b * 0.98)} Q${f(hx + a * 0.3)},${f(hy - b * 0.85)} ${f(hx + a * 0.62)},${f(hy - b * 0.55)}" fill="none" stroke="#8a56b0" stroke-width="${f(lwHead * 0.5)}" stroke-linecap="round" opacity="0.75"/>`;
  },
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, lighten, P }) => {
    let s = `<path d="M${f(-0.5 * W)},${f(torsoTop - 6)} L${f(0.5 * W)},${f(torsoTop - 6)} L${f(0.5 * W)},${f(torsoBottom + 10)} L${f(-0.5 * W)},${f(torsoBottom + 10)}Z" fill="#f2ead8" opacity="0"/>`;
    s += `<path d="M${f(-0.16 * W)},${f(torsoTop - 6)} L0,${f(torsoTop + 0.34 * torsoH)} L${f(0.16 * W)},${f(torsoTop - 6)}Z" fill="#f2ead8" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    s += `<path d="M0,${f(torsoTop + 0.34 * torsoH)} L0,${f(torsoBottom + 20)}" stroke="${INK}" stroke-width="${f(lwBody * 0.8)}"/>`;
    for (const s2 of [-1, 1]) {
      s += `<path d="M${f(s2 * 0.14 * W)},${f(torsoTop - 6)} L${f(s2 * 0.34 * W)},${f(torsoTop + 0.3 * torsoH)} L${f(s2 * 0.05 * W)},${f(torsoTop + 0.36 * torsoH)}Z" fill="${lighten(P.cloth, 0.12)}" stroke="${INK}" stroke-width="${f(lwBody * 0.7)}" stroke-linejoin="round"/>`;
      s += `<path d="M${f(s2 * 0.12 * W)},${f(torsoBottom - 0.34 * torsoH)} h${f(s2 * 0.22 * W)}" stroke="${darken(P.cloth, 0.4)}" stroke-width="${f(lwBody * 0.6)}" stroke-linecap="round"/>`;
      s += `<circle cx="${f(s2 * 0.3 * W)}" cy="${f(torsoTop + 0.62 * torsoH)}" r="${f(0.032 * W)}" fill="#d8d8e0" stroke="${INK}" stroke-width="${f(lwBody * 0.4)}"/>`;
    }
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.06 * torsoH)}" width="${f(4 * W)}" height="${f(0.2 * torsoH)}" fill="${darken(P.cloth, 0.22)}" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    return s;
  },
};

// RASHID: security guard, huge square-jawed head, buzz cut + peaked cap, navy uniform, badge, ginger sideburns
export const rashid = {
  name: "Rashid", headW: 268, headH: 252, chinTaper: -0.12, chinDrop: 0.05, overlap: 0.12, faceShift: 0.0,
  torsoProfile: [0.82, 1.0, 1.06, 1.02, 0.96, 0.8], torsoH: 244, leg: 190, stance: 0.2, knee: 0.012,
  skin: "#e9b896", cloth: "#1f3556", shoe: "#16110f", sole: "#0d0b0a",
  eyes: { style: "solid", sp: 0.2, y: 0.55, browY: 0.4, browLen: 0.2, browT: 0.08, browCol: "#8a3d1c", mw: 0.2, mt: 0.04, rx: 0.052, pr: 0.026, mouthCol: "#7a2230" },
  arms: { L: { e: [-0.3, 0.36], h: [-0.0, 0.62], front: true, hr: 1.6 }, R: { e: [0.3, 0.36], h: [0.06, 0.64], front: true, hr: 1.6 } },
  hairFront: ({ a, b, hx, hy, ph, rad, spline, lwHead, INK, f }) => {
    const side = (s) => `<path d="M${f(hx + s * a * 0.99)},${f(hy - b * 0.2)} L${f(hx + s * a * 0.99)},${f(hy + b * 0.36)} L${f(hx + s * a * 0.86)},${f(hy + b * 0.3)} L${f(hx + s * a * 0.84)},${f(hy - b * 0.2)}Z" fill="#b8541f" stroke="${INK}" stroke-width="${f(lwHead * 0.5)}"/>`;
    const dome = spline([ph(rad(186), 1.04), ph(rad(216), 1.1), ph(rad(250), 1.14), ph(rad(290), 1.14), ph(rad(324), 1.1), ph(rad(354), 1.04)], false);
    const line = [[hx + a * 1.04, hy - b * 0.18], [hx + a * 0.4, hy - b * 0.3], [hx - a * 0.4, hy - b * 0.3], [hx - a * 1.04, hy - b * 0.18]];
    const band = line.map((p) => [p[0], p[1] + b * 0.14]);
    const cap = `<path d="${J(dome, spline(line, false))}" fill="#1b2d4a" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>`;
    const bd = `<path d="${spline(line, false)} L${band.slice().reverse().map((p) => f(p[0]) + "," + f(p[1])).join(" L")}Z" fill="#0f1b30" stroke="${INK}" stroke-width="${f(lwHead * 0.7)}" stroke-linejoin="round"/>`;
    const visor = `<path d="M${f(hx - a * 0.8)},${f(hy - b * 0.2)} Q${f(hx)},${f(hy - b * 0.05)} ${f(hx + a * 0.8)},${f(hy - b * 0.2)} L${f(hx + a * 0.9)},${f(hy - b * 0.13)} Q${f(hx)},${f(hy + b * 0.04)} ${f(hx - a * 0.9)},${f(hy - b * 0.13)}Z" fill="#0b1322" stroke="${INK}" stroke-width="${f(lwHead * 0.6)}" opacity="0"/>`;
    const badge = `<path d="M${f(hx - a * 0.1)},${f(hy - b * 0.7)} l${f(a * 0.1)},${f(-b * 0.12)} l${f(a * 0.1)},${f(b * 0.12)} l${f(-a * 0.1)},${f(b * 0.12)}Z" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwHead * 0.45)}"/>`;
    return side(-1) + side(1) + cap + bd + visor + badge;
  },
  clothing: ({ W, torsoTop, torsoBottom, torsoH, lwBody, INK, f, darken, lighten, P }) => {
    let s = `<path d="M${f(-0.2 * W)},${f(torsoTop - 6)} L0,${f(torsoTop + 0.2 * torsoH)} L${f(0.2 * W)},${f(torsoTop - 6)}Z" fill="#dfe6ef" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    s += `<path d="M${f(-0.04 * W)},${f(torsoTop + 0.05 * torsoH)} L${f(0.04 * W)},${f(torsoTop + 0.05 * torsoH)} L${f(0.055 * W)},${f(torsoTop + 0.38 * torsoH)} L0,${f(torsoTop + 0.43 * torsoH)} L${f(-0.055 * W)},${f(torsoTop + 0.38 * torsoH)}Z" fill="#c8402f" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<path d="M${f(0.14 * W)},${f(torsoTop + 0.3 * torsoH)} l${f(0.1 * W)},${f(0.02 * torsoH)} l${f(-0.02 * W)},${f(0.1 * torsoH)} l${f(-0.08 * W)},${f(0.02 * torsoH)}Z" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<rect x="${f(-0.3 * W)}" y="${f(torsoTop + 0.52 * torsoH)}" width="${f(0.2 * W)}" height="${f(0.2 * torsoH)}" rx="4" fill="${darken(P.cloth, 0.12)}" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.2 * torsoH)}" width="${f(4 * W)}" height="${f(0.1 * torsoH)}" fill="#0f1620" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/><rect x="${f(-0.08 * W)}" y="${f(torsoBottom - 0.21 * torsoH)}" width="${f(0.16 * W)}" height="${f(0.12 * torsoH)}" rx="3" fill="#c9c9d2" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    for (const k of [0.62, 0.78]) s += `<circle cx="${f(0.08 * W)}" cy="${f(torsoTop + k * torsoH * 0.9)}" r="${f(0.024 * W)}" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.4)}"/>`;
    return s;
  },
};
export const CHARS = [rashid, amara, sam];
