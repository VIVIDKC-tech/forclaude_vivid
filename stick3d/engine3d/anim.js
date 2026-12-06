// Choreography: actors, stall destruction, train, lighting blend. All driven by video time t (s) so it syncs to the VO.
import { THREE } from "./lib.js";
import { gaitPose, idlePose, restFeet, GAITS, clamp, sm, lerp } from "./rig/motion.js";
import { SX, SZ, ZC, DOOR_X } from "./world.js";
export const FPS = 30, T_END = 20.5, NF = Math.round(T_END * FPS);
const TAU = Math.PI * 2;
export const T = { run1: 2.05, hit: 6.85, run2: 8.5, jump: 11.7, land: 12.6, leap: 15.05, leapEnd: 15.5, stumbleEnd: 15.95, charge: 9.6, doorsClose: 15.65, trainGo: 16.45 };
export const CAR0X = 6.4, CARZ = -42.3;
export const groundY = (x, z) => (z > -26.7 ? 0 : z > -30 ? (-26.7 - z) / 3.3 : 1.0);
const ease = sm, eo = (u) => 1 - (1 - clamp(u)) ** 2, ei = (u) => clamp(u) ** 2;
const damp = (t, tau, w, z = 0.18) => Math.exp(-t / tau) * Math.cos(w * t);
function interp(pts, t) { // pts: [t,x,z] linear with smoothstep per segment
  if (t <= pts[0][0]) return [pts[0][1], pts[0][2]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (t <= b[0]) { const u = (t - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } } const l = pts[pts.length - 1]; return [l[1], l[2]];
}
function polyAt(path, s) { // polyline arc-length position
  let acc = 0; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= acc + L) { const u = (s - acc) / L; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } acc += L; } return path[path.length - 1];
}
// ------------------------------------------------------------------ Sam
const XS = -1.0;
const s1 = (t) => { const a = 9, vm = 5.0, ta = vm / a, tt = t - T.run1; return tt <= 0 ? 0 : tt < ta ? 0.5 * a * tt * tt : 0.5 * vm * ta + vm * (tt - ta); };
const ZHIT = SZ + 0.6;
const Zstart = ZHIT + s1(T.hit);
const VM2 = 5.2;
const s2 = (t) => { const a = 9, vm = VM2, ta = vm / a, tt = t - T.run2; return tt <= 0 ? 0 : tt < ta ? 0.5 * a * tt * tt : 0.5 * vm * ta + vm * (tt - ta); };
const ZLAND1 = ZHIT - 3.6;
const ZJ = ZLAND1 - s2(T.jump), ZL = ZJ - VM2 * (T.land - T.jump);
const post = [[T.land + 0.05, 0.7, ZL - 0.1], [13.45, DOOR_X, -30.0], [T.leap, CAR0X, -39.8]];
export const SAM_IN_DX = -0.45; // Sam's x inside the car, relative to the car centre
export const trainX = (t) => { const tt = t - T.trainGo; if (tt <= 0) return 0; const a = 3.6, vm = 13; const ta = vm / a; return tt < ta ? 0.5 * a * tt * tt : 0.5 * vm * ta + vm * (tt - ta); };
export function samK(t) {
  let x = XS, z = Zstart, y = 0, mode = "idle", m = {};
  if (t < T.run1) { mode = "idle"; z = Zstart; }
  else if (t < T.hit) { mode = "run"; z = Zstart - s1(t); x = XS + 0.1 * Math.sin(2.1 * t); }
  else if (t < T.hit + 0.1) { mode = "hitstop"; z = ZHIT; x = XS + 0.1 * Math.sin(2.1 * T.hit); }
  else if (t < T.hit + 1.35) { mode = "flight"; const u = (t - T.hit - 0.1) / 1.25; z = ZHIT - 3.6 * (1 - (1 - u) ** 1.6); x = XS + 0.1 + 0.25 * u; y = 1.1 * 4 * u * (1 - u); m.u = u; }
  else if (t < T.run2) { mode = "land"; z = ZLAND1; x = XS + 0.35; m.tt = t - (T.hit + 1.35); }
  else if (t < T.jump) { mode = "run"; z = ZLAND1 - s2(t); x = lerp(XS + 0.35, 0.3, ease((t - T.run2) / 3.0)); }
  else if (t < T.land) { mode = "jump"; const u = (t - T.jump) / (T.land - T.jump); z = ZJ - VM2 * (t - T.jump); x = lerp(0.3, 0.7, u); y = 1.9 * 4 * u * (1 - u); m.u = u; }
  else if (t < T.leap) { const p = interp(post, t); x = p[0]; z = p[1]; mode = t < T.land + 0.12 ? "land2" : "run"; m.tt = t - T.land; y = groundY(x, z); }
  else if (t < T.leapEnd) { mode = "leap"; const u = (t - T.leap) / (T.leapEnd - T.leap); x = CAR0X; z = lerp(-39.8, -41.85, u); y = 1.0 + 0.38 * 4 * u * (1 - u); m.u = u; }
  else if (t < T.stumbleEnd) { mode = "stumble"; const u = (t - T.leapEnd) / (T.stumbleEnd - T.leapEnd); z = lerp(-41.85, CARZ, eo(u)); x = lerp(CAR0X, CAR0X + SAM_IN_DX, eo(u)) + trainX(t); y = 1.0; m.u = u; }
  else { mode = "inside"; x = CAR0X + SAM_IN_DX + trainX(t); z = CARZ; y = 1.0; m.tt = t - T.stumbleEnd; }
  if (mode === "run" || mode === "idle" || mode === "land2") y = Math.max(y, groundY(x, z));
  return { x, z, y, mode, ...m };
}
// ------------------------------------------------------------------ Rashid
const RX0 = 1.1, RZ0 = -3.1;
const RPATH = [[RX0, RZ0], [1.6, -12], [2.8, -24], [DOOR_X, -30], [DOOR_X, -33.3], [3.5, -34.6]];
const RLEN = RPATH.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - RPATH[i - 1][0], p[1] - RPATH[i - 1][1]) : 0), 0);
const rs = (t) => { const a = 7, vm = 4.3, ta = vm / a, tt = t - T.charge - 0.35; if (tt <= 0) return 0; return Math.min(RLEN, tt < ta ? 0.5 * a * tt * tt : 0.5 * vm * ta + vm * (tt - ta)); };
export function rashidK(t) {
  if (t < T.charge + 0.35) { const jb = t - (T.hit + 0.12); return { x: RX0 + (t > T.hit + 0.12 ? -0.0 : 0), z: RZ0, y: 0, mode: t < T.hit ? "watch" : t < T.hit + 0.12 ? "hit0" : t < 7.7 ? "jumpback" : t < 8.8 ? "dazed" : "grab", tt: t - T.hit }; }
  const s = rs(t), p = polyAt(RPATH, s); const x = p[0], z = p[1]; const mode = s >= RLEN - 1e-3 ? "arrive" : "charge"; return { x, z, y: groundY(x, z), mode, tt: t - T.charge };
}
// ------------------------------------------------------------------ Amara (conductor)
export const AMARA = { x: 3.6, z: -39.5 };
// ------------------------------------------------------------------ time warp for debris (slow-mo accent)
export function warpRate(t) { return t < 8.6 ? lerp(1, 0.28, sm((t - 6.78) / 0.09)) : lerp(0.28, 1, sm((t - 8.6) / 1.1)); }
export function tauTable() { const out = new Float64Array(NF + 1); let tau = 0; const sub = 8; for (let f = 0; f <= NF; f++) { out[f] = tau; for (let k = 0; k < sub; k++) { const t = f / FPS + k / (FPS * sub); tau += warpRate(t) / (FPS * sub); } } return out; }
// ------------------------------------------------------------------ stall destruction
export function simStall(pieces, tau) {
  const rnd = (() => { let s = 99; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const I = new THREE.Vector3(XS + 0.05, 0.9, ZHIT), tauHit = tau[Math.round(T.hit * FPS)];
  const st = pieces.map((p) => { const q = p.m.quaternion.clone(); const pos = p.m.position.clone(); const rel = pos.clone().sub(I); const kd = p.kind;
    const spd = kd === "fruit" ? 3.2 + rnd() * 4.5 : kd === "crate" ? 2.6 + rnd() * 1.6 : kd === "sign" ? 3.6 : kd === "table" ? 1.3 : kd === "pole" ? 1.1 : 0.9;
    const dir = new THREE.Vector3(rel.x * 0.7 + (rnd() - 0.5) * 1.6, 0.55 + rnd() * 0.9 + (kd === "fruit" ? 0.4 : 0), -1.3 - rnd() * 0.8 + rel.z * 0.25).normalize();
    const e = kd === "fruit" ? 0.55 : 0.22; const av = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar((kd === "fruit" ? 4 + rnd() * 6 : 1.5 + rnd() * 2.5) * (kd === "pole" || kd === "roof" ? 0.7 : 1));
    if (kd === "pole") av.set(0.2, 0.1, 1.3 * (rel.x > 0 ? -1 : 1)); if (kd === "roof") av.set(1.3, 0.1, 0.25 * (rnd() - 0.5));
    return { pos, v: dir.multiplyScalar(spd), q, av, r: p.r, e, kd, rest: false, delay: kd === "roof" ? 0.35 : kd === "pole" ? 0.15 : 0 }; });
  const frames = []; const dt = 1 / 240; let cur = 0; const g = -9.8; const total = Math.ceil(tau[NF] / dt) + 1; let tNow = 0; let f = 0;
  const snap = () => frames.push(st.map((s) => [s.pos.x, s.pos.y, s.pos.z, s.q.x, s.q.y, s.q.z, s.q.w]));
  const stat = st.map((s) => [s.pos.x, s.pos.y, s.pos.z, s.q.x, s.q.y, s.q.z, s.q.w]);
  const dq = new THREE.Quaternion(), ax = new THREE.Vector3();
  for (f = 0; f <= NF; f++) {
    if (tau[f] < tauHit) { frames.push(stat); continue; }
    const target = tau[f] - tauHit; while (tNow < target) { tNow += dt; for (const s of st) { if (s.rest) continue; if (tNow < s.delay) continue; s.v.y += g * dt; s.pos.addScaledVector(s.v, dt);
      const w = s.av.length(); if (w > 1e-4) { ax.copy(s.av).normalize(); dq.setFromAxisAngle(ax, w * dt); s.q.premultiply(dq); }
      const floor = s.kd === "pole" ? 0.1 : s.kd === "roof" ? 0.12 : s.r * (s.kd === "table" ? 0.9 : 1);
      if (s.pos.y < floor) { s.pos.y = floor; if (Math.abs(s.v.y) > 0.5) s.v.y = -s.v.y * s.e; else s.v.y = 0; s.v.x *= 0.82; s.v.z *= 0.82; s.av.multiplyScalar(0.7); }
      if (s.pos.y <= floor + 0.002) { const damp2 = s.kd === "fruit" ? 0.35 : 2.2; s.v.x *= 1 - damp2 * dt; s.v.z *= 1 - damp2 * dt; s.av.multiplyScalar(1 - (s.kd === "fruit" ? 0.4 : 3) * dt); if (s.v.length() < 0.05 && s.av.length() < 0.2) s.rest = true; } } }
    snap();
  }
  return frames;
}
// ------------------------------------------------------------------ train / doors / lighting
export const doorOpen = (t) => 1 - sm((t - T.doorsClose) / 0.6);
export const nightK = (t) => sm((t - 9.0) / 6.5);
