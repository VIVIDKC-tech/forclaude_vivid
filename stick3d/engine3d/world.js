// One continuous world: market street (golden hour) -> station doorway + ramp -> platform with train (dusk).
import { THREE, box, sph, rcyl, tor, at, grp, ctex, tileTex, brickTex, plasterTex, gravelTex, cobbleTex, textTex, stripeTex, skylineTex, glow, glowTex, plane, floor, holeWall, bulbString, reseed, rnd, skyDome } from "./lib.js";
import { building, lamp, barrel, cart, bicycle, tree } from "./sceneB.js";
import { clockHang, bench, vending, lampHang } from "./sceneC.js";
import { buildStall as buildStall2 } from "./stall.js";
import { buildStreetClock } from "./clock.js";
import { makeCar, makeBellows } from "./train.js";

export const SX = -1.2, SZ = -3.2; // fruit stall centre
export const ZC = -40.7; // platform local z -> world offset
export const DOOR_X = 3.0; // station doorway x

function fruitMeshes(color, r, nx, nz, sx, sz, y, ox, oy, oz, out) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const f = sph(r, color, { seg: 12 }); f.position.set(ox - sx / 2 + (i + 0.5) * (sx / nx), oy + y + ((i + j) % 2) * 0.03, oz - sz / 2 + (j + 0.5) * (sz / nz)); out.push({ m: f, kind: "fruit", r, color }); } }

function buildStall(scene, x, z, pieces) {
  const add = (m, px, py, pz, kind, r, rx = 0, ry = 0, rz = 0) => { m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); scene.add(m); pieces.push({ m, kind, r }); return m; };
  add(box(3.0, 0.95, 1.1, "#c98f58", { r: 0.04 }), x, 0.475, z, "table", 0.55);
  add(box(3.2, 0.08, 1.3, "#e0ad72", { r: 0.03 }), x, 0.97, z, "table", 0.1);
  for (const sx of [-1.5, 1.5]) add(box(0.1, 2.9, 0.1, "#7a4a36", { r: 0.03 }), x + sx, 1.45, z - 0.55, "pole", 0.1);
  const t = stripeTex("#2f9aa6", "#fff6e6", 9, 1, 1);
  add(box(3.6, 0.1, 2.0, "#fff", { r: 0.03, map: t }), x, 2.85, z - 0.1, "roof", 0.1, 0.2);
  add(box(3.6, 0.5, 0.06, "#2f9aa6", { r: 0.03 }), x, 2.62, z + 0.82, "roof", 0.1);
  const crates = [["#ff8f1f", -1.0, 0.1], ["#e23b3b", -0.2, 0.095], ["#9bd13f", 0.6, 0.085], ["#ffd23f", 1.3, 0.09]];
  for (const [c, cx, r] of crates) { add(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), x + cx, 1.095, z, "crate", 0.3); const fr = []; fruitMeshes(c, r, 5, 3, 0.62, 0.42, 0.28, x + cx, 0.97, z, fr); fr.forEach((f) => { scene.add(f.m); pieces.push(f); }); }
  add(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), x - 1.0, 1.35 + 0.0, z - 0.1, "crate", 0.3, 0, 0.2);
  { const fr = []; fruitMeshes("#b84fd1", 0.07, 5, 3, 0.62, 0.42, 0.28, x - 1.0, 1.35, z - 0.1, fr); fr.forEach((f) => { scene.add(f.m); pieces.push(f); }); }
  for (let i = 0; i < 4; i++) { const b = sph(0.05, "#ffd23f", { seg: 10 }); b.scale.set(0.5, 2.2, 0.5); add(b, x - 1.2 + i * 0.7, 2.2, z - 0.55, "fruit", 0.1, 0, 0, 0.3); }
  const sg = box(0.9, 0.42, 0.05, "#fff6e6", { r: 0.02 }); sg.add(at(plane(0.85, 0.38, textTex("FRESH\nFRUIT 2$", null, "#c0392b", 256, 160, { size: 50 }), { basic: true, transparent: true }), 0, 0, 0.03)); add(sg, x + 1.0, 0.65, z + 0.58, "sign", 0.3);
  for (const bx of [1.55, -1.6]) { add(rcyl(0.22, 0.18, 0.4, "#d9a468"), x + bx, 0.2, z + 0.9, "crate", 0.22); for (let i = 0; i < 9; i++) add(sph(0.09, i % 2 ? "#ff8f1f" : "#e23b3b", { seg: 10 }), x + bx + (rnd() - 0.5) * 0.2, 0.45 + (i > 5 ? 0.12 : 0), z + 0.9 + (rnd() - 0.5) * 0.2, "fruit", 0.09); }
}

