// Structured commuter train car: real shell with window/door openings, glass, arched roof, bogies, pantograph, bellows + full interior.
import { THREE, box, sph, rcyl, tor, at, ctex, plane, textTex, glow } from "./lib.js";

export const CAR = { L: 12, W: 2.9, floor: 1.0, wallH: 2.75, door: { w: 1.8, h: 2.4 }, wins: [-4.35, -2.3, 2.3, 4.35], winW: 1.4, winY0: 0.95, winH: 1.2 };
// interior anchor points (car-local; +z = platform side)
export const SEAT = { y: 1.45, farZ: -0.99, nearZ: 0.99 };

function wallTex() {
  const t = ctex(2048, 512, (g, W, H) => { const L = 12, Hh = 2.75, px = (m) => (m / L) * W, py = (m) => H - (m / Hh) * H; g.fillStyle = "#efe6d2"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#1f7a8c"; g.fillRect(0, py(0.78), W, H - py(0.78)); g.fillStyle = "#e84f4f"; g.fillRect(0, py(0.9), W, py(0.78) - py(0.9)); g.fillStyle = "#1f7a8c"; g.fillRect(0, 0, W, py(2.6));
    g.fillStyle = "rgba(0,0,0,.08)"; for (let i = 1; i < 12; i++) g.fillRect(px(i) - 1, py(2.6), 2, py(0.9) - py(2.6)); g.fillStyle = "#fffaf0"; g.font = "bold 34px Arial"; g.fillText("RIVERSIDE LINE", px(8.3), py(0.36)); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(0, py(2.6), W, 6); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 12, 1 / 2.75); t.offset.set(0.5, 0); return t;
}
function wallMesh(holes, tex, color = "#ffffff") {
  const s = new THREE.Shape(); const L = CAR.L, H = CAR.wallH; s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, H); s.lineTo(-L / 2, H); s.closePath();
  for (const [cx, y0, w, h] of holes) { const p = new THREE.Path(); p.moveTo(cx - w / 2, y0); p.lineTo(cx - w / 2, y0 + h); p.lineTo(cx + w / 2, y0 + h); p.lineTo(cx + w / 2, y0); p.closePath(); s.holes.push(p); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 4 }); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color, roughness: 0.8 })); m.castShadow = true; m.receiveShadow = true; return m;
}
const glassMat = () => new THREE.MeshStandardMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
function glassPane(w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat()); m.renderOrder = 5; return m; }
function frame(g, cx, cy, w, h, z, t = 0.07, col = "#171a2b", d = 0.16) { g.add(at(box(w + 2 * t, t, d, col, { r: 0.015 }), cx, cy + h / 2 + t / 2, z), at(box(w + 2 * t, t, d, col, { r: 0.015 }), cx, cy - h / 2 - t / 2, z), at(box(t, h, d, col, { r: 0.015 }), cx - w / 2 - t / 2, cy, z), at(box(t, h, d, col, { r: 0.015 }), cx + w / 2 + t / 2, cy, z)); }
function benchTex() { return ctex(256, 256, (g, W, H) => { g.fillStyle = "#26408f"; g.fillRect(0, 0, W, H); g.strokeStyle = "#f2b134"; g.lineWidth = 8; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.lineTo(i * 40 + 256, 256); g.stroke(); } g.fillStyle = "rgba(255,255,255,.12)"; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * W, Math.random() * H, 3, 3); }, 1.5, 0.4); }
function floorTex() { return ctex(512, 256, (g, W, H) => { g.fillStyle = "#4a5578"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 400; i++) g.fillRect(Math.random() * W, Math.random() * H, 3, 3); g.fillStyle = "#f2b134"; for (const x of [W * 0.5 - 70, W * 0.5 + 62]) g.fillRect(x, 0, 8, H); g.fillStyle = "rgba(0,0,0,.18)"; for (let i = 0; i < 9; i++) g.fillRect(i * W / 8, 0, 3, H); }); }

