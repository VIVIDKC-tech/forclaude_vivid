// HEIST acting for the 2D rig: every mode returns a pose + mood + props + (optional) grip target.
import { gaitPose, idlePose, restFeet, GAITS, clamp, sm, lerp } from "./rig/motion.js";
import { FIRE } from "./heistAnim.js";
const TAU = Math.PI * 2, ease = sm;
const arm = (e, h, front = true, hr = 1.5) => ({ e, h, front, hr });
const blink = (t, off) => ((t + off) % 2.7) < 0.11;
const U = (P) => restFeet(P);
const feet = (P, f) => U(P).map((r, i) => ({ x: r.x * (f.sp ?? 1), y: f.y?.[i] ?? 0, kd: i ? 1 : -1, rot: f.rot?.[i] ?? 0 }));
const ARMS_UP = (a = 0) => ({ L: arm([-0.26, -0.45 + a * 0.05], [-0.1, -1.12 + a * 0.06]), R: arm([0.1, -0.55 - a * 0.05], [0.0, -1.3 - a * 0.06]) });

export function actSam(P, t, k, view, G) {
  const { fd, sideK } = view; const rest = U(P); let pose, mood = "smirk", sweat = 0, look = fd * 0.3, extra = {}; const out = { };
  const gaitMode = ["walk", "sneak", "sprint", "run", "stairs", "toHandle", "dash", "offRope"].includes(k.mode);
  if (gaitMode) {
    const g = k.mode === "sprint" || k.mode === "run" || k.mode === "dash" || k.mode === "stairs" ? GAITS.run : GAITS.walk; pose = gaitPose(P, g, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1.0);
    if (k.mode === "sneak") { pose.sy *= 0.94; pose.lean += fd * 0.1; pose.arms = { ...pose.arms, L: arm([-0.34, 0.15], [-0.5, 0.42]) }; mood = "worry"; sweat = 0.7; look = Math.sin(t * 2.2) * 0.8; }
    else if (k.mode === "sprint" || k.mode === "run" || k.mode === "dash") { mood = (Math.floor(t * 3) % 2) ? "strain" : "worry"; sweat = 1; }
    else if (k.mode === "stairs") { pose.lean += fd * 0.12; mood = "strain"; }
    else if (k.mode === "toHandle") { const a = ease((k.u - 0.55) / 0.45); pose.arms = { ...pose.arms, R: arm([lerp(0.3, 0.14, a), lerp(0.3, -0.3, a)], [lerp(0.2, 0.02, a), lerp(0.5, -0.92, a)]) }; mood = "smirk"; }
    else if (k.mode === "walk") { mood = "worry"; sweat = 0.4; look = Math.sin(t * 2) * 0.7; }
  } else if (k.mode === "roofIdle") {
    pose = idlePose(P, t, 1); const up = t > 12.2 ? ease((t - 12.2) / 0.3) : 0; if (up) pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([lerp(0.12, 0.42, up), lerp(0.42, 0.05, up)], [lerp(0.1, 0.48, up), lerp(0.8, -0.28, up)]) }; mood = up ? "happy" : "smirk"; look = -0.5;
  } else if (k.mode === "ropeReach") { pose = gaitPose(P, GAITS.walk, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1); const a = ease(k.u); pose.arms = { L: pose.arms.L, R: arm([lerp(0.3, 0.16, a), lerp(0.3, -0.3, a)], [lerp(0.2, 0.04, a), lerp(0.5, -0.9, a)]) }; mood = "smirk"; }
  else if (k.mode === "ropeDown") { pose = idlePose(P, t, 1); pose.arms = ARMS_UP(Math.sin(t * 14)); pose.feet = rest.map((f, i) => ({ x: f.x * 0.55, y: 0.0, kd: i ? 1 : -1, rot: 0 })); pose.sy = 1.04; pose.sx = 0.98; pose.lean = fd * 0.03 + 0.04 * Math.sin(t * 9); mood = "shout"; look = 0; out.grip = { hand: "R", target: [0, k.h, 0] }; }
  else if (k.mode === "land") { pose = idlePose(P, t, 1); pose.sy = 1 - 0.28 * Math.exp(-k.tt / 0.1) * Math.cos(26 * k.tt); pose.sx = 1 / Math.sqrt(pose.sy); mood = "smirk"; look = 0; }
  else if (k.mode === "limbo") {
    const u = k.u, bend = Math.pow(Math.sin(Math.PI * clamp((u - 0.04) / 0.92)), 0.45); pose = idlePose(P, t, 1); pose.roll = -fd * 1.0 * bend; pose.sy = 1 - 0.05 * bend; pose.sx = 1 / Math.sqrt(pose.sy);
    const st = Math.sin(u * Math.PI * 5); pose.feet = [{ x: -rest[1].x * 1.1 + fd * 0.12 * st, y: Math.max(0, 0.12 * st), kd: -1 }, { x: rest[1].x * 1.1 - fd * 0.12 * st, y: Math.max(0, -0.12 * st), kd: 1 }];
    pose.arms = { L: arm([-0.5, 0.12], [-0.86, 0.3]), R: arm([0.5, 0.12], [0.86, 0.3]) }; mood = u < 0.85 ? "worry" : "smirk"; sweat = 1; look = 0; pose.fd = fd; pose.rdy = 0.0;
  } else if (k.mode === "flip") {
    const u = k.u, w = clamp((u - 0.14) / 0.74); pose = idlePose(P, t, 1); const air = u > 0.14 && u < 0.88;
    if (u <= 0.14) { pose.sy = 1 - 0.2 * ease(u / 0.14); pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.3, 0.3], [-0.2, 0.62]), R: arm([0.3, 0.3], [0.2, 0.62]) }; }
    else if (air) { pose.roll = fd * TAU * ease(w); pose.sy = 1.06; pose.sx = 0.97; pose.feet = rest.map((f, i) => ({ x: f.x * 0.55, y: 0.34, kd: i ? 1 : -1 })); pose.arms = { L: arm([-0.2, 0.3], [-0.06, 0.12]), R: arm([0.2, 0.3], [0.06, 0.12]) }; }
    else { const tt = (u - 0.88) * 0.75; pose.sy = 1 - 0.28 * Math.exp(-tt / 0.07) * Math.cos(30 * tt); pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.5, 0.0], [-0.8, -0.1]), R: arm([0.5, 0.0], [0.8, -0.1]) }; }
    mood = air ? "shout" : "smirk"; look = 0; out.dy = air ? 1.3 * 4 * w * (1 - w) : 0;
  } else if (k.mode === "slip") {
    const u = k.u; pose = idlePose(P, t, 1); pose.sx = 0.78; pose.sy = 1.05; const st = Math.sin(u * Math.PI * 4); pose.feet = [{ x: -rest[1].x * 0.5 + 0.1 * st, y: Math.max(0, 0.1 * st), kd: -1 }, { x: rest[1].x * 0.5 - 0.1 * st, y: Math.max(0, -0.1 * st), kd: 1 }];
    pose.arms = { L: arm([-0.14, 0.38], [-0.06, 0.78]), R: arm([0.14, 0.38], [0.06, 0.78]) }; pose.tilt = 0.08 * Math.sin(u * Math.PI * 2); pose.lean = fd * 0.04; mood = "worry"; sweat = 1.3; look = 0.9 * Math.sin(u * 6);
  } else if (k.mode === "crouchWait") { pose = idlePose(P, t, 1); pose.sy = 0.95; pose.lean = fd * 0.1; mood = "smirk"; look = Math.sin(t * 1.3) * 0.9; pose.arms = { L: arm([-0.3, 0.3], [-0.2, 0.6]), R: arm([0.3, 0.3], [0.2, 0.6]) }; }
  else if (k.mode === "tool") { pose = idlePose(P, t, 1); pose.lean = fd * 0.1; pose.arms = { L: arm([-0.3, 0.2], [-0.4, 0.05]), R: arm([0.34, 0.2], [0.5, 0.0]) }; mood = "smirk"; look = 0.3; }
  else if (k.mode === "domeLift") { pose = idlePose(P, t, 1); pose.sy = 1.04; pose.feet = rest.map((f, i) => ({ x: f.x, y: 0.05, kd: i ? 1 : -1 })); pose.arms = { L: arm([-0.28, -0.1], [-0.4, -0.55]), R: arm([0.28, -0.1], [0.4, -0.55]) }; mood = "strain"; sweat = 0.8; look = 0; }
  else if (k.mode === "grab") { pose = idlePose(P, t, 1); const back = ease((t - 33.55) / 0.3); pose.feet = rest.map((f, i) => ({ x: f.x, y: 0.1, kd: i ? 1 : -1 })); pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([lerp(0.32, 0.46, back), lerp(-0.2, -0.05, back)], [lerp(0.46, 0.28, back), lerp(-0.5, -0.4, back)]) }; mood = "happy"; look = 0; }
  else if (k.mode === "smug") { pose = idlePose(P, t, 1); pose.tilt = 0.06; mood = "smirk"; pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([0.4, 0.0], [0.22, -0.32]) }; }
  else if (k.mode === "peek") { pose = idlePose(P, t, 1); const sw = Math.sin(t * 2.6); pose.sy = 0.92; pose.lean = fd * 0.2 * sw; pose.tilt = 0.14 * sw; pose.dx = 0.1 * sw; pose.arms = { L: arm([-0.3, 0.3], [-0.2, 0.62]), R: arm([0.3, 0.3], [0.2, 0.62]) }; mood = Math.sin(t * 5) > 0.5 ? "shock" : "worry"; sweat = 1.4; look = sw; }
  else if (k.mode === "matrix") { const u = k.u, b = Math.pow(Math.sin(Math.PI * u), 0.5); pose = idlePose(P, t, 1); pose.roll = -fd * 0.95 * b; pose.sx = 1.0; pose.sy = 1 - 0.04 * b; pose.arms = { L: arm([-0.5, 0.15], [-0.9, 0.22]), R: arm([0.5, 0.15], [0.9, 0.22]) }; pose.feet = rest.map((f, i) => ({ x: f.x * 1.3, y: 0, kd: i ? 1 : -1 })); mood = "smirk"; look = 0; }
  else if (k.mode === "ready") { pose = idlePose(P, t, 1); pose.sy = 0.9; pose.lean = fd * 0.25 * ease((t - 39.6) / 1.4); pose.arms = { L: arm([-0.3, 0.3], [-0.5, 0.5]), R: arm([0.3, 0.3], [0.5, 0.5]) }; mood = "strain"; sweat = 1; look = 0; }
  else if (k.mode === "waitRope") { pose = idlePose(P, t, 1); pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([0.2, -0.2], [0.1, -0.8]) }; mood = "worry"; look = 0; sweat = 1; pose.tilt = -0.06; }
  else if (k.mode === "ropeUp") { pose = idlePose(P, t, 1); const a = Math.sin(t * 12); pose.arms = { L: arm([-0.1 + 0.04 * a, -0.3], [-0.03, -0.9 - 0.08 * a]), R: arm([0.26, -0.15 + 0.1 * a], [0.4, -0.55 + 0.12 * a]) }; pose.feet = rest.map((f, i) => ({ x: f.x * 0.5, y: 0.14 + 0.1 * Math.sin(t * 12 + i * 3), kd: i ? 1 : -1 })); pose.sy = 1.03; mood = "shout"; look = 0; out.grip = { hand: "L", target: [0, k.h, 0] }; }
  else if (k.mode === "zip") {
    pose = idlePose(P, t, 1); const sw = Math.sin(t * 3.2); pose.arms = ARMS_UP(); pose.feet = rest.map((f, i) => ({ x: f.x * 0.7 + 0.18 * Math.sin(t * 4 + i * 2.5), y: 0.12 + 0.12 * Math.sin(t * 4 + i * 2.5), kd: i ? 1 : -1 })); pose.sy = 1.05; pose.sx = 0.97; pose.tilt = 0.06 * sw; pose.lean = 0.05 * sw; mood = "happy"; look = 0; out.grip = { hand: "R", target: "bar", off: 0.45 };
  } else pose = idlePose(P, t, 1);
  pose.fd = pose.fd ?? fd; return { pose, mood, sweat, look, faceShift: fd * 0.05 * sideK, blink: blink(t, 0.3), ...out };
}

