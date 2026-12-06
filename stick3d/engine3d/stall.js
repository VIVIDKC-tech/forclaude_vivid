// Fruit stall built from separate physical pieces (no overlaps at rest) + rigid-body simulation (cannon-es).
import { THREE, box, sph, rcyl, at, plane, textTex, stripeTex } from "./lib.js";
import * as CANNON from "cannon-es";

export function buildStall(scene, x, z) {
  const P = [];
  const add = (m, px, py, pz, spec, rx = 0, ry = 0, rz = 0) => { m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); scene.add(m); P.push({ m, ...spec }); return m; };
  const BOX = (sx, sy, sz, mass, kind) => ({ shape: { t: "box", h: [sx / 2, sy / 2, sz / 2] }, mass, kind });
  // table: four panels + top board (separate pieces, hollow)
  add(box(3.0, 0.93, 0.06, "#c98f58", { r: 0.02 }), x, 0.465, z + 0.52, BOX(3.0, 0.93, 0.06, 6, "wood"));
  add(box(3.0, 0.93, 0.06, "#b98048", { r: 0.02 }), x, 0.465, z - 0.52, BOX(3.0, 0.93, 0.06, 6, "wood"));
  add(box(0.06, 0.93, 1.04, "#b98048", { r: 0.02 }), x - 1.47, 0.465, z, BOX(0.06, 0.93, 1.04, 5, "wood"));
  add(box(0.06, 0.93, 1.04, "#b98048", { r: 0.02 }), x + 1.47, 0.465, z, BOX(0.06, 0.93, 1.04, 5, "wood"));
  add(box(3.2, 0.08, 1.3, "#e0ad72", { r: 0.03 }), x, 0.97, z, BOX(3.2, 0.08, 1.3, 5, "wood"));
  // poles, roof, fascia
  for (const sx of [-1.72, 1.72]) add(box(0.1, 2.78, 0.1, "#7a4a36", { r: 0.03 }), x + sx, 1.39, z - 0.55, BOX(0.1, 2.78, 0.1, 2, "wood"));
  add(box(3.6, 0.1, 2.0, "#fff", { r: 0.03, map: stripeTex("#2f9aa6", "#fff6e6", 9, 1, 1) }), x, 2.74, z - 0.1, BOX(3.6, 0.1, 2.0, 4, "wood"), 0.2);
  add(box(3.6, 0.5, 0.06, "#2f9aa6", { r: 0.03 }), x, 2.3, z + 0.82, BOX(3.6, 0.5, 0.06, 1.5, "wood"));
  // crates on the table with fruit heaps (spheres sit ON the crate, never inside it)
  const crates = [["#ff8f1f", -1.1], ["#e23b3b", -0.35], ["#9bd13f", 0.4], ["#ffd23f", 1.15]];
  const heap = (cx, cy, cz, color, r) => { const xs = [-0.2325, -0.0775, 0.0775, 0.2325], zs = [-0.14, 0, 0.14]; for (const a of xs) for (const b of zs) { const f = sph(r, color, { seg: 14 }); add(f, cx + a, cy + r, cz + b, { shape: { t: "sphere", r }, mass: 0.25, kind: "fruit", r }); }
    for (const a of [-0.155, 0, 0.155]) for (const b of [-0.07, 0.07]) { const f = sph(r, color, { seg: 14 }); add(f, cx + a, cy + r + 0.115, cz + b, { shape: { t: "sphere", r }, mass: 0.25, kind: "fruit", r }); } };
  for (const [c, cx] of crates) { add(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), x + cx, 1.01 + 0.125, z, BOX(0.7, 0.25, 0.5, 3, "wood")); heap(x + cx, 1.26, z, c, 0.07); }
  add(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), x - 2.3, 0.125, z + 0.9, BOX(0.7, 0.25, 0.5, 3, "wood"), 0, 0.15); heap(x - 2.3, 0.25, z + 0.9, "#b84fd1", 0.07);
  // baskets with oranges / apples
  for (const [bx, c] of [[1.95, "#ff8f1f"], [-1.95, "#e23b3b"]]) { add(rcyl(0.22, 0.18, 0.4, "#d9a468"), x + bx, 0.2, z + 0.95, BOX(0.4, 0.4, 0.4, 1.5, "wood")); for (const a of [-0.13, 0, 0.13]) for (const b of [-0.13, 0, 0.13]) add(sph(0.065, c, { seg: 12 }), x + bx + a, 0.4 + 0.065, z + 0.95 + b, { shape: { t: "sphere", r: 0.065 }, mass: 0.22, kind: "fruit", r: 0.065 }); }
  // bananas
  for (let i = 0; i < 4; i++) { const b = sph(0.05, "#ffd23f", { seg: 10 }); b.scale.set(0.5, 2.0, 0.5); add(b, x - 1.1 + i * 0.7, 2.25, z - 0.62, { shape: { t: "sphere", r: 0.075 }, mass: 0.2, kind: "fruit", r: 0.075 }, 0, 0, 0.3); }
  const sg = box(0.9, 0.42, 0.05, "#fff6e6", { r: 0.02 }); sg.add(at(plane(0.85, 0.38, textTex("FRESH\nFRUIT 2$", null, "#c0392b", 256, 160, { size: 50 }), { basic: true, transparent: true }), 0, 0, 0.03)); add(sg, x + 1.0, 0.6, z + 0.58, BOX(0.9, 0.42, 0.05, 0.6, "wood"));
  // wrap fruit in groups so squash/stretch is world-axis aligned
  for (const p of P) if (p.kind === "fruit") { const g = new THREE.Group(); scene.add(g); scene.remove(p.m); g.add(p.m); g.position.copy(p.m.position); p.g = g; p.q0 = p.m.quaternion.clone(); p.m.position.set(0, 0, 0); p.base = p.m.scale.clone(); }
  for (const p of P) { if (!p.g) { p.q0 = p.m.quaternion.clone(); } p.p0 = (p.g ?? p.m).position.clone(); }
  return P;
}

