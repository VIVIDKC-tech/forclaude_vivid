// Per-actor acting: converts kinematic state + camera into a pose for the 2D rig.
import { gaitPose, idlePose, restFeet, GAITS, clamp, sm, lerp } from "./rig/motion.js";
import { T, samK, rashidK } from "./anim.js";
const TAU = Math.PI * 2, ease = sm;
const sp = (tt, tau, w) => Math.exp(-tt / tau) * Math.cos(w * tt);
const arm = (e, h, front = true, hr = 1.5) => ({ e, h, front, hr });
const blinkAt = (t, off) => ((t + off) % 2.6) < 0.1;
const up = (P) => restFeet(P);
function feetHop(P, hop, spread = 0, tuck = 0) { const r = up(P); return r.map((f, i) => ({ x: f.x + (i ? 1 : -1) * spread, y: hop * 0 + tuck * (i ? 0.85 : 1), kd: i ? 1 : -1 })); }

// u: gait phase, v: ground speed in W/s, view: { fd, sideK }
export function actSam(P, t, k, view) {
  const { fd, sideK } = view, base = { fd, sideK };
  let pose, mood = "worry", sweat = 1, look = fd * sideK * 0.5;
  const rest = up(P);
  if (k.mode === "idle") {
    pose = idlePose(P, t, 1);
    if (t < 1.15) { const a = ease(t / 0.4); pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([0.34 * a + 0.12 * (1 - a), 0.14 + 0.28 * (1 - a)], [0.12 + 0.0 * a, -0.2 * a + 0.8 * (1 - a)]) }; mood = "worry"; look = 0.9; pose.hox = 0.0; pose.tilt = 0.05; }
    else if (t < 1.75) { const a = ease((t - 1.15) / 0.5); pose.arms = { L: arm([-0.12, 0.42], [-0.1, 0.8]), R: arm([0.34 - 0.2 * a, 0.14 + 0.28 * a], [0.12, -0.2 + 1.0 * a]) }; mood = "worry"; }
    else if (t < 2.05) { // shock hop then crouch-to-run
      const hopU = clamp((t - 1.8) / 0.22); const h = 0.5 * 4 * hopU * (1 - hopU), pre = t < 1.8 ? ease((t - 1.62) / 0.18) : 0;
      pose.bob = -h; pose.sy = 1 - 0.14 * pre + 0.1 * Math.sin(hopU * Math.PI); pose.sx = 1 / Math.sqrt(pose.sy); pose.feet = rest.map((f) => ({ x: f.x, y: h * 0.95 + 0.0 })); pose.lean = fd * 0.18 * ease((t - 1.95) / 0.1);
      pose.arms = { L: arm([-0.34, -0.1], [-0.42, -0.5]), R: arm([0.34, -0.1], [0.42, -0.5]) }; mood = "shock"; sweat = 1.4; look = 0;
    }
  } else if (k.mode === "run" || k.mode === "land2") {
    pose = gaitPose(P, GAITS.run, k.u, k.vW, fd, sideK, 1.0); mood = (Math.floor(t * 3) % 2) ? "strain" : "worry";
    if (k.mode === "run" && t > T.jump - 0.16 && t < T.jump) { const a = ease((t - (T.jump - 0.16)) / 0.16); pose.sy *= 1 - 0.18 * a; pose.sx = 1 / Math.sqrt(pose.sy); pose.lean += fd * 0.2 * a; }
    if (k.mode === "land2") { const tt = t - T.land; pose.sy = 1 - 0.3 * Math.exp(-tt / 0.07) * Math.cos(30 * tt) * (tt < 0.2 ? 1 : 0); pose.sx = 1 / Math.sqrt(pose.sy); }
    if (t > T.hit + 1.35 && t < T.hit + 1.9) { /* stumble start handled in land */ }
  } else if (k.mode === "hitstop") {
    pose = idlePose(P, t, 1); pose.sy = 0.74; pose.sx = 1.3; pose.lean = -fd * 0.22; pose.feet = rest.map((f, i) => ({ x: f.x * 1.9, y: 0, kd: i ? 1 : -1 })); pose.arms = { L: arm([-0.34, 0.25], [-0.55, 0.12]), R: arm([0.34, 0.25], [0.55, 0.12]) }; mood = "shock"; sweat = 1.6; look = 0;
  } else if (k.mode === "flight") {
    const u = k.u; pose = idlePose(P, t, 1); pose.roll = -fd * 1.15 * Math.sin(Math.PI * u) * (1 - 0.15 * u); pose.sy = u < 0.25 ? lerp(1.18, 1.0, u / 0.25) : lerp(1.0, 0.96, (u - 0.25) / 0.75); pose.sx = 1 / Math.sqrt(pose.sy);
    const fl = Math.sin(u * 22); pose.arms = { L: arm([-0.4 + 0.12 * fl, -0.2], [-0.5 + 0.2 * fl, -0.62 + 0.1 * fl]), R: arm([0.4 - 0.12 * fl, -0.2], [0.5 - 0.2 * fl, -0.62 - 0.1 * fl]) };
    pose.feet = rest.map((f, i) => ({ x: f.x * 1.5, y: 0.3 + 0.12 * Math.sin(u * 17 + i * 3), rot: 0 })); mood = "shock"; sweat = 1.6; look = 0;
  } else if (k.mode === "land") {
    const tt = k.tt; pose = idlePose(P, t, 1); pose.sy = 1 - 0.3 * Math.exp(-tt / 0.13) * Math.cos(24 * tt); pose.sx = 1 / Math.sqrt(pose.sy); const st = ease((tt - 0.2) / 0.2);
    pose.lean = fd * (0.28 * st) * (1 + 0.4 * Math.sin(tt * 14)); pose.feet = rest.map((f, i) => ({ x: f.x * (1.3 + 0.2 * Math.sin(tt * 12 + i)), y: 0, kd: i ? 1 : -1 })); pose.arms = { L: arm([-0.3, 0.35], [-0.38, 0.62]), R: arm([0.3, 0.35], [0.38, 0.62]) }; mood = "worry"; sweat = 1.4; look = 0;
  } else if (k.mode === "jump") {
    const u = k.u; pose = idlePose(P, t, 1); const rise = u < 0.5; pose.sy = u < 0.15 ? lerp(1.16, 1.04, u / 0.15) : lerp(1.04, 0.97, ease((u - 0.15) / 0.85)); pose.sx = 1 / Math.sqrt(pose.sy); pose.lean = fd * 0.14 * (rise ? 1 : 0.4); const fx = fd * (0.2 + 0.2 * sideK);
    pose.feet = [{ x: -rest[1].x * 0.9 + fx * 0.5, y: 0.5 + 0.1 * Math.sin(u * 8), rot: fd * 0.2, kd: fd }, { x: rest[1].x * 0.9 + fx, y: 0.34, rot: -fd * 0.3, kd: fd }]; pose.fd = fd;
    pose.arms = { L: arm([-0.2 + fd * 0.2 * sideK, -0.15], [-0.1 + fd * 0.55 * sideK, -0.55]), R: arm([0.3 + fd * 0.2 * sideK, -0.2], [0.35 + fd * 0.55 * sideK, -0.62]) }; mood = "strain"; sweat = 1.5; look = fd * sideK * 0.8;
  } else if (k.mode === "leap") { // running leap over the platform gap: forward lean, lead leg reaching, trail leg tucked, arms counter-swing
    const u = k.u, fx = fd * (0.45 + 0.55 * sideK); pose = idlePose(P, t, 1); pose.lean = fd * (0.34 - 0.1 * u); pose.sy = u < 0.3 ? lerp(1.0, 1.08, u / 0.3) : lerp(1.08, 1.0, (u - 0.3) / 0.7); pose.sx = 1 / Math.sqrt(pose.sy);
    pose.feet = [{ x: -rest[1].x * 0.5 - fx * 0.55, y: 0.34, rot: -fd * 0.5, kd: -fd }, { x: rest[1].x * 0.4 + fx * 0.75, y: 0.2 + 0.16 * (1 - u), rot: fd * 0.3, kd: fd }]; if (fd < 0) pose.feet.reverse(); pose.fd = fd;
    pose.arms = { L: arm([-0.3, 0.12], [-0.3 - fx * 0.35, 0.36]), R: arm([0.36, -0.04], [0.36 + fx * 0.5, -0.34]) }; mood = "shout"; sweat = 1.3; look = fd * sideK * 0.8;
  } else if (k.mode === "stumble") { // lands, stumbles two steps forward, grabs the pole
    const u = k.u, tt = u * (T.stumbleEnd - T.leapEnd); pose = idlePose(P, t, 1); pose.sy = 1 - 0.24 * Math.exp(-tt / 0.09) * Math.cos(26 * tt); pose.sx = 1 / Math.sqrt(pose.sy); pose.lean = fd * 0.3 * (1 - ease((u - 0.1) / 0.8)) + 0.04 * Math.sin(tt * 18) * (1 - u);
    const st = Math.sin(u * Math.PI * 2.4), fx = fd * 0.3; pose.feet = [{ x: -rest[1].x - fx * st * 0.4, y: Math.max(0, 0.16 * st), kd: -1 }, { x: rest[1].x + fx * st * 0.4, y: Math.max(0, -0.16 * st), kd: 1 }];
    const g = ease((u - 0.55) / 0.35); pose.arms = { L: arm([-0.34 + 0.14 * g, 0.1 - 0.4 * g], [-0.5 + 0.38 * g, -0.1 - 0.6 * g]), R: arm([0.34, 0.15 + 0.12 * Math.sin(tt * 14)], [0.5, 0.0 + 0.2 * Math.sin(tt * 14 + 1)]) }; mood = "shock"; sweat = 1.5; look = 0;
  } else if (k.mode === "inside") { // inside the carriage: pants, straightens, then waves at Rashid through the door glass
    const tt = k.tt; pose = idlePose(P, t, 1); const rec = ease((tt - 0.75) / 0.6), wv = ease((tt - 1.45) / 0.4);
    pose.lean = fd * 0.26 * (1 - rec); pose.sy = 1 + 0.028 * Math.sin(t * 17) * (1 - rec) + 0.012 * Math.sin(t * 2.2); pose.sx = 1 / Math.sqrt(pose.sy);
    const grip = arm([-0.22, -0.28], [-0.1, -0.72]); const knee = arm([-0.28, 0.38], [-0.16, 0.7]); pose.arms = { L: tt < 0.75 ? knee : { e: [lerp(-0.28, -0.22, rec), lerp(0.38, -0.28, rec)], h: [lerp(-0.16, -0.1, rec), lerp(0.7, -0.72, rec)], front: true, hr: 1.5 }, R: tt < 0.75 ? arm([0.28, 0.38], [0.16, 0.7]) : arm([lerp(0.28, 0.42, wv), lerp(0.38, -0.08, wv)], [lerp(0.16, 0.46 + 0.15 * Math.sin(TAU * 2.4 * t), wv), lerp(0.7, -0.62, wv)]) };
    mood = tt < 0.75 ? "strain" : tt < 1.45 ? "worry" : "happy"; sweat = tt < 1.45 ? 1.2 : 0; look = fd * 0.4; pose.tilt = 0.05 * wv * Math.sin(t * 4);
  } else pose = idlePose(P, t, 1);
  pose.fd = pose.fd ?? fd;
  return { pose, mood, sweat: mood === "shock" || mood === "worry" || mood === "strain" || mood === "shout" ? sweat : 0, look, faceShift: fd * 0.05 * sideK, blink: blinkAt(t, 0.3) && k.mode !== "flight" };
}

