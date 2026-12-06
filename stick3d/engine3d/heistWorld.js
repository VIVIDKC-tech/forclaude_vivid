// HEIST world: night city, neoclassical museum with clock tower, grand hall, laser grid, hatch + rope, zipline, props.
import { THREE, box, sph, rcyl, tor, at, grp, ctex, plane, textTex, tileTex, brickTex, plasterTex, glow, glowTex, shaft, floor, skyDome, reseed, rnd } from "./lib.js";
import { makeClockFace, setHands } from "./clock.js";

export const FLOOR = 0.25, ROOF = 12, HATCH = { x: 0, z: 0, s: 3.2 };
export const BAL = { y: 14.4 }; // balcony height; zipline start on its west edge
export const ZIP_A = new THREE.Vector3(-4.4, 15.9, 3.0), ZIP_B = new THREE.Vector3(-58, 6.4, 30);
export const PED = { x: 0, z: -12.5 };
export const BREAKER = { x: 5.15, z: -4.4 };
export const ROPE_TOP = new THREE.Vector3(0, 14.3, 0);

function extrudeFlat(w, d, holes, depth) { // horizontal slab w x d with rectangular holes, y from 0..depth
  const s = new THREE.Shape(); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  for (const [cx, cz, hw, hd] of holes) { const p = new THREE.Path(); p.moveTo(cx - hw / 2, cz - hd / 2); p.lineTo(cx - hw / 2, cz + hd / 2); p.lineTo(cx + hw / 2, cz + hd / 2); p.lineTo(cx + hw / 2, cz - hd / 2); p.closePath(); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; // shape y -> world -z (symmetric), depth -> +y
}
function extrudeWall(w, h, holes, depth) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); for (const [cx, y0, hw, hh] of holes) { const p = new THREE.Path(); p.moveTo(cx - hw / 2, y0); p.lineTo(cx - hw / 2, y0 + hh); p.lineTo(cx + hw / 2, y0 + hh); p.lineTo(cx + hw / 2, y0); p.closePath(); s.holes.push(p); } return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); }
function stoneMat(a = "#e9dcc0", b = "#dccfae", tile = 2.5) { const t = brickTex(a, b, "#b9a98a", 1, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / (tile * 0.8)); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); }
function winTex(seed) { reseed(seed); const t = ctex(256, 512, (g, W, H) => { g.fillStyle = "#111628"; g.fillRect(0, 0, W, H); const cols = 6, rows = 16, cw = W / cols, rh = H / rows; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const lit = rnd() < 0.42; g.fillStyle = lit ? (rnd() > 0.25 ? "#ffd27a" : "#9fd8ff") : "#1c2440"; g.fillRect(c * cw + 7, r * rh + 7, cw - 14, rh - 14); } }); return t; }

