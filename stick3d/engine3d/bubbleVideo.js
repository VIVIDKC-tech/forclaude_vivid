// BUBBLE WRAP video driver (machinery from playdohVideo.js: renderFrame, dissolves via #over, DoF, whip blur, captions, billboards, audit hook).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { buildWorld, ZX, BENCH_Y } from "./bubbleWorld.js";
import { FPS, NF, DUR, camAt } from "./bubbleCam.js";
import { fieldingK, chavK, custK, farmerK, mgrK, kidK, act, T, paneEdge, floorLen, forkX } from "./bubbleAnim.js";
import { buildCharacter } from "./rig/char.js";
import { CAST } from "./bubble/cast.js";
import { clamp, sm, lerp } from "./rig/motion.js";
import { glow } from "./lib.js";

const q = new URLSearchParams(location.search); const DPR = +(q.get("dpr") || 1);
const W = 720, H = 1280, K = 0.0023, ease = sm;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(DPR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById("stage").appendChild(renderer.domElement);
const over = document.getElementById("over"); over.width = W * DPR; over.height = H * DPR; const octx = over.getContext("2d");
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, W / H, 0.04, 400);
const WD = buildWorld(scene);
const ZXX = { ...ZX, night: 0 };

// ---------------------------------------------------------------- actors (billboards from the 2D rig)
async function makeActor(P, px) {
  const Wd = P.headW; const probe = buildCharacter({ ...P, mood: "smile" }, "pr"); const Bs = Math.max((-probe.top + 0.9 * Wd) * 1.22, 3.6 * Wd), yBot = 0.18 * Wd;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = px; const ctx = canvas.getContext("2d"); const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(Bs * K, Bs * K), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, fog: false })); mesh.position.y = (Bs / 2 - yBot) * K + 0.035;
  const g = new THREE.Group(); g.add(mesh); scene.add(g);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x1a1020, transparent: true, opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const img = new Image();
  return { P, g, shadow, mesh, Bs, hands: null, async draw(pose, o) {
    const r = buildCharacter({ ...P, mood: o.mood, sweat: o.sweat, look: o.look, blink: o.blink, noShadow: true, pose }, "a");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-Bs / 2} ${yBot - Bs} ${Bs} ${Bs}"><defs>${r.defs}</defs>${r.body}</svg>`;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); ctx.clearRect(0, 0, px, px); ctx.drawImage(img, 0, 0, px, px); tex.needsUpdate = true; this.hands = r.hands; return r.hands; } };
}
const ACT = [
  ["F", await makeActor(CAST.fielding, 1280), fieldingK, CAST.fielding],
  ["C", await makeActor(CAST.chavannes, 1280), chavK, CAST.chavannes],
  ["U", await makeActor(CAST.customer, 1024), custK, CAST.customer],
  ["R", await makeActor(CAST.farmer, 1024), farmerK, CAST.farmer],
  ["M", await makeActor(CAST.manager, 1024), mgrK, CAST.manager],
  ["K", await makeActor(CAST.kid, 1280), kidK, CAST.kid],
];

// ---------------------------------------------------------------- post
const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR); composer.setSize(W, H); composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.0002, maxblur: 0.012 }); composer.addPass(bokeh); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.1 }, vig: { value: 0.34 }, flash: { value: 0 }, warm: { value: 0.03 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,vig,flash,warm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 col=mix(vec3(l),c.rgb,sat);col=(col-.5)*1.05+.5;col+=vec3(warm,warm*.4,-warm*.6);vec2 d=vUv-.5;col*=1.-vig*dot(d,d)*1.8;col+=vec3(flash);gl_FragColor=vec4(col,1.);}" }); composer.addPass(grade);

