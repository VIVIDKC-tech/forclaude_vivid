// BUBBLE WRAP choreography + acting. Positions are analytic functions of t; reactions land on VO words (bubble/words.json).
import { gaitPose, idlePose, GAITS, clamp, sm, lerp } from "./rig/motion.js";
const ease = sm;
const arm = (e, h, front = true, hr = 1.5, hc) => ({ e, h, front, hr, hc });
const blinkAt = (t, off) => ((t + off) % 3.3) < 0.1;
export const T = { sealed: 3.71, open: 4.55, trapped: 5.84, inflEnd: 7.4, pkg: 8.75, wallpaper: 10.27, nobody1: 13.46, wrap0: 16.73, wrap1: 17.55, nobody2: 18.78, tomato: 19.65,
  cal: [20.7, 21.4, 22.1], ibm: 22.86, problem: 23.83, bump: 28.87, enter: 29.42, unroll0: 31.42, unroll1: 32.7, wrapM0: 33.45, wrapM1: 34.2, worked: 34.33, sign: 35.54, billions: 37.71, pokes: [40.22, 40.95, 41.68], pop: 42.05 };
// where people stand (world coords)
export const SPOT = {
  fGarage: [-0.55, 0, -1.95], cGarage: [1.12, 0, -1.7],
  fLiving: [37.55, 0, -2.3], cLiving: [41.25, 0, -2.3], cust: [41.6, 0, -0.75],
  cGreen: [78.7, 0, -1.0], farmer: [81.95, 0, 0.1],
  fNight: [1.6, 0, -0.25], cNight: [-0.6, 0, -1.95],
  mgr: [121.9, 0, 0.0], fDock: [117.3, 0, -0.15],
  fWare: [159.45, 0, -0.6], cWare: [160.55, 0, -0.6],
  kid: [39.95, 0, -2.72],
};
const P3 = (a, extra = {}) => ({ x: a[0], y: a[1], z: a[2], ...extra });
// greenhouse wrap: sheet edge x (world) as it unrolls across the pane (79.4 -> 81.8)
export const paneEdge = (t) => 79.4 + 2.4 * ease((t - T.wrap0) / (T.wrap1 - T.wrap0 + 0.35));
// dock: floor sheet length (from x=117.0) and roll position
export const floorLen = (t) => 1.75 * ease((t - T.unroll0) / (T.unroll1 - T.unroll0));
// dock forklift x (its fork tips at x-1.7)
export const forkX = (t) => t < 27.6 ? 123.4 : t < T.bump ? lerp(123.4, 121.8, ease((t - 27.6) / (T.bump - 27.6))) : lerp(121.8, 122.9, ease((t - T.bump - 0.05) / 0.6));

export function fieldingK(t) {
  if (t < 9.8) return P3(SPOT.fGarage, { mode: "garage", zone: "garage" });
  if (t >= 9.45 && t < 14.55) return P3(SPOT.fLiving, { mode: "present", zone: "living" });
  if (t >= 14.25 && t < 20.25) { const x = Math.min(81.6, Math.max(79.25, paneEdge(t) - 0.05)); return { x, y: 0, z: -1.78, mode: "wrapPane", zone: "green" }; }
  if (t >= 19.95 && t < 23.1) return P3(SPOT.fNight, { mode: "slump", zone: "night" });
  if (t >= 29.0 && t < 35.0) { const u = ease((t - 29.0) / 0.9); return { x: lerp(115.6, SPOT.fDock[0], u), y: 0, z: SPOT.fDock[2], mode: t < 29.9 ? "walk" : "dockF", zone: "dock" }; }
  if (t >= 34.75 && t < 38.95) return P3(SPOT.fWare, { mode: "rich", zone: "ware" });
  return null;
}
export function chavK(t) {
  if (t < 9.8) return P3(SPOT.cGarage, { mode: "press", zone: "garage" });
  if (t >= 9.45 && t < 14.55) return P3(SPOT.cLiving, { mode: "present", zone: "living" });
  if (t >= 14.25 && t < 20.25) return P3(SPOT.cGreen, { mode: "plants", zone: "green" });
  if (t >= 19.95 && t < 23.1) return P3(SPOT.cNight, { mode: "slump2", zone: "night" });
  if (t >= 29.0 && t < 35.0) { const u = ease((t - 29.2) / 0.9); const x0 = lerp(115.9, 117.75, u); const x = t < T.unroll0 ? x0 : 117.75 + floorLen(t) * 0.95; return { x, y: 0, z: 0.35, mode: t < 30.1 ? "walk" : t < T.unroll1 + 0.1 ? "unroll" : "dockC", zone: "dock" }; }
  if (t >= 34.75 && t < 38.95) return P3(SPOT.cWare, { mode: "rich", zone: "ware" });
  return null;
}
export const custK = (t) => (t >= 9.45 && t < 14.55 ? P3(SPOT.cust, { mode: "judge", zone: "living" }) : null);
export const farmerK = (t) => (t >= 14.25 && t < 20.25 ? P3(SPOT.farmer, { mode: "farmer", zone: "green" }) : null);
export const mgrK = (t) => (t >= 22.8 && t < 35.0 ? P3(SPOT.mgr, { mode: "mgr", zone: "dock" }) : null);
export const kidK = (t) => (t >= 38.65 ? P3(SPOT.kid, { mode: "poke", zone: "living" }) : null);

