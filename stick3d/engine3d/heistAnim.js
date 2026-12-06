// HEIST choreography: timeline, actor kinematics, bullet-time warp, darts, fireworks, power/alarm. Everything is a function of video time t.
import { THREE } from "./lib.js";
import { sm, lerp, clamp } from "./rig/motion.js";
import { FLOOR, ROOF, BAL, ZIP_A, ZIP_B, PED, BREAKER } from "./heistWorld.js";
export const FPS = 30, T_END = 63.0, NF = Math.round(T_END * FPS);
const ease = sm, eo = (u) => 1 - (1 - clamp(u)) ** 2, ei = (u) => clamp(u) ** 2, F = FLOOR;
export const T = { power: 14.25, hatch0: 15.7, hatch1: 16.9, alarm: 34.6, strike: 61.1 };
const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const EF = { lin: (u) => u, sm: ease, eo, ei };
function run(segs, t) {
  if (t < segs[0].t0) return null; let s = segs[segs.length - 1]; for (const g of segs) if (t < g.t1) { s = g; break; }
  const u = clamp((t - s.t0) / (s.t1 - s.t0)), e = (EF[s.ease || "lin"])(u); const p = s.p0 ? mix(s.p0, s.p1 ?? s.p0, e) : [0, 0, 0];
  return { x: p[0], y: p[1], z: p[2], mode: s.mode, u, tt: t - s.t0, e, h: s.h0 !== undefined ? lerp(s.h0, s.h1, e) : undefined, seg: s, hold: t >= segs[segs.length - 1].t1 };
}
// ------------------------------------------------------------------ SAM
const SAM = [
  { t0: 9.7, t1: 13.4, mode: "roofIdle", p0: [1.2, ROOF, -4.4] },
  { t0: 13.4, t1: 16.9, mode: "walk", p0: [1.2, ROOF, -4.4], p1: [2.4, ROOF, 0.3], ease: "sm", spd: 1.1 },
  { t0: 16.9, t1: 17.3, mode: "ropeReach", p0: [2.4, ROOF, 0.3], p1: [0.7, ROOF, 0.15], ease: "sm" },
  { t0: 17.3, t1: 19.1, mode: "ropeDown", h0: ROOF + 0.45, h1: F + 1.6, ease: "sm" },
  { t0: 19.1, t1: 19.5, mode: "land", p0: [0, F, 0.05] },
  { t0: 19.5, t1: 21.3, mode: "sneak", p0: [0, F, 0.05], p1: [0, F, -3.55], spd: 1.7 },
  { t0: 21.3, t1: 22.1, mode: "limbo", p0: [0, F, -3.55], p1: [0, F, -4.9], ease: "sm" },
  { t0: 22.1, t1: 22.35, mode: "walk", p0: [0, F, -4.9], p1: [0, F, -5.45], spd: 2.2 },
  { t0: 22.35, t1: 23.1, mode: "flip", p0: [0, F, -5.45], p1: [0, F, -6.75] },
  { t0: 23.1, t1: 23.35, mode: "walk", p0: [0, F, -6.75], p1: [0, F, -7.05], spd: 1.5 },
  { t0: 23.35, t1: 24.6, mode: "slip", p0: [0, F, -7.05], p1: [0, F, -8.35], ease: "sm" },
  { t0: 24.6, t1: 26.2, mode: "sneak", p0: [0, F, -8.35], p1: [0, F, -11.1], spd: 1.7 },
  { t0: 26.2, t1: 30.8, mode: "crouchWait", p0: [0, F, -11.1] },
  { t0: 30.8, t1: 31.6, mode: "tool", p0: [0, F, -11.1] },
  { t0: 31.6, t1: 33.0, mode: "domeLift", p0: [0, F, -11.1] },
  { t0: 33.0, t1: 33.9, mode: "grab", p0: [0, F, -11.1] },
  { t0: 33.9, t1: 34.6, mode: "smug", p0: [0, F, -11.1] },
  { t0: 34.6, t1: 35.5, mode: "dash", p0: [0, F, -11.1], p1: [-1.5, F, -14.0], ease: "sm" },
  { t0: 35.5, t1: 38.2, mode: "peek", p0: [-1.5, F, -14.0], p1: [-1.0, F, -14.0] },
  { t0: 38.2, t1: 39.6, mode: "matrix", p0: [-1.0, F, -14.0], p1: [1.6, F, -13.9], ease: "sm" },
  { t0: 39.6, t1: 41.4, mode: "ready", p0: [1.6, F, -13.9] },
  { t0: 41.4, t1: 44.2, mode: "sprint", p0: [1.6, F, -13.9], p1: [0.75, F, 0.35], ease: "sm" },
  { t0: 44.2, t1: 44.9, mode: "waitRope", p0: [0.75, F, 0.35] },
  { t0: 44.9, t1: 46.5, mode: "ropeUp", h0: F + 1.7, h1: ROOF + 1.4, ease: "sm" },
  { t0: 46.5, t1: 47.0, mode: "offRope", p0: [0.4, ROOF, 0.1], p1: [-2.6, ROOF, 0.1], ease: "sm" },
  { t0: 47.0, t1: 47.4, mode: "run", p0: [-2.6, ROOF, 0.1], p1: [-3.5, ROOF, -1.4] },
  { t0: 47.4, t1: 48.3, mode: "stairs", p0: [-3.5, ROOF, -1.4], p1: [-3.5, BAL.y, 1.9] },
  { t0: 48.3, t1: 49.2, mode: "toHandle", p0: [-3.5, BAL.y, 1.9], p1: [-4.0, BAL.y, 3.0], ease: "sm" },
  { t0: 49.2, t1: 55.2, mode: "zip" },
];
const AMA = [
  { t0: 9.7, t1: 13.5, mode: "roofIdle", p0: [3.4, ROOF, -5.0] },
  { t0: 13.5, t1: 14.0, mode: "walk", p0: [3.4, ROOF, -5.0], p1: [4.3, ROOF, -4.2], ease: "sm", spd: 1.2 },
  { t0: 14.0, t1: 14.8, mode: "lever", p0: [4.3, ROOF, -4.2] },
  { t0: 14.8, t1: 15.85, mode: "walk", p0: [4.3, ROOF, -4.2], p1: [2.9, ROOF, -1.0], ease: "sm", spd: 2.0 },
  { t0: 15.85, t1: 42.8, mode: "belay", p0: [2.9, ROOF, -1.0] },
  { t0: 42.8, t1: 43.2, mode: "ropeReachA", p0: [2.9, ROOF, -1.0], p1: [0.8, ROOF, -0.1], ease: "sm" },
  { t0: 43.2, t1: 44.4, mode: "ropeSwing", h0: ROOF + 0.5, h1: F + 1.6, ease: "sm" },
  { t0: 44.4, t1: 44.9, mode: "landA", p0: [-0.6, F, 0.2] },
  { t0: 44.9, t1: 46.5, mode: "ropeUp", h0: F + 1.7, h1: ROOF + 1.4, ease: "sm" },
  { t0: 46.5, t1: 55.6, mode: "follow" },
];
const RAS = [
  { t0: 25.2, t1: 27.9, mode: "awake", p0: [5.4, F, 12.4] },
  { t0: 27.9, t1: 29.05, mode: "sip", p0: [5.4, F, 12.4] },
  { t0: 29.05, t1: 30.8, mode: "suspect", p0: [5.4, F, 12.4] },
  { t0: 30.8, t1: 31.4, mode: "startle", p0: [5.4, F, 12.4] },
  { t0: 31.4, t1: 34.5, mode: "creep", p0: [5.4, F, 12.4], p1: [2.2, F, 7.6], ease: "sm", spd: 1.9 },
  { t0: 34.5, t1: 35.9, mode: "alarmShock", p0: [2.2, F, 7.6] },
  { t0: 35.9, t1: 36.9, mode: "draw", p0: [2.2, F, 7.6] },
  { t0: 36.9, t1: 40.6, mode: "shoot", p0: [2.2, F, 7.6], p1: [2.2, F, 7.2] },
  { t0: 40.6, t1: 41.8, mode: "empty", p0: [2.2, F, 7.2] },
  { t0: 41.8, t1: 46.5, mode: "stare", p0: [2.2, F, 7.2] },
  { t0: 46.5, t1: 47.5, mode: "slump", p0: [2.2, F, 7.2] },
  { t0: 47.5, t1: 54.0, mode: "charge", p0: [2.2, F, 7.2], p1: [0.95, F, -11.15], ease: "sm" },
  { t0: 54.0, t1: 55.9, mode: "arrive", p0: [0.95, F, -11.15] },
  { t0: 55.9, t1: 57.5, mode: "pickNote", p0: [0.95, F, -11.15] },
  { t0: 57.5, t1: 63.5, mode: "read", p0: [0.95, F, -11.15] },
];
export const samK = (t) => run(SAM, t);
export const rasK = (t) => run(RAS, t);
export function amaK(t) {
  const r = run(AMA, t); if (!r) return null; if (r.mode === "follow") { const s = run(SAM, t - 0.45); if (!s) return r; const m = s.mode === "zip" ? "zip" : s.mode; return { ...s, mode: m === "toHandle" ? "toHandle" : m, x: s.x + (s.mode === "zip" ? 0 : 0.0), seg: s.seg, tt: s.tt, u: s.u, e: s.e, h: s.h, hold: s.hold, follow: true }; } return r;
}
// ------------------------------------------------------------------ zipline
export const ZIPD = new THREE.Vector3().subVectors(ZIP_B, ZIP_A).normalize(), ZIPL = ZIP_A.distanceTo(ZIP_B);
const zipS = (t) => { const tt = Math.max(0, t - 49.2), a = 6.2, vm = 13.5, ta = vm / a; return Math.min(ZIPL - 0.5, tt < ta ? 0.5 * a * tt * tt : 0.5 * vm * ta + vm * (tt - ta)); };
export function handleAt(t) { const s = t < 49.2 ? 0 : zipS(t); const p = ZIP_A.clone().addScaledVector(ZIPD, s); p.y += -0.0; return p; } // pulley position on the cable
export const barAxis = new THREE.Vector3().crossVectors(ZIPD, new THREE.Vector3(0, 1, 0)).normalize();
// ------------------------------------------------------------------ bullet-time warp (darts / splats / debris only)
export const warpRate = (t) => (t < 36.8 ? 1 : t < 37.0 ? lerp(1, 0.42, sm((t - 36.8) / 0.2)) : t < 40.6 ? 0.42 : lerp(0.42, 1, sm((t - 40.6) / 0.9)));
export function tauTable() { const o = new Float64Array(NF + 1); let tau = 0; for (let f = 0; f <= NF; f++) { o[f] = tau; for (let k = 0; k < 8; k++) tau += warpRate(f / FPS + k / (FPS * 8)) / (FPS * 8); } return o; }
// ------------------------------------------------------------------ darts: schedule of shots (video time) -> targets on statues / pedestal
export const FIRE = [37.05, 37.35, 37.6, 37.9, 38.2, 38.5, 38.8, 39.05, 39.4, 39.7, 40.0, 40.3];
export const TARGETS = [[0, 0], [3, 0], [1, 0], [4, 1], [2, 0], [5, 2], [0, 1], [3, 3], [1, 2], [4, 0], [0, 2], [5, 0]]; // [statueIndex, splatIndex]
export const DART_SPEED = 34, MUZ_H = 0.95;
// ------------------------------------------------------------------ power / alarm / hatch / lever
export function powerK(t) { if (t < T.power) return 1; if (t < T.power + 0.5) return 0.15 + 0.85 * (Math.sin(t * 60) > 0 ? 1 : 0); return 0.32; }
export function alarmK(t) { return t < T.alarm ? 0 : t < 54.4 ? 1 : lerp(1, 0, sm((t - 54.4) / 1.1)); }
export const hatchAngle = (t) => 1.75 * ease((t - T.hatch0) / (T.hatch1 - T.hatch0));
export const leverAngle = (t) => (t < 14.2 ? 0 : -1.0 * ease((t - 14.2) / 0.15));
export const domeLift = (t) => (t < 31.6 ? 0 : t < 32.3 ? 0.9 * ease((t - 31.6) / 0.7) : t < 33.0 ? 0.9 : 0.9); // dome height; then set aside
export const watchGone = (t) => t >= 33.9;
// clock: real time, 12:00:00 at the strike
export function clockTime(t) { const s = t - T.strike; return s; } // seconds relative to midnight (negative before)
// ------------------------------------------------------------------ fireworks
export const BURSTS = [[50.2, -18, 34, 14, 0.0], [50.7, -34, 30, 28, 0.55], [51.2, -6, 42, -6, 0.12], [51.7, -26, 38, 22, 0.85], [52.2, -42, 28, 6, 0.3], [52.7, -14, 36, 26, 0.68], [53.2, -32, 44, 10, 0.42], [58.8, -10, 32, 4, 0.1], [59.6, 12, 30, 10, 0.6], [60.2, 0, 38, 8, 0.9], [60.6, -14, 28, 14, 0.3], [61.1, 14, 34, 2, 0.5], [61.5, 0, 30, 18, 0.0], [62.0, -8, 40, 6, 0.75]];
export function hue(h) { const c = new THREE.Color().setHSL(h, 1, 0.58); return c; }
