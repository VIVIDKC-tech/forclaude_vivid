// Free-standing Victorian street clock: cast-iron post, brass bezel, glass, shaped hands. Two faces (+z / -z). Nothing touches a wall.
import { THREE, box, sph, rcyl, tor, at, ctex } from "./lib.js";

function dialTex() {
  return ctex(1024, 1024, (g, W, H) => {
    const c = W / 2; g.fillStyle = "#16343b"; g.fillRect(0, 0, W, H);
    const rg = g.createRadialGradient(c - 60, c - 80, 40, c, c, 470); rg.addColorStop(0, "#fffaf0"); rg.addColorStop(0.75, "#f4ead2"); rg.addColorStop(1, "#e4d4ae"); g.fillStyle = rg; g.beginPath(); g.arc(c, c, 470, 0, 7); g.fill();
    g.strokeStyle = "#1b1d2e"; g.lineWidth = 10; g.beginPath(); g.arc(c, c, 466, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(c, c, 372, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, 440, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = 440, r2 = big ? 396 : 420; g.lineWidth = big ? 9 : 4; g.beginPath(); g.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.lineTo(c + Math.sin(a) * r2, c - Math.cos(a) * r2); g.stroke(); }
    g.fillStyle = "#1b1d2e"; g.font = "bold 118px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const num = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 318; g.save(); g.translate(c + Math.sin(a) * r, c - Math.cos(a) * r); g.font = `bold ${i % 3 ? 86 : 104}px Georgia, 'Times New Roman', serif`; g.fillText(num[i], 0, 4); g.restore(); }
    g.font = "bold 34px Georgia, serif"; g.fillStyle = "#6b2d2d"; g.fillText("RIVERSIDE", c, c - 150); g.font = "26px Georgia, serif"; g.fillText("— EST. 1912 —", c, c + 190);
    g.fillStyle = "#c79a2e"; for (const a of [0.6, 2.54, 3.74, 5.68]) { g.beginPath(); g.arc(c + Math.sin(a) * 200, c - Math.cos(a) * 200, 10, 0, 7); g.fill(); }
  });
}
function handShape(pts) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
function hand(shape, color, depth) { const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 })); m.castShadow = true; return m; }

export function buildStreetClock(scene, x, z, y0 = 4.1) {
  const G = new THREE.Group(); G.position.set(x, 0, z); scene.add(G);
  const brass = "#e0b34a", iron = "#1c5f66", dark = "#14232a";
  G.add(at(box(1.0, 0.25, 1.0, dark, { r: 0.05 }), 0, 0.125, 0), at(box(0.78, 0.22, 0.78, iron, { r: 0.05 }), 0, 0.36, 0), at(rcyl(0.26, 0.33, 0.35, iron), 0, 0.64, 0));
  G.add(at(rcyl(0.15, 0.19, 2.9, iron), 0, 2.3, 0)); for (const yy of [0.9, 1.6, 2.5, 3.4]) G.add(at(tor(0.19, 0.035, brass, { seg: 28 }), 0, yy, 0, 0, Math.PI / 2));
  G.add(at(rcyl(0.3, 0.17, 0.3, iron), 0, 3.82, 0));
  // clock drum (axis along z) with two faces
  const drum = rcyl(0.82, 0.82, 0.5, iron); drum.rotation.x = Math.PI / 2; drum.position.y = y0; G.add(drum);
  const tex = dialTex(); const hands = [];
  for (const s of [1, -1]) {
    const F = new THREE.Group(); F.position.set(0, y0, s * 0.255); F.rotation.y = s > 0 ? 0 : Math.PI; G.add(F);
    const bezel = tor(0.76, 0.075, brass, { seg: 48 }); bezel.position.z = 0.01; F.add(bezel);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.72, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); dial.receiveShadow = true; F.add(dial);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.1, depthWrite: false })); glass.position.z = 0.09; F.add(glass);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48, 1.0, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false })); hl.position.z = 0.095; F.add(hl);
    const hour = new THREE.Group(), minute = new THREE.Group(), second = new THREE.Group();
    hour.add(at(hand(handShape([[0, -0.1], [0.05, 0.02], [0.03, 0.12], [0.012, 0.2], [0, 0.4], [-0.012, 0.2], [-0.03, 0.12], [-0.05, 0.02]]), "#15121f", 0.02), 0, 0, 0)); hour.position.z = 0.03;
    minute.add(hand(handShape([[0, -0.14], [0.03, -0.02], [0.02, 0.15], [0, 0.58], [-0.02, 0.15], [-0.03, -0.02]]), "#15121f", 0.02)); minute.position.z = 0.055;
    second.add(hand(handShape([[-0.008, -0.16], [0.008, -0.16], [0.006, 0.6], [-0.006, 0.6]]), "#b8312f", 0.008)); const cw = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshStandardMaterial({ color: "#b8312f" })); cw.position.set(0, -0.16, 0.005); second.add(cw); second.position.z = 0.075;
    const cap = sph(0.05, brass, { out: false }); cap.scale.z = 0.5; cap.position.z = 0.085; F.add(hour, minute, second, cap); hands.push({ hour, minute, second });
  }
  // crown: dome, ball, spike, small brackets
  const dome = rcyl(0.04, 0.86, 0.55, iron); dome.position.y = y0 + 0.95; G.add(dome); G.add(at(sph(0.12, brass), 0, y0 + 1.3, 0), at(rcyl(0.012, 0.03, 0.4, brass, { out: false }), 0, y0 + 1.55, 0));
  for (const sx of [-1, 1]) G.add(at(box(0.08, 0.5, 0.08, iron, { r: 0.02 }), sx * 0.4, y0 - 0.95, 0, 0, 0, sx * 0.5));
  return { group: G, hands };
}
// set the time: h, m, s fractional; clockwise = negative rotation.z
export function setClock(c, h, m, s) { const A = Math.PI * 2; for (const k of c.hands) { k.hour.rotation.z = -((h % 12) / 12 + m / 720) * A; k.minute.rotation.z = -(m / 60 + s / 3600) * A; k.second.rotation.z = -(s / 60) * A; } }