export function actRashid(P, t, k, view) {
  const { fd, sideK } = view; const rest = up(P); let pose, mood = "smile", sweat = 0, look = 0, extra = {}, hold = null;
  const hip = P.arms; // default hands-at-belly
  if (k.mode === "watch") {
    pose = idlePose(P, t, 1, { arms: hip }); const w = t > 6.1 ? ease((t - 6.1) / 0.4) : 0; mood = t < 5.0 ? "smile" : t < 6.3 ? "worry" : "shock"; sweat = t > 5.0 ? 1 : 0; pose.lean = -fd * 0.05 * w; if (t > 6.3) { pose.sy = 1 - 0.08 * ease((t - 6.3) / 0.5); pose.sx = 1 / Math.sqrt(pose.sy); }
    if (t > 6.55) pose.arms = { L: arm([-0.5, 0.1], [-0.42, -0.5]), R: arm([0.5, 0.1], [0.42, -0.5]) };
  } else if (k.mode === "hit0" || k.mode === "jumpback") {
    const tt = t - (T.hit + 0.12); pose = idlePose(P, t, 1); const pre = clamp(tt / 0.12), air = clamp((tt - 0.12) / 0.45), landT = tt - 0.57;
    if (tt < 0.12) { pose.sy = 1 - 0.2 * ease(pre); } else if (air < 1) { const h = 0.7 * 4 * air * (1 - air); pose.bob = -h; pose.sy = 1.13 * Math.sin(air * Math.PI) * 0.4 + 0.97; pose.feet = rest.map((f, i) => ({ x: f.x, y: h * 0.95, kd: i ? 1 : -1 })); pose.lean = -fd * 0.2 * Math.sin(air * Math.PI); } else { pose.sy = 1 - 0.26 * Math.exp(-landT / 0.1) * Math.cos(26 * landT); }
    pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.55, -0.12], [-0.43, -0.52]), R: arm([0.55, -0.12], [0.43, -0.52]) }; mood = "shock"; sweat = 1.8; look = 0;
  } else if (k.mode === "dazed") {
    pose = idlePose(P, t, 1, { arms: hip }); const wob = Math.sin(t * 5) * 0.03 * Math.exp(-(t - 7.7) / 1.2); pose.lean = wob; pose.tilt = wob * 1.5; mood = t < 8.4 ? "worry" : "angry"; sweat = 1.2; look = Math.sin(t * 3) * 0.6;
    if (t > 8.2) { const a = ease((t - 8.2) / 0.3); pose.arms = { L: hip.L, R: arm([0.5, -0.05 + 0.1 * Math.sin(t * 20)], [0.5, -0.5 + 0.12 * Math.sin(t * 20)]) }; pose.sy = 1 + 0.02 * a; }
  } else if (k.mode === "grab") {
    pose = idlePose(P, t, 1, { arms: hip }); mood = "angry"; sweat = 1;
    if (t < 9.35) { const a = ease((t - 8.95) / 0.3); pose.lean = fd * 0.12 * a; pose.arms = { L: hip.L, R: arm([lerp(0.3, 0.55, a), lerp(0.36, 0.35, a)], [lerp(0.0, 0.66, a), lerp(0.62, 0.62, a)]) }; }
    else { const a = ease((t - 9.37) / 0.3), b = ease((t - 9.62) / 0.25); pose.sy = 1 - 0.12 * Math.sin(Math.PI * clamp((t - 9.37) / 0.3)); pose.sx = 1 / Math.sqrt(pose.sy); pose.arms = { L: arm([-0.5, 0.1], [-0.35, -0.1]), R: arm([lerp(0.55, 0.5, a), lerp(0.35, -0.1, a)], [lerp(0.66, 0.34, a), lerp(0.62, -0.74, a)]) }; pose.lean = -fd * 0.1 * a; mood = b > 0.5 ? "shout" : "angry"; }
    hold = "broom";
  } else if (k.mode === "charge") {
    pose = gaitPose(P, GAITS.waddle, k.u, k.vW, fd, sideK, 1.5); const sw = Math.sin(TAU * k.u);
    pose.arms = { ...pose.arms, R: arm([0.5 + 0.03 * sw, -0.12], [0.36 + 0.04 * sw, -0.72 + 0.07 * Math.sin(TAU * k.u * 2)]) }; mood = "shout"; sweat = 1.4; look = fd * sideK * 0.4; pose.shear = 0.06 * Math.sin(TAU * k.u - 0.9); hold = "broom";
  } else { // arrive: panting, drops the broom, shows the one orange
    pose = idlePose(P, t, 1, { arms: hip }); const tt = t - 18.0; const pant = Math.sin(t * 20) * 0.025 * Math.exp(-Math.max(0, t - 19.0) / 1.2);
    mood = t < 18.7 ? "worry" : "deadpan"; sweat = 1.5; const slump = ease((t - 18.0) / 0.5);
    pose.lean = fd * 0.32 * (1 - ease((t - 18.9) / 0.7)); pose.sy = 1 + pant + 0.04 * (1 - slump) * Math.sin(tt * 30); pose.sx = 1 / Math.sqrt(pose.sy); pose.tilt = -0.1 * ease((t - 19.2) / 0.8);
    pose.arms = { L: arm([-0.3, 0.38], [-0.12, 0.7]), R: t < 18.75 ? arm([0.3, 0.38], [0.14, 0.72]) : arm([lerp(0.3, 0.34, ease((t - 18.75) / 0.5)), lerp(0.38, 0.28, ease((t - 18.75) / 0.5))], [lerp(0.14, 0.2, ease((t - 18.75) / 0.5)), lerp(0.72, 0.22, ease((t - 18.75) / 0.5))]) };
    hold = t < 18.4 ? "broom" : t > 18.7 ? "orange" : "drop"; look = 0.2;
  }
  pose.fd = pose.fd ?? fd;
  return { pose, mood, sweat, look, faceShift: fd * 0.04 * sideK, blink: blinkAt(t, 1.1) && mood !== "shock", hold };
}

