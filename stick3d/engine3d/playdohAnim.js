// PLAY-DOH choreography + acting. Positions are analytic functions of t (camera tokens / props can follow), reactions land on VO words.
import { gaitPose, idlePose, restFeet, GAITS, clamp, sm, lerp } from "./rig/motion.js";
const ease = sm, TAU = Math.PI * 2;
const arm = (e, h, front = true, hr = 1.5, hc) => ({ e, h, front, hr, hc });
const blinkAt = (t, off) => ((t + off) % 3.1) < 0.1;
export const SPOT = { kay: [-1.75, 0, 0.55], kayRead: [-3.0, 0, -0.1], kayPhone: [-4.4, 0, -4.42], tommy: [-0.8, 0, -0.85], lucy: [0.02, 0, -0.95], benny: [0.82, 0, -0.85], joeWall: [38.95, 0, -3.0], joeShop: [80.3, 0, -1.85] };
export const T = { quiet: 4.28, wipeA: 6.7, wipeB: 8.6, radiator: 16.96, sootOff: 18.3, sinking: 21.4, walk0: 24.7, walk1: 25.45, slam: 25.7, molded: 26.63, stars: 27.04, snowmen: 27.71, stop: 31.98, pour: 33.55, toss: 34.3, colors: [35.05, 35.33, 35.6], label: 36.45, y1956: 37.31, finale: 39.6 };
const P3 = (a) => ({ x: a[0], y: a[1], z: a[2] });

// ---------------------------------------------------------------- positions + modes
export function kayK(t) {
  if (t < 6.8) return { ...P3(SPOT.kay), mode: "roll", zone: "class" };
  if (t >= 21.8 && t < 30.9) {
    if (t < T.walk0) return { ...P3(SPOT.kayRead), mode: "read", zone: "class" };
    if (t < T.walk1) { const u = ease((t - T.walk0) / (T.walk1 - T.walk0)); return { x: lerp(SPOT.kayRead[0], SPOT.kay[0], u), y: 0, z: lerp(SPOT.kayRead[2], SPOT.kay[2], u), mode: "walk", zone: "class" }; }
    if (t < 26.1) return { ...P3(SPOT.kay), mode: "plop", zone: "class" };
    return { ...P3(SPOT.kay), mode: "watch", zone: "class" };
  }
  if (t >= 30.9 && t < 32.5) return { ...P3(SPOT.kayPhone), mode: "phone", zone: "class" };
  if (t >= 39.45) return { ...P3(SPOT.kay), mode: "laugh", zone: "class" };
  return null;
}
export function joeK(t) {
  if (t >= 6.3 && t < 8.9) return { ...P3(SPOT.joeWall), mode: "scrub", zone: "parlor" };
  if (t >= 12.3 && t < 16.35) return { ...P3(SPOT.joeShop), mode: "present", zone: "shop" };
  if (t >= 19.1 && t < 22.2) return { ...P3(SPOT.joeShop), mode: "slump", zone: "shop" };
  if (t >= 32.1 && t < 33.45) return { ...P3(SPOT.joeShop), mode: "phone", zone: "shop" };
  if (t >= 33.45 && t < 37.2) return { ...P3(SPOT.joeShop), x: SPOT.joeShop[0] + 0.45 * ease((t - 33.45) / 0.5), mode: "lab", zone: "shop" };
  return null;
}
const kidVis = (t) => t < 6.8 || (t >= 21.8 && t < 31.1) || t >= 39.45;
export const kidK = (name) => (t) => kidVis(t) ? { ...P3(SPOT[name]), mode: t < 6.8 ? (t < T.quiet ? "chatter" : "stare") : t < T.slam ? "idle" : t < 26.12 ? "cheer" : t < 31.1 ? "mold" : "play", zone: "class" } : null;

// the stripe Joe scrubs on the sooty wall (world coords). Deterministic so every worker draws the same history.
export function scrubPt(t) { const u = clamp((t - T.wipeA) / (T.wipeB - T.wipeA)); return { x: 39.5 + 0.55 * u, y: 1.45 + 0.34 * Math.sin((t - T.wipeA) * 10.5), z: -3.42, u }; }