function trainCar(x, doorOpen) {
  const g = new THREE.Group(); const L = 12, Wd = 2.9, Hh = 2.9, y0 = 0.75, doors = [];
  g.add(at(box(L, Hh, Wd, "#efe6d2", { r: 0.32 }), 0, y0 + Hh / 2, 0));
  g.add(at(box(L + 0.02, 0.45, Wd + 0.04, "#1f7a8c", { r: 0.12 }), 0, y0 + 0.5, 0), at(box(L + 0.03, 0.1, Wd + 0.06, "#e84f4f", { r: 0.04 }), 0, y0 + 0.88, 0));
  g.add(at(box(L - 0.6, 0.18, Wd - 0.3, "#c9cdd9", { r: 0.08 }), 0, y0 + Hh + 0.1, 0));
  for (const ax of [-3.4, 0, 3.4]) g.add(at(box(1.5, 0.28, 1.0, "#aab0c4", { r: 0.08 }), ax, y0 + Hh + 0.32, 0));
  for (const wx of [-4.3, -2.2, 2.2, 4.3]) for (const s of [-1, 1]) { const zf = s * (Wd / 2 + 0.01); g.add(at(box(1.35, 1.0, 0.07, "#2b3250", { r: 0.07 }), wx, y0 + 1.95, zf), at(box(1.2, 0.85, 0.05, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.35, r: 0.06 }), wx, y0 + 1.95, zf + s * 0.04));
    if (rnd() < 0.85) { const ox = (rnd() - 0.5) * 0.5, col = ["#d9573c", "#2f9aa6", "#f2b134", "#9b5de5"][(rnd() * 4) | 0]; const hd = sph(0.13, "#6a3f52", { out: false, seg: 12 }); hd.position.set(wx + ox, y0 + 2.0, zf + s * 0.078); hd.scale.z = 0.12; const bd = sph(0.26, col, { out: false, seg: 12 }); bd.scale.set(1, 0.72, 0.12); bd.position.set(wx + ox, y0 + 1.7, zf + s * 0.078); g.add(hd, bd); } }
  // doors (both sides): frame + interior glow + two sliding leaves
  for (const s of [-1, 1]) { const zf = s * (Wd / 2 + 0.02); g.add(at(box(1.9, 2.4, 0.1, "#17657a", { r: 0.08 }), 0, y0 + 1.4, zf));
    g.add(at(box(1.6, 2.25, 0.05, "#ffe2a6", { out: false, emissive: "#ffc267", ei: 1.5 }), 0, y0 + 1.4, zf + s * 0.05));
    const leaves = [-1, 1].map((q) => { const lf = box(0.78, 2.25, 0.07, "#1f8a9e", { r: 0.05 }); lf.add(at(box(0.5, 0.9, 0.04, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.2 }), 0, 0.35, s * 0.04)); lf.position.set(q * 0.4, y0 + 1.4, zf + s * 0.1); g.add(lf); return lf; });
    if (s === 1) doors.push(...leaves); }
  for (const bx of [-4.2, 4.2]) { g.add(at(box(2.4, 0.5, 1.9, "#2b2e45", { r: 0.1 }), bx, 0.55, 0)); for (const wx of [-0.7, 0.7]) for (const s of [-1, 1]) g.add(at(rcyl(0.42, 0.42, 0.12, "#6c7390", { out: true }), bx + wx, 0.42, s * 0.78, 0, Math.PI / 2)); }
  g.add(at(box(0.08, 2.0, 1.7, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.2 }), L / 2 + 0.06, y0 + 1.55, 0), at(box(0.1, 2.3, 2.0, "#17657a", { r: 0.08 }), L / 2, y0 + 1.5, 0));
  g.position.x = x; return { g, doors, x0: x };
}

