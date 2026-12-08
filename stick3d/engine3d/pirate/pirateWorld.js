// PIRATE DEMO worlds (built fresh for this video, per house rule): sunny DECK and pitch-black HOLD.
// DECK: deck surface y=0, x -3.2..3.2, z -7..7, mast at (0,0,-2.2), hatch hole at (1.6, 0, 1.4) 1.0x1.0, ocean y=-1.6.
// HOLD: floor y=0, x -3.6..3.6, z -4.5..4.5, ceiling y=2.9 with the hatch opening at (1.6, 2.9, 1.4).
import * as THREE from "three";
import { plankTex, ctex, glow, shaft } from "../lib.js";
import { sack, bulbString } from "../world/genreProps.js";

const std = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, map: o.map ?? null, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? "#000", emissiveIntensity: o.ei ?? 1 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const ink = (o, t = 0.012) => { const m = new THREE.MeshBasicMaterial({ color: "#2a1c14", side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normalize(normal) * ${t.toFixed(4)};`); }; const h = new THREE.Mesh(o.geometry, m); o.add(h); return o; };

export function barrel(s = 1, col = "#8a5a34") {
  const pts = []; for (let i = 0; i <= 12; i++) { const v = i / 12; pts.push(new THREE.Vector2(0.28 * s * (0.86 + 0.14 * Math.sin(v * Math.PI)), v * 0.8 * s)); }
  const g = new THREE.Group(); const b = ink(mesh(new THREE.LatheGeometry(pts, 28), std(col, { map: plankTex("#9a6a44", "#7a5232", "#4a3020", 10, 1) })), 0.008); g.add(b);
  for (const y of [0.12, 0.68]) { const r = mesh(new THREE.TorusGeometry(0.265 * s, 0.014 * s, 6, 28), std("#3a3434", { metal: 0.5, rough: 0.5 }), 0, y * s, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  g.add(mesh(new THREE.CircleGeometry(0.245 * s, 24), std("#7a5232"), 0, 0.8 * s, 0)).children; g.children[g.children.length - 1].rotation.x = -Math.PI / 2; return g;
}
export function crate(s = 0.7) { const g = new THREE.Group(); g.add(ink(mesh(new THREE.BoxGeometry(s, s, s), std("#b0844e", { map: plankTex("#b88a52", "#9a7040", "#5a3a20", 4, 4) }), 0, s / 2, 0), 0.008));
  for (const [x, z, r] of [[0, s / 2 + 0.005, 0], [0, -s / 2 - 0.005, 0]]) { const p = mesh(new THREE.BoxGeometry(s * 1.02, 0.06, 0.02), std("#6a4a2a"), x, s / 2, z); p.rotation.z = 0.78; g.add(p); } return g; }

export function buildDeck(scene) {
  const W = {};
  // ocean: big plane with moving swells + sun glints
  const oc = new THREE.PlaneGeometry(400, 400, 200, 200); oc.rotateX(-Math.PI / 2);
  const om = new THREE.MeshStandardMaterial({ color: "#2f7fb0", roughness: 0.25, metalness: 0.1 }); const uT = { value: 0 };
  om.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = "uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat w=sin(position.x*0.35+uT*1.2)*0.18+sin(position.z*0.5+uT*1.6)*0.12+sin((position.x+position.z)*1.1+uT*2.3)*0.04;transformed.y+=w;"); };
  const ocean = new THREE.Mesh(oc, om); ocean.position.y = -1.6; ocean.receiveShadow = true; scene.add(ocean); W.uT = uT;
  // hull + deck
  const hull = mesh(new THREE.BoxGeometry(7.2, 2.4, 16), std("#5a2f1e", { map: plankTex("#6a3a22", "#55301c", "#2a160c", 2, 10) }), 0, -1.25, 0); scene.add(ink(hull, 0.02));
  const bow = mesh(new THREE.ConeGeometry(3.6, 4, 4), std("#5a2f1e"), 0, -1.3, -10); bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.6); scene.add(bow);
  const deckTex = plankTex("#b8865a", "#a07448", "#5a3a22", 1, 9); const deck = mesh(new THREE.BoxGeometry(6.6, 0.12, 15.4), std("#ffffff", { map: deckTex }), 0, -0.06, 0); scene.add(deck);
  // hatch: dark hole + frame + ladder hint
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ color: "#050304" })); hole.rotation.x = -Math.PI / 2; hole.position.set(1.6, 0.005, 1.4); scene.add(hole);
  for (const [x, z, w, d] of [[1.6, 0.86, 1.2, 0.1], [1.6, 1.94, 1.2, 0.1], [1.05, 1.4, 0.1, 1.0], [2.15, 1.4, 0.1, 1.0]]) { const fr = ink(mesh(new THREE.BoxGeometry(w, 0.14, d), std("#6a4428")), 0.008); fr.position.set(x, 0.07, z); scene.add(fr); }
  // rails + posts
  for (const sx of [-1, 1]) { scene.add(ink(mesh(new THREE.BoxGeometry(0.12, 0.1, 15.2), std("#7a4a2a"), sx * 3.2, 0.95, 0), 0.008)); for (let z = -7; z <= 7; z += 1.0) scene.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), std("#8a5a34"), sx * 3.2, 0.45, z)); }
  // mast, yards, sails, ropes
  scene.add(ink(mesh(new THREE.CylinderGeometry(0.14, 0.2, 11, 16), std("#7a4a2a"), 0, 5.5, -2.2), 0.015));
  const sailTex = ctex(512, 512, (g, w, h) => { g.fillStyle = "#efe6cf"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,100,70,.35)"; g.lineWidth = 3; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = "#d8ccb0"; g.fillRect(300, 330, 70, 60); g.fillStyle = "#1d1a22"; g.beginPath(); g.arc(w / 2, h * 0.45, 70, 0, 7); g.fill(); g.fillStyle = "#efe6cf"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 26, h * 0.43, 16, 0, 7); g.fill(); } g.fillRect(w / 2 - 30, h * 0.53, 60, 14); });
  for (const [y, wdt, hgt] of [[3.1, 5.2, 3.0], [7.0, 4.0, 2.4]]) {
    { const yard = ink(mesh(new THREE.CylinderGeometry(0.07, 0.07, wdt + 0.6, 10), std("#7a4a2a"), 0, y + hgt / 2 + 0.1, -2.15), 0.01); yard.rotation.z = Math.PI / 2; scene.add(yard); }
    const sg = new THREE.PlaneGeometry(wdt, hgt, 16, 8); const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i); p.setZ(i, 0.55 * (1 - Math.pow(x / (wdt / 2), 2)) * (0.6 + 0.4 * (1 - Math.abs(yy) / (hgt / 2)))); } sg.computeVertexNormals();
    const sail = mesh(sg, std("#ffffff", { map: sailTex, side: THREE.DoubleSide, rough: 0.95 }), 0, y, -2.0); scene.add(sail); W.sail = W.sail || sail;
  }
  const ropeM = new THREE.MeshStandardMaterial({ color: "#3a2a1a" });
  for (const [a, b] of [[[0, 10.4, -2.2], [3.1, 0.95, 2]], [[0, 10.4, -2.2], [-3.1, 0.95, 2]], [[0, 10.4, -2.2], [3.1, 0.95, -6]], [[0, 10.4, -2.2], [-3.1, 0.95, -6]], [[0, 10.4, -2.2], [0, 1, -7.6]]]) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, d.length(), 4), ropeM); r.position.copy(A).addScaledVector(d, 0.5); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); scene.add(r); }
  // flag on top
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.65, 10, 4), std("#1d1a22", { side: THREE.DoubleSide })); fl.position.set(0.55, 10.8, -2.2); scene.add(fl); W.flag = fl; W.flagBase = fl.geometry.attributes.position.array.slice();
  // dressing: barrels, crates, cannons, coiled rope, wheel
  for (const [x, z, s] of [[-2.4, 3.8, 1], [-2.0, 4.5, 0.9], [-2.6, 4.6, 0.85], [2.5, -4.6, 1], [-2.5, -0.6, 1]]) { const b = barrel(s); b.position.set(x, 0, z); scene.add(b); }
  for (const [x, z, s, r] of [[2.4, 3.9, 0.7, 0.3], [2.5, 4.6, 0.55, -0.2], [-2.3, -5.5, 0.7, 0.5]]) { const c = crate(s); c.position.set(x, 0, z); c.rotation.y = r; scene.add(c); }
  for (const sx of [-1, 1]) for (const z of [-1.0, 2.6, 5.4]) { const g = new THREE.Group(); g.add(ink(mesh(new THREE.BoxGeometry(0.5, 0.3, 0.7), std("#5a3a22")), 0.008)); const bar = ink(mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.2, 16), std("#2a2a2e", { metal: 0.6, rough: 0.45 })), 0.008); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.32, 0.25); g.add(bar);
    for (const wz of [-0.25, 0.25]) for (const wx of [-0.27, 0.27]) { const wh = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), std("#3a2a1a"), wx, 0.1, wz); wh.rotation.z = Math.PI / 2; g.add(wh); }
    g.position.set(sx * 2.75, 0.15, z); g.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g); }
  const coil = mesh(new THREE.TorusGeometry(0.25, 0.06, 8, 24), std("#a88a5a")); coil.rotation.x = Math.PI / 2; coil.position.set(-0.9, 0.06, 2.8); scene.add(coil);
  const wheel = new THREE.Group(); wheel.add(mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 32), std("#7a4a2a"))); for (let i = 0; i < 8; i++) { const sp = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 6), std("#7a4a2a")); sp.rotation.z = (i * Math.PI) / 8; wheel.add(sp); }
  wheel.position.set(0, 1.25, 6.2); scene.add(wheel); scene.add(mesh(new THREE.BoxGeometry(0.2, 1.0, 0.2), std("#6a4428"), 0, 0.5, 6.25));
  // distant island + rival ship silhouettes for depth
  const isl = mesh(new THREE.SphereGeometry(30, 32, 16), std("#5f8f4a"), -70, -24, -140); isl.scale.set(1.6, 1, 1); scene.add(isl);
  const sand = mesh(new THREE.CylinderGeometry(52, 56, 2, 40), std("#e8d6a2"), -70, -1.5, -140); scene.add(sand);
  for (let i = 0; i < 6; i++) { const p = mesh(new THREE.ConeGeometry(4, 9, 8), std("#3f7a3a"), -90 + i * 8, 4 + (i % 2) * 3, -150 + (i % 3) * 6); scene.add(p); }
  return W;
}

export function buildHold(scene) {
  const W = {};
  const tex = plankTex("#7a5232", "#6a4628", "#2a160c", 6, 2);
  const room = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.9, 9), std("#ffffff", { map: tex, side: THREE.BackSide })); room.position.y = 1.45; room.receiveShadow = true; scene.add(room);
  const floor = mesh(new THREE.PlaneGeometry(7.2, 9), std("#ffffff", { map: plankTex("#8a5e3a", "#74502e", "#2a160c", 1, 8) })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; scene.add(floor);
  for (let z = -4; z <= 4; z += 1.6) scene.add(ink(mesh(new THREE.BoxGeometry(7.2, 0.22, 0.22), std("#5a3a22"), 0, 2.78, z), 0.008));
  for (const x of [-2.2, 2.2]) for (const z of [-2.6, 1.0]) scene.add(ink(mesh(new THREE.BoxGeometry(0.22, 2.9, 0.22), std("#5a3a22"), x, 1.45, z), 0.008));
  // hatch opening: bright square in the ceiling + light shaft (shown when open)
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ color: "#cfe6ff" })); sky.rotation.x = Math.PI / 2; sky.position.set(1.6, 2.895, 1.4); scene.add(sky);
  const sh = shaft("#fff2d0", 1.0, 2.9, 0.28); sh.position.set(1.6, 2.9, 1.4); scene.add(sh); W.shaft = sh;
  const ladder = new THREE.Group(); for (const x of [-0.25, 0.25]) ladder.add(mesh(new THREE.BoxGeometry(0.06, 3.1, 0.06), std("#6a4428"), x, 1.5, 0)); for (let y = 0.3; y < 2.9; y += 0.35) ladder.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 0.05), std("#6a4428"), 0, y, 0));
  ladder.position.set(2.35, 0, 1.4); ladder.rotation.set(0, Math.PI / 2, -0.12); scene.add(ladder);
  // cargo
  for (const [x, z, s] of [[-2.6, -3.4, 1], [-1.9, -3.6, 0.95], [-2.6, -2.6, 0.9], [2.7, -3.5, 1], [-2.8, 2.6, 1], [0.2, -1.2, 1.0]]) { const b = barrel(s); b.position.set(x, 0, z); scene.add(b); W.trip = W.trip || (x === 0.2 ? b : null); if (x === 0.2) W.trip = b; }
  for (const [x, z, s, r] of [[2.6, -2.4, 0.8, 0.2], [2.7, -1.5, 0.6, -0.3], [-1.2, -3.5, 0.7, 0.1], [2.5, 3.2, 0.8, 0.4]]) { const c = crate(s); c.position.set(x, 0, z); c.rotation.y = r; scene.add(c); }
  for (const [x, z] of [[-1.5, 3.2], [-1.0, 3.5]]) { const s = sack({ label: "RUM" }); s.position.set(x, 0, z); scene.add(s); }
  const chest = new THREE.Group(); chest.add(ink(mesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), std("#7a3a1e"), 0, 0.225, 0), 0.008)); const lid = ink(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 16, 1, false, 0, Math.PI), std("#7a3a1e"), 0, 0.45, 0), 0.008); lid.rotation.z = Math.PI / 2; chest.add(lid);
  chest.add(mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), std("#d9b45a", { metal: 0.8, rough: 0.3 }), 0, 0.42, 0.26)); const gold = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), std("#ffd23a", { metal: 0.9, rough: 0.25, emissive: "#ffb020", ei: 0.4 })); gold.position.set(0.1, 0.5, 0.1); chest.add(gold);
  chest.position.set(-0.4, 0, -3.3); scene.add(chest); W.chest = chest;
  // lantern (unlit until the eye adapts) + lights
  const lan = bulbString([-2.0, 2.7, 0.2], [-0.4, 2.7, 0.2], { n: 1, sag: 0.25, col: "#ffcf7a" }); scene.add(lan); W.lantern = lan;
  W.amb = new THREE.HemisphereLight("#6a7ab0", "#1a1410", 0.05); scene.add(W.amb);
  W.moon = new THREE.SpotLight("#dfe8ff", 0, 7, 0.45, 0.6); W.moon.position.set(1.6, 3.4, 1.4); W.moon.target.position.set(1.6, 0, 1.4); W.moon.castShadow = true; scene.add(W.moon, W.moon.target);
  W.warm = new THREE.PointLight("#ffcf8a", 0, 10, 1.5); W.warm.position.set(-1.2, 2.3, 0.2); W.warm.castShadow = true; scene.add(W.warm);
  W.fill = new THREE.DirectionalLight("#b8c8ff", 0); W.fill.position.set(2, 4, 6); scene.add(W.fill);
  return W;
}