// ---------------------------------------------------------------- dynamic canvases
let calKey = ""; function drawCal(t) { const yr = t < T.cal[0] ? 1957 : t < T.cal[1] ? 1958 : t < T.cal[2] ? 1959 : 1960; if (calKey === yr) return; calKey = yr;
  const c = WD.calCanvas.getContext("2d"), w = 256, h = 320; c.fillStyle = "#fbf6e6"; c.fillRect(0, 0, w, h); c.fillStyle = "#c8283a"; c.fillRect(0, 0, w, 70); c.fillStyle = "#fff"; c.font = "900 52px Georgia"; c.textAlign = "center"; c.fillText(String(yr), w / 2, 54);
  c.fillStyle = "#2a2228"; c.font = "700 16px Arial"; ["S", "M", "T", "W", "T", "F", "S"].forEach((d, i) => c.fillText(d, 22 + i * 35, 96)); c.font = "600 18px Arial"; for (let i = 0; i < 31; i++) c.fillText(String(i + 1), 22 + ((i + 3) % 7) * 35, 128 + Math.floor((i + 3) / 7) * 36); WD.calTex.needsUpdate = true; }
let panKey = -1; function drawPanel(t, sparkOn) { const k = Math.floor(t * 8); if (k === panKey) return; panKey = k; const c = WD.panelCanvas.getContext("2d"), w = 256, h = 160; c.fillStyle = "#1c2230"; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const on = Math.sin(i * 12.9 + j * 78.2 + k * 3.7) > 0.1; c.fillStyle = on ? ["#ffd34a", "#5af08a", "#ff5a4a", "#6fd0ff"][(i + j) % 4] : "#3a4050"; c.beginPath(); c.arc(16 + i * 24, 18 + j * 22, 7, 0, 7); c.fill(); }
  c.fillStyle = "#9aa0aa"; for (let i = 0; i < 6; i++) c.fillRect(14 + i * 40, 128, 26, 18); WD.panelTex.needsUpdate = true; }
// ---------------------------------------------------------------- captions (2-word chunks)
const words = await (await fetch("/bubble/words.json")).json(); const script = (await (await fetch("/bubble/script.txt")).text()).trim().split(/\s+/);
const groups = (() => { const g = []; let cur = []; const flush = () => { if (cur.length) { g.push({ text: cur.map((i) => script[i]).join(" "), a: words[cur[0]].start }); cur = []; } }; words.forEach((_, i) => { cur.push(i); if (cur.length === 2 || /[.,!?;:]$/.test(script[i])) flush(); }); flush(); return g; })();
const capEl = document.getElementById("cap"); if (new URLSearchParams(location.search).has("nocap")) capEl.style.display = "none"; // clean frames for covers

// ---------------------------------------------------------------- finale pops: nearest wall bubbles to fixed points (wall-local x,y)
const wallPts = WD.wallBubbles.userData.pts; const POPPTS = [[0.0, -0.8], [-0.05, -0.7], [0.05, -0.72], [0.1, -0.8]];
const popIdx = POPPTS.map(([x, y]) => { let bi = 0, bd = 1e9; wallPts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; });
const popT = [...T.pokes, T.pop];
const popGlow = []; for (let i = 0; i < 4; i++) { const s = glow("#ffffff", 0.25, 0); scene.add(s); popGlow.push(s); }
const wallWorld = (i) => { const p = wallPts[i]; return new THREE.Vector3(ZX.living - 0.6 + p[0], 1.5 + p[1], -2.95); };
window.__popWorld = popIdx.map((i) => wallWorld(i).toArray());

