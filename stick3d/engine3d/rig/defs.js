// Three ORIGINAL characters. Every parameter differs: head shape, height, weight, eyes, face, hair, clothing.
import { INK, lighten, darken, mix, spline, f } from "./char.js";

const J = (s1, s2) => s1 + s2.replace(/^M/, " L") + "Z";

// ============ 1. RASHID: short, heavy, wide head, balding, moustache, vest ============
const rashidHair = "#4a4650";
export const rashid = {
  name: "Rashid", note: "shopkeeper · short · heavy build · wide head",
  headW: 262, headH: 238, chinTaper: -0.05, chinDrop: 0.03, overlap: 0.13, faceShift: -0.025,
  torsoProfile: [0.74, 0.98, 1.1, 1.17, 1.1, 0.78], torsoH: 235, leg: 165, stance: 0.2, knee: 0.015,
  skin: "#c98f62", cloth: "#7d2a2f", shoe: "#3a2418", sole: "#1d1418",
  eyes: { style: "ring", rx: 0.056, pr: 0.026, lid: 0.32, sp: 0.18, y: 0.53, browY: 0.41, browLen: 0.2, browT: 0.062, browCol: "#241f26", mw: 0.15, mt: 0.034,
    mustache: ({ mx, my, W, mouth }) => {
      if (mouth === "shockO") return "";
      const y = my - 0.052 * W, w = 0.27 * W;
      return `<path d="M${f(mx)},${f(y - 0.015 * W)} Q${f(mx - 0.12 * W)},${f(y - 0.06 * W)} ${f(mx - w)},${f(y + 0.04 * W)} Q${f(mx - w * 0.92)},${f(y + 0.11 * W)} ${f(mx - 0.13 * W)},${f(y + 0.065 * W)} Q${f(mx)},${f(y + 0.035 * W)} ${f(mx + 0.13 * W)},${f(y + 0.065 * W)} Q${f(mx + w * 0.92)},${f(y + 0.11 * W)} ${f(mx + w)},${f(y + 0.04 * W)} Q${f(mx + 0.12 * W)},${f(y - 0.06 * W)} ${f(mx)},${f(y - 0.015 * W)}Z" fill="#241f26" stroke="${INK}" stroke-width="${f(0.016 * W)}" stroke-linejoin="round"/>` +
        `<path d="M${f(mx - w * 0.6)},${f(y + 0.03 * W)} Q${f(mx - w * 0.3)},${f(y + 0.005 * W)} ${f(mx - 0.04 * W)},${f(y + 0.02 * W)}" fill="none" stroke="#8a8a96" stroke-width="${f(0.012 * W)}" stroke-linecap="round" opacity="0.7"/>`;
    } },
  arms: { L: { e: [-0.3, 0.36], h: [-0.0, 0.62], front: true, hr: 1.6 }, R: { e: [0.3, 0.36], h: [0.06, 0.64], front: true, hr: 1.6 } },
  hairFront: ({ a, b, hx, hy, ph, rad, P, lwHead, f, spline }) => {
    const L = spline([ph(rad(152), 1.0), ph(rad(172), 1.0), ph(rad(194), 1.0), ph(rad(216), 1.0), ph(rad(236), 0.99), ph(rad(226), 0.9), ph(rad(202), 0.885), ph(rad(178), 0.9), ph(rad(160), 0.95)], true);
    const R = spline([ph(rad(28), 1.0), ph(rad(8), 1.0), ph(rad(-14), 1.0), ph(rad(-36), 1.0), ph(rad(-56), 0.99), ph(rad(-46), 0.9), ph(rad(-22), 0.885), ph(rad(2), 0.9), ph(rad(20), 0.95)], true);
    let out = `<g fill="${rashidHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.85)}" stroke-linejoin="round"><path d="${L}"/><path d="${R}"/></g>`;
    // sparse comb-over strands across the bald top
    for (let i = 0; i < 3; i++) out += `<path d="M${f(ph(rad(238), 0.93)[0])},${f(ph(rad(238), 0.93)[1] + i * 3)} Q${f(hx - a * 0.05)},${f(hy - b * (0.97 + i * 0.045))} ${f(ph(rad(300), 0.95)[0])},${f(ph(rad(300), 0.95)[1] + i * 5)}" fill="none" stroke="${rashidHair}" stroke-width="${f(lwHead * 0.3)}" stroke-linecap="round"/>`;
    out += `<g fill="none" stroke="#9a98a8" stroke-width="${f(lwHead * 0.22)}" stroke-linecap="round" opacity="0.7"><path d="${spline([ph(rad(150), 0.97), ph(rad(180), 0.97), ph(rad(210), 0.97)], false)}"/></g>`;
    return out;
  },
  clothing: ({ W, cx, torsoTop, torsoBottom, torsoH, lwBody, id, INK, f, lighten, darken, P }) => {
    const apex = torsoTop + 0.43 * torsoH, T = torsoTop - 20, B = torsoBottom + 20, v = P.cloth;
    let s = `<rect x="${f(-2 * W)}" y="${f(T)}" width="${f(4 * W)}" height="${f(B - T)}" fill="#f4efe4"/>`;
    // tie (dark green) in the V
    s += `<path d="M${f(-0.045 * W)},${f(torsoTop + 0.02 * torsoH)} L${f(0.045 * W)},${f(torsoTop + 0.02 * torsoH)} L${f(0.075 * W)},${f(apex + 0.05 * torsoH)} L0,${f(apex + 0.1 * torsoH)} L${f(-0.075 * W)},${f(apex + 0.05 * torsoH)}Z" fill="#1f5b46" stroke="${INK}" stroke-width="${f(lwBody * 0.7)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(-0.03 * W)},${f(torsoTop + 0.15 * torsoH)} l${f(0.06 * W)},${f(0.06 * torsoH)} M${f(-0.03 * W)},${f(torsoTop + 0.23 * torsoH)} l${f(0.06 * W)},${f(0.06 * torsoH)}" stroke="#7fd0a8" stroke-width="${f(lwBody * 0.45)}" stroke-linecap="round"/>`;
    for (const s2 of [-1, 1]) {
      const pts = [[s2 * 2 * W, T], [s2 * 0.12 * W, T], [s2 * 0.01 * W, apex], [s2 * 0.0, B], [s2 * 2 * W, B]];
      s += `<path d="M${pts.map((p) => f(p[0]) + "," + f(p[1])).join(" L")}Z" fill="${v}" stroke="${INK}" stroke-width="${f(lwBody * 0.75)}" stroke-linejoin="round"/>`;
      // vest lapel trim
      s += `<path d="M${f(s2 * 0.12 * W)},${f(torsoTop)} L${f(s2 * 0.01 * W)},${f(apex)}" stroke="${lighten(v, 0.35)}" stroke-width="${f(lwBody * 0.5)}" transform="translate(${f(s2 * 0.018 * W)},0)" opacity="0.8"/>`;
    }
    // gold buttons + pocket watch chain
    for (const k of [0.15, 0.3, 0.45]) s += `<circle cx="${f(0.04 * W)}" cy="${f(apex + k * torsoH)}" r="${f(0.026 * W)}" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<path d="M${f(-0.04 * W)},${f(apex + 0.13 * torsoH)} Q${f(-0.2 * W)},${f(apex + 0.34 * torsoH)} ${f(-0.36 * W)},${f(apex + 0.22 * torsoH)}" fill="none" stroke="#e8b830" stroke-width="${f(lwBody * 0.55)}" stroke-linecap="round"/><circle cx="${f(-0.36 * W)}" cy="${f(apex + 0.22 * torsoH)}" r="${f(0.034 * W)}" fill="#f2d058" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}"/>`;
    s += `<path d="M${f(-0.5 * W)},${f(apex + 0.36 * torsoH)} L${f(-0.28 * W)},${f(apex + 0.34 * torsoH)}" stroke="${INK}" stroke-width="${f(lwBody * 0.55)}" stroke-linecap="round"/>`;
    s += `<path d="M${f(0.5 * W)},${f(apex + 0.36 * torsoH)} L${f(0.28 * W)},${f(apex + 0.34 * torsoH)}" stroke="${INK}" stroke-width="${f(lwBody * 0.55)}" stroke-linecap="round"/>`;
    return s;
  },
};