// Reusable clock face (faces +z). Outer radius ~R (bezel included). hands: {hour, minute, second}
let _dial;
export function makeClockFace(R, brass = "#e0b34a", withBezel = true) {
  _dial ??= dialTex(); const F = new THREE.Group(); const s = R / 0.835; const G = new THREE.Group(); F.add(G); G.scale.setScalar(s);
  if (withBezel) { const bezel = tor(0.76, 0.075, brass, { seg: 48 }); bezel.position.z = 0.01; G.add(bezel); }
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.72, 64), new THREE.MeshStandardMaterial({ map: _dial, roughness: 0.55 })); dial.receiveShadow = true; G.add(dial);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.08, depthWrite: false })); glass.position.z = 0.09; G.add(glass);
  const hour = new THREE.Group(), minute = new THREE.Group(), second = new THREE.Group();
  hour.add(hand(handShape([[0, -0.1], [0.05, 0.02], [0.03, 0.12], [0.012, 0.2], [0, 0.4], [-0.012, 0.2], [-0.03, 0.12], [-0.05, 0.02]]), "#15121f", 0.02)); hour.position.z = 0.03;
  minute.add(hand(handShape([[0, -0.14], [0.03, -0.02], [0.02, 0.15], [0, 0.58], [-0.02, 0.15], [-0.03, -0.02]]), "#15121f", 0.02)); minute.position.z = 0.055;
  second.add(hand(handShape([[-0.008, -0.16], [0.008, -0.16], [0.006, 0.6], [-0.006, 0.6]]), "#b8312f", 0.008)); const cw = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshStandardMaterial({ color: "#b8312f" })); cw.position.set(0, -0.16, 0.005); second.add(cw); second.position.z = 0.075;
  const cap = sph(0.05, brass, { out: false }); cap.scale.z = 0.5; cap.position.z = 0.085; G.add(hour, minute, second, cap);
  return { group: F, hands: { hour, minute, second } };
}
export function setHands(h, hh, mm, ss) { const A = Math.PI * 2; h.hour.rotation.z = -((hh % 12) / 12 + mm / 720) * A; h.minute.rotation.z = -(mm / 60 + ss / 3600) * A; h.second.rotation.z = -(ss / 60) * A; }