// ---------------------------------------------------------------- helpers
function handW(a, hand) { a.g.updateMatrixWorld(true); return a.g.localToWorld(new THREE.Vector3(hand[0] * K, -hand[1] * K + 0.035, 0.06)); }
function face(a, x, y, z, cp) { a.g.position.set(x, y, z); a.g.rotation.y = Math.atan2(cp.x - x, cp.z - z); }
const TINT = { garage: [1, 0.96, 0.9], night: [0.6, 0.64, 0.86], living: [1, 0.97, 0.93], green: [1, 1, 0.96], dock: [0.96, 0.97, 1], ware: [1, 0.98, 0.94] };
const STATE = {};
function applyCam(c) {
  camera.position.set(...c.pos); camera.lookAt(...c.look); camera.rotation.z += c.roll; camera.fov = c.fov; camera.updateProjectionMatrix();
  const night = c.zone === "night", zx = ZXX[c.zone];
  WD.sun.position.set(zx - 7, 8, 4); WD.sun.target.position.set(zx + 1, 0, -1); WD.sun.target.updateMatrixWorld();
  WD.sun.intensity = night ? 0.12 : 2.4; WD.sun.color.set(night ? "#7a8ad0" : "#fff0d2"); WD.hemi.intensity = night ? 0.18 : 1.1; WD.hemi.color.set(night ? "#7a88c8" : "#fff4e0");
  WD.sky.visible = !night; WD.skyNight.visible = night; WD.outDay.visible = !night; WD.outNight.visible = night; WD.rolls.forEach((r) => (r.visible = night)); WD.lights.garage.intensity = night ? 3.2 : 7; WD.lights.garage.color.set(night ? "#ffcf8a" : "#ffe2b0");
  WD.sky.position.copy(camera.position); WD.skyNight.position.copy(camera.position); scene.fog.color.set(night ? "#1a1f3a" : "#e9dcc4");
}
function placeFor(cp, t) {
  for (const s of Object.values(STATE)) { if (!s.vis) { s.a.g.visible = s.a.shadow.visible = false; continue; } const a = s.a, k = s.k; a.g.visible = a.shadow.visible = true; face(a, k.x, k.y + (s.o.dy || 0), k.z, cp); a.shadow.position.set(k.x, k.y + 0.012, k.z); a.shadow.scale.set(0.3, 0.12, 1); }
}

