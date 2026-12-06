// One continuous camera: every shot is a function of time; shots are chained with smooth blends (fly / whip / drone), never cut.
import { samK, rashidK, T, trainX, AMARA } from "./anim.js";
import { sm, lerp, clamp } from "./rig/motion.js";
import { SX, SZ, DOOR_X } from "./world.js";
const V = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const ease = sm, TAU = Math.PI * 2, D2R = Math.PI / 180;
const samC = (t) => { const s = samK(t); return [s.x, s.y + 0.85, s.z]; };
const rasC = (t) => { const r = rashidK(t); return [r.x, r.y + 0.8, r.z]; };
const C0 = [XS_(), 0.95, 20.0]; function XS_() { return -0.6; }
// ---- shot 1: macro on the wall clock, crane pull-back to Sam
function sh1(t) { // frontal macro on the dial axis, slow dolly-in, then crane down to Sam
  const d0 = 4.0 - 0.5 * ease(clamp(t / 1.5)); const P0 = V(-3.5, 4.1, 24.255 + d0);
  const u = ease(clamp((t - 1.25) / 1.4)); const M = V(-0.8, 3.2, 27.6), B = V(2.4, 1.75, 24.6), A = V(-3.5, 4.1, 24.255 + 3.5);
  const pos = t < 1.25 ? P0 : [0, 1, 2].map((i) => (1 - u) * (1 - u) * A[i] + 2 * (1 - u) * u * M[i] + u * u * B[i]);
  const look = mix3(V(-3.5, 4.1, 24.25), V(-0.6, 0.95, 19.9), ease(clamp((t - 1.2) / 1.8))); return { pos, look, fov: lerp(50, 60, u), roll: lerp(0, -0.02, Math.sin(u * Math.PI)) }; }
// ---- shot 2: lead-follow, camera runs ahead of Sam and swings round to profile
function sh2(t) { const s = samK(t), psi = lerp(20, 72, ease((t - 2.4) / 3.7)) * D2R, d = lerp(3.5, 3.9, ease((t - 2.4) / 3));
  const pos = [s.x + d * Math.sin(psi), 1.05 + 0.15 * Math.sin(t * 1.3), s.z - d * Math.cos(psi)]; return { pos, look: [s.x, s.y + 0.85, s.z - 0.1], fov: lerp(62, 54, ease((t - 2.4) / 3.5)), roll: 0.03 * Math.sin(t * 0.9) }; }
const P3 = V(3.5, 3.0, -3.3);
// ---- shot 4: bullet-time orbit around the impact
function sh4(t) { const u = ease((t - T.hit) / 2.2), th = lerp(95, 30, u) * D2R, R = lerp(4.6, 4.1, u), h = lerp(3.0, 1.6, u), C = V(SX + 0.1, 1.0, SZ + 0.3);
  const pos = [C[0] + R * Math.sin(th), h, C[2] + R * Math.cos(th)]; return { pos, look: [C[0], 1.0 + 0.1 * u, C[2]], fov: lerp(52, 46, u), roll: lerp(0.0, 0.05, Math.sin(u * Math.PI)) }; }
// ---- shot 5: Rashid close-up on the broom, then low front lead cam
function sh5(t) { const r = rashidK(t); const R0 = [r.x, 0, r.z];
  if (t < 9.75) { const u = ease((t - 8.7) / 1.0); return { pos: [R0[0] + lerp(1.4, 1.05, u), lerp(1.3, 0.95, u), R0[2] + lerp(2.0, 1.55, u)], look: [R0[0] + 0.15, lerp(1.1, 0.8, u), R0[2]], fov: lerp(40, 36, u), roll: 0 }; }
  const psi = lerp(60, 8, ease((t - 9.6) / 1.4)) * D2R, d = lerp(2.6, 3.8, ease((t - 9.6) / 1.2)); return { pos: [R0[0] + d * Math.sin(psi), 0.42, R0[2] - d * Math.cos(psi)], look: [R0[0], 0.95, R0[2]], fov: lerp(58, 72, ease((t - 9.6) / 1.0)), roll: lerp(0, 0.04, Math.sin(ease((t - 9.6) / 2) * Math.PI)) }; }