export function makeCar(x, opt = {}) {
  const { L, W, floor: fy } = CAR; const g = new THREE.Group(); g.position.x = x; const doors = []; const wt = wallTex();
  // underframe, floor, skirt
  g.add(at(box(L - 0.2, 0.42, W - 0.5, "#23273d", { r: 0.06 }), 0, 0.62, 0), at(box(L, 0.15, W, "#3b4466", { r: 0.03 }), 0, fy - 0.075, 0));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.3, W - 0.3), new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.y = fy + 0.003; fl.receiveShadow = true; g.add(fl);
  for (const [bx, w] of [[-4.2, 2.6], [4.2, 2.6]]) { g.add(at(box(w, 0.5, 1.9, "#2b2e45", { r: 0.1 }), bx, 0.5, 0)); for (const wx of [-0.75, 0.75]) for (const s of [-1, 1]) g.add(at(rcyl(0.42, 0.42, 0.12, "#6c7390"), bx + wx, 0.42, s * 0.78, 0, Math.PI / 2), at(rcyl(0.14, 0.14, 0.14, "#c9cdd9", { out: false }), bx + wx, 0.42, s * 0.85, 0, Math.PI / 2)); }
  g.add(at(box(L - 3, 0.35, 0.9, "#1b1e30", { r: 0.06 }), 0, 0.35, 0));
  // side walls with real window + door openings
  const holes = [...CAR.wins.map((cx) => [cx, CAR.winY0, CAR.winW, CAR.winH]), [0, 0, CAR.door.w, CAR.door.h]];
  for (const s of [1, -1]) {
    const wall = wallMesh(holes, wt); wall.position.set(0, fy, s > 0 ? W / 2 - 0.12 : -W / 2); g.add(wall);
    for (const cx of CAR.wins) { const gl = glassPane(CAR.winW, CAR.winH); gl.position.set(cx, fy + CAR.winY0 + CAR.winH / 2, s * (W / 2 - 0.06)); g.add(gl); frame(g, cx, fy + CAR.winY0 + CAR.winH / 2, CAR.winW, CAR.winH, s * (W / 2 - 0.0)); g.add(at(box(CAR.winW, 0.05, 0.05, "#c9cdd9", { out: false }), cx, fy + CAR.winY0 + CAR.winH / 2 + 0.2, s * (W / 2 + 0.01))); }
    // door frame (yellow safety edges) + leaves
    const dh = CAR.door.h, dw = CAR.door.w; for (const sx of [-1, 1]) g.add(at(box(0.07, dh, 0.16, "#f2b134", { r: 0.015 }), sx * (dw / 2 + 0.035), fy + dh / 2, s * (W / 2)));
    g.add(at(box(dw + 0.14, 0.12, 0.16, "#171a2b", { r: 0.02 }), 0, fy + dh + 0.06, s * (W / 2)), at(box(1.5, 0.16, 0.04, "#0c0f1a", { out: false }), 0, fy + dh + 0.3, s * (W / 2 + 0.03)), at(plane(1.4, 0.14, textTex("CITY CENTRE  ›  AIRPORT", "#0c0f1a", "#ffb43a", 512, 52, { size: 34, weight: 800 }), { basic: true }), 0, fy + dh + 0.3, s * (W / 2 + 0.056)));
    g.add(at(box(dw, 0.06, 0.5, "#2a2d44", { r: 0.02 }), 0, fy - 0.03, s * (W / 2 + 0.2)), at(box(dw - 0.1, 0.012, 0.18, "#f2b134", { out: false }), 0, fy + 0.002, s * (W / 2 + 0.12)));
    for (const sx of [-1, 1]) g.add(at(rcyl(0.025, 0.025, 2.4, "#f2b134"), sx * (dw / 2 + 0.28), fy + 1.2, s * (W / 2 + 0.12)));
    const mkLeaf = (q) => { const lf = new THREE.Group(); const sh = new THREE.Shape(); const w = 0.9, h = dh; sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.closePath(); const p = new THREE.Path(); p.moveTo(-0.28, 0.9); p.lineTo(-0.28, 2.05); p.lineTo(0.28, 2.05); p.lineTo(0.28, 0.9); p.closePath(); sh.holes.push(p);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#1f8a9e", roughness: 0.6 })); m.castShadow = true; lf.add(m);
      const gp = glassPane(0.56, 1.15); gp.position.set(0, 1.475, 0.025); lf.add(gp); lf.add(at(box(0.04, 0.9, 0.03, "#e8edf8", { out: false }), q * 0.44, 1.2, 0.06));
      lf.position.set(q * 0.45, fy, s * (W / 2 + 0.07)); g.add(lf); return lf; };
    const lv = [mkLeaf(-1), mkLeaf(1)]; if (s > 0) doors.push(...lv);
  }
  // end walls (gangway door + small windows)
  for (const s of [1, -1]) { const sh = new THREE.Shape(); const w = W, h = CAR.wallH; sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.closePath(); for (const [cx, y0, ww, hh] of [[0, 0, 0.9, 2.1], [-0.95, 1.2, 0.4, 0.7], [0.95, 1.2, 0.4, 0.7]]) { const p = new THREE.Path(); p.moveTo(cx - ww / 2, y0); p.lineTo(cx - ww / 2, y0 + hh); p.lineTo(cx + ww / 2, y0 + hh); p.lineTo(cx + ww / 2, y0); p.closePath(); sh.holes.push(p); }
    const ew = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#d9cfb8", roughness: 0.8 })); ew.rotation.y = Math.PI / 2; ew.position.set(s * L / 2 - (s > 0 ? 0.12 : 0), fy, 0); ew.castShadow = true; g.add(ew); }
  // roof: arch (ExtrudeGeometry of the cross-section) + ribs, AC pods, pantograph
  { const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.quadraticCurveTo(-W / 2, 0.55, 0, 0.6); sh.quadraticCurveTo(W / 2, 0.55, W / 2, 0); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 20 }); geo.rotateY(Math.PI / 2); geo.translate(-L / 2, 0, 0); const roof = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#d9dce8", roughness: 0.6 })); roof.position.y = fy + CAR.wallH; roof.castShadow = true; g.add(roof);
    for (let i = -5; i <= 5; i++) g.add(at(box(0.05, 0.05, W - 0.5, "#b9bed0", { out: false }), i * 1.1, fy + CAR.wallH + 0.58, 0));
    for (const ax of [-3.6, 3.2]) g.add(at(box(1.7, 0.3, 1.0, "#aab0c4", { r: 0.1 }), ax, fy + CAR.wallH + 0.7, 0)); if (opt.pantograph) { const px = -1.2, py = fy + CAR.wallH + 0.55; g.add(at(box(1.2, 0.08, 0.9, "#23273d", { r: 0.02 }), px, py, 0)); for (const a of [-1, 1]) g.add(at(box(0.06, 1.3, 0.06, "#c9cdd9", { r: 0.02 }), px + a * 0.3, py + 0.65, 0, 0, 0, a * 0.7)); g.add(at(box(0.08, 0.06, 1.0, "#23273d", { r: 0.02 }), px, py + 1.25, 0)); } }
  // interior: ceiling, lights, benches, poles, straps, map strip
  g.add(at(box(L - 0.3, 0.05, W - 0.3, "#f4efe2", { out: false }), 0, fy + 2.62, 0));
  for (let i = -2; i <= 2; i++) g.add(at(box(1.8, 0.04, 0.3, "#fffbe8", { out: false, emissive: "#fff2c8", ei: 1.6 }), i * 2.4, fy + 2.595, 0));
  const bt = benchTex();
  for (const s of [-1, 1]) for (const bx of [-3.4, 3.4]) { const z = s * 0.99, w = 4.2; g.add(at(box(w, 0.42, 0.55, "#23273d", { r: 0.04 }), bx, fy + 0.21, z), at(box(w, 0.1, 0.55, "#fff", { r: 0.04, map: bt }), bx, fy + 0.47, z), at(box(w, 0.55, 0.1, "#fff", { r: 0.05, map: bt }), bx, fy + 0.85, s * 1.23, 0, -s * 0.0)); for (const dx of [-2.1, -0.7, 0.7, 2.1]) g.add(at(box(0.07, 0.28, 0.5, "#c9cdd9", { r: 0.02 }), bx + dx, fy + 0.62, z)); }
  for (const s of [-1, 1]) for (const px of [-1.35, 1.35]) g.add(at(rcyl(0.028, 0.028, 2.6, "#d9dde8"), px, fy + 1.3, s * 0.55));
  for (const s of [-1, 1]) g.add(at(rcyl(0.02, 0.02, L - 1, "#d9dde8", { out: false }), 0, fy + 2.3, s * 0.55, 0, 0, Math.PI / 2));
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) for (const s of [-1, 1]) g.add(at(tor(0.09, 0.012, "#f2b134", { out: false, seg: 18 }), i * 1.0, fy + 2.05, s * 0.55, 0, Math.PI / 2), at(box(0.04, 0.22, 0.02, "#26408f", { out: false }), i * 1.0, fy + 2.2, s * 0.55));
  for (const s of [-1, 1]) g.add(at(plane(5.6, 0.16, textTex("RIVERSIDE • HARBOUR • MARKET ST • CENTRAL • AIRPORT", "#101424", "#9fd8ff", 1024, 40, { size: 24, weight: 700 }), { basic: true }), 0, fy + 2.4, s * (W / 2 - 0.15), s > 0 ? Math.PI : 0));
  g.add(at(box(0.7, 0.35, 0.4, "#dfe3ee", { r: 0.04 }), L / 2 - 0.6, fy + 0.2, -0.98)); // luggage box
  // nose cab on the front car
  if (opt.nose) { g.add(at(box(2.4, 2.95, W - 0.05, "#efe6d2", { r: 0.75 }), L / 2 + 0.55, fy + 1.45, 0), at(box(1.0, 1.1, 2.2, "#0c1220", { r: 0.2, rough: 0.2, metal: 0.3 }), L / 2 + 1.35, fy + 1.9, 0)); for (const s of [-1, 1]) { g.add(at(sph(0.17, "#fffbe8", { out: false, emissive: "#fff2c8", ei: 2.4 }), L / 2 + 1.6, fy + 0.55, s * 0.95)); const gl = glow(0xfff2c8, 2.2, 0.8); gl.position.set(L / 2 + 1.7, fy + 0.55, s * 0.95); g.add(gl); } g.add(at(box(2.4, 0.4, W - 0.05, "#1f7a8c", { r: 0.2 }), L / 2 + 0.55, fy + 0.35, 0)); }
  return { g, doors, x0: x };
}
export function makeBellows(x) { const g = new THREE.Group(); g.position.x = x; g.add(at(box(1.3, 2.35, 2.35, "#1c2033", { r: 0.2 }), 0, 2.15, 0)); for (let i = -2; i <= 2; i++) g.add(at(box(0.06, 2.45, 2.45, "#0f1220", { out: false }), i * 0.24, 2.15, 0)); g.add(at(rcyl(0.04, 0.04, 1.4, "#c9cdd9", { out: false }), 0, 0.9, 0, 0, 0, Math.PI / 2)); return g; }
