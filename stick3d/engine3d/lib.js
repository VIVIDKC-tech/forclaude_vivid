// Cartoon-3D environment kit: tinted thin outlines (not black), soft real lights/shadows, canvas textures, glow, shafts, DoF.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { THREE };

export const OUT_T = 0.011;
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const reseed = (s) => { seed = s; };

// ---------- colour ----------
export function tint(hex, amt = 0.6) { const c = new THREE.Color(hex); const o = new THREE.Color("#1a1745"); return c.multiplyScalar(1 - amt * 0.7).lerp(o, 0.3 + amt * 0.12); }
export const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// ---------- outline (inverted hull along normals; thin, tinted) ----------
const _om = new Map();
function outMat(color, t) {
  const key = color.getHexString() + t; if (_om.has(key)) return _om.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normalize(normal) * ${t.toFixed(5)};`); };
  m.customProgramCacheKey = () => "ol" + t; _om.set(key, m); return m;
}
const _inkC = new THREE.Color("#120d2e");
export function mk(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.88, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1, map: o.map ?? null, side: o.side ?? THREE.FrontSide }));
  m.castShadow = o.shadow !== false; m.receiveShadow = o.recv !== false;
  if (o.out !== false) {
    geo.computeBoundingBox(); const sz = geo.boundingBox.getSize(new THREE.Vector3()); const big = Math.max(sz.x, sz.y, sz.z);
    const t = o.t ?? Math.min(0.032, Math.max(0.006, 0.0065 + 0.0068 * Math.sqrt(big))); // thick on big silhouettes, thin on small details
    const oc = o.outCol ? new THREE.Color(o.outCol) : new THREE.Color(color).multiplyScalar(0.3).lerp(_inkC, 0.5);
    m.add(new THREE.Mesh(geo, outMat(oc, Math.round(t * 2000) / 2000)));
  }
  return m;
}
export const box = (w, h, d, color, o = {}) => mk(new RoundedBoxGeometry(w, h, d, 3, Math.max(0.004, Math.min(o.r ?? 0.03, w / 2.2, h / 2.2, d / 2.2))), color, o);
export const sph = (r, color, o = {}) => mk(new THREE.SphereGeometry(r, o.seg ?? 28, o.seg ?? 20), color, o);
export function rcyl(rt, rb, h, color, o = {}) { // rounded cylinder via lathe (smooth normals => clean outline)
  const b = Math.min(o.r ?? 0.02, rt * 0.9, rb * 0.9, h / 2.2), pts = [new THREE.Vector2(0, -h / 2), new THREE.Vector2(rb - b, -h / 2)];
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(rb - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b)); }
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(rt - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(rt - b, h / 2), new THREE.Vector2(0, h / 2));
  return mk(new THREE.LatheGeometry(pts, o.seg ?? 32), color, o);
}
export const tor = (R, r, color, o = {}) => mk(new THREE.TorusGeometry(R, r, 14, o.seg ?? 40), color, o);
export const place = (obj, x = 0, y = 0, z = 0, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; };
export const grp = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => k && g.add(k)); return g; };
export const at = (obj, x, y, z, ry, rx, rz) => { obj.position.set(x, y, z); if (ry !== undefined) obj.rotation.y = ry; if (rx !== undefined) obj.rotation.x = rx; if (rz !== undefined) obj.rotation.z = rz; return obj; };

// ---------- canvas textures ----------
export function ctex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const css = (c) => "#" + new THREE.Color(c).getHexString();
const jit = (hex, a) => { const c = new THREE.Color(hex); const k = 1 + (rnd() - 0.5) * a; return css(c.multiplyScalar(k)); };
export function brickTex(a, b, grout, rx, ry) {
  return ctex(256, 256, (g, W, H) => { g.fillStyle = css(grout); g.fillRect(0, 0, W, H); const bh = H / 4, bw = W / 2, gap = 7;
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k * bw + (r % 2) * bw / 2, y = r * bh; g.fillStyle = jit((r + k) % 2 ? a : b, 0.1); g.beginPath(); g.roundRect(x + gap / 2, y + gap / 2, bw - gap, bh - gap, 6); g.fill(); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x + gap, y + gap / 2 + 1, bw - gap * 2, 5); g.fillStyle = "rgba(10,5,40,.14)"; g.fillRect(x + gap / 2, y + bh - gap / 2 - 7, bw - gap, 6); } }, rx, ry);
}
export function tileTex(a, b, grout, n, rx, ry, sz = 256) {
  return ctex(sz, sz, (g, W, H) => { g.fillStyle = css(grout); g.fillRect(0, 0, W, H); const s = W / n, gap = 5; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = jit((i + j) % 2 ? a : b, 0.06); g.beginPath(); g.roundRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap, 5); g.fill(); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(i * s + gap, j * s + gap / 2 + 1, s - gap * 2, 4); } }, rx, ry);
}
export function plankTex(a, b, grout, rx, ry) {
  return ctex(512, 512, (g, W, H) => { g.fillStyle = css(grout); g.fillRect(0, 0, W, H); const ph = H / 6; for (let r = 0; r < 6; r++) { let x = -(rnd() * 200); while (x < W) { const w = 180 + rnd() * 160; g.fillStyle = jit(r % 2 ? a : b, 0.14); g.fillRect(x + 2, r * ph + 2, w - 4, ph - 4); g.strokeStyle = "rgba(60,20,10,.16)"; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); const yy = r * ph + 10 + k * 14 + rnd() * 6; g.moveTo(x + 6, yy); g.bezierCurveTo(x + w * 0.3, yy - 4, x + w * 0.6, yy + 4, x + w - 6, yy); g.stroke(); } x += w; } } }, rx, ry);
}
export function carpetTex(a, b, seam, rx, ry) {
  return ctex(256, 256, (g, W, H) => { g.fillStyle = css(a); g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(5,10,60,.09)"; g.fillRect(rnd() * W, rnd() * H, 2, 2); } g.fillStyle = css(b); g.globalAlpha = 0.12; g.fillRect(0, 0, W / 2, H / 2); g.fillRect(W / 2, H / 2, W / 2, H / 2); g.globalAlpha = 1; g.strokeStyle = css(seam); g.lineWidth = 3; g.strokeRect(0, 0, W, H); }, rx, ry);
}
export function cobbleTex(a, b, grout, rx, ry) {
  return ctex(512, 512, (g, W, H) => { g.fillStyle = css(grout); g.fillRect(0, 0, W, H); const n = 9, s = W / n; for (let j = 0; j < n; j++) for (let i = 0; i < n + 1; i++) { const x = i * s + (j % 2) * s / 2 - s / 2 + (rnd() - 0.5) * 6, y = j * s + (rnd() - 0.5) * 6; g.fillStyle = jit(rnd() > 0.5 ? a : b, 0.18); g.beginPath(); g.roundRect(x + 4, y + 4, s - 8, s - 8, 16); g.fill(); g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.roundRect(x + 8, y + 6, s - 22, 7, 4); g.fill(); } }, rx, ry);
}
export function plasterTex(base, rx, ry, speck = 0.06) {
  return ctex(256, 256, (g, W, H) => { g.fillStyle = css(base); g.fillRect(0, 0, W, H); for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${speck})` : `rgba(40,20,60,${speck})`; g.fillRect(rnd() * W, rnd() * H, 3, 3); } }, rx, ry);
}
export function gravelTex(base, rx, ry) {
  return ctex(256, 256, (g, W, H) => { g.fillStyle = css(shade(base, 0.7)); g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = jit(base, 0.5); g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 4 + rnd() * 7, 3 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } }, rx, ry);
}
export function stripeTex(a, b, n, rx = 1, ry = 1) { return ctex(256, 64, (g, W, H) => { for (let i = 0; i < n; i++) { g.fillStyle = css(i % 2 ? a : b); g.fillRect((i * W) / n, 0, W / n + 1, H); } g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, H - 10, W, 10); }, rx, ry); }
export function textTex(text, bg, fg, w = 512, h = 128, o = {}) {
  return ctex(w, h, (g, W, H) => { if (bg) { g.fillStyle = css(bg); g.beginPath(); g.roundRect(0, 0, W, H, o.round ?? 14); g.fill(); if (o.border) { g.strokeStyle = css(o.border); g.lineWidth = o.bw ?? 8; g.stroke(); } } g.fillStyle = css(fg); g.font = `${o.weight ?? 900} ${o.size ?? H * 0.5}px Inter, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; const lines = text.split("\n"); lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * (o.size ?? H * 0.5) * 1.1)); });
}
export function gradTex(stops, w = 8, h = 512) { return ctex(w, h, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }); }
export function glowTex() { return ctex(128, 128, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }); }
export function shaftTex() { return ctex(64, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); const gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.2, "rgba(0,0,0,0)"); gx.addColorStop(0.8, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, W, H); }); }
let _glow, _shaft;
export function glow(color, size, opacity = 1) { _glow ??= glowTex(); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false })); s.scale.set(size, size, 1); return s; }
export function shaft(color, w, len, opacity = 0.2) { _shaft ??= shaftTex(); const g = new THREE.Group(); for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: _shaft, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, side: THREE.DoubleSide, fog: false })); m.position.y = -len / 2; m.rotation.y = r; g.add(m); } return g; }

// wall with rectangular holes (so real sunlight + shadows pass through)
export function holeWall(w, h, holes, map, color = 0xffffff, o = {}) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  for (const [cx, y0, hw, hh] of holes) { const p = new THREE.Path(); p.moveTo(cx - hw / 2, y0); p.lineTo(cx - hw / 2, y0 + hh); p.lineTo(cx + hw / 2, y0 + hh); p.lineTo(cx + hw / 2, y0); p.closePath(); s.holes.push(p); }
  const geo = new THREE.ShapeGeometry(s); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (o.tw ?? 1), pos.getY(i) / (o.th ?? 1));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, color, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; return m;
}
export function plane(w, h, map, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.basic ? new THREE.MeshBasicMaterial({ map, color: o.color ?? 0xffffff, transparent: !!o.transparent, fog: o.fog ?? true, side: o.side ?? THREE.FrontSide }) : new THREE.MeshStandardMaterial({ map, color: o.color ?? 0xffffff, roughness: 0.95, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent })); m.receiveShadow = o.recv !== false; m.castShadow = !!o.cast; return m; }
export function floor(w, d, map, y = 0) { const m = plane(w, d, map); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; }

// sky / skyline panel with lit windows
export function skylineTex(w, h, o) {
  return ctex(w, h, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); o.sky.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (o.stars) for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; g.beginPath(); g.arc(rnd() * W, rnd() * H * 0.5, rnd() * 2 + 0.6, 0, 7); g.fill(); }
    if (o.sun) { const [sx, sy, sr, sc] = o.sun; const rg = g.createRadialGradient(sx * W, sy * H, 0, sx * W, sy * H, sr * W); rg.addColorStop(0, sc); rg.addColorStop(0.18, sc); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    for (const L of o.layers) { let x = -20; while (x < W) { const bw = L.minW + rnd() * (L.maxW - L.minW), bh = L.minH + rnd() * (L.maxH - L.minH); const y = H * L.base - bh; g.fillStyle = css(jit(L.color, 0.08)); g.fillRect(x, y, bw, bh + 800); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(x, y, 5, bh);
      if (L.windows) { for (let wy = y + 14; wy < y + bh - 8; wy += 16) for (let wx = x + 8; wx < x + bw - 10; wx += 14) { if (rnd() < L.windows) { g.fillStyle = rnd() > 0.2 ? L.lit : "#ffffff"; g.fillRect(wx, wy, 7, 9); } } }
      x += bw + L.gap * rnd(); } }
  });
}

// scene helpers
export function person(scene, texture, meta, x, y, z, k, camera) { // yaw-only billboard, feet at y
  const Wm = meta.unitsW * k, Hm = meta.unitsH * k; const m = new THREE.Mesh(new THREE.PlaneGeometry(Wm, Hm), new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.02, fog: false }));
  const g = new THREE.Group(); m.position.y = Hm / 2 - (1 - meta.groundFrac) * Hm; g.add(m); g.position.set(x, y, z);
  g.userData.face = () => { g.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z); };
  const sh = new THREE.Mesh(new THREE.CircleGeometry(Wm * 0.34, 32), new THREE.MeshBasicMaterial({ color: 0x0a0620, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(x, y + 0.012, z); sh.scale.set(1, 0.42, 1);
  scene.add(g, sh); return g;
}
export function bulbString(scene, p0, p1, n, sag, color = 0xffd27a, size = 0.12) { // catenary of glowing bulbs
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t - Math.sin(t * Math.PI) * sag, p0.z + (p1.z - p0.z) * t)); }
  const curve = new THREE.CatmullRomCurve3(pts); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 5), new THREE.MeshBasicMaterial({ color: 0x1b1530 })); scene.add(tube);
  for (let i = 0; i < n; i++) { const p = curve.getPoint((i + 0.5) / n); const b = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), new THREE.MeshBasicMaterial({ color, fog: false })); b.position.copy(p).add(new THREE.Vector3(0, -size * 0.9, 0)); scene.add(b); const gl = glow(color, size * 9, 0.75); gl.position.copy(b.position); scene.add(gl); }
}

// gradient sky dome (optionally with stars)
export function skyDome(stops, stars = false) {
  const t = ctex(1024, 512, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); if (stars) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.75})`; g.beginPath(); g.arc(rnd() * W, rnd() * H * 0.45, rnd() * 1.6 + 0.4, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; return m;
}
