// GENRE FX PACK: the on-screen devices measured in the reference shorts (2026-12-08).
//   labelPill  : dark rounded pill with coloured rim + icon, anchored to a 3D object, pops in with overshoot ("1 TON", "PAID", "GRIP ✗")
//   ProgressHud: top-centre race/progress strip (route profile, numbered stops, yellow fill, moving icon)
//   glint      : 4-point star that slides along an edge, then blooms into a starburst -> white flash (transition into "You see,")
//   sparkBurst : yellow-white streak spray (welding, wheel slip, bullet ring-off)
//   xray       : cyan hologram/cut-away material for the mechanism shot (+ glowing flow lines)
// All are deterministic functions of time t (seconds) so renderFrame(f) stays frame-exact.
import * as THREE from "three";

const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
// back-out overshoot: 0 -> ~1.15 -> 1 over d seconds
export const popScale = (u) => { u = Math.min(1, Math.max(0, u)); const s = 1.70158 * 1.4; return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };

// ---------------------------------------------------------------- label pill
const ICON = {
  clock: (c, x, y, r) => { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = "#101628"; c.lineWidth = r * 0.2; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - r * 0.6); c.moveTo(x, y); c.lineTo(x + r * 0.45, y + r * 0.2); c.stroke(); },
  eye: (c, x, y, r) => { c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x, y, r, r * 0.62, 0, 0, 7); c.fill(); c.fillStyle = "#3a8ad9"; c.beginPath(); c.arc(x, y, r * 0.42, 0, 7); c.fill(); c.fillStyle = "#101628"; c.beginPath(); c.arc(x, y, r * 0.2, 0, 7); c.fill(); },
  coin: (c, x, y, r) => { c.fillStyle = "#f2b630"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "#7a4a08"; c.font = `900 ${r * 1.4}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", x, y + r * 0.05); },
  x: (c, x, y, r) => { c.strokeStyle = "#ff3b3b"; c.lineWidth = r * 0.5; c.lineCap = "round"; c.beginPath(); c.moveTo(x - r * 0.7, y - r * 0.7); c.lineTo(x + r * 0.7, y + r * 0.7); c.moveTo(x + r * 0.7, y - r * 0.7); c.lineTo(x - r * 0.7, y + r * 0.7); c.stroke(); },
  check: (c, x, y, r) => { c.strokeStyle = "#5fe08a"; c.lineWidth = r * 0.5; c.lineCap = "round"; c.beginPath(); c.moveTo(x - r * 0.75, y); c.lineTo(x - r * 0.2, y + r * 0.6); c.lineTo(x + r * 0.8, y - r * 0.6); c.stroke(); },
  pile: (c, x, y, r) => { c.fillStyle = "#f2d27a"; c.beginPath(); c.moveTo(x - r, y + r * 0.6); c.quadraticCurveTo(x, y - r * 1.2, x + r, y + r * 0.6); c.fill(); },
  up: (c, x, y, r) => { c.fillStyle = "#ffd23a"; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * 0.7); c.lineTo(x - r, y + r * 0.7); c.fill(); },
  down: (c, x, y, r) => { c.fillStyle = "#ff5a5a"; c.beginPath(); c.moveTo(x, y + r); c.lineTo(x + r, y - r * 0.7); c.lineTo(x - r, y - r * 0.7); c.fill(); },
};
const RIM = { green: "#4fd38a", white: "#e9eef5", red: "#ff4a4a", yellow: "#ffd23a", blue: "#5ab8ff" };
export function pillTexture(text, { icon, rim = "white", iconAfter = false } = {}) {
  const H = 96, pad = 30, font = "800 54px Inter, Arial"; const cv = document.createElement("canvas"); const c = cv.getContext("2d"); c.font = font;
  const tw = c.measureText(text).width, iw = icon ? 64 : 0, W = Math.ceil(tw + iw + pad * 2 + 8); cv.width = W + 12; cv.height = H + 12; c.translate(6, 6); c.font = font;
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  rr(0, 0, W, H, H / 2); c.fillStyle = "rgba(16,22,40,0.86)"; c.fill(); c.lineWidth = 7; c.strokeStyle = RIM[rim] || rim; c.stroke();
  rr(5, 5, W - 10, H * 0.42, H * 0.3); c.fillStyle = "rgba(255,255,255,0.07)"; c.fill();
  let x = pad; if (icon && !iconAfter) { ICON[icon](c, x + 24, H / 2, 24); x += iw; }
  c.fillStyle = "#ffffff"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(text, x, H / 2 + 2); x += tw + 10;
  if (icon && iconAfter) ICON[icon](c, x + 24, H / 2, 24);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { tex, aspect: cv.width / cv.height };
}
// a pill sprite that faces the camera, sized in world metres (h), shown from t0 to t1 with pop-in / shrink-out
export function labelPill(text, opts = {}) {
  const { tex, aspect } = pillTexture(text, opts); const h = opts.h ?? 0.26;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: opts.depthTest ?? false, toneMapped: false }));
  m.renderOrder = 50; m.center.set(0.5, 0); m.userData = { h, aspect, t0: opts.t0 ?? 0, t1: opts.t1 ?? 1e9 };
  m.update = (t) => { const { t0, t1 } = m.userData; const a = (t - t0) / 0.22, z = (t1 - t) / 0.15; const s = t < t0 ? 0 : t > t1 ? 0 : Math.min(popScale(a), Math.min(1, z)); m.visible = s > 0.001; m.scale.set(h * aspect * s, h * s, 1); m.material.opacity = Math.min(1, a * 3); };
  m.update(-1); return m;
}

// ---------------------------------------------------------------- progress HUD (2D, drawn on an overlay canvas each frame)
export class ProgressHud {
  // stops: [{x:0..1, label:"1"}], profile: array of heights 0..1 (route silhouette), icon: "train"|"dot"
  constructor({ profile = [0.2, 0.25, 0.6, 0.3, 0.75, 0.35, 0.9, 0.5], stops = [], w = 300, h = 84, y = 70 } = {}) { Object.assign(this, { profile, stops, w, h, y }); }
  draw(ctx, W, progress, alpha = 1) {
    if (alpha <= 0) return; const { w, h, y } = this, x0 = (W - w) / 2, c = ctx; c.save(); c.globalAlpha = alpha;
    const rr = (x, yy, ww, hh, r) => { c.beginPath(); c.moveTo(x + r, yy); c.arcTo(x + ww, yy, x + ww, yy + hh, r); c.arcTo(x + ww, yy + hh, x, yy + hh, r); c.arcTo(x, yy + hh, x, yy, r); c.arcTo(x, yy, x + ww, yy, r); c.closePath(); };
    rr(x0, y, w, h, 16); c.fillStyle = "rgba(16,22,40,0.82)"; c.fill(); c.strokeStyle = "rgba(255,255,255,0.18)"; c.lineWidth = 2; c.stroke();
    const px = (u) => x0 + 18 + u * (w - 36), py = (u) => { const n = this.profile.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i; const v = this.profile[i] * (1 - f) + this.profile[i + 1] * f; return y + h - 22 - v * (h - 40); };
    c.lineWidth = 3; c.strokeStyle = "#e9eef5"; c.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60; k ? c.lineTo(px(u), py(u)) : c.moveTo(px(u), py(u)); } c.stroke();
    // yellow fill under the travelled part
    const p = Math.min(1, Math.max(0, progress)); c.fillStyle = "#ffd23a"; c.beginPath(); c.moveTo(px(0), y + h - 14); for (let k = 0; k <= 60; k++) { const u = (k / 60) * p; c.lineTo(px(u), py(u)); } c.lineTo(px(p), y + h - 14); c.closePath(); c.globalAlpha = alpha * 0.9; c.fill(); c.globalAlpha = alpha;
    c.font = "700 15px Inter, Arial"; c.textAlign = "center"; c.fillStyle = "#cfd6e2"; for (const s of this.stops) c.fillText(s.label, px(s.x), y + h - 4);
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(px(p), py(p) - 6, 7, 0, 7); c.fill(); c.strokeStyle = "#101628"; c.lineWidth = 2; c.stroke(); c.restore();
  }
}
// numbered round marker (big "1", "2", "3" chips over a map/aerial)
export function numberChip(n, { col = "#101628", fg = "#ffffff", h = 0.4 } = {}) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d"); c.fillStyle = col; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); c.lineWidth = 8; c.strokeStyle = "#ffffff"; c.stroke();
  c.fillStyle = fg; c.font = "900 70px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(n), 64, 68);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(h, h, 1); s.renderOrder = 51; return s;
}

// ---------------------------------------------------------------- glint -> starburst -> white flash
let STAR = null;
function starTex() {
  if (STAR) return STAR; const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"); const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.08, "rgba(255,250,230,0.9)"); g.addColorStop(0.3, "rgba(255,240,200,0.15)"); g.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.globalCompositeOperation = "lighter"; for (const [ang, len, wd] of [[0, 128, 7], [Math.PI / 2, 128, 7], [Math.PI / 4, 60, 3], [-Math.PI / 4, 60, 3]]) { c.save(); c.translate(128, 128); c.rotate(ang); const lg = c.createLinearGradient(-len, 0, len, 0); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255,1)"); lg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = lg; c.beginPath(); c.moveTo(-len, 0); c.lineTo(0, -wd); c.lineTo(len, 0); c.lineTo(0, wd); c.fill(); c.restore(); }
  STAR = new THREE.CanvasTexture(cv); return STAR;
}
// path: [Vector3 a, Vector3 b] the edge to slide along; t0 start, slide seconds, burst seconds. Returns {obj, update(t) -> flash 0..1}
export function glint(a, b, { t0 = 0, slide = 0.6, burst = 0.25, size = 0.12, bigSize = 2.2 } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), transparent: true, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.renderOrder = 60;
  const update = (t) => { const u = (t - t0) / slide; if (u < 0 || u > 1 + burst / slide + 0.3) { s.visible = false; return 0; } s.visible = true;
    if (u <= 1) { s.position.lerpVectors(a, b, ease(u)); const tw = size * (0.7 + 0.5 * Math.abs(Math.sin(u * 9))); s.scale.set(tw, tw, 1); s.material.rotation = u * 1.2; s.material.opacity = 1; return 0; }
    const v = (t - t0 - slide) / burst; s.position.copy(b); const k = size + (bigSize - size) * ease(v); s.scale.set(k, k, 1); s.material.rotation = 1.2 + v * 0.6; s.material.opacity = 1;
    return Math.max(0, Math.min(1, (v - 0.35) / 0.65)); };   // caller feeds this into the grade flash (white-out) and cuts to the next place at 1
  update(-1); return { obj: s, update };
}

// ---------------------------------------------------------------- spark spray (streaks)
export function sparkBurst({ n = 60, col = "#ffd66a", t0 = 0, dur = 0.5, speed = 3.2, spread = 1.1, gravity = 6, seed = 1, dir = new THREE.Vector3(0, 1, 0) } = {}) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 6); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false }); const L = new THREE.LineSegments(geo, mat); L.frustumCulled = false; L.renderOrder = 40;
  const R = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x); };
  const V = []; for (let i = 0; i < n; i++) { const v = new THREE.Vector3(R(i, 1) - 0.5, R(i, 2) - 0.5, R(i, 3) - 0.5).multiplyScalar(2 * spread).add(dir).normalize().multiplyScalar(speed * (0.4 + 0.9 * R(i, 4))); V.push([v, R(i, 5) * 0.12]); }
  const update = (t) => { const u = t - t0; L.visible = u >= 0 && u <= dur + 0.15; if (!L.visible) return; mat.opacity = Math.max(0, 1 - u / (dur + 0.15));
    V.forEach(([v, d], i) => { const tt = Math.max(0, u - d), t2 = Math.max(0, tt - 0.035); const p = (q) => [v.x * q, v.y * q - 0.5 * gravity * q * q, v.z * q]; const A = p(tt), B = p(t2); pos.set([...A, ...B], i * 6); }); geo.attributes.position.needsUpdate = true; };
  update(-1); return { obj: L, update };
}

// ---------------------------------------------------------------- x-ray hologram
export function xrayMaterial({ col = "#38d9ff", grid = 0.12, alpha = 0.55 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uCol: { value: new THREE.Color(col) }, uGrid: { value: grid }, uA: { value: alpha }, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uGrid, uA, uT; varying vec3 vN; varying vec3 vW; varying vec3 vV;
      void main(){ float fr = pow(1.0-abs(dot(normalize(vN),vV)),2.0); vec3 g = abs(fract(vW/uGrid)-0.5); float line = smoothstep(0.47,0.5,max(max(g.x,g.y),g.z));
        float scan = smoothstep(0.0,0.04,abs(fract(vW.y*0.8-uT*0.6)-0.5)); float a = uA*(0.25+0.9*fr) + 0.35*line;
        gl_FragColor = vec4(uCol*(0.6+1.4*fr+0.8*line)*(0.85+0.15*scan), clamp(a,0.0,1.0)); }` });
}
// swap an object to x-ray (keeps a list to restore); highlight = meshes that stay solid & glow (the "secret part")
export function toXray(root, { highlight = [], hiCol = "#ffd23a" } = {}) {
  const mat = xrayMaterial(), saved = []; root.traverse((o) => { if (o.isMesh) { saved.push([o, o.material]); o.material = highlight.includes(o) ? new THREE.MeshBasicMaterial({ color: hiCol, toneMapped: false }) : mat; } });
  return { mat, restore: () => saved.forEach(([o, m]) => (o.material = m)) };
}
// glowing flow line along a path (pipes, current, sand trickle); grow 0..1
export function flowLine(points, { col = "#fff6d0", r = 0.02 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points); const geo = new THREE.TubeGeometry(curve, 80, r, 8, false); const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 45; const total = geo.index.count;
  m.grow = (u) => { geo.setDrawRange(0, Math.floor(total * Math.min(1, Math.max(0, u)) / 3) * 3); m.visible = u > 0; }; m.grow(0); return m;
}