window.renderFrame = async (f) => {
  const t = f / FPS; const C = window.__cam ? { main: { ...window.__cam }, prev: null, mix: 0 } : camAt(t); const main = C.main;
  // ------------------------------------------------ world state
  // garage: press slams on "sealed", sheet appears, bubbles inflate in a wave on "trapped"
  { const lid = t < 3.5 ? 0.95 : t < T.sealed ? lerp(0.95, 0, ease((t - 3.5) / (T.sealed - 3.5))) : t < T.open ? 0 : lerp(0, 0.95, ease((t - T.open) / 0.3));
    WD.pressLid.rotation.x = lid; WD.pressGlow.material.opacity = t > T.sealed && t < T.open + 0.2 ? 0.8 * (1 - (t - T.sealed) / 1.1) : 0;
    WD.steam.forEach((s, i) => { const dt = t - T.sealed - i * 0.05; s.visible = dt > 0 && dt < 0.9; if (s.visible) { s.position.set(0.55 + Math.sin(i * 2.1) * 0.25, BENCH_Y + 0.1 + dt * 0.7, -1.15 + Math.cos(i * 1.7) * 0.18); s.material.opacity = 0.5 * (1 - dt / 0.9); s.scale.setScalar(0.15 + dt * 0.4); } });
    WD.sheetTop.visible = t > T.sealed; WD.sheetTop.material.opacity = 0.5;
    WD.benchBubbles.userData.setS((i, u) => { const d = t - (T.trapped + u * 1.2); if (d <= 0) return 0.001; const s = d < 0.22 ? ease(d / 0.22) * 1.25 : 1 + 0.25 * Math.exp(-(d - 0.22) * 9) * Math.cos((d - 0.22) * 30); return s; });
    const xs = t < T.pkg ? 0 : t < T.pkg + 0.12 ? lerp(1.6, 1.0, ease((t - T.pkg) / 0.12)) : 1; WD.boxX.visible = xs > 0; WD.boxX.scale.setScalar(Math.max(0.001, xs)); drawCal(t);
    const fl = 0.85 + 0.15 * Math.sin(t * 19) * Math.sin(t * 6.1); WD.calPage.visible = false; for (const c of T.cal) { const d = t - c; if (d > 0 && d < 0.5) { WD.calPage.visible = true; WD.calPage.position.set(-2.95 + d * 1.4, 1.62 + d * 0.9 - 2 * d * d, -3.42 + d * 1.2); WD.calPage.rotation.set(d * 5, d * 3, d * 7); } } }
  // greenhouse: sheet unrolls across the pane; tomato drops on "either"
  { const e = paneEdge(t); const fr = clamp((e - 79.4) / 2.4); WD.paneWrap.userData.setS((i, u) => (u <= fr + 0.01 ? 1 : 0.001)); const film = WD.paneWrap.userData.film; film.scale.x = Math.max(0.001, fr); film.position.x = -1.2 + 1.2 * fr; WD.paneRoll.position.x = e - 80 + 0.02; WD.paneRoll.rotation.y = -e * 6; WD.paneRoll.visible = t < T.nobody2 + 1.5;
    const tm = WD.dropTomato; const d = t - T.tomato; if (d > 0) { let y = 0.55 + 0.32 * 3 - 4.9 * d * d; const yF = 0.06; if (y < yF) { const d1 = Math.sqrt((0.55 + 0.96 - yF) / 4.9); const d2 = d - d1; y = yF + Math.max(0, 1.3 * d2 - 4.9 * d2 * d2); } tm.position.y = Math.max(yF, y); tm.scale.set(1, d > 0.55 && d < 0.7 ? 0.7 : 1, 1); } else tm.position.y = 0.55 + 0.96; }
  // dock: panel, reels, forklift bump, unroll, wrap, "it worked" bounce
  { drawPanel(t); WD.reels.forEach((r, i) => (r.rotation.z = t * (i ? -4 : 5))); const fx = forkX(t); WD.fork.position.set(fx - ZX.dock, 0, -0.95); WD.fork.rotation.y = Math.PI / 2;
    const db = t - T.bump; const wob = db > 0 ? 0.06 * Math.exp(-db * 3.2) * Math.sin(db * 22) : 0; let bounce = 0, sq = 1; const dw = t - T.worked; if (dw > 0 && dw < 0.9) { bounce = Math.max(0, 0.22 * Math.sin(dw * 7) * Math.exp(-dw * 3)); sq = 1 - 0.06 * Math.exp(-dw * 5) * Math.cos(dw * 30); }
    WD.computer.rotation.z = wob; WD.computer.position.y = bounce; WD.computer.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    WD.spark.position.set(-0.6 + 0.7, 1.2, -0.6); WD.spark.material.opacity = db > 0 && db < 0.35 ? 0.9 * (1 - db / 0.35) * (0.6 + 0.4 * Math.sin(db * 80)) : 0;
    const L = floorLen(t); WD.floorSheet.scale.x = Math.max(0.001, L); WD.floorSheet.visible = L > 0.01; WD.floorRoll.visible = t > 29.6 && t < T.wrapM0 + 0.1; WD.floorRoll.position.set(-3.0 + Math.max(0.15, L) + 0.05, 0.16, -0.35); WD.floorRoll.rotation.x = -L * 6;
    const w = ease((t - T.wrapM0) / (T.wrapM1 - T.wrapM0)); WD.wrapShell.visible = w > 0.01; WD.wrapShell.scale.set(1, Math.max(0.01, w), 1); WD.wrapShell.position.y = bounce; WD.wrapShell.rotation.z = wob; }
  // warehouse: sign lights up on "Sealed Air", coins rain on "billions"
  { const on = t < T.sign ? 0 : clamp((t - T.sign) / 0.25) * (t - T.sign < 0.4 ? (Math.sin((t - T.sign) * 60) > -0.3 ? 1 : 0.3) : 1); WD.signMat.emissiveIntensity = on * 0.9; WD.signMat.color.set(on > 0.5 ? "#ffffff" : "#8a90a0"); WD.signGlow.material.opacity = on * 0.45; WD.signBulbs.forEach((b, i) => (b.material.emissiveIntensity = on * ((Math.floor(t * 8) + i) % 3 === 0 ? 3 : 1.2)));
    const cs = t - (T.billions - 0.45); WD.coins.visible = cs > 0; if (cs > 0) { const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < 140; i++) { const h1 = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1, h2 = Math.abs(Math.sin(i * 78.23) * 12345.6) % 1, h3 = Math.abs(Math.sin(i * 39.4) * 9876.5) % 1; const d = cs - h3 * 0.9; let y = 3.4 + h2 * 1.2 - 4.9 * Math.max(0, d) * Math.max(0, d); y = Math.max(0.01, y); const x = (h1 - 0.5) * 7, z = -1.8 + h2 * 3.8; e.set(d * (5 + h1 * 6), d * 3, y <= 0.011 ? 0 : d * 4); if (y <= 0.011) e.set(0, h1 * 6, 0); qq.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), qq, new THREE.Vector3(1, 1, 1)); WD.coins.setMatrixAt(i, m4); } WD.coins.instanceMatrix.needsUpdate = true; } }
  // living finale: kid pops wall bubbles
  { const popped = popIdx.map((idx, k) => t >= popT[k]); WD.wallBubbles.userData.setS((i) => { const k = popIdx.indexOf(i); if (k >= 0 && popped[k]) { const d = t - popT[k]; return [1.25, 1.25, d < 0.06 ? lerp(1, 0.15, d / 0.06) : 0.15]; } return 1; });
    popGlow.forEach((g, k) => { const d = t - popT[k]; g.visible = d > 0 && d < 0.18; if (g.visible) { g.position.copy(wallWorld(popIdx[k])).add(new THREE.Vector3(0, 0, 0.05)); g.scale.setScalar(0.08 + d * 1.6); g.material.opacity = 0.9 * (1 - d / 0.18); } }); }
  // ------------------------------------------------ actors: act + draw once
  const zones = new Set([main.zone, C.prev?.zone].filter(Boolean));
  for (const [n, a, fn, P] of ACT) { const k = fn(t); const vis = !!k && zones.has(k.zone); STATE[n] = { a, k, vis, o: {} }; if (vis) { const o = act(n, P, t, k); STATE[n].o = o; STATE[n].hands = await a.draw(o.pose, o); a.mesh.material.color.setRGB(...(TINT[k.zone] || [1, 1, 1])); } }
  // ------------------------------------------------ render (previous shot first when dissolving)
  const shoot = (c) => { applyCam(c); placeFor(new THREE.Vector3(...c.pos), t); const dist = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]); bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = Math.min(0.0009, 0.0011 / Math.max(0.6, dist)); bokeh.uniforms.maxblur.value = 0.012; scene.fog.near = 16; composer.render(); };
  if (C.prev && C.mix > 0.01) { shoot(C.prev); octx.clearRect(0, 0, over.width, over.height); octx.drawImage(renderer.domElement, 0, 0, over.width, over.height); over.style.opacity = C.mix.toFixed(3); } else over.style.opacity = "0";
  shoot(main);
  let blur = 0; if (!window.__cam && !C.prev) { const pc = camAt(Math.max(0, t - 1 / FPS)).main; if (pc.zone === main.zone) { const dist = Math.hypot(main.look[0] - main.pos[0], main.look[1] - main.pos[1], main.look[2] - main.pos[2]); const dl = Math.hypot(main.look[0] - pc.look[0], main.look[1] - pc.look[1], main.look[2] - pc.look[2]) + 0.35 * Math.hypot(main.pos[0] - pc.pos[0], main.pos[1] - pc.pos[1], main.pos[2] - pc.pos[2]); blur = clamp((dl * FPS / Math.max(2, dist * 2.4) - 2.6) * 2.4, 0, 7); } }
  renderer.domElement.style.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : "none";
  grade.uniforms.flash.value = (t > T.billions && t < T.billions + 0.2 ? 0.22 * (1 - (t - T.billions) / 0.2) : 0) + (t > T.sealed && t < T.sealed + 0.12 ? 0.15 * (1 - (t - T.sealed) / 0.12) : 0);
  grade.uniforms.warm.value = main.zone === "night" ? -0.02 : 0.03;
  let gi = -1; for (let i = 0; i < groups.length; i++) if (t >= groups[i].a - 0.03) gi = i; const gc = groups[Math.max(0, gi)]; const age = t - gc.a; capEl.textContent = gc.text; capEl.style.transform = "translate(-50%,0)"; /* hard swap per word, no pop (reference measured) */ capEl.style.opacity = t > words[words.length - 1].end + 0.35 ? "0" : "1";
  return { t };
};