export function actAmara(P, t, view) {
  const { fd, sideK } = view; const rest = up(P); const pose = idlePose(P, t, 1); let mood = "smile", look = 0;
  const wave = Math.sin(TAU * 2.4 * t);
  if (t < 13.3) { mood = "smile"; }
  else if (t < 15.3) { mood = "worry"; pose.arms = { L: arm([-0.15, 0.42], [-0.08, 0.84]), R: arm([0.42, -0.08], [0.45 + 0.13 * wave, -0.62], true, 1.45) }; pose.lean = 0.02 * wave; }
  else if (t < 15.9) { const tt = t - 15.3; const h = 0.35 * 4 * clamp(tt / 0.35) * (1 - clamp(tt / 0.35)); pose.bob = -h; pose.feet = rest.map((f) => ({ x: f.x, y: h })); mood = "shock"; pose.arms = { L: arm([-0.4, -0.05], [-0.45, -0.5]), R: arm([0.4, -0.05], [0.45, -0.5]) }; }
  else if (t < 16.9) { mood = "smile"; const a = ease((t - 15.9) / 0.3); pose.arms = { L: arm([-0.15 - 0.2 * a, 0.42 - 0.12 * a], [-0.08 - 0.42 * a, 0.84 - 0.64 * a]), R: arm([0.15 + 0.2 * a, 0.42 - 0.12 * a], [0.08 + 0.42 * a, 0.84 - 0.64 * a]) }; pose.tilt = 0.06 * a; }
  else { mood = "smile"; pose.arms = { L: arm([-0.15, 0.42], [-0.08, 0.84]), R: arm([0.42, -0.08], [0.45 + 0.11 * Math.sin(TAU * 1.4 * t), -0.62], true, 1.45) }; }
  pose.fd = fd; return { pose, mood, sweat: mood === "worry" ? 0.5 : 0, look, faceShift: 0.02, blink: blinkAt(t, 0.7), hold: null };
}