// ============ 2. AMARA: tall, slim, long oval head, afro puff + headband, cardigan, satchel ============
const amaraHair = "#231612";
export const amara = {
  name: "Amara", note: "designer · tall · slim · long oval head",
  headW: 206, headH: 252, chinTaper: 0.14, chinDrop: 0.0, overlap: 0.14, faceShift: 0.02,
  torsoProfile: [0.62, 0.74, 0.8, 0.78, 0.7, 0.5], torsoH: 300, leg: 372, stance: 0.17, knee: -0.018,
  skin: "#8f5a3d", cloth: "#e3a124", shoe: "#f6f2ea", sole: "#d9cdb8",
  eyes: { style: "solid", lash: true, sp: 0.145, y: 0.55, browY: 0.43, browLen: 0.15, browT: 0.03, mw: 0.16, mt: 0.042, mouthCol: "#7a1f33", rx: 0.07, pr: 0.03 },
  arms: { L: { e: [-0.15, 0.42], h: [-0.08, 0.84], hr: 1.45 }, R: { e: [0.12, 0.34], h: [-0.2, 0.26], front: true, hr: 1.45 } },
  hairBack: ({ a, b, hx, hy, id, f, spline, lwHead, INK, lighten }) => {
    const cx = hx, cy = hy - b - 0.36 * a, r = 0.66 * a; const pts = [];
    for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; const rr = r * (1 + (i % 2 ? 0.055 : -0.02)); pts.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t) * 0.92]); }
    const d = spline(pts, true);
    return `<path d="${d}" fill="${amaraHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.95)}" stroke-linejoin="round"/>` +
      `<path d="${spline([[cx - r * 0.55, cy - r * 0.15], [cx - r * 0.25, cy - r * 0.62], [cx + r * 0.2, cy - r * 0.72]], false)}" fill="none" stroke="${lighten(amaraHair, 0.34)}" stroke-width="${f(lwHead * 0.38)}" stroke-linecap="round" opacity="0.75"/>`;
  },
  hairFront: ({ a, b, hx, hy, ph, rad, f, spline, lwHead, INK, lighten }) => {
    const outer = spline([ph(rad(196), 1.045), ph(rad(222), 1.075), ph(rad(250), 1.08), ph(rad(270), 1.08), ph(rad(290), 1.08), ph(rad(318), 1.075), ph(rad(344), 1.045)], false);
    const line = [[hx + a * 0.98, hy - b * 0.18], [hx + a * 0.62, hy - b * 0.46], [hx + a * 0.22, hy - b * 0.6], [hx, hy - b * 0.54], [hx - a * 0.22, hy - b * 0.6], [hx - a * 0.62, hy - b * 0.46], [hx - a * 0.98, hy - b * 0.18]];
    const d = J(outer, spline(line, false));
    const hl = `<path d="${spline([ph(rad(212), 0.9), ph(rad(238), 0.9), ph(rad(262), 0.88)], false)}" fill="none" stroke="${lighten(amaraHair, 0.36)}" stroke-width="${f(lwHead * 0.34)}" stroke-linecap="round" opacity="0.75"/>`;
    // headband just under the hairline
    const up = line.map((p) => [p[0], p[1] + b * 0.01]), dn = line.map((p, i) => [p[0], p[1] + b * (i === 0 || i === 6 ? 0.08 : 0.13)]);
    const band = spline(up, false) + " L" + dn.slice().reverse().map((p) => f(p[0]) + "," + f(p[1])).join(" L") + "Z";
    return `<path d="${d}" fill="${amaraHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>${hl}<path d="${band}" fill="#f2b01e" stroke="${INK}" stroke-width="${f(lwHead * 0.7)}" stroke-linejoin="round"/>` +
      `<path d="${spline(line.map((p) => [p[0], p[1] + b * 0.065]), false)}" fill="none" stroke="#c97f12" stroke-width="${f(lwHead * 0.3)}" stroke-dasharray="${f(lwHead * 0.9)} ${f(lwHead * 0.8)}"/>`;
  },
  clothing: ({ W, cx, torsoTop, torsoBottom, torsoH, lwBody, id, INK, f, lighten, darken, P }) => {
    const apex = torsoTop + 0.62 * torsoH, T = torsoTop - 20, B = torsoBottom + 20, v = P.cloth;
    let s = `<rect x="${f(-2 * W)}" y="${f(T)}" width="${f(4 * W)}" height="${f(B - T)}" fill="#f7f1e6"/>`;
    // teal scarf knot on blouse
    s += `<path d="M${f(-0.09 * W)},${f(torsoTop + 0.05 * torsoH)} Q0,${f(torsoTop + 0.22 * torsoH)} ${f(0.09 * W)},${f(torsoTop + 0.05 * torsoH)} L${f(0.06 * W)},${f(torsoTop + 0.36 * torsoH)} L0,${f(torsoTop + 0.3 * torsoH)} L${f(-0.06 * W)},${f(torsoTop + 0.36 * torsoH)}Z" fill="#1ba7a0" stroke="${INK}" stroke-width="${f(lwBody * 0.65)}" stroke-linejoin="round"/>`;
    for (const s2 of [-1, 1]) {
      const pts = [[s2 * 2 * W, T], [s2 * 0.2 * W, T], [s2 * 0.22 * W, torsoTop + 0.4 * torsoH], [s2 * 0.2 * W, B], [s2 * 2 * W, B]];
      s += `<path d="M${pts.map((p) => f(p[0]) + "," + f(p[1])).join(" L")}Z" fill="${v}" stroke="${INK}" stroke-width="${f(lwBody * 0.75)}" stroke-linejoin="round"/>`;
      s += `<path d="M${f(s2 * 0.3 * W)},${f(torsoBottom - 0.34 * torsoH)} Q${f(s2 * 0.34 * W)},${f(torsoBottom - 0.2 * torsoH)} ${f(s2 * 0.46 * W)},${f(torsoBottom - 0.18 * torsoH)}" fill="none" stroke="${darken(v, 0.35)}" stroke-width="${f(lwBody * 0.5)}" stroke-linecap="round"/>`;
    }
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.1 * torsoH)}" width="${f(4 * W)}" height="${f(0.2 * torsoH)}" fill="${darken(v, 0.18)}" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    // necklace with pendant
    s += `<path d="M${f(-0.075 * W)},${f(torsoTop + 0.04 * torsoH)} Q0,${f(torsoTop + 0.32 * torsoH)} ${f(0.075 * W)},${f(torsoTop + 0.04 * torsoH)}" fill="none" stroke="#e8b830" stroke-width="${f(lwBody * 0.4)}"/>`;
    // shoulder strap (brown) diagonal
    s += `<path d="M${f(0.17 * W)},${f(T)} L${f(0.3 * W)},${f(T)} L${f(-0.2 * W)},${f(torsoBottom - 0.06 * torsoH)} L${f(-0.34 * W)},${f(torsoBottom - 0.06 * torsoH)}Z" fill="#7a4a2b" stroke="${INK}" stroke-width="${f(lwBody * 0.75)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(0.2 * W)},${f(torsoTop + 0.04 * torsoH)} L${f(-0.28 * W)},${f(torsoBottom - 0.08 * torsoH)}" stroke="#d2a070" stroke-width="${f(lwBody * 0.3)}" stroke-dasharray="${f(lwBody * 1)} ${f(lwBody * 0.8)}" transform="translate(${f(0.03 * W)},0)"/>`;
    return s;
  },
  frontCloth: ({ W, cx, torsoBottom, torsoH, lwBody, INK, f, wd }) => {
    const x = -wd[4] * 0.55 - 0.18 * W, y = torsoBottom - 0.36 * torsoH, w = 0.4 * W, h = 0.3 * W;
    return `<g><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(0.05 * W)}" fill="#8a5632" stroke="${INK}" stroke-width="${f(lwBody * 0.85)}"/><path d="M${f(x)},${f(y + 0.02 * W)} Q${f(x + w / 2)},${f(y + h * 0.78)} ${f(x + w)},${f(y + 0.02 * W)}" fill="#a06a40" stroke="${INK}" stroke-width="${f(lwBody * 0.7)}"/><circle cx="${f(x + w / 2)}" cy="${f(y + h * 0.5)}" r="${f(0.03 * W)}" fill="#e8b830" stroke="${INK}" stroke-width="${f(lwBody * 0.45)}"/></g>`;
  },
};

