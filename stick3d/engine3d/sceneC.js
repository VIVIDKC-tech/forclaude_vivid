// LOCATION C: Train platform at dusk. Palette: violet/indigo dusk + warm lamp & window glow, teal/cream train, mustard safety strip.
import { THREE, box, sph, rcyl, tor, at, grp, ctex, tileTex, brickTex, plasterTex, gravelTex, textTex, skylineTex, glow, glowTex, plane, floor, person, reseed, rnd, tint, skyDome } from "./lib.js";

function trainCar(x, headDir = 1) {
  const g = new THREE.Group(); const L = 12, Wd = 2.9, Hh = 2.9, y0 = 0.75;
  g.add(at(box(L, Hh, Wd, "#efe6d2", { r: 0.32 }), 0, y0 + Hh / 2, 0));
  g.add(at(box(L + 0.02, 0.45, Wd + 0.04, "#1f7a8c", { r: 0.12 }), 0, y0 + 0.5, 0), at(box(L + 0.03, 0.1, Wd + 0.06, "#e84f4f", { r: 0.04 }), 0, y0 + 0.88, 0));
  g.add(at(box(L - 0.6, 0.18, Wd - 0.3, "#c9cdd9", { r: 0.08 }), 0, y0 + Hh + 0.1, 0));
  for (const ax of [-3.4, 0, 3.4]) g.add(at(box(1.5, 0.28, 1.0, "#aab0c4", { r: 0.08 }), ax, y0 + Hh + 0.32, 0));
  const pxs = [-4.3, -2.2, 2.2, 4.3];
  for (const wx of pxs) for (const s of [-1, 1]) { const zf = s * (Wd / 2 + 0.01); const frame = box(1.35, 1.0, 0.07, "#2b3250", { r: 0.07 }); frame.position.set(wx, y0 + 1.95, zf); g.add(frame); const gl = box(1.2, 0.85, 0.05, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.35, r: 0.06 }); gl.position.set(wx, y0 + 1.95, zf + s * 0.04); g.add(gl);
    if (rnd() < 0.85) { const ox = (rnd() - 0.5) * 0.5, col = ["#d9573c", "#2f9aa6", "#f2b134", "#9b5de5"][(rnd() * 4) | 0]; const hd = sph(0.13, "#6a3f52", { out: false, seg: 12 }); hd.position.set(wx + ox, y0 + 2.0, zf + s * 0.078); hd.scale.z = 0.12; const bd = sph(0.26, col, { out: false, seg: 12 }); bd.scale.set(1, 0.72, 0.12); bd.position.set(wx + ox, y0 + 1.7, zf + s * 0.078); g.add(hd, bd); } }
  for (const dx of [-0.0]) for (const s of [-1, 1]) { const zf = s * (Wd / 2 + 0.02); g.add(at(box(1.6, 2.35, 0.08, "#17657a", { r: 0.08 }), dx, y0 + 1.35, zf)); g.add(at(box(0.7, 1.0, 0.06, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.25 }), dx - 0.38, y0 + 1.75, zf + s * 0.05), at(box(0.7, 1.0, 0.06, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.25 }), dx + 0.38, y0 + 1.75, zf + s * 0.05), at(box(0.04, 2.2, 0.09, "#0e4552"), dx, y0 + 1.35, zf + s * 0.02)); }
  for (const bx of [-4.2, 4.2]) { g.add(at(box(2.4, 0.5, 1.9, "#2b2e45", { r: 0.1 }), bx, 0.55, 0)); for (const wx of [-0.7, 0.7]) for (const s of [-1, 1]) g.add(at(rcyl(0.42, 0.42, 0.12, "#6c7390", { out: true }), bx + wx, 0.42, s * 0.78, 0, Math.PI / 2)); }
  g.add(at(rcyl(0.12, 0.12, 0.8, "#2b2e45", { out: false }), headDir * (L / 2 + 0.4), 0.9, 0, 0, 0, Math.PI / 2));
  g.add(at(box(0.08, 2.0, 1.7, "#ffd58a", { out: false, emissive: "#ffc267", ei: 1.2 }), L / 2 + 0.01, y0 + 1.55, 0), at(box(0.1, 2.3, 2.0, "#17657a", { r: 0.08 }), L / 2 + 0.0, y0 + 1.5, 0, 0, 0, 0)); g.children[g.children.length - 2].position.x = L / 2 + 0.06; g.position.x = x; return g;
}
export function clockHang(x, y, z) { const g = new THREE.Group(); g.add(at(rcyl(0.02, 0.02, 0.8, "#2b3250", { out: false }), 0, 0.4, 0)); const body = rcyl(0.42, 0.42, 0.1, "#2b3250"); body.rotation.x = Math.PI / 2; body.position.y = -0.1; g.add(body); const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshBasicMaterial({ map: ctex(256, 256, (c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#1d1a3a"; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.fillRect(W / 2 + Math.sin(a) * 100 - 4, H / 2 - Math.cos(a) * 100 - 4, 8, 8); } c.lineCap = "round"; c.lineWidth = 9; c.strokeStyle = "#1d1a3a"; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 - 50, H / 2 + 20); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + 10, H / 2 - 80); c.stroke(); }) })); face.position.set(0, -0.1, 0.056); const f2 = face.clone(); f2.rotation.y = Math.PI; f2.position.z = -0.056; g.add(face, f2); g.position.set(x, y, z); return g; }
export function bench(x, z) { const g = new THREE.Group(); g.add(at(box(1.9, 0.08, 0.5, "#b07a4a", { r: 0.03 }), 0, 0.5, 0), at(box(1.9, 0.5, 0.07, "#b07a4a", { r: 0.03 }), 0, 0.85, -0.22), at(box(0.07, 0.5, 0.45, "#2b3250", { r: 0.02 }), -0.8, 0.25, 0), at(box(0.07, 0.5, 0.45, "#2b3250", { r: 0.02 }), 0.8, 0.25, 0)); g.position.set(x, 1.0, z); return g; }
export function vending(x, z) { const g = new THREE.Group(); g.add(at(box(1.1, 2.0, 0.8, "#e84f4f", { r: 0.07 }), 0, 1.0, 0), at(box(0.8, 1.2, 0.05, "#bfe6ff", { out: false, emissive: "#8fd0ff", ei: 1.0, r: 0.03 }), -0.08, 1.25, 0.41)); for (let i = 0; i < 12; i++) g.add(at(box(0.14, 0.2, 0.04, ["#ffd23f", "#9bd13f", "#ff8f1f", "#fff"][i % 4], { out: false }), -0.38 + (i % 4) * 0.2, 1.65 - Math.floor(i / 4) * 0.4, 0.45)); g.add(at(box(0.16, 0.5, 0.05, "#2b3250"), 0.42, 1.2, 0.41)); const gl = glow(0x9fd8ff, 3, 0.4); gl.position.set(0, 1.3, 0.9); g.add(gl); g.position.set(x, 1.0, z); return g; }
export function lampHang(scene, x, y, z) { const g = new THREE.Group(); g.add(at(rcyl(0.015, 0.015, 0.9, "#2b3250", { out: false }), 0, 0.45, 0), at(rcyl(0.06, 0.34, 0.3, "#2b3250"), 0, -0.1, 0), at(sph(0.13, "#fff2c8", { out: false, emissive: "#ffe29a", ei: 2.2 }), 0, -0.3, 0)); const gl = glow(0xffc873, 3.6, 0.75); gl.position.set(0, -0.3, 0); g.add(gl); g.position.set(x, y, z); scene.add(g); const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffb25e, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.3, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 1.02, z + 0.5); scene.add(pool); }

export function build({ scene, camera, chars, K }) {
  reseed(5);
  scene.background = new THREE.Color("#4a2d80"); scene.fog = new THREE.Fog("#6a3f93", 18, 95);
  scene.add(skyDome([[0, "#150f45"], [0.38, "#43277d"], [0.55, "#8b3f9a"], [0.7, "#e0607e"], [0.82, "#ff9a68"], [1, "#ffc27a"]], true));
  scene.add(new THREE.HemisphereLight("#9fa8ff", "#4d3680", 1.0));
  const moon = new THREE.DirectionalLight("#a9bcff", 1.9); moon.position.set(-12, 15, 9); moon.target.position.set(0, 0, 2); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60; moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03; scene.add(moon, moon.target);
  for (const [x, z] of [[-6, 3.6], [3, 3.6], [11, 3.6]]) { const p = new THREE.PointLight("#ffb25e", 11, 11, 1.8); p.position.set(x, 3.8, z); scene.add(p); }
  // tracks
  scene.add(at(floor(130, 14, gravelTex("#8a8aa6", 50, 6)), 0, 0.01, -4));
  for (const zc of [-1.6, -5.6]) { for (let i = -40; i < 44; i++) scene.add(at(box(0.3, 0.14, 2.9, "#5a4363", { r: 0.03, out: false }), i * 0.78, 0.12, zc)); for (const s of [-0.72, 0.72]) scene.add(at(box(130, 0.17, 0.12, "#c9cdd9", { r: 0.03 }), 0, 0.3, zc + s)); }
  // platform slab + tile surface
  scene.add(at(box(130, 1.0, 10.4, "#9a8fb8", { r: 0.05 }), 0, 0.5, 5.5));
  const top = floor(130, 10, tileTex("#9aa4c8", "#8792b8", "#5d6794", 4, 65, 5)); top.position.set(0, 1.002, 5.6); scene.add(top);
  const tact = floor(130, 0.8, ctex(256, 64, (g, W, H) => { g.fillStyle = "#f2b134"; g.fillRect(0, 0, W, H); g.fillStyle = "#d28a12"; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 4.5, 0, 7); g.fill(); } }, 65, 1)); tact.position.set(0, 1.006, 0.8); scene.add(tact, at(floor(130, 0.1, new THREE.Texture()), 0, 0.5, 0.05));
  scene.add(at(box(130, 0.05, 0.12, "#ffffff", { out: false }), 0, 1.012, 1.35));
  // back wall + signage
  const bw = plane(130, 6.2, tileTex("#33b3b5", "#2aa0a8", "#1b6f7d", 4, 90, 1.6)); bw.position.set(0, 3.1, 10.7); bw.rotation.y = Math.PI; scene.add(bw);
  scene.add(at(box(130, 3.4, 0.3, "#d9cfe8", { r: 0.04 }), 0, 4.5 + 0.5, 10.72));
  for (let i = -3; i <= 3; i++) { const x = i * 7.4; scene.add(at(box(2.0, 1.2, 0.08, "#fff6e6", { r: 0.04 }), x, 3.0, 10.5), at(plane(1.84, 1.05, ctex(256, 160, (g, W, H) => { const c = [["#e84f4f", "#fff6e6"], ["#243a73", "#f2b134"], ["#2f9aa6", "#fff6e6"], ["#f2b134", "#243a73"]][(i + 4) % 4]; g.fillStyle = c[0]; g.fillRect(0, 0, W, H); g.fillStyle = c[1]; g.beginPath(); g.arc(W * 0.3, H * 0.5, 40, 0, 7); g.fill(); g.fillRect(W * 0.55, 40, 80, 14); g.fillRect(W * 0.55, 70, 60, 14); g.fillRect(W * 0.55, 100, 70, 14); }), { basic: true }), x, 3.0, 10.45, Math.PI)); }
  scene.add(at(box(5.4, 1.0, 0.12, "#243a73", { r: 0.06 }), -7, 4.3, 10.45), at(plane(5.2, 0.92, textTex("RIVERSIDE", null, "#ffffff", 600, 110, { size: 90 }), { basic: true, transparent: true }), -7, 4.3, 10.38, Math.PI));
  // canopy
  scene.add(at(box(130, 0.28, 8.8, "#e9e2f5", { r: 0.06 }), 0, 4.9, 6.2), at(box(130, 0.5, 0.2, "#2f9aa6", { r: 0.05 }), 0, 4.78, 1.85));
  for (let i = -6; i <= 6; i++) { const x = i * 7; scene.add(at(box(0.42, 3.9, 0.42, "#e9e2f5", { r: 0.05 }), x, 2.95, 2.2), at(box(0.9, 0.3, 0.9, "#2f9aa6", { r: 0.05 }), x, 1.15, 2.2), at(box(0.12, 1.4, 0.1, "#2b3250", { r: 0.02 }), x + 0.0, 3.5, 2.5)); }
  for (let i = -7; i <= 6; i++) lampHang(scene, i * 7 + 3.5, 4.55, 4.3);
  for (const [x, t] of [[-12.5, "PLATFORM 2\n→ CITY CENTRE"], [4, "PLATFORM 2\n→ CITY CENTRE"]]) { scene.add(at(box(2.4, 0.9, 0.12, "#243a73", { r: 0.05 }), x, 4.0, 3.6), at(plane(2.3, 0.82, textTex(t, null, "#ffffff", 512, 190, { size: 50 }), { basic: true, transparent: true }), x, 4.0, 3.67)); }
  scene.add(clockHang(-3, 3.7, 3.0), clockHang(16, 3.7, 3.0));
  scene.add(bench(-9, 9.6), bench(-1, 9.6), bench(9, 9.6), vending(-4.5, 10.1), vending(13, 10.1));
  for (const x of [-12, 6]) { scene.add(at(rcyl(0.28, 0.24, 0.8, "#2b3250"), x, 1.4, 9.7), at(rcyl(0.3, 0.3, 0.08, "#e84f4f"), x, 1.84, 9.7)); }
  // plants in tubs
  for (const x of [-10.5, 1.5, 15]) { scene.add(at(box(0.9, 0.7, 0.9, "#c9cdd9", { r: 0.08 }), x, 1.35, 10.0)); for (let i = 0; i < 8; i++) scene.add(at(sph(0.28, i % 2 ? "#4fb878" : "#2f9d62", { seg: 12 }), x + (rnd() - 0.5) * 0.6, 2.0 + rnd() * 0.5, 10.0 + (rnd() - 0.5) * 0.5)); }
  // train (two cars, receding)
  scene.add(trainCar(-20), trainCar(-6.8), trainCar(6.4), trainCar(19.6));
  // catenary
  for (let i = -5; i <= 6; i++) { const x = i * 13; scene.add(at(box(0.3, 7.2, 0.3, "#3b3a58", { r: 0.04 }), x, 3.6, -8.6), at(box(0.2, 0.2, 7.2, "#3b3a58", { r: 0.03 }), x, 6.6, -5.0)); const sig = grp(at(box(0.5, 1.3, 0.35, "#1d1a3a", { r: 0.06 }), 0, 0, 0), at(sph(0.14, "#3ddc84", { out: false, emissive: "#3ddc84", ei: 2 }), 0, 0.35, 0.2), at(sph(0.14, "#5a1f2a", { out: false }), 0, -0.1, 0.2)); sig.position.set(x + 4, 2.4, -3.6); if (i % 2 === 0) { scene.add(sig); const gg = glow(0x3ddc84, 1.4, 0.8); gg.position.set(x + 4, 2.75, -3.4); scene.add(gg); } }
  for (const [z, y] of [[-1.6, 5.9], [-5.6, 5.9], [-1.6, 6.4]]) scene.add(at(box(130, 0.04, 0.04, "#2b2547", { out: false }), 0, y, z));
  // distant skyline
  const sky = plane(260, 50, skylineTex(2048, 400, { sky: [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0)"]], layers: [{ color: "#4b2f78", base: 0.78, minW: 60, maxW: 120, minH: 120, maxH: 280, gap: 6, windows: 0.3, lit: "#ffcf7a" }, { color: "#35205f", base: 0.95, minW: 70, maxW: 140, minH: 80, maxH: 200, gap: 14, windows: 0.4, lit: "#ffd98a" }] }), { basic: true, transparent: true, fog: false }); sky.position.set(0, 20, -78); scene.add(sky);
  const moonMesh = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: 0xfff1d2, fog: false })); moonMesh.position.set(-34, 46, -95); scene.add(moonMesh); const mg = glow(0xfff1d2, 30, 0.5); mg.position.copy(moonMesh.position); scene.add(mg);
  const dg = new THREE.BufferGeometry(); const dp = []; for (let i = 0; i < 260; i++) dp.push(-20 + rnd() * 40, 1.3 + rnd() * 3.4, -1 + rnd() * 10); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.07, map: glowTex(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  const sam = person(scene, chars.Sam.tex, chars.Sam.meta, 0.6, 1.0, 3.6, K, camera);
  return { persons: [sam], cams: [
    { name: "platform-hero", pos: [-4.2, 2.5, 6.4], look: [6, 2.1, -2.2], fov: 64, focus: 6, aperture: 0.00005, vig: 0.42 },
    { name: "edge-low", pos: [-3.5, 1.7, 3.8], look: [8, 2.15, -1.6], fov: 70, focus: 6, aperture: 0.00012, vig: 0.42 },
    { name: "canopy-reverse", pos: [9, 2.0, 5.0], look: [-4, 2.5, 9.6], fov: 72, focus: 9, aperture: 0.00008, vig: 0.42 },
  ] };
}