// ---- audit: occlusion / readability metrics for the main camera
let OCC = null;
window.auditFrame = async (f) => {
  await window.renderFrame(f);
  const actors = ACT.map(([n, a]) => [n, a]);
  if (!OCC) { OCC = []; const skip = new Set(actors.map((a) => a[1].g)); scene.traverse((o) => { if (!o.isMesh || o.isPoints || o.isSprite || o.isInstancedMesh) return; const m = o.material; if (!m || m.transparent || m.side === THREE.BackSide || m.depthWrite === false) return; let p = o, bad = false; while (p) { if (skip.has(p)) bad = true; p = p.parent; } if (!bad) OCC.push(o); }); }
  const rc = new THREE.Raycaster(); camera.updateMatrixWorld(true); const cp = camera.position.clone();
  const vis = OCC.filter((o) => { let p = o; while (p) { if (p.visible === false) return false; p = p.parent; } return true; });
  const hit = (dir, far) => { rc.set(cp, dir); rc.near = 0.02; rc.far = far; const h = rc.intersectObjects(vis, false); return h[0] || null; };
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const acts = actors.filter(([, a]) => a.g.visible).map(([n, a]) => { const tp = a.g.position.clone(); tp.y += n === "K" ? 0.9 : 1.15; const d = tp.clone().sub(cp), dist = d.length(); d.normalize(); const ndc = tp.clone().project(camera); const inF = ndc.z < 1 && Math.abs(ndc.x) < 0.98 && ndc.y > -0.98 && ndc.y < 0.98; const h = hit(d, dist - 0.25); return { n, dist, inF, ang: Math.acos(Math.max(-1, Math.min(1, d.dot(fwd)))), blocked: !!h }; });
  acts.sort((a, b) => a.ang - b.ang); const prim = acts[0] || null;
  let inside = 0; for (const dd of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (hit(new THREE.Vector3(...dd), 0.12)) inside++;
  return { f, t: +(f / FPS).toFixed(2), cam: [cp.x, cp.y, cp.z].map((v) => +v.toFixed(2)), prim: prim && { n: prim.n, dist: +prim.dist.toFixed(1), inF: prim.inF, blocked: prim.blocked }, nact: acts.length, acts: acts.map((a) => ({ n: a.n, inF: a.inF, bl: a.blocked, d: +a.dist.toFixed(1) })), inside };
};
window.__dbg = () => { const o = {}; for (const [n, a] of ACT) if (a.g.visible && STATE[n]?.hands) { o[n] = { pos: a.g.position.toArray().map((v) => +v.toFixed(2)), L: handW(a, STATE[n].hands.L).toArray().map((v) => +v.toFixed(2)), R: handW(a, STATE[n].hands.R).toArray().map((v) => +v.toFixed(2)) }; } o.pops = window.__popWorld; return o; };
window.__ready = true;
