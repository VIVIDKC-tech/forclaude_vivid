// Procedural motion for the 2D rig. Units: W (head width). y up for feet, y down for arm offsets (SVG).
const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const restFeet = (P) => { const r = (P.stance ?? 0.22) + 0.2 * P.torsoProfile[4]; return [{ x: -r, y: 0 }, { x: r, y: 0 }]; };

function footAt(u, S, c, lift) {
  if (u < c) { const k = u / c; const a = -0.35 + 0.95 * k * k; return { x: S - 2 * S * k, y: 0, a }; }
  const k = (u - c) / (1 - c), e = k * k * (3 - 2 * k); return { x: -S + 2 * S * e, y: lift * Math.sin(Math.PI * k), a: 0.6 * (1 - k) - 0.35 * k };
}
export const GAITS = {
  run:   { S0: 0.52, c: 0.40, lift: 0.34, bobA: 0.075, lean: 0.17, armAmp: 0.95, bend: 1.35, v0: 8.0, sway: 0.01 },
  waddle:{ S0: 0.46, c: 0.50, lift: 0.24, bobA: 0.05, lean: 0.12, armAmp: 0.6, bend: 1.0, v0: 7.0, sway: 0.045 },
  walk:  { S0: 0.34, c: 0.60, lift: 0.14, bobA: 0.03, lean: 0.04, armAmp: 0.5, bend: 0.35, v0: 3.2, sway: 0.02 },
};
// u: cycle 0..1, v: speed in W/s. Returns pose fields.
export function gaitPose(P, g, u, v, fd, sideK, jelly = 1) {
  const sp = clamp(v / g.v0, 0, 1.15), S = g.S0 * Math.max(0.3, Math.min(1, sp)), rest = restFeet(P)[1].x;
  const feet = [0, 1].map((i) => { const s = i ? 1 : -1, uu = (u + i * 0.5) % 1, ft = footAt(uu, S, g.c, g.lift * (1 + (1 - sideK) * 0.7)); return { x: s * rest * (0.85 + 0.15 * (1 - sideK)) + fd * sideK * ft.x, y: ft.y, rot: fd * ft.a, kd: sideK > 0.45 ? fd : s }; });
  const bobPh = 0.5 - 0.5 * Math.cos(2 * TAU * (u - g.c / 2)), bob = -g.bobA * bobPh * sp, bn = bobPh * sp;
  const lean = fd * g.lean * clamp(sp * 1.1) * (0.6 + 0.4 * sideK);
  const sy = 0.955 + 0.09 * bn * jelly + (1 - jelly) * 0.0, sx = 1 / Math.sqrt(sy);
  const arms = {}; const Lu = 0.34, Lf = 0.34, fx = fd * sideK;
  for (const [key, s] of [["L", -1], ["R", 1]]) {
    const af = (s < 0 ? -1 : 1) * -Math.cos(TAU * u) * -1; // opposite to same-side leg
    const th = g.armAmp * af * sp, bend = g.bend * (0.8 + 0.2 * af) * (0.4 + 0.6 * sp);
    const F = Lu * Math.sin(th), D = Lu * Math.cos(th); const ex = s * 0.1 + fx * F, ey = D + (1 - sideK) * 0.25 * F;
    const tf = th + bend, fF = Lf * Math.sin(tf), fD = Lf * Math.cos(tf);
    arms[key] = { e: [ex, ey], h: [ex + fx * fF + s * 0.03, ey + fD + (1 - sideK) * 0.25 * fF], hr: 1.5 };
  }
  return { feet, fd, bob, lean, dx: Math.sin(TAU * u) * g.sway, sx: lerp(1, sx, jelly), sy: lerp(1, sy, jelly), arms, kneeDir: undefined, bn };
}
export function idlePose(P, t, fd = 1, extra = {}) {
  const br = Math.sin(t * 2.2), sy = 1 + br * 0.012, sw = Math.sin(t * 0.9) * 0.012;
  return { feet: restFeet(P).map((f) => ({ ...f })), fd, bob: 0, dx: sw, lean: sw * 0.4, sx: 1 / Math.sqrt(sy), sy, arms: { L: { e: [-0.12, 0.42], h: [-0.1, 0.8], hr: 1.5 }, R: { e: [0.12, 0.42], h: [0.1, 0.8], hr: 1.5 } }, ...extra };
}
