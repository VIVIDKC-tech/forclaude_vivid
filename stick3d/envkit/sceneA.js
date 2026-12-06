// LOCATION A: Open-plan office. Palette: salmon-coral brick + deep teal carpet, mustard accents, warm sun through windows.
import { THREE, box, sph, rcyl, tor, at, grp, place, ctex, brickTex, tileTex, carpetTex, plasterTex, textTex, gradTex, skylineTex, glow, glowTex, shaft, holeWall, plane, floor, person, stripeTex, reseed, rnd, tint } from "./lib.js";

const WALL = "#ec7f66", WALL2 = "#df6f58", GROUT = "#a94f57", CARPET = "#2a7fa6", CARPET2 = "#2f8fb4", MUSTARD = "#f2b134", NAVY = "#243a73", CREAM = "#f7e8d3", OAK = "#e8c18a", SLATE = "#5b6f94", MINT = "#5cc59b";

function chair(color = MUSTARD) {
  const g = new THREE.Group();
  g.add(at(box(0.52, 0.09, 0.5, color, { r: 0.04 }), 0, 0.5, 0), at(box(0.5, 0.56, 0.08, color, { r: 0.04 }), 0, 0.84, -0.24, 0, -0.08));
  g.add(at(rcyl(0.035, 0.035, 0.38, "#3b4466"), 0, 0.28, 0), at(rcyl(0.07, 0.07, 0.04, "#3b4466"), 0, 0.1, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const leg = box(0.34, 0.035, 0.05, "#3b4466", { r: 0.012 }); leg.position.set(Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17); leg.rotation.y = -a; g.add(leg); const w = sph(0.035, "#1d1a3a", { out: false }); w.position.set(Math.cos(a) * 0.33, 0.04, Math.sin(a) * 0.33); g.add(w); }
  return g;
}
function monitorTex(kind) {
  return ctex(256, 160, (g, W, H) => { g.fillStyle = "#16224a"; g.fillRect(0, 0, W, H); g.fillStyle = "#26356b"; g.fillRect(0, 0, W, 16); const cols = ["#5cc59b", "#f2b134", "#ec7f66", "#7fb6ff"];
    if (kind === 0) { for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 4]; g.globalAlpha = 0.85; g.fillRect(16, 30 + i * 14, 30 + ((i * 53) % 150), 7); } g.globalAlpha = 1; }
    else { g.strokeStyle = "#7fb6ff"; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 130); for (let i = 1; i < 8; i++) g.lineTo(20 + i * 30, 120 - Math.sin(i * 1.1) * 30 - i * 6); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = cols[i % 4]; g.fillRect(24 + i * 38, 134 - (i * 17) % 40, 20, (i * 17) % 40 + 6); } } });
}
function desk(kind = 0) {
  const g = new THREE.Group();
  g.add(at(box(1.7, 0.07, 0.85, OAK, { r: 0.03 }), 0, 0.74, 0));
  for (const [x, z] of [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]]) g.add(at(box(0.06, 0.7, 0.06, SLATE, { r: 0.02 }), x, 0.37, z));
  g.add(at(box(0.5, 0.62, 0.7, SLATE, { r: 0.04 }), 0.58, 0.4, 0)); for (let i = 0; i < 3; i++) g.add(at(box(0.44, 0.015, 0.02, "#1f2b52", { out: false }), 0.58, 0.2 + i * 0.19, 0.355));
  const mon = box(0.62, 0.38, 0.04, "#273a72", { r: 0.025 }); mon.position.set(-0.15, 1.1, -0.2); g.add(mon, at(plane(0.56, 0.32, monitorTex(kind), { basic: true, fog: false }), -0.15, 1.1, -0.176), at(rcyl(0.025, 0.025, 0.2, "#273a72"), -0.15, 0.87, -0.2), at(box(0.22, 0.02, 0.16, "#273a72", { r: 0.01 }), -0.15, 0.78, -0.2));
  g.add(at(box(0.44, 0.025, 0.14, "#e9edf5", { r: 0.01 }), -0.15, 0.775, 0.1), at(box(0.1, 0.04, 0.07, "#e9edf5"), 0.15, 0.78, 0.12));
  g.add(at(rcyl(0.055, 0.045, 0.1, kind ? MUSTARD : "#f4f0e6"), 0.52, 0.82, 0.2), at(box(0.28, 0.025, 0.2, "#ffffff", { r: 0.008 }), 0.2, 0.775, 0.3, 0.25));
  if (kind) g.add(plantSmall(-0.7, 0.78, -0.1)); else g.add(at(box(0.07, 0.07, 0.07, "#ec7f66"), -0.72, 0.8, 0.0), at(box(0.07, 0.07, 0.07, "#5cc59b"), -0.72, 0.87, 0.0, 0.5));
  return g;
}
function plantSmall(x, y, z) { const g = new THREE.Group(); g.add(at(rcyl(0.07, 0.055, 0.12, "#f4f0e6"), 0, 0.06, 0)); for (let i = 0; i < 6; i++) { const l = sph(0.07, i % 2 ? MINT : "#3aa57d", { out: true, seg: 14 }); l.scale.set(0.6, 1.6, 0.4); l.position.set(Math.cos(i) * 0.05, 0.2 + (i % 3) * 0.03, Math.sin(i) * 0.05); l.rotation.set(Math.sin(i) * 0.5, 0, Math.cos(i) * 0.6); g.add(l); } g.position.set(x, y, z); return g; }
function plantBig(x, z, s = 1) {
  const g = new THREE.Group(); g.add(at(rcyl(0.3, 0.24, 0.5, "#f1ece0"), 0, 0.25, 0), at(rcyl(0.27, 0.27, 0.04, "#5b4030"), 0, 0.49, 0));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + rnd(), r = 0.1 + rnd() * 0.2; const stem = rcyl(0.012, 0.012, 0.9 + rnd() * 0.5, "#2f7a5a", { out: false }); stem.position.set(Math.cos(a) * r * 0.4, 0.95, Math.sin(a) * r * 0.4); stem.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(stem);
    const lf = sph(0.2, i % 3 ? "#3fae80" : "#5cc59b", { seg: 14 }); lf.scale.set(0.34, 1.0, 0.12); lf.position.set(Math.cos(a) * (r + 0.35), 1.5 + rnd() * 0.5, Math.sin(a) * (r + 0.35)); lf.rotation.set(Math.sin(a) * 0.9, a, -Math.cos(a) * 0.9); g.add(lf); }
  g.scale.setScalar(s); g.position.set(x, 0, z); return g;
}
function clockObj(r = 0.32) {
  const g = new THREE.Group(); g.add(at(rcyl(r, r, 0.05, "#e84f4f"), 0, 0, 0, 0, Math.PI / 2));
  const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 40), new THREE.MeshBasicMaterial({ map: ctex(256, 256, (c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#1d1a3a"; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.fillRect(W / 2 + Math.sin(a) * 100 - 4, H / 2 - Math.cos(a) * 100 - 4, 8, 8); } c.lineCap = "round"; c.lineWidth = 9; c.strokeStyle = "#1d1a3a"; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + 40, H / 2 - 28); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 - 8, H / 2 - 82); c.stroke(); c.strokeStyle = "#e84f4f"; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 + 14, H / 2 + 30); c.lineTo(W / 2 - 10, H / 2 - 20); c.stroke(); }) })); face.position.z = 0.027; g.add(face); return g;
}

export function build({ scene, camera, chars, K }) {
  reseed(11);
  scene.background = new THREE.Color("#f6d9b8"); scene.fog = new THREE.Fog("#f3d9c0", 14, 40);
  const RW = 12, X0 = -6, X1 = 6, ZB = -9, ZF = 6, HH = 3.2;
  // lights
  scene.add(new THREE.HemisphereLight("#d6e9ff", "#f0a98c", 1.05));
  const sun = new THREE.DirectionalLight("#ffe0a6", 3.2); sun.position.set(-13, 9, -1); sun.target.position.set(0, 0, -3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 50; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
  // floor / ceiling / walls
  scene.add(at(floor(RW + 2, ZF - ZB + 2, carpetTex(CARPET, CARPET2, "#1b567a", 12, 16)), 0, 0, (ZF + ZB) / 2));
  const ceil = plane(RW, ZF - ZB, tileTex("#f7f3ec", "#efe9df", "#c9c2b8", 2, 6, 8)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HH, (ZF + ZB) / 2); ceil.material.emissive = new THREE.Color('#fff2e0'); ceil.material.emissiveMap = ceil.material.map; ceil.material.emissiveIntensity = 0.7; scene.add(ceil);
  const back = holeWall(RW, HH, [], brickTex(WALL, WALL2, GROUT, 1, 1), 0xffffff, { tw: 1.0, th: 0.88 }); back.position.set(0, 0, ZB); scene.add(back);
  const front = plane(RW, HH, brickTex(WALL, WALL2, GROUT, 1, 1)); front.position.set(0, HH / 2, ZF + 0.2); front.rotation.y = Math.PI; scene.add(front);
  // left wall with 3 windows (real sun patches)
  const wz = [-6.4, -2.4, 1.6], WH = [1.15, 1.7];
  const lw = holeWall(ZF - ZB, HH, wz.map((z) => [z - (ZB + ZF) / 2, WH[0], 2.5, WH[1]]), plasterTex(CREAM, 1, 1), 0xffffff, { tw: 3, th: 3 }); lw.rotation.y = Math.PI / 2; lw.position.set(X0, 0, (ZB + ZF) / 2); scene.add(lw);
  const wain = box(0.1, 0.95, ZF - ZB, "#2e6f8f", { r: 0.02 }); wain.position.set(X0 + 0.05, 0.475, (ZB + ZF) / 2); scene.add(wain);
  for (const z of wz) { const fr = grp(at(box(0.12, 0.09, 2.7, "#fffaf0"), 0, WH[0] - 0.03, 0), at(box(0.12, 0.09, 2.7, "#fffaf0"), 0, WH[0] + WH[1] + 0.03, 0), at(box(0.12, WH[1] + 0.16, 0.09, "#fffaf0"), 0, WH[0] + WH[1] / 2, -1.28), at(box(0.12, WH[1] + 0.16, 0.09, "#fffaf0"), 0, WH[0] + WH[1] / 2, 1.28), at(box(0.1, WH[1], 0.05, "#fffaf0"), 0, WH[0] + WH[1] / 2, 0), at(box(0.3, 0.07, 2.8, "#fffaf0"), 0.1, WH[0] - 0.08, 0)); fr.position.set(X0 + 0.04, 0, z); scene.add(fr);
    const blind = box(0.04, 0.35, 2.4, "#f2d9a8", { r: 0.01 }); blind.position.set(X0 + 0.12, WH[0] + WH[1] - 0.18, z); scene.add(blind); for (let i = 0; i < 4; i++) { const sl = box(0.03, 0.02, 2.4, "#e6c488", { out: false }); sl.position.set(X0 + 0.13, WH[0] + WH[1] - 0.05 - i * 0.09, z); scene.add(sl); }
    const sh = shaft("#ffe7b0", 2.3, 6.2, 0.2); sh.position.set(X0 + 0.3, WH[0] + WH[1] * 0.6, z); sh.rotation.z = Math.PI / 2 + 0.75; sh.rotation.y = 0; scene.add(sh); }
  const sky = plane(46, 20, skylineTex(2048, 512, { sky: [[0, "#6fb1ee"], [0.55, "#bfe0f7"], [0.85, "#ffe3b8"], [1, "#ffd1a0"]], sun: [0.78, 0.45, 0.35, "rgba(255,244,214,1)"], layers: [{ color: "#c3dbef", base: 0.8, minW: 70, maxW: 140, minH: 120, maxH: 300, gap: 6, windows: 0.1, lit: "#ffffff" }, { color: "#a9c8e6", base: 0.92, minW: 80, maxW: 160, minH: 90, maxH: 220, gap: 10, windows: 0.25, lit: "#fff6dc" }, { color: "#8db3d9", base: 1.02, minW: 90, maxW: 180, minH: 60, maxH: 150, gap: 20, windows: 0.3, lit: "#fff6dc" }] }), { basic: true, fog: false }); sky.position.set(X0 - 18, 6, -1); sky.rotation.y = Math.PI / 2; scene.add(sky);
  // right wall + door
  const rw = holeWall(ZF - ZB, HH, [[-3 - (ZB + ZF) / 2, 0, 1.25, 2.35]], plasterTex(CREAM, 1, 1), 0xffffff, { tw: 3, th: 3 }); rw.rotation.y = -Math.PI / 2; rw.position.set(X1, 0, (ZB + ZF) / 2); scene.add(rw);
  scene.add(at(box(0.1, 0.95, ZF - ZB, "#2e6f8f", { r: 0.02 }), X1 - 0.05, 0.475, (ZB + ZF) / 2));
  const corridor = box(2.6, 2.6, 1.6, "#314b94", { out: false, emissive: "#6a8ff0", ei: 0.55 }); corridor.position.set(X1 + 1.3, 1.3, -3); corridor.material.side = THREE.BackSide; scene.add(corridor);
  scene.add(at(box(0.14, 0.1, 1.5, "#fffaf0"), X1, 2.42, -3), at(box(0.14, 2.4, 0.1, "#fffaf0"), X1, 1.2, -3.66), at(box(0.14, 2.4, 0.1, "#fffaf0"), X1, 1.2, -2.34));
  const door = box(1.1, 2.3, 0.06, "#2c8f87", { r: 0.02 }); const pv = new THREE.Group(); door.position.set(0, 0, 0.55); pv.add(door); pv.position.set(X1 - 0.05, 1.18, -3.6); pv.rotation.y = -Math.PI / 2 + 0.62; pv.add(at(sph(0.05, "#f2b134"), 0.0, -0.1, 0.1)); scene.add(pv);
  scene.add(at(plane(1.3, 0.34, textTex("CAREER ROOM", "#fffaf0", "#243a73", 512, 130, { border: "#243a73" }), { basic: true }), X1 - 0.1, 2.8, -3, -Math.PI / 2));
  const fa = grp(at(box(0.16, 0.22, 0.07, "#e84f4f"), 0, 0, 0), at(box(0.12, 0.05, 0.02, "#ffffff", { out: false }), 0, 0.03, 0.04)); fa.position.set(X1 - 0.07, 1.4, -1.9); fa.rotation.y = -Math.PI / 2; scene.add(fa);
  scene.add(at(box(1.15, 0.85, 0.06, "#c98f58", { r: 0.02 }), X1 - 0.07, 1.8, -5.6, -Math.PI / 2), at(plane(1.05, 0.75, ctex(256, 180, (g, W, H) => { g.fillStyle = "#e9b878"; g.fillRect(0, 0, W, H); [["#fff3a8", 20, 20], ["#a9e4c8", 100, 30], ["#ffc2c2", 170, 16], ["#bcd7ff", 40, 100], ["#fff3a8", 130, 98]].forEach(([c, x, y], i) => { g.fillStyle = c; g.save(); g.translate(x + 30, y + 30); g.rotate((i - 2) * 0.07); g.fillRect(-30, -30, 60, 60); g.fillStyle = "#c0334d"; g.beginPath(); g.arc(0, -26, 5, 0, 7); g.fill(); g.restore(); }); }), { basic: true }), X1 - 0.11, 1.8, -5.6, -Math.PI / 2));
  scene.add(at(clockObj(0.3), X1 - 0.08, 2.9, -6.4, -Math.PI / 2));
  // back wall features
  const wb = grp(at(box(2.8, 1.5, 0.08, "#fffaf0", { r: 0.03 }), 0, 0, 0), at(plane(2.6, 1.3, ctex(512, 256, (g, W, H) => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.strokeStyle = "#cfd6e6"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 42); g.lineTo(W, i * 42); g.stroke(); } g.strokeStyle = "#ec5b5b"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(40, 200); g.lineTo(130, 150); g.lineTo(200, 170); g.lineTo(290, 90); g.lineTo(380, 60); g.lineTo(470, 30); g.stroke(); g.fillStyle = "#243a73"; g.font = "900 34px Inter"; g.fillText("Q3 GROWTH", 30, 50); [["#5cc59b", 60], ["#f2b134", 100], ["#7fb6ff", 70]].forEach(([c, h], i) => { g.fillStyle = c; g.fillRect(60 + i * 40, 240 - h, 26, h); }); }), { basic: true }), 0, 0, 0.05)); wb.position.set(-0.3, 1.75, ZB + 0.05); scene.add(wb);
  scene.add(at(clockObj(0.34), 2.4, 2.6, ZB + 0.06), at(clockObj(0.0001), 0, -9, 0));
  scene.add(at(box(1.0, 0.7, 0.06, "#7ec8d8"), -3.4, 2.1, ZB + 0.05), at(plane(0.9, 0.6, textTex("NOV\n11", "#fffaf0", "#e84f4f", 256, 170, { size: 70 }), { basic: true }), -3.4, 2.1, ZB + 0.09));
  // ceiling lights + pendants
  for (const [x, z] of [[-2.5, -1], [2.5, -1], [-2.5, -5.5], [2.5, -5.5], [0, 2.5]]) { scene.add(at(box(1.5, 0.05, 0.7, "#ffffff", { emissive: "#fff6df", ei: 1.4, r: 0.02 }), x, HH - 0.03, z)); const gl = glow(0xfff0c8, 3.2, 0.45); gl.position.set(x, HH - 0.3, z); scene.add(gl); }
  // desks both sides, partitions, chairs
  const zs = [-0.6, -3.1, -5.6, -8.0]; const used = [];
  zs.forEach((z, i) => { for (const s of [-1, 1]) { const x = s * 3.35; const d = desk((i + (s > 0 ? 1 : 0)) % 2); d.position.set(x, 0, z); d.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(d);
    const part = box(0.07, 1.35, 1.95, s < 0 ? "#2f9aa6" : MUSTARD, { r: 0.03 }); part.position.set(x + s * 0.5, 0.68, z); scene.add(part);
    const ch = chair(i % 2 ? MUSTARD : "#2c4a9a"); ch.position.set(x - s * 0.92, 0, z + (i % 2 ? 0.25 : -0.1)); ch.rotation.y = s < 0 ? Math.PI / 2 + 0.3 * (i - 1.5) / 2 : -Math.PI / 2 - 0.3 * (i - 1.5) / 2; scene.add(ch); } });
  // props
  scene.add(plantBig(-5.2, ZB + 0.8, 1.15), plantBig(5.1, 3.0, 1.0), plantBig(-5.2, 3.4, 0.9));
  const cooler = grp(at(box(0.42, 0.9, 0.42, "#f4f6fb"), 0, 0.45, 0), at(rcyl(0.17, 0.17, 0.5, "#8fd0f0", { opacity: 0.8, out: true }), 0, 1.15, 0), at(box(0.1, 0.06, 0.05, "#ec5b5b"), 0.0, 0.75, 0.22), at(box(0.1, 0.06, 0.05, "#3b7bdc"), 0.12, 0.75, 0.22)); cooler.position.set(5.2, 0, 0.8); cooler.rotation.y = -Math.PI / 2; scene.add(cooler);
  const printer = grp(at(box(0.8, 0.9, 0.55, "#d9deea"), 0, 0.45, 0), at(box(0.7, 0.35, 0.5, "#f4f6fb"), 0, 1.05, 0), at(box(0.3, 0.02, 0.2, "#ffffff", { out: false }), 0, 1.24, 0.1, 0.1)); printer.position.set(5.3, 0, -8.1); printer.rotation.y = -Math.PI / 2 + 0.3; scene.add(printer);
  for (const [x, z] of [[-5.3, -4.4], [-5.3, -5.1]]) scene.add(at(box(0.55, 1.2, 0.5, "#8a96b4", { r: 0.03 }), x, 0.6, z, Math.PI / 2));
  scene.add(at(box(1.9, 0.02, 11, "#f1e4cb", { r: 0.01 }), 0, 0.012, -2.5), at(box(1.55, 0.026, 10.6, "#2b3f7a", { r: 0.01, out: false }), 0, 0.02, -2.5));
  const rack = grp(at(rcyl(0.025, 0.025, 1.7, "#3b4466"), 0, 0.85, 0), at(rcyl(0.25, 0.25, 0.03, "#3b4466"), 0, 0.02, 0)); for (let i = 0; i < 4; i++) rack.add(at(rcyl(0.012, 0.012, 0.22, "#3b4466", { out: false }), Math.cos(i * 1.6) * 0.1, 1.72, Math.sin(i * 1.6) * 0.1, 0, Math.sin(i * 1.6) * 0.8, -Math.cos(i * 1.6) * 0.8)); rack.add(at(box(0.4, 0.6, 0.1, "#ec5b5b", { r: 0.05 }), 0.12, 1.4, 0.08), at(box(0.3, 0.45, 0.08, "#243a73", { r: 0.04 }), -0.12, 1.5, -0.08)); rack.position.set(-5.3, 0, 0.2 + 3); scene.add(rack);
  for (const [x, z, c] of [[4.9, -7.3, "#c98f58"], [4.5, -7.8, "#d9a468"], [5.2, -7.9, "#b98048"]]) scene.add(at(box(0.5, 0.4, 0.45, c, { r: 0.03 }), x - 0.5, 0.2, z + 1.8, 0.2));
  for (const x of [-2.5, 2.5]) { const cord = rcyl(0.01, 0.01, 1.2, "#2a2547", { out: false }); cord.position.set(x, HH - 0.6, -3); const sh2 = rcyl(0.05, 0.3, 0.26, "#f2b134", { out: true, r: 0.02 }); sh2.position.set(x, HH - 1.3, -3); const bulb = sph(0.08, "#fff6d8", { out: false, emissive: "#fff6d8", ei: 2 }); bulb.position.set(x, HH - 1.38, -3); const gl = glow(0xffe0a0, 1.4, 0.7); gl.position.set(x, HH - 1.38, -3); scene.add(cord, sh2, bulb, gl); }
  scene.add(at(rcyl(0.18, 0.15, 0.3, "#3b4466"), 2.55, 0.15, -1.2)); // bin
  // floating dust
  const dg = new THREE.BufferGeometry(); const dp = []; for (let i = 0; i < 220; i++) dp.push(-5 + rnd() * 6, 0.4 + rnd() * 2.8, 4 - rnd() * 12); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff3cc, size: 0.07, map: glowTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
  // character
  const amara = person(scene, chars.Amara.tex, chars.Amara.meta, -0.2, 0, -0.9, K, camera);
  return { persons: [amara], cams: [
    { name: "hero", pos: [3.4, 1.3, 1.8], look: [-2.8, 0.95, -5.0], fov: 54, focus: 7.2, aperture: 0.00005 },
    { name: "window-side", pos: [1.3, 1.25, 0.9], look: [-5.6, 1.25, -3.8], fov: 62, focus: 5, aperture: 0.00008 },
    { name: "low-aisle", pos: [-2.0, 0.55, 2.6], look: [1.2, 1.0, -6], fov: 70, focus: 3.4, aperture: 0.00018 },
  ] };
}