export function actAmara(P, t, k, view, G) {
  const { fd, sideK } = view; const rest = U(P); let pose, mood = "smirk", sweat = 0, look = 0; const out = { props: {} };
  const gaitMode = ["walk", "run", "stairs", "toHandle", "offRope"].includes(k.mode);
  if (gaitMode) { const g = k.mode === "walk" || k.mode === "toHandle" ? GAITS.walk : GAITS.run; pose = gaitPose(P, { ...g, S0: g.S0 * 1.25, v0: g.v0 * 1.35 }, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1.0); mood = "smirk"; if (k.mode === "stairs") pose.lean += fd * 0.1; if (k.mode === "toHandle") { const a = ease((k.u - 0.55) / 0.45); pose.arms = { ...pose.arms, R: arm([lerp(0.3, 0.14, a), lerp(0.3, -0.3, a)], [lerp(0.2, 0.02, a), lerp(0.5, -0.92, a)]) }; } }
  else if (k.mode === "roofIdle") { pose = idlePose(P, t, 1); const unf = clamp((t - 10.2) / 0.6); pose.arms = { L: arm([-0.3, 0.12], [-0.42 + 0.0, 0.1 - 0.15 * unf]), R: arm([0.3, 0.12], [0.42, 0.1 - 0.15 * unf]) }; out.props.paper = { on: t > 10.0 && t < 13.5, unfold: unf }; mood = "smirk"; look = 0.6; }
  else if (k.mode === "lever") { pose = idlePose(P, t, 1); const pull = ease((t - 14.2) / 0.15); pose.lean = fd * 0.05; pose.arms = { L: arm([-0.15, 0.42], [-0.08, 0.84]), R: arm([0.5, 0.0], [0.9, lerp(-0.12, 0.2, pull)]) }; mood = t > 14.3 ? "happy" : "smirk"; look = 0.4; out.grip = { hand: "R", target: "lever" }; }
  else if (k.mode === "belay") { pose = idlePose(P, t, 1); pose.arms = { L: arm([-0.3, 0.22], [-0.1, 0.5]), R: arm([0.3, 0.22], [0.1, 0.5]) }; pose.tilt = 0.03 * Math.sin(t * 1.5); mood = "smirk"; look = -0.5; }
  else if (k.mode === "ropeReachA") { pose = gaitPose(P, GAITS.walk, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1); const a = ease(k.u); pose.arms = { L: pose.arms.L, R: arm([lerp(0.3, 0.16, a), lerp(0.3, -0.3, a)], [lerp(0.2, 0.04, a), lerp(0.5, -0.92, a)]) }; mood = "smirk"; }
  else if (k.mode === "ropeSwing") { const u = k.u; pose = idlePose(P, t, 1); pose.arms = ARMS_UP(); pose.roll = 0.5 * Math.sin(u * Math.PI * 1.5) * (1 - 0.6 * u); pose.feet = rest.map((f, i) => ({ x: f.x * 0.4 + fd * 0.3, y: 0.3, kd: i ? 1 : -1 })); pose.sy = 1.04; mood = "laugh"; look = 0; out.grip = { hand: "R", target: [0, k.h, 0] }; }
  else if (k.mode === "landA") { pose = idlePose(P, t, 1); pose.sy = 1 - 0.16 * Math.exp(-k.tt / 0.12) * Math.cos(24 * k.tt); pose.sx = 1 / Math.sqrt(pose.sy); mood = "smirk"; pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([0.2, -0.2], [0.1, -0.8]) }; }
  else if (k.mode === "ropeUp") { pose = idlePose(P, t, 1); const a = Math.sin(t * 12 + 1); pose.arms = { R: arm([0.1 + 0.04 * a, -0.3], [0.02, -0.9 - 0.08 * a]), L: arm([-0.26, -0.15 + 0.1 * a], [-0.4, -0.55 + 0.12 * a]) }; pose.feet = rest.map((f, i) => ({ x: f.x * 0.5, y: 0.16 + 0.1 * Math.sin(t * 12 + i * 3 + 1), kd: i ? 1 : -1 })); mood = "shout"; out.grip = { hand: "R", target: [0, k.h, 0] }; }
  else if (k.mode === "zip") { pose = idlePose(P, t, 1); const sw = Math.sin(t * 3.0 + 1); pose.arms = ARMS_UP(); pose.feet = rest.map((f, i) => ({ x: f.x * 0.7 + 0.2 * Math.sin(t * 3.6 + i * 2.5), y: 0.14 + 0.14 * Math.sin(t * 3.6 + i * 2.5), kd: i ? 1 : -1 })); pose.sy = 1.04; pose.tilt = 0.05 * sw; mood = "laugh"; out.grip = { hand: "R", target: "bar", off: -0.45 }; }
  else pose = idlePose(P, t, 1);
  pose.fd = pose.fd ?? fd; return { pose, mood, sweat, look, faceShift: fd * 0.03 * sideK, blink: blink(t, 0.9), ...out };
}