// ---------------------------------------------------------------- falling leaves (autumn beats) / snow
// instanced flat leaves drifting down and tumbling inside a box; deterministic in t. update(t)
export function fallingLeaves({ n = 60, area = [8, 6, 6], cols = ["#d9631f", "#e3a124", "#b3262f", "#c98f3a"], speed = 0.6, size = 0.09, seed = 5 } = {}) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const geo = new THREE.PlaneGeometry(size, size * 0.6); const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 });
  const im = new THREE.InstancedMesh(geo, mat, n); const P = [];
  for (let i = 0; i < n; i++) { P.push([r() * area[0] - area[0] / 2, r() * area[1], r() * area[2] - area[2] / 2, r() * 6.28, 0.6 + r() * 0.8]); im.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const update = (t) => { P.forEach(([x, y, z, ph, sp], i) => { const yy = ((y - t * speed * sp) % area[1] + area[1]) % area[1];
    v.set(x + Math.sin(t * 1.3 + ph) * 0.35, yy, z + Math.cos(t * 0.9 + ph) * 0.2); e.set(t * 2 * sp + ph, t * 1.4 + ph, Math.sin(t * 3 + ph)); q.setFromEuler(e); m4.compose(v, q, one); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; };
  update(0); return { obj: im, update };
}

// ---------------------------------------------------------------- end card + watermark (2D overlay canvas)
// watermark: small faded brand text, top-left (he keeps it on the whole video). endCard: red "Subscribe for more" pill
// pops in over the last ~1.5 s. Call both from renderFrame on the HUD canvas.
export function drawWatermark(ctx, W, text, { alpha = 0.55 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `700 ${W * 0.022}px Inter, Arial`; ctx.fillStyle = "#ffffff"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 4;
  ctx.textBaseline = "top"; ctx.fillText("◎ " + text.toUpperCase().split("").join(" "), W * 0.05, W * 0.11); ctx.restore();
}
export function drawEndCard(ctx, W, H, t, tStart, { text = "Subscribe for more" } = {}) {
  const u = (t - tStart) / 0.35; if (u <= 0) return; const s = popScale(u);
  ctx.save(); ctx.translate(W / 2, H * 0.80); ctx.scale(s, s); ctx.font = `800 ${W * 0.05}px Inter, Arial`;
  const tw = ctx.measureText(text).width, ph = W * 0.1, pw = tw + ph * 1.6;
  ctx.fillStyle = "#e0262b"; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 0, 2); ctx.restore();
}