export function buildHeist(scene) {
  reseed(77); const H = { power: [], hands: [], faces: [] };
  scene.fog = new THREE.Fog("#141a36", 60, 340);
  H.dome = skyDome([[0, "#05061a"], [0.4, "#0f1642"], [0.62, "#2a2f6e"], [0.8, "#5a4a8c"], [1, "#a0709a"]], true); scene.add(H.dome);
  H.hemi = new THREE.HemisphereLight("#8aa0e6", "#232a46", 0.95); scene.add(H.hemi);
  const moon = H.moon = new THREE.DirectionalLight("#9db6ff", 1.5); moon.position.set(-70, 90, -50); moon.target.position.set(0, 0, 0); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 260; moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05; scene.add(moon, moon.target);
  // moon disc + halo
  const md = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: 0xfff3d6, fog: false })); md.position.set(-120, 150, -170); md.lookAt(0, 0, 0); scene.add(md); const mh = glow(0xbfd0ff, 70, 0.55); mh.position.copy(md.position); scene.add(mh);
  // ground + plaza
  scene.add(at(floor(900, 900, plasterTex("#161b30", 90, 90, 0.04)), 0, -0.02, 0));
  scene.add(at(floor(70, 60, tileTex("#aeb3c4", "#9aa0b6", "#5a6078", 4, 18, 15)), 0, 0.005, 52));
  scene.add(at(box(27, 0.25, 6, "#d9ccb0", { r: 0.02 }), 0, 0.125, 23));
  // ---------------- city
  const wts = [1, 2, 3, 4, 5, 6].map((i) => winTex(i * 13)); const line = { a: ZIP_A, b: ZIP_B };
  const distSeg = (x, z) => { const ax = line.a.x, az = line.a.z, bx = line.b.x, bz = line.b.z, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - (ax + dx * t), z - (az + dz * t)); };
  H.buildings = [];
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = 34 + Math.pow(rnd(), 0.8) * 190; const x = Math.cos(a) * r * 1.25, z = Math.sin(a) * r; if (Math.abs(x) < 24 && z > -26 && z < 70) continue; const w = 9 + rnd() * 14, d = 9 + rnd() * 14; if (Math.hypot(x - 0, z - 55) < 22) continue; const h0 = 14 + rnd() * 62 * (1.2 - Math.min(1, r / 240)); const dl = distSeg(x, z); const h = dl < 16 ? Math.min(h0, 4 + rnd() * 2) : h0; if (Math.hypot(x - ZIP_B.x, z - ZIP_B.z) < 16) continue;
    const tx = wts[i % 6].clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 9))); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    const m = box(w, h, d, "#232a48", { r: 0.2, map: tx, emissive: "#ffffff", ei: 0.9, t: 0.05 }); m.material.emissiveMap = tx; m.position.set(x, h / 2, z); m.castShadow = true; scene.add(m); H.buildings.push({ x, z, w, d, h });
    if (rnd() < 0.5) scene.add(at(box(0.3, 4 + rnd() * 6, 0.3, "#3b4268", { out: false }), x + (rnd() - 0.5) * w * 0.6, h + 2.5, z + (rnd() - 0.5) * d * 0.6));
  }
  // zipline landing building (low, with anchor pole)
  { const w = 14, d = 12, h = 3.2; scene.add(at(box(w, h, d, "#2b3354", { r: 0.2 }), ZIP_B.x - 2, h / 2, ZIP_B.z)); scene.add(at(box(0.4, 3.4, 0.4, "#aab0c4", { r: 0.05 }), ZIP_B.x, 3.2 + 1.7, ZIP_B.z)); }
  // plaza lamps
  for (const [x, z] of [[-9, 30], [9, 30], [-9, 44], [9, 44], [-16, 24], [16, 24], [-14, 56], [14, 56]]) { scene.add(at(rcyl(0.1, 0.14, 6, "#222a45"), x, 3, z), at(sph(0.32, "#fff2c8", { out: false, emissive: "#ffe29a", ei: 2.2 }), x, 6.2, z)); const g = glow(0xffd88a, 7, 0.65); g.position.set(x, 6.2, z); scene.add(g); }
  // fountain
  scene.add(at(rcyl(4.4, 4.6, 0.7, "#c9ccd8"), 0, 0.35, 44), at(rcyl(3.9, 3.9, 0.15, "#3a77b8", { out: false, emissive: "#2a5a98", ei: 0.6 }), 0, 0.62, 44), at(rcyl(0.5, 0.7, 1.6, "#d9dce8"), 0, 1.3, 44), at(sph(0.55, "#d9dce8"), 0, 2.3, 44));
  // ---------------- museum shell
  const stone = stoneMat();
  const addStone = (geo, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, stone); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m); const hull = box(0.01, 0.01, 0.01, "#000", { out: false }); return m; };
  for (const sx of [-1, 1]) { const m = box(1, ROOF, 40, "#e9dcc0", { r: 0.05 }); m.material = stone.clone(); m.material.map = stone.map.clone(); m.material.map.needsUpdate = true; m.position.set(sx * 12.5, ROOF / 2, 0); scene.add(m); }
  { const m = box(26, ROOF, 1, "#e9dcc0", { r: 0.05 }); m.material = stone; m.position.set(0, ROOF / 2, -19.5); scene.add(m); }
  { const fw = new THREE.Mesh(extrudeWall(26, ROOF, [[0, FLOOR, 4.4, 5.6]], 1.0), stone); fw.position.set(0, 0, 19); fw.castShadow = true; fw.receiveShadow = true; scene.add(fw); }
  scene.add(at(box(27, 0.25, 41, "#cfc3a8", { r: 0.02 }), 0, 0.125, 0));
  // roof slab with hatch hole + parapet
  { const roof = new THREE.Mesh(extrudeFlat(26, 40, [[HATCH.x, HATCH.z, HATCH.s, HATCH.s]], 0.5), new THREE.MeshStandardMaterial({ map: plasterTex("#464e72", 12, 20, 0.1), roughness: 0.95 })); roof.position.y = ROOF - 0.5; roof.castShadow = true; roof.receiveShadow = true; scene.add(roof); }
  for (const [x, z, w, d] of [[0, 19.75, 27, 0.5], [0, -19.75, 27, 0.5], [-13.25, 0, 0.5, 40], [13.25, 0, 0.5, 40]]) scene.add(at(box(w, 0.9, d, "#d9ccb0", { r: 0.04 }), x, ROOF + 0.45, z));
  { const ct = new THREE.Mesh(extrudeFlat(24, 38, [[HATCH.x, HATCH.z, HATCH.s, HATCH.s]], 0.05), new THREE.MeshStandardMaterial({ map: tileTex('#efe6d0', '#e3d8bc', '#b9ab8a', 2, 8, 14, 256), roughness: 0.9 })); ct.position.y = ROOF - 0.55; ct.receiveShadow = true; scene.add(ct); for (const z of [-15, -9, -3, 3, 9, 15]) scene.add(at(box(24, 0.35, 0.6, '#d9ccb0', { r: 0.04 }), 0, ROOF - 0.72, z)); }
  for (const [x, z, sx, sz] of [[0, -HATCH.s / 2 - 0.12, HATCH.s + 0.5, 0.24], [0, HATCH.s / 2 + 0.12, HATCH.s + 0.5, 0.24], [-HATCH.s / 2 - 0.12, 0, 0.24, HATCH.s], [HATCH.s / 2 + 0.12, 0, 0.24, HATCH.s]]) scene.add(at(box(sx, 0.3, sz, "#7a84a8", { r: 0.03 }), x, ROOF + 0.15, z));
  { const tank = grp(at(rcyl(1.3, 1.3, 2.4, "#6a738f"), 0, 1.5, 0), at(rcyl(0.04, 1.35, 0.9, "#4a5378"), 0, 3.15, 0), ...[-0.9, 0.9].map((s) => at(box(0.18, 1.0, 0.18, "#8a93b8", { r: 0.03 }), s, 0.5, 0))); tank.position.set(-9, ROOF, -12); scene.add(tank); }
  for (const [x, z, s] of [[8, 10, 1.4], [-8, 8, 1.1], [9, -10, 1.6], [-10, -6, 1.2], [3, 14, 1.0]]) scene.add(at(box(1.6 * s, 0.9 * s, 1.2 * s, "#7a84a8", { r: 0.08 }), x, ROOF + 0.45 * s, z), at(rcyl(0.3 * s, 0.3 * s, 0.4, "#aab0c4"), x, ROOF + 0.9 * s + 0.2, z));
  for (const [x, z] of [[11, -16], [-11, 14], [10, 4]]) { scene.add(at(rcyl(0.04, 0.05, 5.0, "#8a93b8", { out: false }), x, ROOF + 2.5, z)); scene.add(at(box(1.2, 0.05, 0.05, "#8a93b8", { out: false }), x, ROOF + 4.2, z)); scene.add(at(box(0.9, 0.05, 0.05, "#8a93b8", { out: false }), x, ROOF + 3.4, z)); const g = glow(0xff2a3a, 0.7, 0.9); g.position.set(x, ROOF + 5.1, z); scene.add(g); }
  scene.add(at(box(3.0, 2.4, 2.4, "#8a93b8", { r: 0.1 }), 9.5, ROOF + 1.2, 14), at(box(0.9, 1.9, 0.12, "#3a4160", { r: 0.03 }), 9.5, ROOF + 0.95, 12.76));
  // hatch lid hinged at the -z edge, opens away from the tower
  { const hinge = new THREE.Group(); hinge.position.set(0, ROOF, -HATCH.s / 2); scene.add(hinge); const lid = box(HATCH.s + 0.3, 0.16, HATCH.s + 0.3, "#5a6388", { r: 0.04 }); lid.position.set(0, 0.08, (HATCH.s + 0.3) / 2 - 0.1); hinge.add(lid); lid.add(at(box(0.9, 0.06, 0.1, "#e0b34a", { r: 0.02 }), 0, 0.12, 1.2)); H.hatch = hinge; }
  // ---------------- facade: porch, columns, entablature, pediment
  for (let i = 0; i < 6; i++) { const x = [-11.2, -7, -3.4, 3.4, 7, 11.2][i]; const col = grp(at(rcyl(0.7, 0.7, 0.5, "#ecebf2"), 0, 0.25, 0), at(rcyl(0.5, 0.56, 9.2, "#f4f3fa"), 0, 5.1, 0), at(box(1.5, 0.45, 1.5, "#ecebf2", { r: 0.05 }), 0, 9.9, 0)); col.position.set(x, 0.25, 22.4); scene.add(col); }
  scene.add(at(box(27, 1.5, 5, "#e9dcc0", { r: 0.05 }), 0, 11.0 - 0.25, 21.5));
  { const sh = new THREE.Shape(); sh.moveTo(-13.7, 0); sh.lineTo(13.7, 0); sh.lineTo(0, 3.4); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4.8, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#e0d2b2", roughness: 0.9 })); m.position.set(0, 11.5, 19.2); m.castShadow = true; scene.add(m);
    scene.add(at(sph(0.9, "#e0b34a"), 0, 13.2, 24.1), at(plane(4.5, 0.9, textTex("GRAND MUSEUM", null, "#6a5a3a", 700, 120, { size: 82 }), { basic: true, transparent: true }), 0, 11.0, 24.05)); }
  H.facadeSpots = []; for (const [x, tx, ty] of [[-9, -6, 6], [9, 6, 6], [0, 0, 17]]) { const sp = new THREE.SpotLight('#ffd89a', 150, 90, 0.5, 0.7, 1.4); sp.position.set(x, 1.0, 42); sp.target.position.set(tx, ty, 22); scene.add(sp, sp.target); H.facadeSpots.push(sp); }
  // door leaves (cracked open outward)
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 2.2, FLOOR, 19.55); piv.rotation.y = -s * 0.95; scene.add(piv); const leaf = box(2.2, 5.5, 0.3, "#4a2f22", { r: 0.04 }); leaf.position.set(-s * 1.1, 2.75, 0); piv.add(leaf); leaf.add(at(box(1.5, 4.2, 0.06, "#6a4330", { r: 0.02 }), 0, 0, s > 0 ? 0.17 : 0.17), at(sph(0.1, "#e0b34a", { out: false }), -s * 0.85, 0, 0.22)); }
  // facade floodlights (switch off with the power)
  H.flood = []; for (const x of [-10, -5, 5, 10]) { const sh = shaft("#ffe2a8", 3.4, 11, 0.17); sh.position.set(x, 0.4, 26.5); sh.rotation.x = 0.0; sh.rotation.z = 0; scene.add(sh); const g = glow(0xffe2a8, 4, 0.7); g.position.set(x, 0.5, 26.5); scene.add(g); H.flood.push(sh, g); }
  // ---------------- clock tower (adjacent to the hatch), four faces, balcony, stairs, spire
  { const tw = box(6, 9, 6, "#e5d7b8", { r: 0.08, t: 0.05 }); tw.material = stone.clone(); tw.position.set(0, ROOF + 4.5, 6); scene.add(tw); scene.add(at(box(6.8, 0.5, 6.8, "#d9ccb0", { r: 0.05 }), 0, ROOF + 9.25, 6));
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(5.0, 4.2, 4), new THREE.MeshStandardMaterial({ color: "#2a6f78", roughness: 0.7 })); pyr.rotation.y = Math.PI / 4; pyr.position.set(0, ROOF + 11.6, 6); pyr.castShadow = true; scene.add(pyr); scene.add(at(sph(0.28, "#e0b34a"), 0, ROOF + 13.9, 6), at(rcyl(0.04, 0.06, 1.2, "#e0b34a", { out: false }), 0, ROOF + 14.4, 6));
    for (const [ang, x, z] of [[0, 0, 9.06], [Math.PI, 0, 2.94], [Math.PI / 2, 3.06, 6], [-Math.PI / 2, -3.06, 6]]) { const f = makeClockFace(2.1); f.group.position.set(x, 17.4, z); f.group.rotation.y = ang; scene.add(f.group); H.faces.push(f.hands); }
    // balcony ring + railings (west landing left open for the stairs)
    for (const [x, z, w, d] of [[-3.6, 6, 1.2, 8.4], [3.6, 6, 1.2, 8.4], [0, 2.4, 6, 1.2], [0, 9.6, 6, 1.2]]) scene.add(at(box(w, 0.25, d, "#d9ccb0", { r: 0.04 }), x, BAL.y - 0.125, z));
    for (let i = 0; i <= 12; i++) { const z = 1.8 + i * 0.7, hide = z < 4.4; if (!hide) scene.add(at(box(0.07, 1.0, 0.07, "#2a3156", { out: false }), -4.2, BAL.y + 0.5, z)); scene.add(at(box(0.07, 1.0, 0.07, "#2a3156", { out: false }), 4.2, BAL.y + 0.5, z)); }
    scene.add(at(box(0.08, 0.08, 6.0, "#2a3156", { out: false }), -4.2, BAL.y + 1.0, 7.3), at(box(0.08, 0.08, 8.4, "#2a3156", { out: false }), 4.2, BAL.y + 1.0, 6), at(box(8.4, 0.08, 0.08, "#2a3156", { out: false }), 0, BAL.y + 1.0, 10.2));
    for (let i = 0; i < 6; i++) scene.add(at(box(1.3, 0.4 * (i + 1), 0.5, "#cfc3a8", { r: 0.02 }), -3.5, ROOF + 0.2 * (i + 1), -0.95 + 0.5 * i));
    // zipline gantry on the west landing
    scene.add(at(box(0.12, 2.0, 0.12, "#2a3156", { r: 0.02 }), -4.35, BAL.y + 1.0, 2.2), at(box(0.12, 2.0, 0.12, "#2a3156", { r: 0.02 }), -4.35, BAL.y + 1.0, 3.8), at(box(0.12, 0.12, 1.8, "#2a3156", { r: 0.02 }), -4.35, BAL.y + 1.9, 3.0)); }
  // zipline cable
  { const dir = new THREE.Vector3().subVectors(ZIP_B, ZIP_A), len = dir.length(); const cab = rcyl(0.025, 0.025, len, "#cfd4e6", { out: false }); cab.position.copy(ZIP_A).addScaledVector(dir, 0.5); cab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); scene.add(cab); H.zipDir = dir.clone().normalize(); H.zipLen = len; }
  // roof gear: rope A-frame over the hatch, breaker box, rope coil
  scene.add(at(box(0.16, 2.6, 0.16, "#8a93b8", { r: 0.03 }), -2.0, ROOF + 1.3, 0), at(box(0.16, 2.6, 0.16, "#8a93b8", { r: 0.03 }), 2.0, ROOF + 1.3, 0), at(box(4.16, 0.16, 0.16, "#8a93b8", { r: 0.03 }), 0, ROOF + 2.5, 0), at(rcyl(0.1, 0.1, 0.1, "#e0b34a", { out: false }), 0, ROOF + 2.4, 0, 0, Math.PI / 2));
  { const rope = rcyl(0.035, 0.035, 14.0, "#d9b46a", { out: true }); rope.position.set(0, ROOF + 2.3 - 7.0 - 0.0, 0); scene.add(rope); H.rope = rope; scene.add(at(tor(0.4, 0.08, "#d9b46a", { out: false }), 2.6, ROOF + 0.12, -1.2, 0, Math.PI / 2)); }
  { const bx = grp(at(box(1.4, 1.9, 0.5, "#6a738f", { r: 0.05 }), 0, 0.95, 0), at(box(1.0, 1.3, 0.05, "#2a3156", { out: false }), 0, 1.0, 0.27), at(sph(0.08, "#e84f4f", { out: false, emissive: "#e84f4f", ei: 2 }), 0.3, 1.55, 0.31)); bx.position.set(BREAKER.x, ROOF, BREAKER.z); scene.add(bx); const lever = new THREE.Group(); lever.position.set(-0.1, 1.0, 0.32); lever.add(at(rcyl(0.04, 0.04, 0.5, "#f2b134", { out: false }), 0, 0.2, 0)); lever.add(at(sph(0.09, "#e84f4f", { out: false }), 0, 0.46, 0)); bx.add(lever); H.lever = lever; H.breakerGlow = glow(0x8fd0ff, 1.2, 0); H.breakerGlow.position.set(BREAKER.x, ROOF + 1.1, BREAKER.z + 0.6); scene.add(H.breakerGlow); }
  // ---------------- grand hall interior
  const FL = FLOOR + 0.005;
  scene.add(at(floor(24, 38, tileTex("#efe9d8", "#262d4a", "#12162a", 2, 10, 16, 256)), 0, FL, 0));
  scene.add(at(box(3.2, 0.03, 36, "#8d1f2f", { r: 0.01, out: false }), 0, FL + 0.015, 0), at(box(3.5, 0.025, 36, "#e0b34a", { out: false }), 0, FL + 0.01, 0));
  for (const sx of [-1, 1]) for (const z of [-15, -9, -3, 3, 9, 15]) { const c = grp(at(rcyl(0.7, 0.7, 0.45, "#ecebf2"), 0, 0.225, 0), at(rcyl(0.5, 0.56, 10.0, "#f4f3fa"), 0, 5.4, 0), at(box(1.5, 0.5, 1.5, "#ecebf2", { r: 0.05 }), 0, 10.7, 0)); c.position.set(sx * 7.5, FLOOR, z); scene.add(c); }
  const arts = [["#c0392b", "#f2b134", "#243a73"], ["#2f9aa6", "#fff6e6", "#c0392b"], ["#243a73", "#f2b134", "#e84f4f"], ["#5cc59b", "#243a73", "#fff6e6"], ["#f2b134", "#c0392b", "#243a73"]];
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -12 + i * 6, a = arts[(i + (sx > 0 ? 2 : 0)) % 5]; const fr = grp(at(box(0.16, 3.4, 4.4, "#caa24a", { r: 0.04 }), 0, 0, 0), at(plane(4.0, 3.0, ctex(256, 192, (g, W, H) => { g.fillStyle = a[0]; g.fillRect(0, 0, W, H); g.fillStyle = a[1]; g.beginPath(); g.arc(W * 0.35, H * 0.5, 54, 0, 7); g.fill(); g.fillStyle = a[2]; g.fillRect(W * 0.55, H * 0.25, 70, 100); g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(10, H - 24); g.bezierCurveTo(70, H - 90, 150, H - 10, W - 10, H - 70); g.stroke(); }), { basic: true }), 0.09, 0, 0, 0, 0, 0)); fr.children[1].rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; fr.children[1].position.set(-sx * 0.09, 0, 0); fr.position.set(sx * 11.85, 5.0, z); scene.add(fr); }
  // statues (marble figures on plinths) facing the aisle, with splat anchor points
  H.statues = []; for (const sx of [-1, 1]) for (const z of [-9, -3, 3]) { const g = new THREE.Group(); g.position.set(sx * 9.2, FLOOR, z); g.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g); const mar = "#ecebf4";
    g.add(at(box(1.4, 0.25, 1.4, "#cfcbe0", { r: 0.04 }), 0, 0.125, 0), at(box(1.15, 0.95, 1.15, "#e0ddee", { r: 0.05 }), 0, 0.72, 0), at(box(1.3, 0.14, 1.3, "#cfcbe0", { r: 0.03 }), 0, 1.25, 0));
    g.add(at(rcyl(0.18, 0.42, 1.35, mar), 0, 2.0, 0), at(rcyl(0.3, 0.2, 0.85, mar), 0, 3.0, 0), at(rcyl(0.09, 0.12, 0.28, mar), 0, 3.5, 0), at(sph(0.25, mar), 0, 3.82, 0), at(tor(0.23, 0.03, "#caa24a", { out: false, seg: 18 }), 0, 3.95, 0, 0, Math.PI / 2 - 0.2));
    const armUp = (z % 2 === 0) ? 1 : -1; g.add(at(rcyl(0.07, 0.09, 0.75, mar), 0.46 * armUp, 3.45, 0.05, 0, 0, -0.75 * armUp), at(sph(0.1, mar), 0.76 * armUp, 3.92, 0.05), at(rcyl(0.07, 0.09, 0.7, mar), -0.34 * armUp, 2.85, 0.2, 0, 0, 0.35 * armUp), at(sph(0.09, mar), -0.52 * armUp, 2.55, 0.22));
    if (z === -3) g.add(at(sph(0.2, "#e0b34a"), 0.76 * armUp, 4.18, 0.05)); else if (z === 3) g.add(at(rcyl(0.03, 0.03, 0.9, "#8a6a2f", { out: false }), 0.76 * armUp, 4.3, 0.05));
    g.userData.splat = [[0.0, 3.0, 0.32], [-0.14, 2.5, 0.38], [0.16, 3.82, 0.22], [0.1, 2.0, 0.42], [-0.2, 3.35, 0.2], [0.14, 1.6, 0.4], [-0.1, 3.6, 0.15]]; H.statues.push(g); }

  // pedestal with glass dome and the Golden Chronometer
  { const p = grp(at(box(1.5, 1.2, 1.5, "#d9d6e6", { r: 0.05 }), 0, 0.6, 0), at(box(1.7, 0.18, 1.7, "#caa24a", { r: 0.03 }), 0, 1.29, 0), at(rcyl(0.62, 0.66, 0.08, "#e0b34a"), 0, 1.42, 0)); p.position.set(PED.x, FLOOR, PED.z); scene.add(p); H.pedestal = p;
    p.add(at(rcyl(0.5, 0.5, 0.1, "#8d1f2f", { out: false }), 0, 1.51, 0));
    const watch = new THREE.Group(); watch.position.set(0, 1.76, 0); p.add(watch); const wf = makeClockFace(0.34, "#f2c14a"); wf.group.rotation.x = -0.75; wf.group.position.y = 0.0; watch.add(wf.group); watch.add(at(tor(0.33, 0.06, "#f2c14a", { seg: 36 }), 0, 0, 0, 0, -0.75)); const crown = rcyl(0.05, 0.05, 0.12, "#f2c14a"); crown.position.set(0, 0.3, 0.2); watch.add(crown); watch.add(at(tor(0.07, 0.02, "#f2c14a", { out: false, seg: 14 }), 0, 0.38, 0.12, 0, Math.PI / 2 - 0.75));
    H.watch = watch; H.watchHands = wf.hands;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#cfe9ff", transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); dome.renderOrder = 6; const domeG = new THREE.Group(); domeG.add(dome); domeG.add(at(tor(0.62, 0.03, "#e0b34a", { out: false }), 0, 0, 0, 0, Math.PI / 2)); domeG.position.set(0, 1.5, 0); p.add(domeG); H.dome3 = domeG;
    const sp = shaft("#ffefc0", 1.7, 10.5, 0.22); sp.position.set(PED.x, FLOOR + 10.8, PED.z); scene.add(sp); H.pedShaft = sp; }
  // chandeliers
  H.chand = []; for (const z of [10, -6, -15]) { const c = grp(at(rcyl(0.03, 0.03, 2.6, "#caa24a", { out: false }), 0, 1.3, 0), at(tor(1.3, 0.06, "#caa24a", { out: false }), 0, 0, 0, 0, Math.PI / 2), at(tor(0.8, 0.05, "#caa24a", { out: false }), 0, -0.4, 0, 0, Math.PI / 2)); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const bl = sph(0.1, "#fff6d8", { out: false, emissive: "#ffe9b0", ei: 2.2 }); bl.position.set(Math.cos(a) * 1.3, 0.12, Math.sin(a) * 1.3); c.add(bl); } c.add(at(sph(0.28, "#fff6d8", { out: false, emissive: "#ffe9b0", ei: 2 }), 0, -0.55, 0)); const g = glow(0xffe0a0, 5, 0.65); g.position.set(0, -0.2, 0); c.add(g); c.position.set(0, 8.8, z); scene.add(c); H.chand.push(c, g); }
  // laser grid
  H.lasers = [];
  const laser = (a, b, w = 0.014) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length(); const g = new THREE.Group(); const core = new THREE.Mesh(new THREE.CylinderGeometry(w, w, L, 6), new THREE.MeshBasicMaterial({ color: 0xffd6d6, fog: false })); const halo = new THREE.Mesh(new THREE.CylinderGeometry(w * 4, w * 4, L, 8), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(core, halo); g.position.copy(A).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); scene.add(g); H.lasers.push(g); const e = glow(0xff2a3a, 0.5, 0.9); e.position.copy(A); scene.add(e); return g; };
  const yF = (h) => FLOOR + h; for (const h of [0.95, 1.4, 1.85, 2.3]) laser([-6.9, yF(h), -4.2], [6.9, yF(h), -4.2]);
  laser([-6.9, yF(0.42), -6.0], [6.9, yF(0.42), -6.0]);
  for (const x of [0.42, 1.42, 2.42, 3.42, 4.42, 5.42]) for (const s of [-1, 1]) laser([s * x, yF(0), -7.6], [s * x, yF(3.6), -7.6], 0.012);
  laser([-6.9, yF(2.6), -9.4], [6.9, yF(3.5), -9.4]); laser([-6.9, yF(3.5), -9.4], [6.9, yF(2.6), -9.4]);
  for (const [h, z] of [[0.95, -4.2], [0.42, -6.0], [1.4, -4.2], [1.85, -4.2], [2.3, -4.2]]) for (const s of [-1, 1]) scene.add(at(box(0.2, 0.2, 0.2, "#2a3156", { r: 0.03 }), s * 7.0, yF(h), z));
  // security cameras
  H.cams = []; for (const [x, z] of [[-7.5, -3], [7.5, -9], [-7.5, 9]]) { const c = grp(at(box(0.4, 0.28, 0.6, "#2a3156", { r: 0.05 }), 0, 0, 0.2), at(sph(0.05, "#ff2a3a", { out: false, emissive: "#ff2a3a", ei: 3 }), 0.12, 0.05, 0.5)); c.position.set(x, 7.6, z); scene.add(c); H.cams.push(c); }
  // guard desk
  { const d = grp(at(box(2.2, 0.95, 0.9, "#5a3a28", { r: 0.04 }), 0, 0.475, 0), at(box(1.0, 0.7, 0.06, "#101424", { r: 0.02 }), 0.4, 1.35, -0.1), at(plane(0.92, 0.62, ctex(256, 160, (g, W, H) => { g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { g.fillStyle = ["#3b6b9a", "#2f8f6a", "#8a6a2f", "#6a3b8a"][i]; g.fillRect(8 + (i % 2) * 120, 8 + Math.floor(i / 2) * 74, 112, 66); g.fillStyle = "#0b1020"; g.fillRect(30 + (i % 2) * 120, 28 + Math.floor(i / 2) * 74, 40, 16); } }), { basic: true }), 0.4, 1.35, -0.065, 0)); d.position.set(6.8, FLOOR, 13.6); scene.add(d); const lamp = grp(at(rcyl(0.03, 0.05, 0.45, "#caa24a"), 0, 0.22, 0), at(rcyl(0.04, 0.22, 0.22, "#2f9aa6"), 0, 0.5, 0)); lamp.position.set(-0.7, 0.95, 0); d.add(lamp); H.desk = d; }
  // power-controlled lights
  H.lights = [[0, 9, 8], [0, 9, -4], [0, 9, -13]].map(([x, y, z]) => { const l = new THREE.PointLight("#ffe3b0", 22, 26, 1.7); l.position.set(x, y, z); scene.add(l); return l; });
  H.pedSpot = new THREE.SpotLight("#fff1cc", 70, 20, 0.34, 0.5, 1.4); H.pedSpot.position.set(PED.x + 1.6, 10.5, PED.z + 2.6); H.pedSpot.target.position.set(PED.x, 1.7, PED.z); H.pedSpot.castShadow = true; H.pedSpot.shadow.mapSize.set(1024, 1024); scene.add(H.pedSpot, H.pedSpot.target);
  H.alarm = [[-10, 9, 0], [10, 9, -6]].map(([x, y, z]) => { const l = new THREE.PointLight("#ff1f2f", 0, 30, 1.2); l.position.set(x, y, z); scene.add(l); const b = grp(at(box(0.5, 0.5, 0.5, "#3a1018", { r: 0.1 }), 0, 0, 0), at(sph(0.28, "#ff2a3a", { out: false, emissive: "#ff2a3a", ei: 0 }), 0, 0.05, 0)); b.position.set(x * 0.98, 9, z); scene.add(b); return { l, b, bulb: b.children[1] }; });
  H.alarmGlow = [glow(0xff2a3a, 8, 0), glow(0xff2a3a, 8, 0)]; H.alarmGlow[0].position.set(-11.6, 9, 0); H.alarmGlow[1].position.set(11.6, 9, -6); scene.add(...H.alarmGlow);
  // moonbeam through the open hatch
  H.moonbeam = shaft("#a9c0ff", 3.0, 11.4, 0.2); H.moonbeam.position.set(0, ROOF - 0.2, 0); H.moonbeam.visible = false; scene.add(H.moonbeam);
  // props for acting
  H.mug = grp(at(rcyl(0.07, 0.06, 0.13, "#f4efe6"), 0, 0, 0), at(tor(0.04, 0.012, "#f4efe6", { out: false, seg: 12 }), 0.08, 0, 0), at(rcyl(0.062, 0.062, 0.01, "#7a4a2a", { out: false }), 0, 0.05, 0)); scene.add(H.mug);
  H.flash = grp(at(rcyl(0.05, 0.04, 0.3, "#2a3156"), 0, 0, 0), at(rcyl(0.07, 0.05, 0.1, "#cfd4e6"), 0, 0.2, 0)); { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); cone.position.y = 3.7; H.flash.add(cone); H.flashCone = cone; } scene.add(H.flash);
  H.blaster = grp(at(box(0.36, 0.2, 0.11, "#f08a24", { r: 0.04 }), 0.12, 0, 0), at(rcyl(0.05, 0.05, 0.3, "#2f9aa6"), 0.42, 0.04, 0, 0, 0, Math.PI / 2), at(box(0.08, 0.2, 0.08, "#e84f4f", { r: 0.02 }), 0.0, -0.17, 0), at(box(0.1, 0.07, 0.06, "#243a73", { r: 0.02 }), 0.25, 0.14, 0), at(rcyl(0.06, 0.06, 0.1, "#fff6e6", { out: false }), 0.6, 0.04, 0, 0, 0, Math.PI / 2)); scene.add(H.blaster);
  H.card = grp(at(box(0.24, 0.005, 0.16, "#fffdf2", { r: 0.002 }), 0, 0, 0), at(plane(0.22, 0.14, textTex("THANKS FOR\nTHE TIME", "#fffdf2", "#243a73", 256, 160, { size: 42, weight: 900 }), { basic: true }), 0, 0.004, 0, 0, -Math.PI / 2)); scene.add(H.card);
  H.darts = []; for (let i = 0; i < 36; i++) { const d = grp(at(rcyl(0.05, 0.05, 0.42, "#f2b134", { out: false }), 0, 0, 0, 0, 0, Math.PI / 2), at(sph(0.085, "#e84f4f", { out: false, seg: 10 }), 0.26, 0, 0), at(rcyl(0.03, 0.085, 0.14, "#2f9aa6", { out: false }), -0.26, 0, 0, 0, 0, Math.PI / 2)); d.visible = false; scene.add(d); H.darts.push(d); }
  H.splats = []; for (const st of H.statues) st.userData.splatMeshes = st.userData.splat.map((p, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.3 + 0.07 * (i % 3), 24), new THREE.MeshBasicMaterial({ color: ["#ff4fa3", "#ffd23f", "#3fd0ff", "#7cff6b", "#b84fd1"][i % 5], side: THREE.DoubleSide })); m.position.set(...p); m.visible = false; st.add(m); H.splats.push(m); return m; });
  // steam / dust / fireworks pools
  H.steam = []; { const gt = glowTex(); for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); H.steam.push(s); } }
  { const N = 14 * 110; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); H.fw = new THREE.Points(g, new THREE.PointsMaterial({ size: 5.5, vertexColors: true, map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true })); H.fw.frustumCulled = false; scene.add(H.fw); H.fwN = N; }
  { const dg = new THREE.BufferGeometry(); const dp = []; for (let i = 0; i < 400; i++) dp.push((rnd() - 0.5) * 22, 0.6 + rnd() * 9, (rnd() - 0.5) * 36); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); H.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffefc8, size: 0.06, map: glowTex(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(H.dust); }
  // zip handle (pulley + bar)
  H.handle = grp(at(rcyl(0.12, 0.12, 0.06, "#cfd4e6"), 0, 0, 0, 0, Math.PI / 2), at(box(0.06, 0.5, 0.06, "#2a3156", { r: 0.02 }), 0, -0.3, 0), at(box(0.06, 0.06, 1.5, "#e0b34a", { r: 0.02 }), 0, -0.56, 0)); scene.add(H.handle);
  return H;
}
export { setHands };