export function actRashid(P, t, k, view, G) {
  const { fd, sideK } = view; const rest = U(P); const hip = P.arms; let pose, mood = "smile", sweat = 0, look = 0; const props = {}; const out = { props };
  const f0 = (n) => (t >= FIRE[n]);
  if (k.mode === "awake") { pose = idlePose(P, t, 1, { arms: hip }); const st = Math.sin(Math.PI * clamp((t - 25.6) / 1.5)); pose.lean = -fd * 0.08 * st; pose.arms = { L: arm([lerp(-0.3, -0.58, st), lerp(0.36, -0.05, st)], [lerp(0.0, -0.72, st), lerp(0.62, -0.5, st)]), R: arm([lerp(0.3, 0.58, st), lerp(0.36, -0.05, st)], [lerp(0.06, 0.72, st), lerp(0.64, -0.5, st)]) }; mood = "deadpan"; props.mug = { on: false }; look = 0.2; }
  else if (k.mode === "sip") { pose = idlePose(P, t, 1, { arms: hip }); const a = ease((t - 27.9) / 0.4), b = ease((t - 28.7) / 0.3); const up = a * (1 - b); pose.arms = { L: arm([-0.3, 0.36], [-0.04, 0.62]), R: arm([lerp(0.3, 0.3, up), lerp(0.36, -0.02, up)], [lerp(0.06, 0.1, up), lerp(0.64, -0.3, up)]) }; pose.tilt = -0.08 * up; mood = up > 0.6 ? "smile" : "deadpan"; props.mug = { on: true, hand: "R", steam: true }; look = 0; }
  else if (k.mode === "suspect") { pose = idlePose(P, t, 1, { arms: hip }); const h = ease((t - 29.1) / 0.5); pose.tilt = 0.1 * h; pose.lean = fd * 0.06 * h; pose.arms = { L: arm([-0.3, 0.36], [-0.04, 0.62]), R: arm([0.3, 0.36], [0.1, 0.64]) }; mood = "angry"; look = 0.9 * Math.sin(t * 2.0) - 0.2; props.mug = { on: true, hand: "R", steam: true }; sweat = 0; }
  else if (k.mode === "startle") { const tt = t - 30.8, air = clamp(tt / 0.4), h = 0.45 * 4 * air * (1 - air); pose = idlePose(P, t, 1, { arms: hip }); pose.bob = -h; pose.feet = rest.map((f, i) => ({ x: f.x, y: h * 0.95, kd: i ? 1 : -1 })); pose.sy = 1 + 0.08 * Math.sin(air * Math.PI); pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.55, -0.1], [-0.45, -0.5]), R: arm([0.55, -0.1], [0.45, -0.5]) }; mood = "shock"; sweat = 1.4; props.mug = { on: true, hand: "R", steam: false }; }
  else if (k.mode === "creep") { pose = gaitPose(P, { ...GAITS.waddle, S0: 0.3, v0: 4 }, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1.2); pose.arms = { ...pose.arms, L: arm([-0.3, 0.1], [-0.6, -0.12]) }; mood = "worry"; sweat = 1; look = Math.sin(t * 2.6) * 0.8; props.flash = { on: true, hand: "L", aim: "sweep" }; pose.sy *= 0.96; }
  else if (k.mode === "alarmShock") { pose = idlePose(P, t, 1, { arms: hip }); const tt = t - 34.5; pose.sy = 1 + 0.05 * Math.sin(tt * 30) * Math.exp(-tt / 0.3); pose.arms = { L: arm([-0.55, -0.1], [-0.45, -0.5]), R: arm([0.55, -0.1], [0.45, -0.5]) }; mood = "shock"; sweat = 1.8; props.flash = { on: tt < 0.4, hand: "L", aim: "sweep" }; }
  else if (k.mode === "draw") { const u = ease((t - 35.9) / 0.9); pose = idlePose(P, t, 1, { arms: hip }); pose.lean = -fd * 0.05; pose.arms = { L: arm([-0.3, 0.36], [-0.04, 0.62]), R: arm([lerp(0.3, 0.4, u), lerp(0.36, 0.05, u)], [lerp(0.06, 0.72, u), lerp(0.64, -0.12, u)]) }; mood = "angry"; props.gun = { on: u > 0.3, hand: "R", aim: true }; }
  else if (k.mode === "shoot") { let rec = 0; for (let i = 0; i < FIRE.length; i++) { const d = t - FIRE[i]; if (d > 0 && d < 0.22) rec = Math.max(rec, Math.exp(-d / 0.07)); } pose = idlePose(P, t, 1, { arms: hip }); pose.lean = -fd * 0.05 - fd * 0.07 * rec; pose.sy = 1 - 0.04 * rec; pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.5, 0.1], [-0.3, 0.05]), R: arm([0.42, 0.05 - 0.06 * rec], [0.72 - 0.12 * rec, -0.12 + 0.1 * rec]) }; mood = "shout"; sweat = 1; props.gun = { on: true, hand: "R", aim: true, recoil: rec }; look = 0; }
  else if (k.mode === "empty") { pose = idlePose(P, t, 1, { arms: hip }); const sh = Math.sin(t * 30); pose.arms = { L: arm([-0.5, 0.1], [-0.3, 0.1]), R: arm([0.42, 0.05], [0.66 + 0.03 * sh, -0.05]) }; mood = "worry"; sweat = 1.6; props.gun = { on: true, hand: "R", aim: true, recoil: 0 }; pose.tilt = 0.04 * sh; }
  else if (k.mode === "stare") { pose = idlePose(P, t, 1, { arms: hip }); const up = ease((t - 43.0) / 0.5); pose.tilt = -0.1 * up; pose.arms = { L: arm([-0.3, 0.36], [-0.04, 0.62]), R: arm([0.34, 0.3], [0.2, 0.62]) }; mood = t < 43.2 ? "worry" : "shock"; sweat = 1.2; look = fd * 0.0; props.gun = { on: true, hand: "R", aim: false }; }
  else if (k.mode === "slump") { pose = idlePose(P, t, 1, { arms: hip }); const a = ease((t - 46.5) / 0.6); pose.lean = fd * 0.2 * a; pose.sy = 1 - 0.05 * a; pose.arms = { L: arm([-0.3, 0.36], [-0.04, 0.62]), R: arm([0.3, 0.36], [0.06, 0.66]) }; mood = "deadpan"; sweat = 1; props.gun = { on: t < 46.9, hand: "R", aim: false, drop: t > 46.8 }; }
  else if (k.mode === "charge") { pose = gaitPose(P, GAITS.waddle, k.gu ?? 0, k.vW ?? 0, fd, sideK, 1.5); mood = "shout"; sweat = 1.4; look = fd * sideK * 0.4; pose.shear = 0.06 * Math.sin(TAU * (k.gu ?? 0) - 0.9); }
  else if (k.mode === "arrive") { pose = idlePose(P, t, 1, { arms: hip }); const pant = Math.sin(t * 18) * 0.025 * Math.exp(-(t - 54.0) / 1.2); pose.lean = fd * 0.28 * (1 - ease((t - 54.8) / 0.8)); pose.sy = 1 + pant; pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.3, 0.38], [-0.12, 0.7]), R: arm([0.3, 0.38], [0.14, 0.72]) }; mood = t < 54.5 ? "worry" : "shock"; sweat = 1.4; look = 0; }
  else if (k.mode === "pickNote") { const u = k.u; pose = idlePose(P, t, 1, { arms: hip }); const rch = ease(u / 0.5), up = ease((u - 0.5) / 0.5); pose.lean = fd * 0.12 * rch * (1 - up); pose.arms = { L: arm([-0.3, 0.38], [-0.12, 0.7]), R: arm([lerp(0.3, 0.45, rch) - 0.1 * up, lerp(0.38, -0.05, rch) + 0.25 * up], [lerp(0.14, 0.7, rch) - 0.4 * up, lerp(0.72, -0.1, rch) - 0.15 * up]) }; mood = "worry"; sweat = 1; props.card = { on: true, hand: "R", state: u < 0.45 ? "pedestal" : "hand" }; }
  else { pose = idlePose(P, t, 1, { arms: hip }); const sl = ease((t - 58.1) / 0.5); pose.arms = { L: arm([-0.3, 0.38], [-0.12, 0.7]), R: arm([0.3, 0.12], [0.1, -0.28]) }; pose.tilt = -0.05 * ease((t - 59.1) / 0.4); mood = t < 58.8 ? "deadpan" : "worry"; sweat = 0.6; props.card = { on: true, hand: "R", state: "read" }; look = t > 59.3 ? -0.8 : 0; }
  pose.fd = pose.fd ?? fd; return { pose, mood, sweat, look, faceShift: fd * 0.04 * sideK, blink: blink(t, 1.1) && mood !== "shock", ...out };
}
