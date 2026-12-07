// BUBBLE WRAP world: five NEW locations on one ground plane, joined by in-motion dissolves.
// LAYOUT (metres, each location centred at x = ZX[zone])
//  GARAGE   x=0   : floor y0, x -4..4, z -3.5..3.5, open garage door at z=+3.5. Island workbench top y=0.92 at (0,-1.2) 2.4x0.9.
//                   engineers stand behind it at z=-1.95. Box stack (packaging) right (2.6,-1.6). Calendar back-left (-2.5,1.8,-3.45).
//  LIVING   x=40  : 1957 living room, back wall z=-3.0 covered in bubble wallpaper; hero 3D bubble panel x 37.9..40.9, y 0.5..2.5.
//  GREEN    x=80  : greenhouse, glass back wall z=-2.2; hero pane x 79.4..81.8, y 0.9..2.4 gets wrapped.
//  DOCK     x=120 : IBM shipping dock. 1401 cabinet at (119.4,0,-1.0) 1.4x1.5x0.8; tape unit (121.0,0,-1.3); truck back at z=-4.
//  WAREHOUSE x=160: Sealed Air warehouse, giant rolls on racks, sign on back wall z=-4.5 at y=4.2.
import { THREE, box, sph, rcyl, tor, at, grp, mk, ctex, brickTex, tileTex, plankTex, plasterTex, textTex, glow, shaft, holeWall, plane, floor, skyDome, rnd, reseed } from "./lib.js";
export const ZX = { garage: 0, living: 40, green: 80, dock: 120, ware: 160 };
export const BENCH_Y = 0.92;

// ---------------------------------------------------------------- bubble helpers
// bubble texture (for rolls, far walls, wrap shells): glossy circles on clear film
export function bubbleTex(rx = 1, ry = 1, base = "rgba(205,232,250,0.55)", n = 8) {
  return ctex(256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); const s = W / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * s + s / 2 + (j % 2 ? s / 2 : 0), y = j * s + s / 2; for (const dx of [0, -W]) { const X = x + dx; const g = c.createRadialGradient(X - s * 0.12, y - s * 0.14, s * 0.02, X, y, s * 0.42); g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.35, "rgba(225,243,255,0.75)"); g.addColorStop(1, "rgba(150,190,220,0.55)"); c.fillStyle = g; c.beginPath(); c.arc(X, y, s * 0.4, 0, 7); c.fill(); c.strokeStyle = "rgba(90,130,170,0.55)"; c.lineWidth = 2; c.stroke(); } } }, rx, ry);
}
// field of 3D bubbles (instanced hemispheres facing +z) on a film. setS(fn(i,u,v) -> scale 0..1, pop flag)
export function bubbleField(w, h, sp = 0.085, r = 0.032, o = {}) {
  const nx = Math.max(1, Math.floor(w / sp)), ny = Math.max(1, Math.floor(h / sp)); const pts = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -w / 2 + sp / 2 + i * sp + (j % 2 ? sp / 2 : 0); if (x > w / 2 - sp * 0.3) continue; pts.push([x, -h / 2 + sp / 2 + j * sp, (x + w / 2) / w, j / Math.max(1, ny - 1)]); }
  const geo = new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: o.color ?? "#d8f0ff", roughness: 0.06, metalness: 0.05, transparent: true, opacity: o.opacity ?? 0.62, emissive: "#9ecfee", emissiveIntensity: 0.12 });
  const im = new THREE.InstancedMesh(geo, mat, pts.length); im.castShadow = false; im.receiveShadow = true;
  const film = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: o.film ?? "#e6f4fc", roughness: 0.15, transparent: true, opacity: o.filmOp ?? 0.35, side: THREE.DoubleSide, depthWrite: false }));
  const g = grp(film, im); g.userData = { im, pts, film };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  g.userData.setS = (fn) => { pts.forEach(([x, y, u, v], i) => { const r0 = fn(i, u, v, x, y); const s = Array.isArray(r0) ? r0 : [r0, r0, r0]; s3.set(Math.max(1e-3, s[0]), Math.max(1e-3, s[1]), Math.max(1e-3, s[2])); p3.set(x, y, 0.002); m4.compose(p3, q, s3); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; };
  g.userData.setS(() => 1); return g;
}
export function bubbleRoll(len = 0.9, rad = 0.22) { const t = bubbleTex(3, 2); const body = mk(new THREE.CylinderGeometry(rad, rad, len, 32, 1, true), "#ffffff", { map: t, rough: 0.1, opacity: 0.92, side: THREE.DoubleSide, t: 0.008 }); const core = rcyl(rad * 0.3, rad * 0.3, len + 0.02, "#c8945a"); const g = grp(body, core); g.rotation.z = Math.PI / 2; return g; }

const chair = (col) => grp(at(box(0.44, 0.05, 0.42, col), 0, 0.46, 0), at(box(0.44, 0.48, 0.05, col), 0, 0.72, -0.19), ...[[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]].map(([x, z]) => at(rcyl(0.02, 0.02, 0.46, "#3a2a1e"), x, 0.23, z)));
const bulb = (drop = 0.8, col = "#2a2228") => { const g = grp(at(rcyl(0.008, 0.008, drop, col, { out: false }), 0, -drop / 2, 0), at(rcyl(0.05, 0.26, 0.18, "#3a5a4a", { side: THREE.DoubleSide }), 0, -drop - 0.06, 0), at(sph(0.07, "#fff6d8", { emissive: "#ffe9b0", ei: 2.2, out: false }), 0, -drop - 0.14, 0)); const gl = glow("#ffd890", 1.4, 0.55); gl.position.y = -drop - 0.16; g.add(gl); return g; };
const plant = (h = 0.5, col = "#3d8a4a", pot = "#c0603a") => { const g = grp(at(rcyl(0.11, 0.08, 0.18, pot), 0, 0.09, 0)); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(at(sph(0.08 + rnd() * 0.04, col), Math.cos(a) * 0.07, 0.2 + h * (0.3 + rnd() * 0.4), Math.sin(a) * 0.07)); } g.add(at(sph(0.1, col), 0, 0.2 + h * 0.75, 0)); return g; };
const css = (c) => "#" + new THREE.Color(c).getHexString();