export function buildWorld(scene) {
  reseed(31); const H = { pieces: [] };
  scene.fog = new THREE.Fog("#f0b890", 20, 95);
  // sky domes (follow camera, crossfade)
  H.domeB = skyDome([[0, "#3f86c0"], [0.42, "#8fc8d4"], [0.62, "#ffd9a0"], [1, "#ffb067"]]); H.domeC = skyDome([[0, "#150f45"], [0.38, "#43277d"], [0.55, "#8b3f9a"], [0.7, "#e0607e"], [0.82, "#ff9a68"], [1, "#ffc27a"]], true);
  for (const d of [H.domeB, H.domeC]) { d.material.transparent = true; scene.add(d); } H.domeC.renderOrder = -9;
  // lights
  H.hemi = new THREE.HemisphereLight("#fff0d4", "#6a5aa0", 1.2); scene.add(H.hemi);
  const sun = H.sun = new THREE.DirectionalLight("#ffb257", 3.4); sun.position.set(-8, 24, -40); sun.target.position.set(0, 0, -6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 36; sc.bottom = -36; sc.near = 1; sc.far = 120; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const moon = H.moon = new THREE.DirectionalLight("#a9bcff", 0.0); moon.position.set(-12, 15, -22); moon.target.position.set(0, 0, -38); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); const mc = moon.shadow.camera; mc.left = -34; mc.right = 34; mc.top = 18; mc.bottom = -18; mc.near = 1; mc.far = 70; moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03; scene.add(moon, moon.target);
  H.pts = []; for (const x of [-6, 3, 11]) { const p = new THREE.PointLight("#ffb25e", 0, 11, 1.8); p.position.set(x, 3.8, 3.6 + ZC); scene.add(p); H.pts.push(p); }
  // ground
  scene.add(at(floor(60, 66, cobbleTex("#c98d60", "#b97a50", "#6a3d38", 60, 66)), 0, 0, 1));
  const far = floor(700, 700, plasterTex("#b08a68", 60, 60, 0.03)); far.position.set(0, -0.08, -60); scene.add(far);
  for (const s of [-1, 1]) scene.add(at(box(1.9, 0.16, 62, "#e3b98a", { r: 0.04 }), s * 3.75, 0.08, 0));
  // street buildings
  const L = [[19, 8, 7.4, 3, { sign: "BAKERY", aw: ["#e84f4f", "#fff6e6"] }], [11, 7, 7.2, 2, { sign: "TEA & CO", aw: ["#2f9aa6", "#fff6e6"], brick: true }], [3, 8, 7.6, 1, { sign: "BOOKS", aw: ["#f2b134", "#fff6e6"] }], [-5, 7, 7.4, 4, { sign: "CAFE", aw: ["#e84f4f", "#fff6e6"] }], [-13, 9, 7.6, 5, {}], [-21, 8, 7.6, 3, { brick: true }], [-27.7, 7.5, 5.4, 6, {}]];
  const R = [[19, 9, 7.4, 4, { sign: "FRUIT", aw: ["#2f9aa6", "#fff6e6"] }], [11, 8, 7.2, 0, { sign: "SPICES", aw: ["#e84f4f", "#fff6e6"], brick: true }], [3, 9, 7.6, 5, { sign: "TAILOR", aw: ["#f2b134", "#fff6e6"] }], [-5, 7.5, 7.4, 1, { sign: "CHAI", aw: ["#2f9aa6", "#fff6e6"] }], [-13, 9, 7.6, 2, {}], [-21, 8, 7.6, 6, { brick: true }], [-27.7, 8.5, 5.4, 3, {}]];
  L.forEach(([z, h, w, p, o]) => building(scene, -1, z, w, h, p, o)); R.forEach(([z, h, w, p, o]) => building(scene, 1, z, w, h, p, o));
  scene.add(at(box(60, 12, 3, "#d58a5e"), 0, 6, 36)); // closes the street behind the camera
  H.clock = buildStreetClock(scene, -3.5, 24.0);
  // station facade on the street side with doorway, thick wall, ramp
  const sb = holeWall(60, 9.5, [[DOOR_X, 1.0, 2.9, 2.4]], brickTex("#d58a5e", "#c47a52", "#6a3a38", 1, 1), 0xffffff, { tw: 1.2, th: 1.0 }); sb.position.set(0, 0, -29.68); scene.add(sb);
  scene.add(at(box(31.5, 9.5, 0.6, "#d58a5e", { r: 0.03 }), -14.1, 4.75, -30.0), at(box(31.5, 9.5, 0.6, "#d58a5e", { r: 0.03 }), DOOR_X + 1.45 + 15.75, 4.75, -30.0), at(box(2.9, 6.1, 0.6, "#d58a5e", { r: 0.03 }), DOOR_X, 3.4 + 3.05, -30.0), at(box(2.9, 1.0, 0.6, "#d58a5e", { r: 0.03 }), DOOR_X, 0.5, -30.0));
  scene.add(at(box(0.25, 3.5, 0.9, "#fff6e6", { r: 0.04 }), DOOR_X - 1.55, 1.75, -29.9), at(box(0.25, 3.5, 0.9, "#fff6e6", { r: 0.04 }), DOOR_X + 1.55, 1.75, -29.9), at(box(3.4, 0.3, 0.9, "#fff6e6", { r: 0.04 }), DOOR_X, 3.55, -29.9));
  scene.add(at(box(6.6, 1.0, 0.18, "#243a73", { r: 0.06 }), DOOR_X, 4.6, -29.5), at(plane(6.3, 0.9, textTex("RIVERSIDE STATION", null, "#fff6e6", 700, 100, { size: 70 }), { basic: true, transparent: true }), DOOR_X, 4.6, -29.4));
  { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(3.3, 0); sh.lineTo(3.3, 1.0); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 3.0, bevelEnabled: false }); geo.rotateY(Math.PI / 2); geo.translate(DOOR_X - 1.5, 0, -26.7); const ramp = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#9a8fb8", roughness: 0.9 })); ramp.castShadow = ramp.receiveShadow = true; scene.add(ramp);
    const hull = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#120d2e", side: THREE.BackSide })); hull.scale.set(1.0, 1.0, 1.0); /* thin edge strip on the slope */ scene.add(at(box(3.0, 0.05, 0.05, "#e8d7a0", { out: false }), DOOR_X, 1.0, -30.0)); for (const sx of [-1.5, 1.5]) scene.add(at(box(0.12, 0.9, 3.5, "#c9cdd9", { r: 0.03 }), DOOR_X + sx, 0.45 + 0.5, -28.4, 0, -0.0, 0), at(box(0.1, 0.1, 3.5, "#243a73", { r: 0.03 }), DOOR_X + sx, 1.0, -28.4)); }
  // platform / tracks / train as one block placed with ZC
  const Cg = new THREE.Group(); Cg.position.z = ZC; scene.add(Cg);
  Cg.add(at(floor(130, 14, gravelTex("#8a8aa6", 50, 6)), 0, 0.01, -4));
  for (const zc of [-1.6, -5.6]) { for (let i = -40; i < 44; i++) Cg.add(at(box(0.3, 0.14, 2.9, "#5a4363", { r: 0.03, out: false }), i * 0.78, 0.12, zc)); for (const s of [-0.72, 0.72]) Cg.add(at(box(130, 0.17, 0.12, "#c9cdd9", { r: 0.03 }), 0, 0.3, zc + s)); }
  Cg.add(at(box(130, 1.0, 10.4, "#9a8fb8", { r: 0.05 }), 0, 0.5, 5.5));
  const top = floor(130, 10, tileTex("#9aa4c8", "#8792b8", "#5d6794", 4, 65, 5)); top.position.set(0, 1.002, 5.6); Cg.add(top);
  const tact = floor(130, 0.8, ctex(256, 64, (g, W, Hh) => { g.fillStyle = "#f2b134"; g.fillRect(0, 0, W, Hh); g.fillStyle = "#d28a12"; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 4.5, 0, 7); g.fill(); } }, 65, 1)); tact.position.set(0, 1.006, 0.8); Cg.add(tact, at(box(130, 0.05, 0.12, "#ffffff", { out: false }), 0, 1.012, 1.35));
  // back wall with doorway (tile on platform side)
  const bw = holeWall(130, 6.2, [[-DOOR_X, 1.0, 2.9, 2.4]], tileTex("#33b3b5", "#2aa0a8", "#1b6f7d", 4, 1, 1), 0xffffff, { tw: 0.9, th: 0.9 }); bw.rotation.y = Math.PI; bw.position.set(0, 0, 10.7 - 0.0); Cg.add(bw);
  for (let i = -3; i <= 3; i++) { const x = i * 7.4 + 1.0; if (Math.abs(x - DOOR_X) < 2.6) continue; Cg.add(at(box(2.0, 1.2, 0.08, "#fff6e6", { r: 0.04 }), x, 3.0, 10.5), at(plane(1.84, 1.05, ctex(256, 160, (g, W, Hh) => { const c = [["#e84f4f", "#fff6e6"], ["#243a73", "#f2b134"], ["#2f9aa6", "#fff6e6"], ["#f2b134", "#243a73"]][(i + 4) % 4]; g.fillStyle = c[0]; g.fillRect(0, 0, W, Hh); g.fillStyle = c[1]; g.beginPath(); g.arc(W * 0.3, Hh * 0.5, 40, 0, 7); g.fill(); g.fillRect(W * 0.55, 40, 80, 14); g.fillRect(W * 0.55, 70, 60, 14); g.fillRect(W * 0.55, 100, 70, 14); }), { basic: true }), x, 3.0, 10.45, Math.PI)); }
  Cg.add(at(box(130, 3.4, 0.3, "#d9cfe8", { r: 0.04 }), 0, 5.0, 10.72));
  Cg.add(at(box(5.4, 1.0, 0.12, "#243a73", { r: 0.06 }), -9, 4.3, 10.45), at(plane(5.2, 0.92, textTex("RIVERSIDE", null, "#ffffff", 600, 110, { size: 90 }), { basic: true, transparent: true }), -9, 4.3, 10.38, Math.PI));
  // canopy
  Cg.add(at(box(130, 0.28, 8.8, "#e9e2f5", { r: 0.06 }), 0, 4.9, 6.2), at(box(130, 0.5, 0.2, "#2f9aa6", { r: 0.05 }), 0, 4.78, 1.85));
  for (let i = -6; i <= 6; i++) { const x = i * 7 + 3.5; if (x > 0 && x < 13) continue; Cg.add(at(box(0.42, 3.9, 0.42, "#e9e2f5", { r: 0.05 }), x, 2.95, 2.2), at(box(0.9, 0.3, 0.9, "#2f9aa6", { r: 0.05 }), x, 1.15, 2.2)); }
  for (let i = -7; i <= 6; i++) lampHang(Cg, i * 7 + 3.5, 4.55, 4.3);
  Cg.add(at(box(2.4, 0.9, 0.12, "#243a73", { r: 0.05 }), -14, 4.0, 3.6), at(plane(2.3, 0.82, textTex("PLATFORM 2\n→ CITY CENTRE", null, "#ffffff", 512, 190, { size: 50 }), { basic: true, transparent: true }), -14, 4.0, 3.67));
  Cg.add(clockHang(-3, 3.7, 3.0), bench(-9, 9.6), bench(-5.5, 9.6), bench(9, 9.6), vending(-3, 10.1), vending(13, 10.1));
  for (const x of [-12, 7]) Cg.add(at(rcyl(0.28, 0.24, 0.8, "#2b3250"), x, 1.4, 9.7), at(rcyl(0.3, 0.3, 0.08, "#e84f4f"), x, 1.84, 9.7));
  for (const x of [-10.5, 6.5, 15]) { Cg.add(at(box(0.9, 0.7, 0.9, "#c9cdd9", { r: 0.08 }), x, 1.35, 10.0)); for (let i = 0; i < 8; i++) Cg.add(at(sph(0.28, i % 2 ? "#4fb878" : "#2f9d62", { seg: 12 }), x + (rnd() - 0.5) * 0.6, 2.0 + rnd() * 0.5, 10.0 + (rnd() - 0.5) * 0.5)); }
  // train
  H.train = new THREE.Group(); Cg.add(H.train); const c0 = makeCar(6.4, { pantograph: true }), c1 = makeCar(19.6, { nose: true }); [c0, c1].forEach((c) => { c.g.position.z = -1.6; H.train.add(c.g); }); const bel = makeBellows(13.0); bel.position.z = -1.6; H.train.add(bel); H.cars = [c0, c1]; H.doorCar = c0;
  // catenary + signals
  for (let i = -5; i <= 6; i++) { const x = i * 13; Cg.add(at(box(0.3, 7.2, 0.3, "#3b3a58", { r: 0.04 }), x, 3.6, -8.6), at(box(0.2, 0.2, 7.2, "#3b3a58", { r: 0.03 }), x, 6.6, -5.0)); }
  for (const [z, y] of [[-1.6, 5.9], [-5.6, 5.9], [-1.6, 6.4]]) Cg.add(at(box(130, 0.04, 0.04, "#2b2547", { out: false }), 0, y, z));
  const sky2 = plane(260, 50, skylineTex(2048, 400, { sky: [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0)"]], layers: [{ color: "#4b2f78", base: 0.78, minW: 60, maxW: 120, minH: 120, maxH: 280, gap: 6, windows: 0.3, lit: "#ffcf7a" }, { color: "#35205f", base: 0.95, minW: 70, maxW: 140, minH: 80, maxH: 200, gap: 14, windows: 0.4, lit: "#ffd98a" }] }), { basic: true, transparent: true, fog: false }); sky2.position.set(0, 20, -78); Cg.add(sky2);
  const moonMesh = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: 0xfff1d2, fog: false })); moonMesh.position.set(-34, 46, -95); Cg.add(moonMesh);
  // street props
  H.pieces = buildStall2(scene, SX, SZ);
  for (const [x, z] of [[-3.7, 15], [3.7, 8], [-3.7, -1], [3.7, -11], [-3.7, -18], [3.7, -24]]) lamp(scene, x, z);
  H.barrels = [barrel(0.5, -23.2), barrel(1.2, -23.6), barrel(0.85, -22.9)]; H.barrels[2].position.y = 0.9; scene.add(...H.barrels);
  scene.add(cart(3.9, 9.5, -0.35), bicycle(-3.3, 12, 0.5), tree(3.6, 14, 1.0), tree(-3.8, -9.8, 0.9), bicycle(3.5, -14, -0.2), barrel(-3.9, -4.2), barrel(-3.45, -4.9));
  for (const [x, z] of [[-3.6, 6], [3.6, -17]]) { const p = grp(at(rcyl(0.26, 0.2, 0.46, "#d86f4a"), 0, 0.23, 0)); for (let i = 0; i < 7; i++) p.add(at(sph(0.17, i % 2 ? "#4fb878" : "#2f9d62", { seg: 10 }), (rnd() - 0.5) * 0.35, 0.65 + rnd() * 0.3, (rnd() - 0.5) * 0.35)); p.position.set(x, 0, z); scene.add(p); }
  for (let i = 0; i < 7; i++) { const z = 20 - i * 6.0; bulbString(scene, new THREE.Vector3(-4.7, 6.1 + (i % 2) * 0.3, z), new THREE.Vector3(4.7, 6.1 + ((i + 1) % 2) * 0.3, z), 17, 1.0 + (i % 3) * 0.15, [0xffd27a, 0xffb85c][i % 2], 0.11); }
  for (let k = 0; k < 3; k++) { const z = 15 - k * 11; const p0 = new THREE.Vector3(-4.7, 5.0, z), p1 = new THREE.Vector3(4.7, 5.4, z); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, new THREE.Vector3(0, 4.1, z), p1]), 20, 0.012, 5), new THREE.MeshBasicMaterial({ color: 0x1b1530 })));
    for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18, x = -4.7 + 9.4 * t; const y = 5.0 + 0.4 * t - Math.sin(t * Math.PI) * 0.95; const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.2, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, -0.42)])), new THREE.MeshStandardMaterial({ color: ["#e84f4f", "#f2b134", "#2f9aa6", "#fff6e6", "#9b5de5"][i % 5], roughness: 1, side: THREE.DoubleSide })); tri.position.set(x, y, z); tri.castShadow = true; scene.add(tri); } }
  const dg = new THREE.BufferGeometry(); const dp = []; for (let i = 0; i < 500; i++) dp.push((rnd() - 0.5) * 9, 0.5 + rnd() * 4.8, 20 - rnd() * 50); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); H.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe3a8, size: 0.08, map: glowTex(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(H.dust);
  // props that actors carry
  const broom = new THREE.Group(); broom.add(at(rcyl(0.03, 0.03, 1.5, "#8a5a36", { r: 0.01 }), 0, 0.75, 0)); const br = box(0.34, 0.34, 0.12, "#e0b94a", { r: 0.05 }); br.position.y = -0.0; broom.add(br); broom.add(at(box(0.36, 0.06, 0.14, "#5a3a24", { r: 0.02 }), 0, 0.17, 0)); H.broom = broom; scene.add(broom);
  H.fist = sph(0.075, "#1d1418", { out: false, seg: 14 }); H.fist.scale.set(1, 1, 0.75); H.fist.visible = false; scene.add(H.fist);
  const orange = sph(0.1, "#ff8f1f", { seg: 18 }); H.orange = orange; scene.add(orange); orange.visible = false;
  // dust poofs for impact + footsteps
  H.poofs = []; const gt = glowTex(); for (let i = 0; i < 40; i++) { const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xf3dcc0, transparent: true, depthWrite: false, opacity: 0, fog: true })); sp2.visible = false; scene.add(sp2); H.poofs.push(sp2); }
  return H;
}
const H_ = 1;
