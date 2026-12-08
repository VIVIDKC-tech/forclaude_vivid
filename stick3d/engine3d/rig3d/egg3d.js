// EGG3D — real 3D characters in the reference style (replaces flat SVG cards for genre videos, 2026-12-08).
// Egg head (lathe, face painted onto the curved surface so it shades with the scene light), potato body with an
// outfit texture, sleeved arms + stick legs driven by two-bone IK, real 3D hats. Reusable: build from a spec
// (cast3d.js keeps the recurring cast), then call update(t, state) every frame.
//
// state = { mood, talk 0..1, blink, patch: "down"|"up"|null, handL, handR: [x,y,z] local target or null,
//           footL, footR, lean, headTilt, headTurn, squash, look: [-1..1] }
// moods: smile, laugh, shock, worry, angry, smirk, squint, neutral
import * as THREE from "three";

export const INK = "#3b2a22", EGG = "#f4eee2";
const SEG = 64;

function ctex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// inverted-hull ink outline (thin, brown) — same idea as lib.js mk(), self-contained here
const _ol = new Map();
function outline(mesh, t = 0.006, col = INK) {
  const key = col + t; let m = _ol.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normalize(normal) * ${t.toFixed(4)};`); }; m.customProgramCacheKey = () => "eggol" + t; _ol.set(key, m); }
  const o = new THREE.Mesh(mesh.geometry, m); o.raycast = () => {}; mesh.add(o); return mesh;
}
function M(geo, color, o = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, map: o.map ?? null, emissive: o.emissive ?? "#000", emissiveIntensity: o.ei ?? 1 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (o.out !== false) outline(m, o.t ?? 0.006); return m;
}

// ---------------------------------------------------------------- head geometry (tall egg, slightly wider jaw)
export const HEAD = { R: 0.2, H: 0.56, base: 0.83 };
function headGeo(R = HEAD.R, H = HEAD.H) {
  const pts = []; const N = 40;
  for (let j = 0; j <= N; j++) { const v = -1 + (2 * j) / N; const n = 2.5; let r = R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), n)), 1 / n); r *= 1 + 0.05 * -v; pts.push(new THREE.Vector2(Math.max(r, 1e-4), ((v + 1) / 2) * H)); }
  return new THREE.LatheGeometry(pts, SEG, Math.PI, Math.PI * 2);  // phiStart=PI -> the face (uv.x = 0.5) points to +z
}

// ---------------------------------------------------------------- face texture (drawn in head UV space)
// canvas 1024x512: x = u * 1024 around the head (front at 512), y = (1 - v) * 512 up the head. ~1.2 mm per px both ways.
const FW = 1024, FH = 512; const FX = 512; const vy = (v) => (1 - v) * FH;
function drawFace(g, f) {
  g.fillStyle = f.skin; g.fillRect(0, 0, FW, FH);
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
  const FS = 1.45, CY = vy(0.47); g.save(); g.translate(FX, CY); g.scale(FS, FS); g.translate(-FX, -CY);
  const eyeV = 0.55, sp = 56, ey = vy(eyeV);
  // cheeks
  if (f.blush) { g.fillStyle = "rgba(240,140,140,0.35)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(FX + s * 92, vy(0.43), 22, 13, 0, 0, 7); g.fill(); } }
  const eye = (s) => {
    const x = FX + s * sp; const m = f.mood; const patched = f.patch === "down" && s === 1;
    if (patched) return;
    if (f.blink || m === "laugh") { g.lineWidth = 8; g.beginPath(); g.arc(x, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
    if (m === "shock") { g.fillStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, ey - 4, 28, 33, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + (f.look || 0) * 8, ey - 2, 10, 0, 7); g.fill(); return; }
    if (m === "worry") { g.fillStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, ey, 22, 25, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + (f.look || 0) * 8, ey + 4, 8, 0, 7); g.fill(); return; }
    if (m === "squint") { g.lineWidth = 8; g.beginPath(); g.moveTo(x - 16, ey); g.lineTo(x + 16, ey); g.stroke(); return; }
    g.fillStyle = INK; g.beginPath(); g.ellipse(x + (f.look || 0) * 8, ey, 10, 15, 0, 0, 7); g.fill();  // signature dot eye
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + (f.look || 0) * 8 - 3, ey - 5, 3, 0, 7); g.fill(); g.fillStyle = INK;
  };
  eye(-1); eye(1);
  // brows
  const bv = { smile: [0, -6], laugh: [0, -10], shock: [0, -22], worry: [14, -10], angry: [-18, 2], smirk: [8, -6], squint: [-10, 0], neutral: [0, -4] }[f.mood] || [0, 0];
  g.lineWidth = 8; for (const s of [-1, 1]) { const x = FX + s * sp, y = ey - 42 + bv[1]; const a = (s * bv[0] * Math.PI) / 180; const lift = f.mood === "smirk" && s === -1 ? -10 : 0;
    g.beginPath(); g.moveTo(x - Math.cos(a) * 22, y + Math.sin(a) * 22 * s + lift); g.lineTo(x + Math.cos(a) * 22, y - Math.sin(a) * 22 * s + lift); g.stroke(); }
  // mouth
  const my = vy(0.33), open = f.talk || 0;
  g.lineWidth = 7;
  const mouthOpen = (w, h) => { g.fillStyle = "#6a1e28"; g.beginPath(); g.moveTo(FX - w, my - 4); g.quadraticCurveTo(FX, my - 10, FX + w, my - 4); g.quadraticCurveTo(FX, my + h * 2, FX - w, my - 4); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = "#e8667a"; g.beginPath(); g.ellipse(FX, my + h * 1.2, w * 0.5, h * 0.55, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(FX - w, my - 12, w * 2, 9); g.restore(); };
  if (f.mood === "laugh") mouthOpen(40, 28 + open * 8);
  else if (f.mood === "shock") { g.fillStyle = "#6a1e28"; g.beginPath(); g.ellipse(FX, my + 6, 14, 20 + open * 6, 0, 0, 7); g.fill(); g.stroke(); }
  else if (f.mood === "angry") { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(FX - 34, my - 10, 68, 22, 6); g.fill(); g.stroke(); g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(FX + i * 12, my - 10); g.lineTo(FX + i * 12, my + 12); g.stroke(); } }
  else if (open > 0.15) mouthOpen(26, 8 + open * 16);
  else if (f.mood === "worry") { g.beginPath(); g.moveTo(FX - 22, my + 8); g.quadraticCurveTo(FX, my - 6, FX + 22, my + 8); g.stroke(); }
  else if (f.mood === "smirk") { g.beginPath(); g.moveTo(FX - 24, my + 2); g.quadraticCurveTo(FX + 4, my + 10, FX + 30, my - 10); g.stroke(); }
  else { g.beginPath(); g.moveTo(FX - 28, my - 2); g.quadraticCurveTo(FX, my + 20, FX + 28, my - 2); g.stroke(); }
  // face props
  for (const k of f.face || []) {
    if (k === "handlebar") { g.fillStyle = "#4a3326"; g.beginPath(); g.moveTo(FX, my - 22); g.bezierCurveTo(FX - 30, my - 34, FX - 60, my - 20, FX - 70, my - 40); g.bezierCurveTo(FX - 56, my - 8, FX - 24, my - 10, FX, my - 14);
      g.bezierCurveTo(FX + 24, my - 10, FX + 56, my - 8, FX + 70, my - 40); g.bezierCurveTo(FX + 60, my - 20, FX + 30, my - 34, FX, my - 22); g.fill(); }
    if (k === "stubble") { g.fillStyle = "rgba(60,45,40,0.35)"; for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI, r = 70 + Math.random() * 18; g.fillRect(FX + Math.cos(a) * r * 1.1, my - 20 + Math.sin(a) * r * 0.6, 2, 2); } }
    if (k === "beard") { g.fillStyle = f.hair || "#3a2416"; g.beginPath(); g.moveTo(FX - 90, vy(0.42)); g.quadraticCurveTo(FX, vy(0.02), FX + 90, vy(0.42)); g.quadraticCurveTo(FX + 40, my + 30, FX, my + 26); g.quadraticCurveTo(FX - 40, my + 30, FX - 90, vy(0.42)); g.fill(); }
    if (k === "monocle") { g.lineWidth = 5; g.strokeStyle = "#c9a24a"; g.beginPath(); g.arc(FX + sp, ey, 30, 0, 7); g.stroke(); g.beginPath(); g.moveTo(FX + sp + 30, ey); g.quadraticCurveTo(FX + sp + 40, ey + 60, FX + sp + 20, my + 40); g.stroke(); g.strokeStyle = INK; }
  }
  // eye patch (+ strap around the head)
  let P = null; if (f.patch) { const px = FX + sp, py = f.patch === "down" ? ey : vy(0.78); g.fillStyle = "#1a1416"; g.beginPath(); g.ellipse(px, py, 32, 28, f.patch === "down" ? 0 : 0.3, 0, 7); g.fill(); P = [FX + (px - FX) * FS, CY + (py - CY) * FS]; }
  g.restore();
  if (P) { g.strokeStyle = "#1a1416"; g.lineWidth = 10; g.beginPath(); g.moveTo(0, vy(0.76)); g.quadraticCurveTo(FX - 160, vy(0.9), P[0] - 40, P[1] - 12); g.stroke();
    g.beginPath(); g.moveTo(P[0] + 40, P[1] - 8); g.quadraticCurveTo(FX + 260, vy(f.patch === "down" ? 0.62 : 0.84), FW, vy(0.76)); g.stroke(); g.strokeStyle = INK; }
  if (f.hairBand) { g.fillStyle = f.hair; g.fillRect(0, 0, FW, vy(0.86)); }
}

// ---------------------------------------------------------------- outfit textures (sphere UV, front at u=0.5)
function outfitTex(o) {
  const { kind = "plain", col = "#3a5a8a", col2 = "#ffffff", trim = "#d9b45a" } = o;
  return ctex(1024, 512, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    if (kind === "stripesV") { for (let i = 0; i < 40; i++) if (i % 2) { g.fillStyle = col2; g.fillRect((i * W) / 40, 0, W / 40, H); } }
    if (kind === "stripesH") { g.fillStyle = col2; for (let y = H * 0.18; y < H; y += H / 11) g.fillRect(0, y, W, H / 22); }
    if (kind === "coat" || kind === "pirateCoat" || kind === "tunic") {
      if (kind !== "tunic") { g.fillStyle = col2; g.beginPath(); g.moveTo(W / 2 - 70, 0); g.lineTo(W / 2, H * 0.42); g.lineTo(W / 2 + 70, 0); g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 6; g.stroke(); }
      g.fillStyle = kind === "pirateCoat" ? trim : "#d9c27a"; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W / 2 + s * 38, H * (0.48 + i * 0.12), 10, 0, 7); g.fill(); }
      g.fillStyle = "#2a1c14"; g.fillRect(0, H * 0.7, W, H * 0.07); g.fillStyle = trim; g.fillRect(W / 2 - 26, H * 0.69, 52, H * 0.09); g.fillStyle = "#2a1c14"; g.fillRect(W / 2 - 14, H * 0.715, 28, H * 0.04);
      if (kind === "tunic") { g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 5; for (const s of [-1, 1]) g.strokeRect(W / 2 + s * 90 - 34, H * 0.4, 68, 50); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); }
    }
    if (kind === "overalls") { g.fillStyle = col2; g.fillRect(0, 0, W, H * 0.35); g.fillStyle = col; g.fillRect(W / 2 - 110, H * 0.12, 220, H); g.strokeStyle = col; g.lineWidth = 26; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * 90, H * 0.14); g.lineTo(W / 2 + s * 200, 0); g.stroke(); } g.fillStyle = "#d9c27a"; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * 80, H * 0.2, 9, 0, 7); g.fill(); } }
    if (o.patch) { const c = o.patch; c.forEach((cc, i) => { g.fillStyle = cc; g.fillRect(W / 2 + 120, H * 0.3 + i * 14, 60, 14); }); }
    // soft vertical shading (top lighter, hem darker) reads as cloth volume
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}

// ---------------------------------------------------------------- 3D hats (origin = head base, top at HEAD.H)
const ring = (r, tube, col) => { const m = M(new THREE.TorusGeometry(r, tube, 8, 48), col, { out: false }); m.rotation.x = Math.PI / 2; return m; };
export const HATS3D = {
  tricorn(o) { const g = new THREE.Group(); const col = o.col || "#1f1a1c";
    const crown = M(new THREE.CylinderGeometry(0.15, 0.185, 0.14, 40), col); crown.position.y = HEAD.H - 0.02;
    const bg = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 72, 4); const p = bg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); const th = Math.atan2(z, x) - Math.PI / 2; const up = Math.max(0, (r - 0.15) / 0.17); p.setY(i, p.getY(i) + 0.13 * Math.pow(up, 1.3) * (0.5 - 0.5 * Math.cos(3 * th))); }
    bg.computeVertexNormals(); const brim = M(bg, col); brim.position.y = HEAD.H - 0.075;
    const trim = ring(0.3, 0.008, o.trim || "#d9b45a"); trim.position.y = HEAD.H - 0.07; trim.scale.set(1, 1, 1);
    const skull = M(new THREE.SphereGeometry(0.028, 16, 12), "#f4f1ea", { out: false }); skull.position.set(0, HEAD.H + 0.0, 0.17);
    g.add(crown, brim, skull); return g; },
  bandana(o) { const g = new THREE.Group(); const col = o.col || "#c8283a";
    const tex = ctex(256, 128, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; for (let y = 8; y < H; y += 22) for (let x = (y / 22) % 2 ? 6 : 17; x < W; x += 22) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
    const cap = M(new THREE.SphereGeometry(HEAD.R * 1.06, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), "#fff", { map: tex }); cap.position.y = HEAD.H * 0.6; cap.scale.set(1, 1.35, 1);
    const knot = M(new THREE.SphereGeometry(0.045, 12, 10), col); knot.position.set(0, HEAD.H * 0.66, -0.2);
    for (const s of [-1, 1]) { const tail = M(new THREE.ConeGeometry(0.035, 0.18, 8), col); tail.position.set(s * 0.05, HEAD.H * 0.55, -0.23); tail.rotation.set(0.5, 0, s * 0.5); g.add(tail); }
    g.add(cap, knot); return g; },
  boater(o) { const g = new THREE.Group(); const c = o.col || "#e9c97a"; const crown = M(new THREE.CylinderGeometry(0.16, 0.17, 0.1, 40), c); crown.position.y = HEAD.H + 0.0;
    const brim = M(new THREE.CylinderGeometry(0.3, 0.3, 0.018, 48), c); brim.position.y = HEAD.H - 0.045; const band = M(new THREE.CylinderGeometry(0.171, 0.171, 0.035, 40), o.band || "#2c3e8c", { out: false }); band.position.y = HEAD.H - 0.02; g.add(crown, brim, band); return g; },
  tophat(o) { const g = new THREE.Group(); const c = o.col || "#1d1a22"; const crown = M(new THREE.CylinderGeometry(0.15, 0.14, 0.32, 40), c); crown.position.y = HEAD.H + 0.1;
    const brim = M(new THREE.CylinderGeometry(0.26, 0.26, 0.018, 48), c); brim.position.y = HEAD.H - 0.06; const band = M(new THREE.CylinderGeometry(0.142, 0.142, 0.05, 40), o.band || "#8a1e2a", { out: false }); band.position.y = HEAD.H - 0.03; g.add(crown, brim, band); return g; },
  kepi(o) { const g = new THREE.Group(); const c = o.col || "#4a5a3a"; const crown = M(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 40), c); crown.position.y = HEAD.H - 0.0; crown.rotation.x = -0.12;
    const visor = M(new THREE.CylinderGeometry(0.2, 0.2, 0.014, 32, 1, false, -Math.PI / 2, Math.PI), "#1a1a1a"); visor.position.set(0, HEAD.H - 0.075, 0.03); visor.rotation.x = 0.2;
    const band = M(new THREE.CylinderGeometry(0.202, 0.202, 0.04, 40), o.band || "#8a1e2a", { out: false }); band.position.y = HEAD.H - 0.06; g.add(crown, visor, band); return g; },
  helmet(o) { const g = new THREE.Group(); const c = o.col || "#5a6248"; const dome = M(new THREE.SphereGeometry(0.24, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), c); dome.position.y = HEAD.H - 0.12; dome.scale.set(1, 0.85, 1.05);
    const rim = ring(0.24, 0.02, c); rim.position.y = HEAD.H - 0.12; g.add(dome, rim); return g; },
  flatcap(o) { const g = new THREE.Group(); const c = o.col || "#6a6058"; const cap = M(new THREE.SphereGeometry(0.22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), c); cap.position.set(0, HEAD.H - 0.1, 0.02); cap.scale.set(1, 0.5, 1.12);
    const visor = M(new THREE.CylinderGeometry(0.17, 0.17, 0.014, 32, 1, false, -Math.PI / 2, Math.PI), c); visor.position.set(0, HEAD.H - 0.095, 0.1); visor.rotation.x = 0.15; g.add(cap, visor); return g; },
  engineer(o) { const g = HATS3D.flatcap({ col: o.col || "#2c3e5c" }); if (o.goggles !== false) g.add(goggles3d(HEAD.H - 0.11)); return g; },
  aviator(o) { const g = new THREE.Group(); const c = o.col || "#7a4a2a"; const cap = M(new THREE.SphereGeometry(0.215, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), c); cap.position.y = HEAD.H * 0.66; cap.scale.set(1, 1.25, 1.05);
    for (const sd of [-1, 1]) { const flap = M(new THREE.SphereGeometry(0.07, 16, 12), c); flap.scale.set(0.45, 1, 0.8); flap.position.set(sd * 0.195, HEAD.H * 0.5, 0); g.add(flap); }
    g.add(cap, goggles3d(HEAD.H - 0.1)); return g; },
};
function goggles3d(y) { const g = new THREE.Group(); for (const s of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.05, 0.014, 10, 24), "#c9a24a", { metal: 0.6, rough: 0.35, out: false }); r.position.set(s * 0.065, y, 0.19); const l = M(new THREE.CircleGeometry(0.05, 24), "#bfe3ea", { rough: 0.1, metal: 0.2, out: false }); l.position.set(s * 0.065, y, 0.195); g.add(r, l); }
  const strap = M(new THREE.TorusGeometry(0.205, 0.012, 8, 48), "#3a2a1a", { out: false }); strap.rotation.x = Math.PI / 2; strap.position.y = y - 0.01; g.add(strap); return g; }

// ---------------------------------------------------------------- limb helper (unit cylinder stretched A->B)
const _Y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function limb(r0, r1, col, out = true) { const geo = new THREE.CylinderGeometry(r1, r0, 1, 10, 1); geo.translate(0, 0.5, 0); const m = M(geo, col, { out, t: 0.004 }); m.userData.set = (A, B) => { _d.subVectors(B, A); const L = _d.length(); m.position.copy(A); m.quaternion.setFromUnitVectors(_Y, _d.normalize()); m.scale.set(1, Math.max(L, 1e-4), 1); }; return m; }
function ik(S, T, a, b, pole, outE) { const d = new THREE.Vector3().subVectors(T, S); const L = Math.min(Math.max(d.length(), 1e-4), a + b - 1e-4); d.normalize();
  const cosA = (a * a + L * L - b * b) / (2 * a * L); const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize(); outE.copy(S).addScaledVector(d, a * cosA).addScaledVector(p, a * sinA); return S.clone().addScaledVector(d, L); }

// ---------------------------------------------------------------- the character
export class Egg3D {
  constructor(spec = {}) {
    this.spec = spec; const sk = spec.skin || EGG; this.root = new THREE.Group(); this.root.name = spec.name || "egg";
    this.body = new THREE.Group(); this.root.add(this.body);
    const bodyCol = spec.outfit?.col || "#3a5a8a";
    const torso = M(new THREE.SphereGeometry(1, 40, 28, -Math.PI / 2), "#fff", { map: outfitTex(spec.outfit || {}), t: 0.006 / 0.25 });
    torso.scale.set(0.235, 0.27, 0.2); torso.position.y = 0.6; this.torso = torso; this.body.add(torso);
    this.head = new THREE.Group(); this.head.position.y = HEAD.base; this.body.add(this.head);
    this.faceCache = new Map(); const hm = M(headGeo(), "#fff", { map: this.faceTex({ mood: "smile" }), rough: 0.62 }); this.headMesh = hm; this.head.add(hm);
    if (spec.hat && HATS3D[spec.hat]) { this.hat = HATS3D[spec.hat](spec.hatOpts || {}); this.head.add(this.hat); }
    if (spec.hair && !spec.hat) { const cap = M(new THREE.SphereGeometry(HEAD.R * 1.04, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), spec.hair); cap.position.y = HEAD.H * 0.62; cap.scale.set(1, 1.3, 1.02); this.head.add(cap); }
    const sleeve = spec.outfit?.sleeve || bodyCol;
    this.arms = [-1, 1].map((s) => { const up = limb(0.034, 0.03, sleeve), lo = limb(0.03, 0.026, sleeve); const hand = M(new THREE.SphereGeometry(0.042, 16, 12), spec.glove || EGG); const cuff = M(new THREE.TorusGeometry(0.03, 0.01, 6, 16), spec.outfit?.cuff || sleeve, { out: false }); this.body.add(up, lo, hand, cuff); return { s, up, lo, hand, cuff, E: new THREE.Vector3() }; });
    this.legs = [-1, 1].map((s) => { const up = limb(0.017, 0.016, INK, false), lo = limb(0.016, 0.015, INK, false); const shoe = M(new THREE.SphereGeometry(1, 20, 14), spec.shoe || "#231b17"); shoe.scale.set(0.055, 0.04, 0.085); this.root.add(up, lo, shoe); return { s, up, lo, shoe, K: new THREE.Vector3() }; });
    this.state = {};
  }
  faceTex(f) { const sp = this.spec; const key = JSON.stringify([f.mood, Math.round((f.talk || 0) * 4), !!f.blink, f.patch || "", Math.round((f.look || 0) * 2)]);
    if (!this.faceCache.has(key)) this.faceCache.set(key, ctex(FW, FH, (g) => drawFace(g, { skin: sp.skin || EGG, face: sp.face, hair: sp.hair, blush: sp.blush !== false, ...f })));
    return this.faceCache.get(key); }
  // t seconds, st = state (see header). Positions are in the character's local space (feet at y=0, facing +z).
  update(t, st = {}) {
    const ph = (this.spec.seed || 0) * 1.7; const breathe = Math.sin(t * 2.2 + ph) * 0.008; const sq = st.squash ?? 1;
    this.body.position.y = breathe + (st.hop || 0); this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); this.body.rotation.x = st.lean || 0; this.body.rotation.z = st.leanSide || 0;
    this.head.rotation.set((st.headNod || 0) + Math.sin(t * 1.3 + ph) * 0.02, (st.headTurn || 0), (st.headTilt || 0) + Math.sin(t * 0.9 + ph) * 0.025);
    const blink = st.blink ?? ((t + ph) % 3.7 < 0.12);
    const mat = this.headMesh.material; const tex = this.faceTex({ mood: st.mood || "smile", talk: st.talk || 0, blink, patch: st.patch ?? this.spec.patch ?? null, look: st.look || 0 });
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
    // arms (shoulders on the torso, hands default hanging with a little sway)
    for (const A of this.arms) { const S = new THREE.Vector3(A.s * 0.2, 0.76, 0.0); const tgt = st[A.s < 0 ? "handR" : "handL"];
      const T = tgt ? new THREE.Vector3(...tgt) : new THREE.Vector3(A.s * 0.3, 0.42 + Math.sin(t * 2 + A.s) * 0.01, 0.04 + Math.sin(t * 1.4 + A.s + ph) * 0.02);
      const H = ik(S, T, 0.2, 0.2, new THREE.Vector3(A.s * 0.6, -0.4, -0.7).normalize(), A.E);
      A.up.userData.set(S, A.E); A.lo.userData.set(A.E, H); A.hand.position.copy(H); A.cuff.position.copy(A.E.clone().lerp(H, 0.86)); A.cuff.lookAt(H.clone().multiplyScalar(2).sub(A.E)); }
    // legs (hips under the torso, feet on the ground unless driven)
    for (const L of this.legs) { const Hp = new THREE.Vector3(L.s * 0.085, 0.42 + this.body.position.y, 0); const tgt = st[L.s < 0 ? "footR" : "footL"];
      const F = tgt ? new THREE.Vector3(...tgt) : new THREE.Vector3(L.s * 0.1, 0.045, 0);
      const Fp = ik(Hp, F, 0.21, 0.21, new THREE.Vector3(0, 0, 1), L.K); L.up.userData.set(Hp, L.K); L.lo.userData.set(L.K, Fp); L.shoe.position.set(Fp.x, Fp.y - 0.005, Fp.z + 0.035); }
    this.state = st; return this;
  }
  get object() { return this.root; }
}