// ============ 3. SAM: small kid, round big head, spiky ginger hair, teal hoodie, backpack ============
const samHair = "#d9631f";
export const sam = {
  name: "Sam", note: "student · small · big round head · hoodie + backpack",
  headW: 242, headH: 232, chinTaper: 0.03, chinDrop: 0.0, overlap: 0.13, faceShift: 0.0,
  torsoProfile: [0.6, 0.78, 0.86, 0.86, 0.78, 0.54], torsoH: 196, leg: 150, stance: 0.16, knee: 0.012,
  skin: "#fcdcc2", cloth: "#1fa3a8", shoe: "#e8403a", sole: "#fbf7ee",
  eyes: { style: "ring", rx: 0.082, pr: 0.044, sp: 0.155, y: 0.54, browY: 0.4, browLen: 0.16, browT: 0.034, mw: 0.17, mt: 0.036 },
  arms: { L: { e: [-0.2, 0.3], h: [-0.1, 0.46], front: true, hr: 1.5 }, R: { e: [0.4, 0.1], h: [0.46, -0.3], hr: 1.5 } },
  backLayer: ({ W, torsoTop, torsoBottom, id, f, INK, lwBody }) => {
    const w = 0.94 * W, h = (torsoBottom - torsoTop) * 0.92, x = -w / 2, y = torsoTop + 0.06 * (torsoBottom - torsoTop);
    return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(0.16 * W)}" fill="#e9831f" stroke="${INK}" stroke-width="${f(lwBody * 0.9)}"/><path d="M${f(x + 0.04 * W)},${f(y + h * 0.7)} H${f(x + w - 0.04 * W)}" stroke="${INK}" stroke-width="${f(lwBody * 0.5)}" opacity="0.6"/>`;
  },
  neckLayer: ({ W, P, f, INK, lwBody, darken }, headBottom, hx) => `<ellipse cx="${f(hx)}" cy="${f(headBottom - 0.015 * W)}" rx="${f(0.36 * W)}" ry="${f(0.085 * W)}" fill="${darken(P.cloth, 0.28)}" stroke="${INK}" stroke-width="${f(lwBody * 0.9)}"/>`,
  hairFront: ({ a, b, hx, hy, ph, rad, f, lwHead, INK, lighten }) => {
    const outer = [ph(rad(196), 1.03)];
    const spikes = [[214, 1.3], [238, 1.38], [262, 1.32], [286, 1.4], [310, 1.3], [332, 1.2]];
    outer.push(ph(rad(204), 1.1));
    for (let i = 0; i < spikes.length; i++) { const [d, k] = spikes[i]; outer.push(ph(rad(d - 9), 1.08)); outer.push(ph(rad(d), k)); outer.push(ph(rad(d + 9), 1.08)); }
    outer.push(ph(rad(344), 1.03));
    const hairline = [[hx + a * 0.97, hy - b * 0.18], [hx + a * 0.7, hy - b * 0.5], [hx + a * 0.55, hy - b * 0.27], [hx + a * 0.3, hy - b * 0.55], [hx + a * 0.08, hy - b * 0.3], [hx - a * 0.18, hy - b * 0.58], [hx - a * 0.4, hy - b * 0.3], [hx - a * 0.62, hy - b * 0.5], [hx - a * 0.97, hy - b * 0.18]];
    const d = "M" + outer.concat(hairline).map((p) => f(p[0]) + "," + f(p[1])).join(" L") + "Z";
    const hl = `<path d="M${f(ph(rad(222), 0.86)[0])},${f(ph(rad(222), 0.86)[1])} Q${f(hx - a * 0.2)},${f(hy - b * 0.98)} ${f(ph(rad(280), 0.9)[0])},${f(ph(rad(280), 0.9)[1])}" fill="none" stroke="#ffb066" stroke-width="${f(lwHead * 0.4)}" stroke-linecap="round" opacity="0.8"/>`;
    return `<path d="${d}" fill="${samHair}" stroke="${INK}" stroke-width="${f(lwHead * 0.9)}" stroke-linejoin="round"/>${hl}`;
  },
  faceExtra: ({ W, H, hx, hy, INK }) => { let s = ""; const col = "#c9825a"; const pts = [[-0.3, 0.05], [-0.24, 0.1], [-0.36, 0.11], [0.3, 0.05], [0.24, 0.1], [0.36, 0.11]]; for (const [x, y] of pts) s += `<circle cx="${f(hx + x * W)}" cy="${f(hy + y * H + 0.08 * H)}" r="${f(0.013 * W)}" fill="${col}"/>`; return s; },
  clothing: ({ W, cx, torsoTop, torsoBottom, torsoH, lwBody, INK, f, lighten, darken, P }) => {
    const v = P.cloth; let s = "";
    // kangaroo pocket
    s += `<path d="M${f(-0.28 * W)},${f(torsoBottom - 0.4 * torsoH)} L${f(0.28 * W)},${f(torsoBottom - 0.4 * torsoH)} L${f(0.38 * W)},${f(torsoBottom - 0.04 * torsoH)} L${f(-0.38 * W)},${f(torsoBottom - 0.04 * torsoH)}Z" fill="${darken(v, 0.12)}" stroke="${INK}" stroke-width="${f(lwBody * 0.75)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(-0.2 * W)},${f(torsoBottom - 0.36 * torsoH)} L${f(-0.26 * W)},${f(torsoBottom - 0.1 * torsoH)} M${f(0.2 * W)},${f(torsoBottom - 0.36 * torsoH)} L${f(0.26 * W)},${f(torsoBottom - 0.1 * torsoH)}" stroke="${darken(v, 0.4)}" stroke-width="${f(lwBody * 0.45)}" stroke-linecap="round"/>`;
    // hem rib
    s += `<rect x="${f(-2 * W)}" y="${f(torsoBottom - 0.07 * torsoH)}" width="${f(4 * W)}" height="${f(0.2 * torsoH)}" fill="${darken(v, 0.16)}" stroke="${INK}" stroke-width="${f(lwBody * 0.6)}"/>`;
    // backpack straps
    for (const s2 of [-1, 1]) {
      const d = `M${f(s2 * 0.2 * W)},${f(torsoTop - 10)} Q${f(s2 * 0.32 * W)},${f(torsoTop + 0.3 * torsoH)} ${f(s2 * 0.34 * W)},${f(torsoTop + 0.62 * torsoH)}`;
      s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(0.115 * W)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f0912a" stroke-width="${f(0.078 * W)}" stroke-linecap="round"/>`;
    }
    // drawstrings
    s += `<path d="M${f(-0.07 * W)},${f(torsoTop + 0.1 * torsoH)} Q${f(-0.09 * W)},${f(torsoTop + 0.3 * torsoH)} ${f(-0.06 * W)},${f(torsoTop + 0.4 * torsoH)} M${f(0.07 * W)},${f(torsoTop + 0.1 * torsoH)} Q${f(0.09 * W)},${f(torsoTop + 0.3 * torsoH)} ${f(0.05 * W)},${f(torsoTop + 0.42 * torsoH)}" fill="none" stroke="#fff" stroke-width="${f(lwBody * 0.55)}" stroke-linecap="round"/><circle cx="${f(-0.06 * W)}" cy="${f(torsoTop + 0.41 * torsoH)}" r="${f(0.016 * W)}" fill="#fff" stroke="${INK}" stroke-width="${f(lwBody * 0.3)}"/><circle cx="${f(0.05 * W)}" cy="${f(torsoTop + 0.43 * torsoH)}" r="${f(0.016 * W)}" fill="#fff" stroke="${INK}" stroke-width="${f(lwBody * 0.3)}"/>`;
    return s;
  },
};
export const CHARS = [rashid, amara, sam];