export function buildWorld(scene) {
  reseed(7); const W = { lights: {} };
  scene.fog = new THREE.Fog("#e9dcc4", 18, 70);
  W.hemi = new THREE.HemisphereLight("#fff4e0", "#7a6a8a", 1.1); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight("#fff0d2", 2.4); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); const sc = W.sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40; W.sun.shadow.bias = -0.0006; W.sun.shadow.normalBias = 0.02; scene.add(W.sun, W.sun.target);
  W.sky = skyDome([[0, "#8cc0ec"], [0.5, "#d8eaf6"], [1, "#f4eee0"]]); scene.add(W.sky);
  W.skyNight = skyDome([[0, "#0e1234"], [0.6, "#27305c"], [1, "#3a3f68"]], true); W.skyNight.visible = false; scene.add(W.skyNight);

  // ===================================================== GARAGE (1957, New Jersey)
  { const X = ZX.garage, g = new THREE.Group(); g.position.x = X; scene.add(g); W.garage = g;
    g.add(floor(8, 7, ctex(256, 256, (c, Wd, H) => { c.fillStyle = "#b8b2a6"; c.fillRect(0, 0, Wd, H); for (let i = 0; i < 1600; i++) { c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(40,30,20,.08)"; c.fillRect(rnd() * Wd, rnd() * H, 3, 3); } c.fillStyle = "rgba(60,40,20,.18)"; c.beginPath(); c.ellipse(170, 90, 40, 22, 0.4, 0, 7); c.fill(); }, 4, 3.5)));
    const ceil = plane(8, 7, plankTex("#8a6a48", "#7a5a3a", "#4a3420", 3, 3)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.0; g.add(ceil);
    for (let x = -3.5; x <= 3.5; x += 1.4) g.add(at(box(0.12, 0.16, 7, "#6a4a2e"), x, 2.9, 0));
    const wt = plankTex("#b88a5a", "#a87a4a", "#6a4a2e", 2, 1.5);
    const back = holeWall(8, 3.0, [[2.4, 1.2, 1.1, 0.9]], wt, 0xffffff, { tw: 4, th: 3 }); back.position.set(0, 0, -3.5); g.add(back);
    const left = holeWall(7, 3.0, [], wt, 0xffffff, { tw: 4, th: 3 }); left.rotation.y = Math.PI / 2; left.position.set(-4, 0, 0); g.add(left);
    const right = holeWall(7, 3.0, [], wt, 0xffffff, { tw: 4, th: 3 }); right.rotation.y = -Math.PI / 2; right.position.set(4, 0, 0); g.add(right);
    const front = holeWall(8, 3.0, [[0, 0, 5.4, 2.5]], wt, 0xffffff, { tw: 4, th: 3 }); front.rotation.y = Math.PI; front.position.set(0, 0, 3.5); g.add(front);
    g.add(at(box(5.6, 0.5, 0.12, "#8a6a48"), 0, 2.75, 3.45)); // door header (door rolled up)
    for (let i = 0; i < 4; i++) g.add(at(box(5.3, 0.04, 0.5, "#c8b8a0"), 0, 2.58 + i * 0.02, 3.2 - i * 0.5)); // rolled-up door panels on rails
    // outside: driveway + houses (day / night versions)
    const drive = floor(14, 10, tileTex("#9a968e", "#908c84", "#77746c", 2, 3, 2)); drive.position.set(0, -0.005, 8.4); g.add(drive);
    const outTex = (night) => ctex(1024, 420, (c, Wd, H) => { const gr = c.createLinearGradient(0, 0, 0, H); if (night) { gr.addColorStop(0, "#0e1234"); gr.addColorStop(0.7, "#2a3360"); } else { gr.addColorStop(0, "#8cc0ec"); gr.addColorStop(0.7, "#e4eef4"); } c.fillStyle = gr; c.fillRect(0, 0, Wd, H); if (night) for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; c.fillRect(rnd() * Wd, rnd() * H * 0.5, 2, 2); }
      const hs = [["#e8d8b8", "#8a3a2e"], ["#b8c8d8", "#3a4a5a"], ["#f0e0c0", "#5a3a2a"], ["#d8b8a0", "#3a3a3a"]]; for (let i = 0; i < 5; i++) { const x = 40 + i * 200, w = 160, y = 250; const [wc, rc] = hs[i % 4]; c.fillStyle = night ? "#2a2e48" : wc; c.fillRect(x, y, w, 110); c.fillStyle = night ? "#151830" : rc; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + w / 2, y - 70); c.lineTo(x + w + 14, y); c.fill(); for (const wx of [x + 20, x + 110]) { c.fillStyle = night ? (rnd() > 0.3 ? "#ffd27a" : "#3a3e58") : "#a8c8e0"; c.fillRect(wx, y + 30, 30, 34); } }
      c.fillStyle = night ? "#1a3020" : "#5a9a4a"; c.fillRect(0, 360, Wd, 60); });
    W.outDay = plane(22, 9, outTex(false), { basic: true }); W.outDay.rotation.y = Math.PI; W.outDay.position.set(0, 3.2, 13); W.outDay.rotation.y = Math.PI; W.outDay.rotation.y = 0; W.outDay.position.set(0, 3.2, 13); W.outDay.rotation.y = Math.PI; g.add(W.outDay);
    W.outNight = plane(22, 9, outTex(true), { basic: true }); W.outNight.rotation.y = Math.PI; W.outNight.position.set(0, 3.2, 12.98); W.outNight.visible = false; g.add(W.outNight);
    // island workbench
    const bench = grp(at(box(2.4, 0.08, 0.9, "#8a5a34"), 0, BENCH_Y - 0.04, 0), ...[[-1.1, -0.38], [1.1, -0.38], [-1.1, 0.38], [1.1, 0.38]].map(([x, z]) => at(box(0.09, BENCH_Y - 0.08, 0.09, "#5a3a22"), x, (BENCH_Y - 0.08) / 2, z)), at(box(2.2, 0.05, 0.8, "#7a5234"), 0, 0.22, 0));
    bench.position.set(0, 0, -1.2); g.add(bench);
    for (let i = 0; i < 5; i++) g.add(at(box(0.3, 0.2, 0.25, ["#c8945a", "#a87a4a"][i % 2]), -0.7 + i * 0.35, 0.35, -1.2)); // stuff on lower shelf
    // two shower curtains -> sheet on the bench (pattern film) + bubble field that inflates
    W.curtainTex = ctex(512, 256, (c, Wd, H) => { c.fillStyle = "#cfe9f4"; c.fillRect(0, 0, Wd, H); for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const x = i * 44 + (j % 2) * 22, y = j * 44 + 20; c.fillStyle = "#f2c230"; c.beginPath(); c.ellipse(x, y, 11, 8, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 9, y - 7, 6, 0, 7); c.fill(); c.fillStyle = "#e8792a"; c.fillRect(x + 13, y - 8, 6, 3); } });
    W.sheetBase = mk(new THREE.PlaneGeometry(1.5, 0.72), "#ffffff", { map: W.curtainTex, out: false, rough: 0.3 }); W.sheetBase.rotation.x = -Math.PI / 2; W.sheetBase.position.set(0, BENCH_Y + 0.004, -1.15); g.add(W.sheetBase);
    W.sheetTop = mk(new THREE.PlaneGeometry(1.5, 0.72), "#e6f6ff", { out: false, rough: 0.5, opacity: 0.3 }); W.sheetTop.rotation.x = -Math.PI / 2; W.sheetTop.position.set(0, BENCH_Y + 0.03, -1.15); g.add(W.sheetTop);
    W.benchBubbles = bubbleField(1.44, 0.66, 0.06, 0.022, { filmOp: 0.0, color: "#bfe8f0", opacity: 0.85 }); W.benchBubbles.rotation.x = -Math.PI / 2; W.benchBubbles.position.set(0, BENCH_Y + 0.008, -1.15); g.add(W.benchBubbles);
    // heat-sealing press (hinged lid) at right end of bench
    W.press = new THREE.Group(); W.press.position.set(0.55, BENCH_Y, -1.15); g.add(W.press);
    W.press.add(at(box(0.6, 0.06, 0.5, "#6a6e78", { metal: 0.5, rough: 0.35 }), 0, 0.03, 0), at(box(0.1, 0.38, 0.1, "#4a4e58", { metal: 0.5 }), 0, 0.19, -0.3));
    W.pressLid = new THREE.Group(); W.pressLid.position.set(0, 0.38, -0.3); W.press.add(W.pressLid);
    W.pressLid.add(at(box(0.62, 0.1, 0.52, "#a8483e", { metal: 0.3, rough: 0.35 }), 0, -0.02, 0.28), at(rcyl(0.025, 0.025, 0.5, "#2a2228"), 0, 0.05, 0.62, 0, Math.PI / 2), at(sph(0.05, "#2a2228"), 0, 0.05, 0.88));
    W.pressGlow = glow("#ff8a4a", 0.9, 0); W.pressGlow.position.set(0.55, BENCH_Y + 0.06, -1.15); g.add(W.pressGlow);
    W.steam = []; for (let i = 0; i < 10; i++) { const s = glow("#ffffff", 0.3, 0); g.add(s); W.steam.push(s); }
    // pegboard + tools, shelves, calendar, car, boxes (packaging), bubble rolls (later)
    g.add(at(box(3.0, 1.4, 0.04, "#c8a878", { out: false }), -1.0, 1.75, -3.47)); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) g.add(at(rcyl(0.01, 0.01, 0.01, "#6a5030", { out: false }), -2.4 + i * 0.35, 1.15 + j * 0.3, -3.44, 0, Math.PI / 2));
    const tool = (col, w, h) => box(w, h, 0.03, col, { r: 0.01 }); g.add(at(tool("#9aa0aa", 0.05, 0.4), -2.2, 1.9, -3.42), at(tool("#c8302f", 0.3, 0.06), -1.7, 2.1, -3.42), at(tool("#9aa0aa", 0.04, 0.3), -1.3, 1.85, -3.42), at(tool("#e8b830", 0.22, 0.08), -0.9, 1.6, -3.42), at(tool("#2a2d34", 0.06, 0.36), -0.5, 1.95, -3.42), at(tor(0.12, 0.02, "#2a2d34"), 0.0, 1.8, -3.42));
    W.calCanvas = document.createElement("canvas"); W.calCanvas.width = 256; W.calCanvas.height = 320; W.calTex = new THREE.CanvasTexture(W.calCanvas); W.calTex.colorSpace = THREE.SRGBColorSpace;
    g.add(at(box(0.62, 0.78, 0.02, "#2a2228", { out: false }), -2.95, 1.75, -3.46), at(plane(0.58, 0.72, W.calTex), -2.95, 1.75, -3.44)); W.calPage = at(plane(0.58, 0.5, ctex(64, 64, (c) => { c.fillStyle = "#fbf6e6"; c.fillRect(0, 0, 64, 64); }), { side: THREE.DoubleSide }), -2.95, 1.62, -3.42); W.calPage.visible = false; g.add(W.calPage);
    // car (1950s, half in the garage on the left)
    const car = grp(at(box(1.8, 0.62, 4.2, "#7fc0b8", { r: 0.22 }), 0, 0.6, 0), at(box(1.6, 0.55, 2.0, "#7fc0b8", { r: 0.25 }), 0, 1.15, 0.2), at(box(1.62, 0.4, 1.9, "#bfe0f0", { r: 0.15, rough: 0.12 }), 0, 1.17, 0.2), at(box(1.9, 0.12, 4.3, "#f4f0e8", { r: 0.05, metal: 0.5 }), 0, 0.33, 0));
    for (const [x, z] of [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]]) car.add(at(rcyl(0.33, 0.33, 0.22, "#1c1c22", { r: 0.06 }), x, 0.33, z, 0, 0, Math.PI / 2), at(rcyl(0.18, 0.18, 0.23, "#f4f0e8", { out: false }), x, 0.33, z, 0, 0, Math.PI / 2));
    car.position.set(-2.75, 0, 1.4); g.add(car);
    W.boxes = []; for (const [x, y, z, s, r] of [[2.5, 0.25, -1.9, 0.5, 0.1], [3.1, 0.25, -1.6, 0.5, -0.2], [2.8, 0.75, -1.75, 0.5, 0.25], [3.3, 0.2, -2.5, 0.4, 0], [2.6, 0.2, -2.6, 0.4, 0.4]]) { const b = grp(at(box(s, s, s, "#c8945a", { r: 0.02 }), 0, 0, 0), at(box(s * 1.01, 0.06, 0.1, "#b88a5a", { out: false }), 0, s / 2 - 0.02, 0)); b.position.set(x, y, z); b.rotation.y = r; g.add(b); W.boxes.push(b); }
    W.boxSign = at(plane(0.7, 0.32, textTex("PACKAGING", "#f4ecd8", "#3a2a1e", 256, 112, { size: 44, round: 6 })), 2.7, 1.25, -1.45, -0.3); g.add(W.boxSign);
    W.boxX = at(plane(0.75, 0.5, ctex(256, 170, (c, Wd, H) => { c.strokeStyle = "#d8283a"; c.lineWidth = 26; c.lineCap = "round"; c.beginPath(); c.moveTo(30, 25); c.lineTo(Wd - 30, H - 25); c.moveTo(Wd - 30, 25); c.lineTo(30, H - 25); c.stroke(); }), { basic: true, transparent: true }), 2.7, 1.25, -1.43, -0.3); g.add(W.boxX);
    W.rolls = []; for (const [x, y, z, r] of [[-1.6, 0.22, -2.6, 0.2], [-1.0, 0.22, -2.75, -0.1], [-1.3, 0.62, -2.68, 0.05], [1.4, 0.22, -2.6, 0.3], [1.9, 0.22, -2.2, -0.4], [1.6, 0.62, -2.45, 0.1], [-0.4, 0.22, -2.8, 0], [0.4, 0.22, -2.8, 0.2], [0.0, 0.62, -2.8, 0], [3.0, 0.22, 0.4, 1.2], [3.2, 0.22, -0.4, 1.4]]) { const R = bubbleRoll(0.9, 0.22); R.position.set(x, y, z); R.rotation.y = r; g.add(R); W.rolls.push(R); }
    g.add(at(chair("#6a4a2e"), 1.6, 0, -0.2, -0.6));
    W.garageBulbs = [bulb(0.7), bulb(0.7)]; W.garageBulbs[0].position.set(-0.6, 3.0, -1.2); W.garageBulbs[1].position.set(0.8, 3.0, -1.2); g.add(...W.garageBulbs);
    const L = new THREE.PointLight("#ffe2b0", 9, 9, 1.4); L.position.set(-0.6, 2.3, -0.4); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); g.add(L); W.lights.garage = L;
  }

  // ===================================================== LIVING ROOM (1957, bubble wallpaper)
  { const X = ZX.living, g = new THREE.Group(); g.position.x = X; scene.add(g); W.living = g;
    g.add(floor(9, 7, plankTex("#b8865a", "#a8764a", "#6a4a2e", 4.5, 3.5)));
    const ceil = plane(9, 7, plasterTex("#f4eee2", 4, 4, 0.03)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.9; g.add(ceil);
    const paper = ctex(256, 256, (c, Wd, H) => { c.fillStyle = "#bfe6dc"; c.fillRect(0, 0, Wd, H); const s = 32; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = i * s + (j % 2) * s / 2, y = j * s + s / 2; const gr = c.createRadialGradient(x - 4, y - 5, 1, x, y, 13); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.4, "#e6faf4"); gr.addColorStop(1, "#8ec8bc"); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.strokeStyle = "rgba(60,120,110,.5)"; c.lineWidth = 1.5; c.stroke(); } });
    const plainPaper = ctex(256, 256, (c, Wd, H) => { c.fillStyle = "#f2e6c8"; c.fillRect(0, 0, Wd, H); c.fillStyle = "#e8d6ae"; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 10, H); });
    const back = holeWall(9, 2.9, [], paper, 0xffffff, { tw: 0.7, th: 0.7 }); back.position.set(0, 0, -3.0); g.add(back);
    const left = holeWall(7, 2.9, [[0, 0.9, 1.6, 1.3]], paper, 0xffffff, { tw: 0.7, th: 0.7 }); left.rotation.y = Math.PI / 2; left.position.set(-4.5, 0, 0.5); g.add(left);
    const right = holeWall(7, 2.9, [[1.5, 0, 1.0, 2.1]], plainPaper, 0xffffff, { tw: 2, th: 2.9 }); right.rotation.y = -Math.PI / 2; right.position.set(4.5, 0, 0.5); g.add(right);
    const front = holeWall(9, 2.9, [], plainPaper, 0xffffff, { tw: 2, th: 2.9 }); front.rotation.y = Math.PI; front.position.set(0, 0, 4.0); g.add(front);
    for (const [x, z, ry, len] of [[0, -2.97, 0, 9], [-4.47, 0.5, Math.PI / 2, 7]]) g.add(at(box(len, 0.12, 0.04, "#f4ecd8", { out: false, r: 0.01 }), x, 0.06, z, ry));
    // hero 3D bubble panel on the back wall (the "bumpy, bubbly" close-ups + the finale pop)
    W.wallBubbles = bubbleField(3.0, 2.0, 0.1, 0.04, { color: "#dcfaf2", film: "#c8eee4", filmOp: 0.0, opacity: 0.7 }); W.wallBubbles.position.set(-0.6, 1.5, -2.985); g.add(W.wallBubbles);
    // window with garden
    g.add(at(box(0.14, 1.4, 0.08, "#f6f1e6"), -4.45, 1.55, 0.5), at(box(0.14, 0.08, 1.7, "#f6f1e6"), -4.45, 0.9, 0.5), at(box(0.14, 0.08, 1.7, "#f6f1e6"), -4.45, 2.2, 0.5));
    const gard = plane(14, 6, ctex(512, 220, (c, Wd, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#8cc0ec"); gr.addColorStop(0.6, "#e4eef4"); c.fillStyle = gr; c.fillRect(0, 0, Wd, H); c.fillStyle = "#5a9a4a"; c.fillRect(0, 150, Wd, 70); for (let i = 0; i < 8; i++) { c.fillStyle = "#3d7a3a"; c.beginPath(); c.arc(30 + i * 66, 140, 26, 0, 7); c.fill(); } c.fillStyle = "#f4f4f0"; for (let x = 0; x < Wd; x += 18) c.fillRect(x, 160, 8, 34); }), { basic: true }); gard.rotation.y = Math.PI / 2; gard.position.set(-9, 2, 0.5); g.add(gard);
    // 1950s furniture
    const sofa = grp(at(box(2.0, 0.4, 0.8, "#e0784a", { r: 0.12 }), 0, 0.32, 0), at(box(2.0, 0.55, 0.2, "#e0784a", { r: 0.1 }), 0, 0.72, -0.32), at(box(0.2, 0.45, 0.8, "#e0784a", { r: 0.1 }), -1.0, 0.48, 0), at(box(0.2, 0.45, 0.8, "#e0784a", { r: 0.1 }), 1.0, 0.48, 0), ...[[-0.85, -0.3], [0.85, -0.3], [-0.85, 0.3], [0.85, 0.3]].map(([x, z]) => at(rcyl(0.025, 0.015, 0.14, "#3a2a1e"), x, 0.07, z)));
    sofa.position.set(2.4, 0, 0.6); sofa.rotation.y = -Math.PI / 2; g.add(sofa);
    g.add(at(grp(at(mk(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 40), "#8a5a34"), 0, 0.42, 0), ...[0, 1, 2].map((i) => at(rcyl(0.02, 0.015, 0.4, "#3a2a1e"), Math.cos(i * 2.09) * 0.35, 0.2, Math.sin(i * 2.09) * 0.35))), 1.3, 0, 0.8));
    g.add(at(grp(at(rcyl(0.15, 0.18, 0.04, "#2a2228"), 0, 0.02, 0), at(rcyl(0.012, 0.012, 1.4, "#c8a040", { metal: 0.6 }), 0, 0.72, 0), at(rcyl(0.14, 0.26, 0.3, "#f4e4c0", { side: THREE.DoubleSide }), 0, 1.5, 0)), 3.6, 0, -2.2)); const lg = glow("#ffd890", 1.2, 0.5); lg.position.set(43.6, 1.45, -2.2); scene.add(lg);
    // TV cabinet, wallpaper rolls + paste bucket + stepladder (they're selling it)
    g.add(at(grp(at(box(1.0, 0.8, 0.55, "#7a4e2c"), 0, 0.5, 0), at(box(0.66, 0.5, 0.04, "#2a2d34", { r: 0.08 }), -0.1, 0.55, 0.28), at(plane(0.58, 0.42, ctex(64, 48, (c) => { c.fillStyle = "#9ab0a8"; c.fillRect(0, 0, 64, 48); }), { basic: true }), -0.1, 0.55, 0.305)), 3.4, 0, -2.6, -0.3));
    W.paperRolls = []; for (const [x, z, r] of [[-3.3, -1.6, 0.3], [-3.0, -1.9, -0.2], [-3.55, -2.1, 0.8]]) { const R = bubbleRoll(0.7, 0.14); R.position.set(x, 0.14, z); R.rotation.y = r; g.add(R); W.paperRolls.push(R); }
    g.add(at(grp(at(rcyl(0.16, 0.13, 0.3, "#9aa0aa", { metal: 0.4 }), 0, 0.15, 0), at(tor(0.15, 0.01, "#6a6e78"), 0, 0.3, 0, 0, Math.PI / 2)), -2.5, 0, -2.4));
    g.add(at(grp(at(box(0.06, 1.6, 0.06, "#c8a878"), -0.22, 0.8, 0, 0, -0.12), at(box(0.06, 1.6, 0.06, "#c8a878"), 0.22, 0.8, 0, 0, -0.12), ...[0.3, 0.7, 1.1, 1.45].map((y) => at(box(0.48, 0.04, 0.12, "#c8a878"), 0, y, -0.1 + y * 0.12))), -3.6, 0, -2.5, 0.4));
    g.add(at(grp(at(box(0.62, 0.48, 0.03, "#7a4e2c"), 0, 0, 0), at(plane(0.54, 0.4, ctex(128, 96, (c) => { c.fillStyle = "#e8b84a"; c.fillRect(0, 0, 128, 96); c.fillStyle = "#3d7a3a"; c.beginPath(); c.moveTo(0, 96); c.lineTo(50, 30); c.lineTo(90, 70); c.lineTo(128, 40); c.lineTo(128, 96); c.fill(); })), 0, 0, 0.02)), 2.2, 1.9, -2.96));
    g.add(at(bulb(0.6, "#2a2228"), 0, 2.9, 0.3));
    const L = new THREE.PointLight("#fff0d8", 10, 11, 1.4); L.position.set(0, 2.4, 0.5); g.add(L); W.lights.living = L;
  }

  // ===================================================== GREENHOUSE
  { const X = ZX.green, g = new THREE.Group(); g.position.x = X; scene.add(g); W.green = g;
    g.add(floor(10, 8, tileTex("#a88a6a", "#98785a", "#6a5040", 3, 5, 4)));
    const frameC = "#f4f4f0", glassMat = new THREE.MeshStandardMaterial({ color: "#dff2f6", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const glassWall = (w, h) => { const gw = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); p.position.y = h / 2; gw.add(p); for (let x = -w / 2; x <= w / 2 + 1e-6; x += w / Math.round(w / 1.2)) gw.add(at(box(0.06, h, 0.06, frameC), x, h / 2, 0)); for (const y of [0.05, 0.9, h * 0.62, h]) gw.add(at(box(w, 0.06, 0.06, frameC), 0, y, 0)); return gw; };
    g.add(at(glassWall(10, 2.6), 0, 0, -2.2)); g.add(at(glassWall(8, 2.6), -5, 0, 1.8, Math.PI / 2)); g.add(at(glassWall(8, 2.6), 5, 0, 1.8, Math.PI / 2));
    for (let x = -5; x <= 5.01; x += 1.25) { g.add(at(box(0.06, 0.06, 6.2, frameC), x, 3.6, 1.0, 0, 0.0), at(box(0.06, 1.4, 0.06, frameC), x, 3.0, -2.2, 0, 0, 0)); }
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.4), glassMat); roof.rotation.x = -Math.PI / 2 + 0.2; roof.position.set(0, 3.3, 0.9); g.add(roof); g.add(at(box(10, 0.08, 0.08, frameC), 0, 3.95, 1.0));
    // outside: fields + sky
    const field = plane(60, 14, ctex(1024, 240, (c, Wd, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#8cc0ec"); gr.addColorStop(0.55, "#e4eef4"); c.fillStyle = gr; c.fillRect(0, 0, Wd, H); c.fillStyle = "#7ab05a"; c.fillRect(0, 140, Wd, 100); for (let i = 0; i < 14; i++) { c.fillStyle = "#4a8a3a"; c.beginPath(); c.arc(i * 80 + 20, 140, 30 + (i % 3) * 8, 0, 7); c.fill(); } c.fillStyle = "#c84a3a"; c.fillRect(700, 90, 90, 60); c.fillStyle = "#8a2a20"; c.beginPath(); c.moveTo(690, 92); c.lineTo(745, 55); c.lineTo(800, 92); c.fill(); }), { basic: true }); field.position.set(0, 4, -16); g.add(field);
    g.add(floor(60, 30, ctex(64, 64, (c) => { c.fillStyle = "#7ab05a"; c.fillRect(0, 0, 64, 64); }), -0.01)); g.children.at(-1).position.z = -14;
    // benches of potted plants + tomato vines
    for (const z of [-1.6, 0.9]) { g.add(at(box(6.0, 0.06, 0.7, "#8a5a34"), -0.8, 0.8, z)); for (const x of [-3.6, -0.8, 2.0]) g.add(at(box(0.06, 0.8, 0.06, "#5a3a22"), x, 0.4, z + 0.25), at(box(0.06, 0.8, 0.06, "#5a3a22"), x, 0.4, z - 0.25)); for (let i = 0; i < 9; i++) g.add(at(plant(0.35 + rnd() * 0.25, ["#3d8a4a", "#4f9a3e", "#2f7a3e"][i % 3]), -3.5 + i * 0.68, 0.83, z)); }
    W.tomatoes = []; for (let i = 0; i < 4; i++) { const x = 2.9 + i * 0.5; g.add(at(rcyl(0.012, 0.012, 1.6, "#8a6a3a"), x, 0.8, -1.7)); for (let k = 0; k < 4; k++) { g.add(at(sph(0.12, "#3d8a4a"), x + (k % 2 ? 0.1 : -0.1), 0.6 + k * 0.32, -1.7)); const tm = sph(0.055, "#e23b2e"); tm.position.set(x + (k % 2 ? -0.08 : 0.1), 0.55 + k * 0.32, -1.6); g.add(tm); W.tomatoes.push(tm); } }
    W.dropTomato = W.tomatoes[6];
    // the hero pane + bubble sheet that wraps it
    W.paneWrap = bubbleField(2.4, 1.5, 0.08, 0.03, { filmOp: 0.45 }); W.paneWrap.position.set(0.6, 1.65, -2.15); g.add(W.paneWrap);
    W.paneRoll = bubbleRoll(1.55, 0.13); W.paneRoll.rotation.set(0, 0, 0); W.paneRoll.position.set(-0.6, 1.65, -2.0); g.add(W.paneRoll);
    for (let i = 0; i < 3; i++) g.add(at(rcyl(0.18, 0.14, 0.3, "#c0603a"), 3.6 + i * 0.4, 0.15, 0.4));
    g.add(at(grp(at(box(0.5, 0.25, 0.8, "#3d7a3a", { r: 0.04 }), 0, 0.3, 0), at(rcyl(0.15, 0.15, 0.06, "#1c1c22"), 0, 0.15, 0.4, 0, 0, Math.PI / 2), at(box(0.04, 0.6, 0.04, "#2a2d34"), 0, 0.6, -0.5, 0, 0.5)), -3.8, 0, 0.0, 0.4));
    const L = new THREE.PointLight("#fff8e0", 8, 12, 1.4); L.position.set(0, 3.0, 0); g.add(L); W.lights.green = L;
  }

  // ===================================================== IBM SHIPPING DOCK
  { const X = ZX.dock, g = new THREE.Group(); g.position.x = X; scene.add(g); W.dock = g;
    g.add(floor(14, 10, tileTex("#a8a49c", "#9c988f", "#7a766e", 2, 7, 5)));
    for (let i = 0; i < 6; i++) g.add(at(box(0.08, 0.01, 10, "#f2c230", { out: false }), -6 + i * 2.4, 0.004, 0));
    const corr = ctex(256, 256, (c, Wd, H) => { for (let x = 0; x < Wd; x += 16) { const gr = c.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "#8a94a0"); gr.addColorStop(0.5, "#b8c2cc"); gr.addColorStop(1, "#7a848e"); c.fillStyle = gr; c.fillRect(x, 0, 16, H); } });
    const back = holeWall(14, 5, [[0.5, 0, 3.6, 3.4]], corr, 0xffffff, { tw: 2, th: 5 }); back.position.set(0, 0, -4.2); g.add(back);
    const left = holeWall(10, 5, [], corr, 0xffffff, { tw: 2, th: 5 }); left.rotation.y = Math.PI / 2; left.position.set(-7, 0, 0.8); g.add(left);
    const right = holeWall(10, 5, [], corr, 0xffffff, { tw: 2, th: 5 }); right.rotation.y = -Math.PI / 2; right.position.set(7, 0, 0.8); g.add(right);
    const ceil = plane(14, 10, ctex(64, 64, (c) => { c.fillStyle = "#4a4e58"; c.fillRect(0, 0, 64, 64); }, 7, 5)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5, 0.8); g.add(ceil);
    for (let x = -6; x <= 6; x += 3) g.add(at(box(0.25, 0.3, 10, "#3a3e48", { out: false }), x, 4.85, 0.8));
    g.add(at(box(3.9, 0.35, 0.25, "#f2c230"), 0.5, 3.55, -4.15)); for (let i = 0; i < 7; i++) g.add(at(box(0.5, 0.12, 0.03, i % 2 ? "#2a2d34" : "#f2c230", { out: false }), -1.0 + i * 0.5, 0.15, -4.1, 0, 0, 0.6));
    // truck back in the doorway
    g.add(at(grp(at(box(3.0, 2.8, 4.0, "#e8ecf0", { r: 0.06 }), 0, 1.9, -2.0), at(box(2.7, 2.4, 0.05, "#3a3e48"), 0, 1.75, 0.0), at(box(3.1, 0.3, 0.3, "#2a2d34"), 0, 0.5, 0.1), at(plane(2.4, 0.6, textTex("IBM", null, "#1f4a9a", 256, 64, { size: 56 })), 0, 3.0, 0.005)), 0.5, 0, -4.4));
    g.add(at(plane(2.6, 0.8, textTex("IBM  SHIPPING · DOCK 3", "#1f4a9a", "#ffffff", 512, 150, { size: 58, round: 8 })), -3.8, 3.4, -4.15));
    // the IBM 1401 (main cabinet + tape unit)
    W.computer = new THREE.Group(); W.computer.position.set(-0.6, 0, -1.0); g.add(W.computer);
    W.panelCanvas = document.createElement("canvas"); W.panelCanvas.width = 256; W.panelCanvas.height = 160; W.panelTex = new THREE.CanvasTexture(W.panelCanvas); W.panelTex.colorSpace = THREE.SRGBColorSpace;
    W.computer.add(at(box(1.4, 1.5, 0.8, "#c8ccd2", { r: 0.04 }), 0, 0.77, 0), at(box(1.42, 0.08, 0.82, "#3a5a8a"), 0, 1.53, 0), at(box(1.42, 0.2, 0.82, "#3a5a8a"), 0, 0.1, 0), at(plane(0.9, 0.55, W.panelTex, { basic: true }), 0, 1.08, 0.405), at(box(0.6, 0.16, 0.02, "#2a2d34", { out: false }), 0, 0.55, 0.41));
    W.computer.add(at(plane(0.56, 0.13, textTex("IBM 1401", "#2a2d34", "#ffffff", 256, 60, { size: 40, round: 4 }), { basic: true }), 0, 0.55, 0.422));
    W.tape = new THREE.Group(); W.tape.position.set(1.0, 0, -1.4); g.add(W.tape);
    W.tape.add(at(box(0.9, 1.8, 0.7, "#c8ccd2", { r: 0.04 }), 0, 0.92, 0), at(box(0.92, 0.2, 0.72, "#3a5a8a"), 0, 0.1, 0)); W.reels = [];
    for (const y of [1.35, 0.85]) { const rl = grp(at(rcyl(0.2, 0.2, 0.04, "#2a2d34"), 0, 0, 0, 0, Math.PI / 2), at(box(0.32, 0.04, 0.05, "#9aa0aa", { out: false }), 0, 0, 0.03)); rl.position.set(0, y, 0.37); W.tape.add(rl); W.reels.push(rl); }
    // wrap shell (bubble wrap around the main cabinet) — scales up from the floor
    W.wrapShell = new THREE.Group(); W.wrapShell.position.set(-0.6, 0, -1.0); g.add(W.wrapShell);
    const wt = bubbleTex(3, 3); const wmat = new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.88, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.62, 0.92), wmat); shell.position.y = 0.81; W.wrapShell.add(shell); W.wrapShell.userData.mat = wmat;
    W.wrapBand = mk(new THREE.BoxGeometry(1.56, 0.08, 0.96), "#c8945a", { out: false }); W.wrapBand.position.y = 0.9; W.wrapShell.add(W.wrapBand);
    // floor sheet that unrolls from the engineers to the machine
    W.floorSheet = new THREE.Group(); W.floorSheet.position.set(-3.0, 0.006, -0.35); g.add(W.floorSheet);
    const fs = mk(new THREE.PlaneGeometry(1, 0.9), "#ffffff", { map: bubbleTex(4, 3), out: false, opacity: 0.9, rough: 0.1 }); fs.rotation.x = -Math.PI / 2; fs.position.x = 0.5; W.floorSheet.add(fs);
    W.floorRoll = bubbleRoll(0.95, 0.16); W.floorRoll.rotation.set(0, Math.PI / 2, Math.PI / 2); g.add(W.floorRoll);
    // forklift
    W.fork = new THREE.Group(); g.add(W.fork);
    W.fork.add(at(box(1.0, 0.7, 1.5, "#f2b830", { r: 0.08 }), 0, 0.6, 0), at(box(0.9, 0.9, 0.06, "#2a2d34"), 0, 1.4, 0.2), at(box(0.06, 2.0, 0.06, "#2a2d34"), -0.35, 1.0, -0.8), at(box(0.06, 2.0, 0.06, "#2a2d34"), 0.35, 1.0, -0.8), at(box(0.1, 0.04, 0.9, "#2a2d34"), -0.25, 0.12, -1.25), at(box(0.1, 0.04, 0.9, "#2a2d34"), 0.25, 0.12, -1.25));
    for (const [x, z] of [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.4], [0.5, -0.4]]) W.fork.add(at(rcyl(0.2, 0.2, 0.18, "#1c1c22"), x, 0.2, z, 0, 0, Math.PI / 2));
    // crates + pallets
    for (const [x, z, s] of [[3.8, -2.6, 0.9], [4.8, -2.4, 0.8], [4.3, -1.6, 0.7], [-5.6, -2.8, 1.0], [-4.7, -3.0, 0.8], [5.6, 1.6, 0.8]]) { g.add(at(grp(at(box(s, s, s, "#c8945a", { r: 0.02 }), 0, s / 2 + 0.12, 0), at(box(s + 0.1, 0.12, s + 0.1, "#a8784a"), 0, 0.06, 0), at(plane(s * 0.7, s * 0.25, textTex("FRAGILE", null, "#c8283a", 256, 80, { size: 50 })), 0, s * 0.62 + 0.12, s / 2 + 0.003)), x, 0, z, rnd() * 0.3)); }
    W.spark = glow("#ffd34a", 0.8, 0); g.add(W.spark);
    for (let x = -4; x <= 4; x += 4) { const b = bulb(1.2, "#2a2228"); b.position.set(x, 5, 0.4); g.add(b); }
    const L = new THREE.PointLight("#fff4e0", 14, 16, 1.4); L.position.set(0, 3.6, 0.8); g.add(L); W.lights.dock = L;
  }

  // ===================================================== SEALED AIR WAREHOUSE
  { const X = ZX.ware, g = new THREE.Group(); g.position.x = X; scene.add(g); W.ware = g;
    g.add(floor(16, 12, tileTex("#b8b4ac", "#aca89f", "#8a867e", 2, 8, 6)));
    const wallT = brickTex("#e8e4dc", "#dcd8d0", "#b8b4ac", 6, 4);
    const back = holeWall(16, 7, [], wallT, 0xffffff, { tw: 2.6, th: 1.7 }); back.position.set(0, 0, -4.5); g.add(back);
    for (const s of [-1, 1]) { const w = holeWall(12, 7, [[-1.5, 3.4, 2.6, 2.0], [2.5, 3.4, 2.6, 2.0]], wallT, 0xffffff, { tw: 2.6, th: 1.7 }); w.rotation.y = s * Math.PI / 2; w.position.set(-s * 8, 0, 1.5); g.add(w); }
    const ceil = plane(16, 12, ctex(64, 64, (c) => { c.fillStyle = "#5a5e68"; c.fillRect(0, 0, 64, 64); }, 8, 6)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 7, 1.5); g.add(ceil);
    for (let x = -6; x <= 6; x += 3) { const s = shaft("#fff1c8", 1.8, 7, 0.1); s.position.set(-7.5, 5.8, x * 0.3); s.rotation.z = -0.7; g.add(s); }
    // racks of giant rolls
    W.bigRolls = [];
    for (const rx of [-5.2, 5.2]) { for (const y of [0.0, 1.6, 3.2]) { g.add(at(box(4.2, 0.1, 1.6, "#2f6fc0"), rx, y + 0.05, -2.8)); for (let i = 0; i < 4; i++) { const R = bubbleRoll(1.4, 0.55); R.rotation.set(0, Math.PI / 2, Math.PI / 2); R.position.set(rx - 1.5 + i * 1.0, y + 0.66, -2.8); g.add(R); W.bigRolls.push(R); } } for (const x of [-2.05, 2.05]) g.add(at(box(0.1, 4.6, 0.1, "#f2b830"), rx + x, 2.3, -2.1), at(box(0.1, 4.6, 0.1, "#f2b830"), rx + x, 2.3, -3.5)); }
    for (let i = 0; i < 3; i++) { const R = bubbleRoll(1.4, 0.55); R.rotation.set(0, 0.3 * i, Math.PI / 2); R.position.set(-2.0 + i * 2.0, 0.55, 1.8 + (i % 2) * 0.6); g.add(R); }
    // the company sign (lights up)
    const sG = new THREE.Group(); sG.position.set(0, 4.0, -4.35); sG.scale.setScalar(0.6); g.add(sG);
    sG.add(at(box(7.2, 1.3, 0.12, "#1f2a4a"), 0, 0, -0.07));
    W.signMat = new THREE.MeshStandardMaterial({ map: textTex("SEALED AIR CORPORATION", null, "#ffffff", 1024, 180, { size: 66 }), transparent: true, emissive: "#ffffff", emissiveIntensity: 0, emissiveMap: null, color: "#8a90a0" });
    W.sign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.2), W.signMat); sG.add(W.sign);
    W.signBulbs = []; for (let i = 0; i < 18; i++) { const b = sph(0.05, "#fff2c8", { emissive: "#ffd27a", ei: 0, out: false }); const a = i / 18; b.position.set(-3.5 + 7 * ((i % 9) / 8), i < 9 ? 0.7 : -0.7, 0.02); sG.add(b); W.signBulbs.push(b); }
    W.signGlow = glow("#ffe6a0", 7, 0); W.signGlow.position.set(0, 0, 0.15); sG.add(W.signGlow);
    // coins that rain on "billions"
    const coinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20); const coinMat = new THREE.MeshStandardMaterial({ color: "#f2c230", metalness: 0.8, roughness: 0.25, emissive: "#a87a10", emissiveIntensity: 0.3 });
    W.coins = new THREE.InstancedMesh(coinGeo, coinMat, 140); W.coins.visible = false; g.add(W.coins);
    for (let x = -5; x <= 5; x += 2.5) { const b = bulb(1.5, "#2a2228"); b.position.set(x, 7, 0.5); g.add(b); }
    const L = new THREE.PointLight("#fff4e0", 16, 18, 1.4); L.position.set(0, 4.5, 1.0); g.add(L); W.lights.ware = L;
  }
  return W;
}