// ---------------------------------------------------------------- acting
const base = (P, t, seed) => idlePose(P, t + seed, 1);
export function act(who, P, t, k, view = { fd: 1, sideK: 0.35 }) {
  let pose = base(P, t, who.length), mood = "smile", look = 0, sweat = 0, dy = 0; const o = {};
  const m = k.mode;
  if (m === "walk") { pose = gaitPose(P, GAITS.walk, (t * 1.6) % 1, 2.6, view.fd ?? 1, 0.6, 1); mood = "happy"; if (who === "C" || who === "F") { o.carryRoll = true; pose.arms.R = arm([0.3, 0.25], [0.28, 0.45]); } }
  // ---- garage
  else if (m === "garage") { // Fielding smooths the curtains, then marvels at the bubbles
    const sm1 = Math.sin(t * 5); pose.arms = { L: arm([-0.3, 0.3], [-0.24 + 0.08 * sm1, 0.5]), R: arm([0.3, 0.3], [0.3 - 0.08 * sm1, 0.52]) };
    mood = t < 2.6 ? "smile" : t < 3.3 ? "happy" : t < T.trapped ? "smile" : t < 8.0 ? "shock" : "happy"; look = t < 2.6 ? 0.4 : t < 3.3 ? -1 : 0.6;
    if (t > 2.69 && t < 3.3) { const w = Math.sin((t - 2.69) * 20); pose.arms.L = arm([-0.4, 0.0], [-0.5 + 0.08 * w, -0.45]); } // wave to camera on "two engineers"
    if (t > T.trapped) { const u = ease((t - T.trapped) / 0.3); pose.arms = { L: arm([-0.38, lerp(0.3, 0.05, u)], [lerp(-0.24, -0.5, u), lerp(0.5, -0.1, u)]), R: arm([0.38, lerp(0.3, 0.05, u)], [lerp(0.3, 0.5, u), lerp(0.52, -0.1, u)]) }; pose.sy = 1 + 0.03 * u; }
  } else if (m === "press") { // Chavannes works the heat press handle (slams on "sealed")
    const down = ease((t - 3.5) / 0.2) * (1 - ease((t - T.open) / 0.25)); const pump = t > T.sealed && t < T.open ? 0.04 * Math.sin((t - T.sealed) * 30) * Math.exp(-(t - T.sealed) * 4) : 0;
    pose.arms = { L: arm([-0.3, 0.3], [-0.18, 0.62]), R: arm([0.34, lerp(-0.1, 0.25, down)], [lerp(0.22, 0.3, down), lerp(-0.25, 0.5, down) + pump], true, 1.7) };
    pose.lean = 0.06 * down; mood = t < 3.4 ? "smirk" : t < T.open ? "shout" : t < T.trapped ? "smile" : t < 8.0 ? "shock" : "happy"; look = t < 4.6 ? 0.8 : -0.3;
    if (t > T.trapped) { const u = ease((t - T.trapped) / 0.3); pose.arms.L = arm([-0.38, lerp(0.3, 0.05, u)], [lerp(-0.18, -0.48, u), lerp(0.62, -0.15, u)]); pose.arms.R = arm([0.38, lerp(0.25, 0.05, u)], [lerp(0.3, 0.48, u), lerp(0.5, -0.15, u)]); }
  }
  // ---- living room
  else if (m === "present") { const s = who === "F" ? 1 : -1; const u = ease((t - 9.6) / 0.3); const shake = t > 10.9 && t < 12.8 ? 0.05 * Math.sin(t * 16) : 0;
    pose.arms = s > 0 ? { L: arm([-0.36, 0.3], [-0.22, 0.6]), R: arm([0.4, lerp(0.3, 0.0, u)], [lerp(0.2, 0.68, u), lerp(0.6, -0.15 + shake, u)], true, 1.7) } : { L: arm([-0.4, lerp(0.3, 0.0, u)], [lerp(-0.2, -0.68, u), lerp(0.6, -0.15 + shake, u)], true, 1.7), R: arm([0.36, 0.3], [0.22, 0.6]) };
    mood = t < T.nobody1 ? (t < 12.1 ? "happy" : "smile") : "worry"; look = s * 0.6; if (t > T.nobody1) { const d = ease((t - T.nobody1) / 0.25); pose.arms = { L: arm([-0.3, 0.36], [-0.16, 0.72]), R: arm([0.3, 0.36], [0.16, 0.72]) }; pose.sy = 1 - 0.04 * d; pose.tilt = 0.1 * d * s; sweat = 0.6 * d; }
  } else if (m === "judge") { // the customer: polite smile, then the flat "Nobody wanted it."
    pose.arms = { L: arm([-0.24, 0.36], [-0.04, 0.58]), R: arm([0.24, 0.36], [0.04, 0.58]) }; mood = t < 11.3 ? "smile" : t < T.nobody1 ? "smirk" : "deadpan"; look = -0.8;
    if (t > T.nobody1 + 0.1) { const sh = Math.sin((t - T.nobody1) * 14) * Math.exp(-(t - T.nobody1) * 1.2); pose.tilt = 0.12 * sh; pose.arms = { L: arm([-0.3, 0.3], [0.1, 0.42]), R: arm([0.3, 0.3], [-0.1, 0.46]) }; look = 0; } // arms crossed, head shake
  }
  // ---- greenhouse
  else if (m === "wrapPane") { const go = t > T.wrap0 - 0.1 && t < T.wrap1 + 0.4; pose = go ? gaitPose(P, GAITS.walk, (t * 1.4) % 1, 1.8, 1, 0.8, 1) : base(P, t, 2);
    pose.arms = { L: arm([-0.3, 0.1], [-0.1, -0.15]), R: arm([0.3, 0.1], [0.12, -0.15]) }; o.roll = true; mood = t < T.nobody2 ? "happy" : "worry"; look = -0.6; if (t > T.nobody2) sweat = 0.6; }
  else if (m === "plants") { const u = ease((t - 17.45) / 0.2) * (1 - ease((t - 18.4) / 0.2)); pose.arms = { L: arm([-0.4, lerp(0.3, 0.1, u)], [lerp(-0.2, -0.7, u), lerp(0.6, 0.25, u)], true, 1.6), R: arm([0.3, 0.3], [0.2, 0.6]) }; mood = t < 15.3 ? "smile" : t < T.nobody2 ? "happy" : "worry"; look = -0.7; if (t > T.nobody2) sweat = 0.5; }
  else if (m === "farmer") { pose.arms = { L: arm([-0.3, 0.3], [0.08, 0.42]), R: arm([0.3, 0.3], [-0.08, 0.46]) }; mood = t < 16.6 ? "smirk" : t < T.nobody2 ? "deadpan" : "deadpan"; look = -0.9; if (t > T.nobody2) { const sh = Math.sin((t - T.nobody2) * 13) * Math.exp(-(t - T.nobody2) * 1.4); pose.tilt = 0.12 * sh; } }
  // ---- night garage
  else if (m === "slump" || m === "slump2") { const s = ease((t - 20.2) / 0.6); pose.arms = { L: arm([-0.3, 0.4], [-0.14, 0.8]), R: arm([0.3, 0.4], [0.14, 0.8]) }; if (m === "slump") { pose.arms.R = arm([0.3, 0.2], [0.05, -0.05]); } pose.sy = 0.97 - 0.04 * s; pose.tilt = 0.15 * s * (m === "slump" ? -1 : 1); mood = "worry"; sweat = 0.4 + 0.5 * s; look = 0.3; dy = m === "slump" ? -0.28 : 0; }
  // ---- dock
  else if (m === "mgr") { mood = t < T.problem ? "worry" : t < 24.6 ? "shock" : t < T.bump ? "worry" : t < T.enter ? "shock" : t < T.worked ? "worry" : "laugh"; sweat = t < T.worked ? 0.9 : 0; look = t < 24.6 ? 0 : -0.8;
    if (t > 24.6 && t < 27.6) { const u = ease((t - 24.6) / 0.25); pose.arms.L = arm([-0.4, lerp(0.4, 0.05, u)], [lerp(-0.1, -0.75, u), lerp(0.8, 0.1, u)], true, 1.6); } // points at the computer
    if (t > T.bump && t < 29.4) { const u = ease((t - T.bump) / 0.12); pose.arms = { L: arm([-0.36, lerp(0.4, -0.05, u)], [lerp(-0.1, -0.2, u), lerp(0.8, -0.3, u)]), R: arm([0.36, lerp(0.4, -0.05, u)], [lerp(0.1, 0.2, u), lerp(0.8, -0.3, u)]) }; pose.sy = 1 + 0.05 * u; } // hands to head
    if (t > T.worked) { const b = Math.abs(Math.sin((t - T.worked) * 9)); pose.arms = { L: arm([-0.4, -0.05], [-0.5, -0.55]), R: arm([0.4, -0.05], [0.5, -0.55]) }; pose.sy = 1 + 0.05 * b; dy = 0.12 * b * Math.exp(-(t - T.worked) * 1.5); }
  } else if (m === "dockF") { pose.arms = { L: arm([-0.3, 0.3], [-0.16, 0.62]), R: arm([0.38, 0.2], [0.55, 0.45]) }; mood = t < 31.3 ? "smile" : t < T.worked ? "smirk" : "laugh"; look = 0.8; if (t > T.worked) { pose.arms.L = arm([-0.4, 0.0], [-0.48, -0.5]); } }
  else if (m === "unroll") { pose = gaitPose(P, GAITS.walk, (t * 1.3) % 1, 1.6, 1, 0.7, 1); pose.arms.L = arm([-0.3, 0.3], [-0.1, 0.7]); pose.arms.R = arm([0.3, 0.3], [0.12, 0.72]); pose.lean = 0.12; mood = "happy"; look = 0.6; o.pushRoll = true; }
  else if (m === "dockC") { pose.arms = { L: arm([-0.38, 0.2], [-0.6, 0.35]), R: arm([0.3, 0.3], [0.2, 0.6]) }; mood = t < T.worked ? "smirk" : "laugh"; look = -0.6; if (t > T.worked) pose.arms.R = arm([0.4, 0.0], [0.5, -0.5]); }
  // ---- warehouse
  else if (m === "rich") { const s = who === "F" ? -1 : 1; const u = ease((t - 35.6) / 0.3); pose.arms = s < 0 ? { L: arm([-0.4, 0.0], [-0.5, lerp(0.5, -0.5, u)]), R: arm([0.3, 0.3], [0.2, 0.6]) } : { L: arm([-0.3, 0.3], [-0.2, 0.6]), R: arm([0.4, 0.0], [0.5, lerp(0.5, -0.5, u)]) };
    mood = t < 35.5 ? "smile" : t < T.billions ? "happy" : "laugh"; look = s * -0.4; if (t > T.billions) { const b = Math.abs(Math.sin((t - T.billions) * 8)); pose.arms = { L: arm([-0.42, -0.05], [-0.52, -0.6]), R: arm([0.42, -0.05], [0.52, -0.6]) }; pose.sy = 1 + 0.04 * b; dy = 0.1 * b; } }
  // ---- finale kid
  else if (m === "poke") { const pk = T.pokes.concat([T.pop]); let reach = 0; for (const p of pk) { const d = t - (p - 0.18); if (d > 0 && d < 0.4) reach = Math.max(reach, Math.sin(Math.min(1, d / 0.36) * Math.PI)); }
    const i = Math.max(0, pk.findIndex((p) => t < p + 0.25)); const tgt = [[-0.62, 0.15], [-0.7, -0.05], [-0.58, 0.05], [-0.66, 0.1]][i >= 0 ? i : 3];
    pose.arms = { L: arm([-0.4, lerp(0.3, 0.1, reach)], [lerp(-0.25, tgt[0], reach), lerp(0.55, tgt[1], reach)], true, 1.4), R: arm([0.3, 0.3], [0.2, 0.6]) };
    mood = t < 40.2 ? "smile" : Math.floor(t * 3) % 2 ? "laugh" : "happy"; look = -1; pose.sy = 1 + 0.03 * reach; }
  return { pose, mood, look, sweat, dy, blink: blinkAt(t, who.charCodeAt(0) * 0.13) && !mood.startsWith("laugh"), ...o };
}