// ------------------------------------------------------------------ rigid-body simulation
export function simStall(pieces, tau, NF, tHitFrame, impact) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) }); world.allowSleep = false; world.solver.iterations = 14; world.solver.tolerance = 1e-4;
  const mG = new CANNON.Material("g"), mF = new CANNON.Material("f"), mW = new CANNON.Material("w");
  const cm = (a, b, r, f) => world.addContactMaterial(new CANNON.ContactMaterial(a, b, { restitution: r, friction: f, contactEquationStiffness: 5e7, contactEquationRelaxation: 3 }));
  cm(mG, mF, 0.66, 0.5); cm(mG, mW, 0.18, 0.7); cm(mF, mF, 0.55, 0.3); cm(mF, mW, 0.38, 0.4); cm(mW, mW, 0.12, 0.6);
  const gnd = new CANNON.Body({ mass: 0, material: mG, shape: new CANNON.Plane() }); gnd.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(gnd);
  for (const [px, ry] of [[-4.3, Math.PI / 2], [4.3, -Math.PI / 2]]) { const w = new CANNON.Body({ mass: 0, material: mW, shape: new CANNON.Plane() }); w.position.set(px, 0, 0); w.quaternion.setFromEuler(0, ry, 0); world.addBody(w); }
  const wz = new CANNON.Body({ mass: 0, material: mW, shape: new CANNON.Plane() }); wz.position.set(0, 0, -27); wz.quaternion.setFromEuler(0, 0, 0); wz.quaternion.setFromEuler(0, 0, 0); world.addBody(wz);
  // deterministic rng
  let s = 4242; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const I = new CANNON.Vec3(impact.x, impact.y, impact.z);
  const bodies = pieces.map((p) => { const sh = p.shape.t === "box" ? new CANNON.Box(new CANNON.Vec3(...p.shape.h)) : new CANNON.Sphere(p.shape.r);
    const b = new CANNON.Body({ mass: p.mass, material: p.kind === "fruit" ? mF : mW, shape: sh, linearDamping: p.kind === "fruit" ? 0.02 : 0.08, angularDamping: p.kind === "fruit" ? 0.03 : 0.2 });
    const pos = (p.g ?? p.m).position; b.position.set(pos.x, pos.y, pos.z); const q = (p.g ? p.q0 : p.m.quaternion); b.quaternion.set(q.x, q.y, q.z, q.w); return b; });
  // events (fruit hitting the ground) -> bounce sounds + squash
  const events = []; let simT = 0; const sq = bodies.map(() => ({ t: -9, v: 0 }));
  bodies.forEach((b, i) => { if (pieces[i].kind === "fruit") b.addEventListener("collide", (e) => { if (e.body === gnd) { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.2) { sq[i] = { t: simT, v }; events.push({ tau: simT, v, i }); } } }); });
  const frames = []; const stat = pieces.map((p) => { const pp = (p.g ?? p.m).position, q = p.g ? p.q0 : p.m.quaternion; return [pp.x, pp.y, pp.z, q.x, q.y, q.z, q.w, 0, 1]; });
  const dt = 1 / 240; let released = false, tNow = 0; const tauHit = tau[tHitFrame];
  for (let f = 0; f <= NF; f++) {
    if (tau[f] < tauHit) { frames.push(stat); continue; }
    if (!released) { released = true; bodies.forEach((b, i) => { world.addBody(b); const p = pieces[i]; const rel = new CANNON.Vec3(b.position.x - I.x, b.position.y - I.y, b.position.z - I.z); const L = Math.hypot(rel.x, rel.y, rel.z) || 1;
        const spd = p.kind === "fruit" ? 2.2 + rnd() * 2.6 : p.kind === "wood" ? (p.shape.h[1] > 1 ? 1.0 : 1.6 + rnd() * 1.8) : 2;
        const dir = new CANNON.Vec3(rel.x / L * 1.0 + (rnd() - 0.5) * 1.6, 0.6 + rnd() * 0.7, -0.5 - rnd() * 0.6 + rel.z / L * 0.2); const dl = Math.hypot(dir.x, dir.y, dir.z); b.velocity.set(dir.x / dl * spd, dir.y / dl * spd, dir.z / dl * spd);
        b.angularVelocity.set((rnd() - 0.5) * (p.kind === "fruit" ? 14 : 5), (rnd() - 0.5) * (p.kind === "fruit" ? 14 : 5), (rnd() - 0.5) * (p.kind === "fruit" ? 14 : 5)); }); }
    const target = tau[f] - tauHit; while (tNow < target) { world.step(dt); tNow += dt; simT = tNow; }
    frames.push(bodies.map((b, i) => { const q = b.quaternion, v = b.velocity; const k = Math.exp(-(tNow - sq[i].t) / 0.055) * Math.min(1, sq[i].v / 6); const stretch = pieces[i].kind === "fruit" ? Math.min(1, Math.hypot(v.x, v.y, v.z) / 11) : 0; return [b.position.x, b.position.y, b.position.z, q.x, q.y, q.z, q.w, k, stretch]; }));
  }
  return { frames, events: events.map((e) => ({ t: tauToT(tau, tauHit + e.tau), v: e.v })) };
}
function tauToT(tau, target) { let lo = 0, hi = tau.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tau[m] < target) lo = m; else hi = m; } return lo / 30 + ((target - tau[lo]) / Math.max(1e-6, tau[hi] - tau[lo])) / 30; }