// ---- shot 6: profile tracking of the barrel jump
function sh6(t) { const s = samK(t); return { pos: [-2.7, 1.15 + 0.5 * Math.max(0, s.y - 0.5), s.z + 0.9], look: [s.x + 0.1, 0.9 + s.y * 0.55, s.z - 0.45], fov: 56, roll: -0.02 }; }
// ---- shot 7: drone transit, rooftops -> platform
const N7 = [[13.2, V(-2.5, 10.5, -17.0), V(DOOR_X, 2.0, -29.0), 70], [13.6, V(1.5, 5.6, -24.5), V(DOOR_X, 2.2, -31.0), 68], [13.95, V(DOOR_X, 2.6, -29.0), V(DOOR_X, 2.2, -34.0), 74], [14.45, V(3.9, 3.3, -33.8), null, 66]];
function cr(p0, p1, p2, p3, u) { return [0, 1, 2].map((i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u * u + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u * u * u)); }
function sh7(t) { const s = samK(t); const nodes = N7.map((n) => ({ t: n[0], p: n[1], l: n[2] ?? [s.x, s.y + 0.9, s.z - 0.5], f: n[3] })); nodes.unshift({ t: 12.85, p: sh6(12.85).pos, l: sh6(12.85).look, f: 54 }); nodes.push({ t: 15.0, p: V(2.0, 3.4, -35.4), l: [s.x, s.y + 0.9, s.z - 0.5], f: 60 });
  let i = 0; while (i < nodes.length - 2 && t > nodes[i + 1].t) i++; const a = nodes[i], b = nodes[i + 1], u = clamp((t - a.t) / (b.t - a.t)); const p0 = nodes[Math.max(0, i - 1)], p3 = nodes[Math.min(nodes.length - 1, i + 2)];
  const pos = cr(p0.p, a.p, b.p, p3.p, ease(u) * 0.5 + u * 0.5), look = cr(p0.l, a.l, b.l, p3.l, ease(u) * 0.5 + u * 0.5); return { pos, look, fov: lerp(a.f, b.f, u), roll: 0.05 * Math.sin(u * Math.PI) * (i === 0 ? 1 : -1) }; }
// ---- shot 8: dive profile from the platform side
function sh8(t) { const u = clamp((t - 14.6) / 1.1); return { pos: [lerp(11.6, 9.8, u), lerp(2.9, 2.5, u), lerp(-35.0, -36.8, u)], look: [lerp(5.6, 6.3, u), lerp(2.6, 2.4, u), lerp(-39.0, -40.7, u)], fov: lerp(60, 50, u), roll: 0.02 }; }
// ---- shot 9: macro on the closing doors
function sh9(t) { const u = ease((t - 15.55) / 1.0); return { pos: [lerp(10.4, 8.4, u), lerp(2.7, 2.55, u), lerp(-35.6, -37.0, u)], look: [6.2, 2.3, -41.2], fov: lerp(52, 50, u), roll: -0.02 }; }
// ---- shot 10: train leaves, camera cranes back to find Rashid
function sh10(t) { const u = ease((t - 16.3) / 1.7), s = samK(t); const head = [s.x, s.y + 0.95, s.z]; return { pos: [lerp(8.4 + trainX(t) * 0.45, -4.0, u), lerp(2.55, 3.7, u), lerp(-37.0, -33.2, u)], look: mix3(head, V(3.6, 2.3, -36.5), ease((t - 17.3) / 0.9)), fov: lerp(48, 60, u), roll: 0.0 }; }
// ---- shot 11: Rashid with his lonely orange, slow push-in
function sh11(t) { const r = rashidK(t); const u = ease((t - 17.6) / 2.9); return { pos: [r.x + lerp(1.3, 0.35, u), r.y + lerp(1.55, 0.95, u), r.z + lerp(4.3, 2.35, u)], look: [r.x + lerp(0.1, 0.0, u), r.y + lerp(0.95, 0.78, u), r.z - 0.3], fov: lerp(52, 38, u), roll: 0 }; }

const CHAIN = [[sh1, -1, -1], [sh2, 1.85, 3.1], [(t) => { const a = sh2(t), u = ease((t - 5.6) / 1.1); return { pos: mix3(a.pos, P3, u), look: mix3(a.look, V(SX + 0.3, 0.95, SZ + 0.3), u), fov: lerp(a.fov, 52, u), roll: a.roll * (1 - u) }; }, 5.6, 5.601], [sh4, T.hit, T.hit + 0.35], [sh5, 8.55, 9.25], [sh6, 11.15, 11.85], [sh7, 12.85, 13.45], [sh8, 14.65, 15.05], [sh9, 15.5, 15.95], [sh10, 16.25, 16.75], [sh11, 17.5, 18.3]];
export function camAt(t) {
  let c = CHAIN[0][0](t);
  for (let i = 1; i < CHAIN.length; i++) { const [fn, a, b] = CHAIN[i]; if (t <= a) continue; const u = ease((t - a) / (b - a)); const n = fn(t); c = { pos: mix3(c.pos, n.pos, u), look: mix3(c.look, n.look, u), fov: lerp(c.fov, n.fov, u), roll: lerp(c.roll, n.roll, u) }; }
  // impact shake (positional, decays < 0.5 s)
  if (t > T.hit && t < T.hit + 0.55) { const k = Math.exp(-(t - T.hit) / 0.16) * 0.09; c.pos = [c.pos[0] + k * Math.sin(t * 91), c.pos[1] + k * Math.sin(t * 77 + 1), c.pos[2] + k * Math.sin(t * 63 + 2)]; }
  c.pos[1] = Math.max(0.3, c.pos[1]); return c;
}