// ---------------------------------------------------------------- acting
const restArms = (P) => P.arms;
export function actKay(P, t, k, view) {
  const { fd, sideK } = view; let pose = idlePose(P, t, 1), mood = "smile", look = 0, sweat = 0; const o = {};
  if (k.mode === "roll") { // rolling the lump between both hands at chest height
    const a = t * 7.5, r = 0.05; pose.arms = { L: arm([-0.32, 0.22], [-0.05 + r * Math.cos(a), 0.2 + r * Math.sin(a)]), R: arm([0.32, 0.22], [0.05 - r * Math.cos(a), 0.2 - r * Math.sin(a)]) };
    pose.tilt = -0.06; look = 0.4; mood = t < 4.9 ? "smile" : t < 5.9 ? "smirk" : "deadpan"; o.lump = "hands";
  } else if (k.mode === "read") { pose.arms = { L: arm([-0.28, 0.3], [-0.2, 0.5]), R: arm([0.28, 0.3], [0.2, 0.5]) }; pose.tilt = 0.08 * Math.sin(t * 1.3); look = 0.3 * Math.sin(t * 2.4); mood = t < 23.4 ? "worry" : t < 24.8 ? "smile" : "happy"; o.paper = true; }
  else if (k.mode === "walk") { pose = gaitPose(P, GAITS.walk, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1); mood = "happy"; o.lump = "R"; pose.arms.R = arm([0.3, 0.2], [0.34, 0.1]); }
  else if (k.mode === "plop") { const up = ease((t - 25.45) / 0.18), dn = ease((t - 25.64) / 0.07); const hy = lerp(lerp(0.1, -0.55, up), 0.62, dn); pose.arms = { L: P.arms.L, R: arm([0.34, lerp(0.15, -0.1, up)], [0.42, hy]) }; if (t > T.slam) { const tt = t - T.slam; pose.sy = 1 - 0.07 * Math.exp(-tt / 0.1) * Math.cos(24 * tt); pose.sx = 1 / Math.sqrt(pose.sy); } mood = t < T.slam ? "smirk" : "happy"; o.lump = t < T.slam - 0.04 ? "R" : "table"; }
  else if (k.mode === "watch") { pose.arms = { L: arm([-0.22, 0.4], [-0.04, 0.55]), R: arm([0.22, 0.4], [0.04, 0.55]) }; mood = "smile"; look = 0.8; pose.tilt = 0.05 * Math.sin(t * 1.7); }
  else if (k.mode === "phone") { const st = ease((t - T.stop + 0.12) / 0.15) * (1 - ease((t - 32.35) / 0.1)); pose.arms = { L: arm([-0.42, lerp(0.36, 0.05, st)], [lerp(-0.14, -0.62, st), lerp(0.6, -0.12, st)], true, lerp(1.4, 2.4, st)), R: arm([0.36, 0.2], [0.24, -0.18]) }; pose.tilt = -0.12; mood = t < 31.7 ? "smile" : t < 32.3 ? "shout" : "smirk"; look = -0.4; o.phone = true; }
  else if (k.mode === "laugh") { const b = Math.sin(t * 9); pose.arms = { L: arm([-0.4, 0.1], [-0.52, -0.25 + 0.04 * b], true, 1.9, "#e23b2e"), R: arm([0.4, 0.1], [0.52, -0.25 - 0.04 * b], true, 1.9, "#2e6fe0") }; pose.sy = 1 + 0.02 * Math.abs(b); mood = t < 41 ? "happy" : "laugh"; }
  return { pose, mood, look, sweat, blink: blinkAt(t, 0.3) && k.mode !== "laugh", ...o };
}
export function actJoe(P, t, k, view) {
  let pose = idlePose(P, t, 1), mood = "smile", look = 0, sweat = 0, dy = 0; const o = {};
  if (k.mode === "scrub") { pose.arms = { L: arm([-0.25, 0.36], [-0.14, 0.7], false), R: arm([0.42, 0.0], [0.68, -0.2], true, 1.8) }; mood = "smirk"; look = 1; pose.lean = 0.05; o.scrub = true; o.lump = "R"; }
  else if (k.mode === "present") { const up = ease((t - 14.55) / 0.25); const w = t > 15.35 && t < 16.0 ? Math.sin((t - 15.35) * 18) : 0; pose.arms = { L: arm([-0.36, lerp(0.3, 0.0, up)], [lerp(-0.2, -0.3 + 0.12 * w, up), lerp(0.62, 0.25, up)]), R: arm([0.36, lerp(0.3, -0.2, up)], [lerp(0.2, 0.42, up), lerp(0.62, -0.55, up)], true, 1.7) }; mood = t < 14.5 ? "smile" : "happy"; look = -0.3; o.can = "R"; if (up > 0) pose.sy = 1 + 0.03 * up; }
  else if (k.mode === "slump") { const s = ease((t - T.sinking) / 0.45); pose.arms = { L: arm([-0.3, 0.4], [-0.16, 0.78]), R: arm([0.3, 0.4], [0.16, 0.78]) }; pose.sy = 0.96 - 0.04 * s; pose.lean = 0.0; pose.tilt = 0.16 + 0.1 * s; mood = "worry"; sweat = 0.6 + 0.6 * s; look = 0.6; dy = -0.42 * s; }
  else if (k.mode === "phone") { const sh = t > 32.35 && t < 32.9; pose.arms = { L: arm([-0.34, 0.3], sh ? [-0.5, -0.1] : [-0.18, 0.62], true, sh ? 2.2 : 1.6), R: arm([0.38, 0.14], [0.26, -0.22]) }; mood = t < 32.35 ? "smile" : t < 33.0 ? "shock" : "smirk"; pose.tilt = t > 33.0 ? 0.06 * Math.sin((t - 33) * 14) : 0.1; o.receiver = "R"; }
  else if (k.mode === "lab") {
    if (t < T.toss) { const sk = Math.sin(t * 22) * 0.04; pose.arms = { L: arm([-0.3, 0.32], [-0.18, 0.66]), R: arm([0.36, 0.0], [0.4, -0.4 + sk], true, 1.7) }; mood = "deadpan"; look = 0.6; o.bottle = "R"; }
    else if (t < 34.95) { const u = ease((t - T.toss) / 0.25); pose.arms = { L: arm([-0.3, 0.32], [-0.18, 0.66]), R: arm([0.3, lerp(0.0, -0.3, u)], [lerp(0.4, -0.1, u), lerp(-0.4, -0.7, u)]) }; pose.lean = -0.08 * u; mood = "smirk"; }
    else if (t < 35.94) { const i = Math.min(2, Math.floor((t - 34.97) / 0.3)); const dx = -0.02 + 0.2 * i; pose.arms = { L: arm([-0.3, 0.3], [-0.16, 0.66]), R: arm([0.36, 0.2], [0.42 + dx, 0.22 + 0.05 * Math.sin(t * 20)]) }; mood = "happy"; look = 0.8; }
    else { const s = ease((t - 36.25) / 0.15), up = ease((t - 36.7) / 0.3); pose.arms = { L: arm([-0.3, 0.3], [-0.16, 0.66]), R: arm([0.4, lerp(0.3, 0.1, s)], [lerp(0.6, 0.62, s), lerp(0.1, 0.3, s) - 0.5 * up]) }; mood = t < 36.5 ? "smirk" : "laugh"; look = 1; }
  }
  return { pose, mood, look, sweat, dy, blink: blinkAt(t, 1.1), ...o };
}
export function actKid(P, t, k, view, seed) {
  let pose = idlePose(P, t + seed, 1), mood = "smile", look = 0; const o = {}; const ph = t * 6 + seed * 2;
  const tableArms = (amp, hc) => ({ L: arm([-0.3, 0.24], [-0.34 + 0.04 * Math.sin(ph), 0.14 + amp * Math.max(0, Math.sin(ph))], true, hc ? 1.9 : 1.4, hc), R: arm([0.3, 0.24], [0.34 + 0.04 * Math.cos(ph), 0.14 + amp * Math.max(0, -Math.sin(ph))], true, hc ? 1.9 : 1.4, hc) });
  if (k.mode === "chatter") { mood = (Math.floor(t * 2.6 + seed) % 3) ? "happy" : "smile"; look = Math.sin(t * 1.7 + seed * 3); pose.sy = 1 + 0.025 * Math.abs(Math.sin(t * 8 + seed)); pose.tilt = 0.1 * Math.sin(t * 2.2 + seed); pose.arms = tableArms(0.05); }
  else if (k.mode === "stare") { const q = ease((t - T.quiet) / 0.2); mood = "deadpan"; look = -1; pose.tilt = -0.06 * q; pose.arms = { L: arm([-0.2, 0.36], [-0.12, 0.6]), R: arm([0.2, 0.36], [0.12, 0.6]) }; if (t > 5.8) mood = "shock"; }
  else if (k.mode === "idle") { mood = "smile"; look = -0.6; pose.arms = tableArms(0.0); }
  else if (k.mode === "cheer") { const u = ease((t - T.slam) / 0.15); mood = "happy"; pose.arms = { L: arm([-0.36, lerp(0.24, -0.2, u)], [lerp(-0.34, -0.5, u), lerp(0.14, -0.6, u)]), R: arm([0.36, lerp(0.24, -0.2, u)], [lerp(0.34, 0.5, u), lerp(0.14, -0.6, u)]) }; pose.sy = 1 + 0.06 * u * Math.abs(Math.sin(t * 12)); }
  else if (k.mode === "mold") { mood = Math.sin(t * 1.3 + seed) > -0.3 ? "happy" : "smile"; look = 0.2 * Math.sin(t + seed); pose.arms = tableArms(0.09); pose.tilt = 0.08; }
  else if (k.mode === "play") { const hc = ["#e23b2e", "#f4c21f", "#2e6fe0"][seed % 3]; const raise = t > 42.7 && t < 43.7 ? ease((t - 42.7) / 0.2) : 0; mood = Math.floor(t * 2 + seed) % 2 ? "laugh" : "happy"; pose.arms = tableArms(0.12, hc); if (raise) { pose.arms.L = arm([-0.4, 0.0], [-0.46, -0.45], true, 2.0, hc); pose.arms.R = arm([0.4, 0.0], [0.46, -0.45], true, 2.0, ["#2e6fe0", "#e23b2e", "#f4c21f"][seed % 3]); } pose.sy = 1 + 0.03 * Math.abs(Math.sin(t * 9 + seed)); }
  return { pose, mood, look, blink: blinkAt(t, seed * 0.9) && k.mode !== "play", ...o };
}
