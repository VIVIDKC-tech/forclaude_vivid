// LOCATION B: Old-town market street at golden hour. Palette: teal + terracotta + ochre, low backlit sun, string lights.
import { THREE, box, sph, rcyl, tor, at, grp, ctex, brickTex, plasterTex, cobbleTex, textTex, stripeTex, skylineTex, glow, glowTex, shaft, plane, floor, person, bulbString, reseed, rnd, tint, skyDome } from "./lib.js";

const PAL = [["#e9ae45", "#c98a2c"], ["#e58aa0", "#c4607a"], ["#35a79f", "#237a78"], ["#f3dcb0", "#d9b985"], ["#dc6a49", "#b94d33"], ["#8dc9a7", "#5ea383"], ["#7aa8e0", "#4f7fc0"]];

export function building(scene, side, z, w, h, pi, o = {}) {
  const [c, c2] = PAL[pi % PAL.length]; const xf = side * 4.7; const g = new THREE.Group();
  const body = box(8, h, w, c, { r: 0.06 }); body.position.set(xf + side * 4, h / 2, z); g.add(body);
  const tex = o.brick ? brickTex(c, c2, "#7a3a35", w / 1.2, h / 1.05) : plasterTex(c, w / 2, h / 2, 0.08);
  const f = plane(w, h, tex); f.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; f.position.set(xf - side * 0.012, h / 2, z); g.add(f);
  g.add(at(box(1.1, 0.4, w + 0.5, c2, { r: 0.05 }), xf - side * 0.4, h + 0.1, z), at(box(0.35, 0.22, w + 0.3, c2, { r: 0.04 }), xf - side * 0.2, 3.35, z)); // roof cornice + string course
  g.add(at(box(0.3, 0.6, w + 0.1, "#6b4a46", { r: 0.04 }), xf - side * 0.12, 0.3, z));
  // ground-floor shop
  const sw = Math.min(3.4, w * 0.5), sz = z + (rnd() - 0.5) * (w - sw - 1);
  g.add(at(box(0.4, 2.6, sw + 0.3, "#f7efe0", { r: 0.05 }), xf - side * 0.2, 1.3, sz));
  const inner = box(0.2, 2.3, sw - 0.1, "#3a2430", { out: false, emissive: "#ff9a3c", ei: 0.9 }); inner.position.set(xf - side * 0.32, 1.2, sz); g.add(inner);
  for (let i = 0; i < 3; i++) g.add(at(box(0.5, 0.05, sw - 0.3, "#c98a55", { r: 0.01 }), xf - side * 0.6, 0.8 + i * 0.6, sz));
  const aw = box(1.7, 0.1, sw + 0.6, "#fff", { r: 0.03, map: (() => { const t = stripeTex(o.aw?.[0] ?? "#e84f4f", o.aw?.[1] ?? "#fff6e6", 8, 1, 1); t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t; })() }); aw.position.set(xf - side * 1.1, 2.95, sz); aw.rotation.z = side * 0.36; g.add(aw);
  const sign = box(0.14, 0.55, sw * 0.8, "#fff6e6", { r: 0.04 }); sign.position.set(xf - side * 0.3, 3.62, sz); g.add(sign, at(plane(sw * 0.76, 0.5, textTex(o.sign ?? "BAKERY", null, "#243a73", 512, 100, { size: 78 }), { basic: true, transparent: true }), xf - side * 0.39, 3.62, sz, side < 0 ? Math.PI / 2 : -Math.PI / 2));
  // upper windows
  const rows = Math.max(1, Math.floor((h - 4.2) / 2.3)); const n = Math.max(2, Math.floor(w / 2.6));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const wz = z + (i - (n - 1) / 2) * (w / n), wy = 4.6 + r * 2.3, lit = rnd() < 0.4;
    g.add(at(box(0.16, 1.75, 1.2, "#fff6e6", { r: 0.03 }), xf - side * 0.08, wy, wz));
    const gl = box(0.1, 1.5, 1.0, "#2b3a6b", { out: false, emissive: lit ? "#ffb55a" : "#4a5c9a", ei: lit ? 1.1 : 0.25 }); gl.position.set(xf - side * 0.13, wy, wz); g.add(gl, at(box(0.12, 1.5, 0.05, "#fff6e6", { out: false }), xf - side * 0.15, wy, wz));
    for (const s of [-1, 1]) g.add(at(box(0.08, 1.6, 0.5, i % 2 ? "#2d8f85" : "#d9573c", { r: 0.02 }), xf - side * 0.2, wy, wz + s * 0.85));
    g.add(at(box(0.5, 0.22, 1.3, "#7a4a36", { r: 0.03 }), xf - side * 0.35, wy - 1.0, wz));
    for (let k = 0; k < 5; k++) g.add(at(sph(0.11, ["#ff6b6b", "#ffd166", "#ff9ecd", "#fff"][k % 4], { seg: 10 }), xf - side * 0.35, wy - 0.82, wz - 0.5 + k * 0.25));
    if (rnd() < 0.3) { g.add(at(box(0.8, 0.07, 1.6, "#2b2547", { r: 0.02 }), xf - side * 0.5, wy - 1.15, wz)); }
  }
  scene.add(g);
}
export function fruit(color, r, nx, nz, sx, sz, y) { const g = new THREE.Group(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const f = sph(r, color, { seg: 12 }); f.position.set(-sx / 2 + (i + 0.5) * (sx / nx) + (rnd() - 0.5) * 0.02, y + (i + j) % 2 * 0.03, -sz / 2 + (j + 0.5) * (sz / nz)); g.add(f); } return g; }
export function crateWithFruit(color, x, y, z, r) { const g = new THREE.Group(); g.add(at(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), 0, 0.125, 0)); const f = fruit(color, r, 5, 3, 0.62, 0.42, 0.28); g.add(f); g.position.set(x, y, z); return g; }
function stall(scene, x, z, canopy = ["#2f9aa6", "#fff6e6"], hang = true) {
  const g = new THREE.Group();
  g.add(at(box(3.0, 0.95, 1.1, "#c98f58", { r: 0.04 }), 0, 0.475, 0), at(box(3.2, 0.08, 1.3, "#e0ad72", { r: 0.03 }), 0, 0.97, 0));
  for (const sx of [-1.5, 1.5]) g.add(at(box(0.1, 2.9, 0.1, "#7a4a36", { r: 0.03 }), sx, 1.45, -0.55));
  const roof = box(3.6, 0.1, 2.0, "#fff", { r: 0.03, map: (() => { const t = stripeTex(canopy[0], canopy[1], 9, 1, 1); return t; })() }); roof.position.set(0, 2.85, -0.1); roof.rotation.x = 0.2; g.add(roof);
  g.add(at(box(3.6, 0.5, 0.06, canopy[0], { r: 0.03 }), 0, 2.62, 0.82));
  g.add(crateWithFruit("#ff8f1f", -1.0, 0.97, 0.0, 0.1), crateWithFruit("#e23b3b", -0.2, 0.97, 0.0, 0.095), crateWithFruit("#9bd13f", 0.6, 0.97, 0.0, 0.085), crateWithFruit("#ffd23f", 1.3, 0.97, 0.0, 0.09));
  g.add(at(box(0.7, 0.25, 0.5, "#b9824f", { r: 0.02 }), -1.0, 1.35, -0.1, 0.2), at(crateWithFruit("#b84fd1", 0, 0, 0, 0.07), -1.0, 1.35 + 0.125, -0.1, 0.2));
  for (let i = 0; i < 4; i++) { const b = sph(0.05, "#ffd23f", { seg: 10 }); b.scale.set(0.5, 2.2, 0.5); b.position.set(-1.2 + i * 0.7, 2.2, -0.55); b.rotation.z = 0.3; g.add(b, at(rcyl(0.01, 0.01, 0.5, "#4b3a2a", { out: false }), -1.2 + i * 0.7, 2.55, -0.55)); }
  g.add(at(box(0.9, 0.42, 0.05, "#fff6e6", { r: 0.02 }), 1.0, 0.65, 0.58), at(plane(0.85, 0.38, textTex("FRESH\nFRUIT 2$", null, "#c0392b", 256, 160, { size: 50 }), { basic: true, transparent: true }), 1.0, 0.65, 0.61));
  g.add(at(rcyl(0.22, 0.18, 0.4, "#d9a468"), 1.55, 0.2, 0.9), at(rcyl(0.22, 0.18, 0.4, "#d9a468"), -1.6, 0.2, 0.85)); for (let i = 0; i < 9; i++) { g.add(at(sph(0.09, i % 2 ? "#ff8f1f" : "#e23b3b", { seg: 10 }), 1.55 + (rnd() - 0.5) * 0.2, 0.45 + (i > 5 ? 0.12 : 0), 0.9 + (rnd() - 0.5) * 0.2)); }
  g.position.set(x, 0, z); scene.add(g);
}
export function lamp(scene, x, z, side) { const g = new THREE.Group(); g.add(at(rcyl(0.07, 0.1, 4.2, "#2b3250"), 0, 2.1, 0), at(rcyl(0.2, 0.2, 0.1, "#2b3250"), 0, 0.06, 0), at(box(0.38, 0.5, 0.38, "#fff0c0", { emissive: "#ffd27a", ei: 1.6, r: 0.06 }), 0, 4.35, 0), at(box(0.5, 0.1, 0.5, "#2b3250", { r: 0.03 }), 0, 4.65, 0)); const gl = glow(0xffc873, 3.2, 0.7); gl.position.set(0, 4.35, 0); g.add(gl); g.position.set(x, 0, z); scene.add(g); }
export function barrel(x, z) { const g = new THREE.Group(); g.add(at(rcyl(0.38, 0.38, 0.9, "#a86a3c"), 0, 0.45, 0)); for (const y of [0.15, 0.75]) g.add(at(rcyl(0.395, 0.395, 0.06, "#3b3250"), 0, y, 0)); g.position.set(x, 0, z); return g; }
export function wheel(r) { const g = new THREE.Group(); g.add(tor(r, 0.04, "#6b4a30")); for (let i = 0; i < 6; i++) g.add(at(box(r * 2, 0.05, 0.05, "#8a5e3a", { out: false }), 0, 0, 0, 0, 0, (i / 6) * Math.PI)); g.add(sph(0.07, "#3b3250")); return g; }
export function cart(x, z, ry) { const g = new THREE.Group(); g.add(at(box(1.8, 0.45, 1.0, "#d86f4a", { r: 0.05 }), 0, 0.9, 0), at(box(1.9, 0.1, 1.1, "#8a5e3a", { r: 0.03 }), 0, 0.65, 0)); const w1 = wheel(0.5); w1.position.set(0, 0.5, 0.62); const w2 = wheel(0.5); w2.position.set(0, 0.5, -0.62); g.add(w1, w2); g.add(at(box(1.4, 0.05, 0.08, "#8a5e3a"), -1.5, 0.75, 0.3, 0, 0, 0.1), at(box(1.4, 0.05, 0.08, "#8a5e3a"), -1.5, 0.75, -0.3, 0, 0, 0.1)); for (let i = 0; i < 12; i++) g.add(at(sph(0.11, i % 3 ? "#ff8f1f" : "#ffd23f", { seg: 10 }), -0.6 + (i % 4) * 0.4, 1.2, -0.3 + Math.floor(i / 4) * 0.3)); g.position.set(x, 0, z); g.rotation.y = ry; return g; }
export function bicycle(x, z, ry) { const g = new THREE.Group(); for (const dx of [-0.55, 0.55]) { const w = tor(0.36, 0.025, "#1f2a55"); w.position.set(dx, 0.38, 0); g.add(w); } const bar = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy); const c = rcyl(0.02, 0.02, len, "#e84f4f", { out: false }); c.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); c.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; g.add(c); }; bar(-0.55, 0.38, -0.05, 0.9); bar(-0.05, 0.9, 0.5, 0.82); bar(-0.55, 0.38, 0.0, 0.38); bar(0.0, 0.38, -0.05, 0.9); bar(0.55, 0.38, 0.5, 0.82); bar(0.5, 0.82, 0.5, 1.05); bar(0.4, 1.05, 0.62, 1.05); g.add(at(box(0.26, 0.05, 0.1, "#2b3250"), -0.1, 0.96, 0)); g.add(at(box(0.5, 0.3, 0.4, "#f2b134", { r: 0.04 }), 0.78, 1.0, 0)); g.position.set(x, 0, z); g.rotation.y = ry; return g; }
export function tree(x, z, s = 1) { const g = new THREE.Group(); g.add(at(box(1.0, 0.5, 1.0, "#8a5e3a", { r: 0.06 }), 0, 0.25, 0), at(rcyl(0.14, 0.2, 2.2, "#7a4a36"), 0, 1.5, 0)); for (const [dx, dy, dz, r, c] of [[0, 3.3, 0, 1.3, "#46a96a"], [0.8, 2.9, 0.3, 0.95, "#5cc27d"], [-0.8, 3.0, -0.2, 1.0, "#3a9a5c"], [0.1, 4.0, 0.2, 0.9, "#5cc27d"]]) g.add(at(sph(r, c, { seg: 20 }), dx, dy, dz)); g.scale.setScalar(s); g.position.set(x, 0, z); return g; }

export function build({ scene, camera, chars, K }) {
  reseed(23);
  scene.background = new THREE.Color("#f6b88a"); scene.fog = new THREE.Fog("#f0b890", 20, 95); scene.add(skyDome([[0, "#3f86c0"], [0.42, "#8fc8d4"], [0.62, "#ffd9a0"], [1, "#ffb067"]]));
  scene.add(new THREE.HemisphereLight("#fff0d4", "#6a5aa0", 1.2));
  const sun = new THREE.DirectionalLight("#ffb257", 3.4); sun.position.set(-14, 9, -48); sun.target.position.set(0, 0, -6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 110; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; scene.add(sun, sun.target);
  scene.add(at(floor(60, 120, cobbleTex("#c98d60", "#b97a50", "#6a3d38", 60, 112)), 0, 0, -40));
  for (const s of [-1, 1]) scene.add(at(box(1.9, 0.16, 120, "#e3b98a", { r: 0.04 }), s * 3.75, 0.08, -40));
  // building rows
  const L = [[-1.5, 7.5, 6.2, 0, { sign: "BAKERY", aw: ["#e84f4f", "#fff6e6"] }], [-9, 7, 7.2, 2, { sign: "TEA & CO", aw: ["#2f9aa6", "#fff6e6"], brick: true }], [-17, 8, 8.5, 1, { sign: "BOOKS", aw: ["#f2b134", "#fff6e6"] }], [-26, 7, 7.0, 4, { sign: "CAFE", aw: ["#e84f4f", "#fff6e6"] }], [-35, 9, 7.5, 5, {}], [-44, 8, 7.2, 3, { brick: true }], [-53, 10, 8, 6, {}], [-62, 9, 7, 0, {}]];
  const R = [[-2.5, 8, 7.4, 4, { sign: "FRUIT", aw: ["#2f9aa6", "#fff6e6"] }], [-10, 7, 7.2, 3, { sign: "SPICES", aw: ["#e84f4f", "#fff6e6"], brick: true }], [-18, 9, 8.5, 5, { sign: "TAILOR", aw: ["#f2b134", "#fff6e6"] }], [-27, 7.5, 8.2, 1, { sign: "CHAI", aw: ["#2f9aa6", "#fff6e6"] }], [-36, 9, 8.5, 2, {}], [-45, 8, 7.2, 6, { brick: true }], [-54, 9.5, 8, 4, {}], [-63, 8.5, 7, 3, {}]];
  L.forEach(([z, h, w, p, o]) => building(scene, -1, z, w, h, p, o)); R.forEach(([z, h, w, p, o]) => building(scene, 1, z, w, h, p, o));
  // end block closing the street
  scene.add(at(box(40, 10, 3, "#d58a5e"), 0, 5, -75));
  // stalls, props
  stall(scene, -1.2, -3.2, ["#2f9aa6", "#fff6e6"]); stall(scene, 2.2, -9.5, ["#e84f4f", "#fff6e6"]); stall(scene, -2.0, -15.5, ["#f2b134", "#fff6e6"]);
  for (const [x, z] of [[-3.7, 3.4], [3.7, -5.2], [-3.7, -12], [3.7, -20], [-3.7, -24]]) lamp(scene, x, z);
  scene.add(barrel(3.4, 1.8), barrel(3.95, 2.4), barrel(-3.8, -6.8), cart(3.0, -1.4, -0.35), bicycle(-3.3, 1.2, 0.5), tree(3.6, 5.2, 1.0), tree(-3.8, -9.8, 0.9), bicycle(3.4, -14, -0.2));
  for (const [x, z, c] of [[3.9, -7.3, "#c98f58"], [3.4, -7.4, "#d9a468"], [3.65, -7.3, "#b98048"]]) scene.add(at(box(0.6, 0.5, 0.5, c, { r: 0.03 }), x, 0.4 + (x < 3.5 ? 0.0 : 0.0), z));
  for (const [x, z] of [[-3.6, -2.0], [3.6, -17]]) { const p = grp(at(rcyl(0.26, 0.2, 0.46, "#d86f4a"), 0, 0.23, 0)); for (let i = 0; i < 7; i++) p.add(at(sph(0.17, i % 2 ? "#4fb878" : "#2f9d62", { seg: 10 }), (rnd() - 0.5) * 0.35, 0.65 + rnd() * 0.3, (rnd() - 0.5) * 0.35)); for (let i = 0; i < 4; i++) p.add(at(sph(0.08, ["#ff6b6b", "#ffd166", "#ff9ecd"][i % 3], { seg: 8 }), (rnd() - 0.5) * 0.4, 0.95 + rnd() * 0.15, (rnd() - 0.5) * 0.4)); p.position.set(x, 0, z); scene.add(p); }
  // string lights + bunting across the street
  for (let i = 0; i < 6; i++) { const z = 2 - i * 5.4; bulbString(scene, new THREE.Vector3(-4.7, 6.1 + (i % 2) * 0.3, z), new THREE.Vector3(4.7, 6.1 + ((i + 1) % 2) * 0.3, z), 17, 1.0 + (i % 3) * 0.15, [0xffd27a, 0xffb85c][i % 2], 0.11); }
  for (let k = 0; k < 2; k++) { const z = -1 - k * 11; const p0 = new THREE.Vector3(-4.7, 5.0, z), p1 = new THREE.Vector3(4.7, 5.4, z); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, new THREE.Vector3(0, 4.1, z), p1]), 20, 0.012, 5), new THREE.MeshBasicMaterial({ color: 0x1b1530 })));
    for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18, x = -4.7 + 9.4 * t; const y = 5.0 + 0.4 * t - Math.sin(t * Math.PI) * 0.95; const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.2, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, -0.42)])), new THREE.MeshStandardMaterial({ color: ["#e84f4f", "#f2b134", "#2f9aa6", "#fff6e6", "#9b5de5"][i % 5], roughness: 1, side: THREE.DoubleSide })); tri.position.set(x, y, z); tri.castShadow = true; scene.add(tri); } }
  // laundry line
  { const z = -13.5; scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-4.6, 4.3, z), new THREE.Vector3(4.6, 4.9, z)), 2, 0.01, 4), new THREE.MeshBasicMaterial({ color: 0x1b1530 }))); [["#e84f4f", 0.9, 0.5], ["#fff6e6", 1.2, 0.6], ["#2f9aa6", 0.8, 0.5], ["#f2b134", 1.0, 0.55]].forEach(([c, w, h], i) => { const x = -3 + i * 1.9, y = 4.3 + (x + 4.6) * 0.065; scene.add(at(box(0.06, h, w, c, { r: 0.02 }), x, y - h / 2, z, 0.1)); }); }
  // far sun + haze
  const sky = plane(220, 70, skylineTex(2048, 512, { sky: [[0, "#4fa8c4"], [0.45, "#a9d2c8"], [0.72, "#ffd39a"], [1, "#ffb067"]], sun: [0.46, 0.7, 0.3, "rgba(255,238,190,1)"], layers: [{ color: "#e9a87c", base: 1.0, minW: 60, maxW: 130, minH: 40, maxH: 120, gap: 6, windows: 0, lit: "#fff" }] }), { basic: true, fog: false }); sky.position.set(0, 24, -105); scene.add(sky);
  const sg = glow(0xffd28a, 46, 0.85); sg.position.set(-18, 9, -100); scene.add(sg);
  const rimShaft = shaft("#ffd9a0", 4, 18, 0.16); rimShaft.position.set(-2.8, 7.4, -24); rimShaft.rotation.z = -0.45; rimShaft.rotation.x = -0.25; scene.add(rimShaft); const rs2 = shaft("#ffd9a0", 3, 16, 0.13); rs2.position.set(2.5, 7.2, -30); rs2.rotation.z = 0.42; rs2.rotation.x = -0.22; scene.add(rs2);
  const dg = new THREE.BufferGeometry(); const dp = []; for (let i = 0; i < 420; i++) dp.push((rnd() - 0.5) * 8, 0.5 + rnd() * 4.6, 6 - rnd() * 30); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe3a8, size: 0.08, map: glowTex(), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  const rashid = person(scene, chars.Rashid.tex, chars.Rashid.meta, 0.9, 0, -2.0, K, camera);
  return { persons: [rashid], cams: [
    { name: "street-hero", pos: [1.3, 1.5, 7.2], look: [-0.7, 1.9, -9], fov: 64, focus: 11, aperture: 0.00006, warm: 0.5 },
    { name: "stall-low", pos: [-0.2, 0.9, 1.6], look: [-1.3, 1.55, -4], fov: 70, focus: 5.8, aperture: 0.00012, warm: 0.5 },
    { name: "lights-up", pos: [0.6, 1.2, 3], look: [0.2, 4.4, -12], fov: 74, focus: 16, aperture: 0.00004, warm: 0.5 },
  ] };
}
