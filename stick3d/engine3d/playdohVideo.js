// PLAY-DOH video driver (copied machinery from heistVideo.js: renderFrame, DoF, whip blur, captions, billboards, grips, audit hook).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { buildWorld, ZX, TABLE_Y, COUNTER_Y, doughStar, doughSnowman, lump, setClock } from "./playdohWorld.js";
import { FPS, NF, DUR, camAt } from "./playdohCam.js";
import { kayK, joeK, kidK, actKay, actJoe, actKid, scrubPt, SPOT, T } from "./playdohAnim.js";
import { buildCharacter } from "./rig/char.js";
import { CAST } from "./rig/defs4.js";
import { GAITS, clamp, sm, lerp } from "./rig/motion.js";
import { ctex, box, rcyl, grp, at } from "./lib.js";

const q = new URLSearchParams(location.search); const DPR = +(q.get("dpr") || 1);
const W = 720, H = 1280, K = 0.0023, ease = sm;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(DPR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById("stage").appendChild(renderer.domElement);
const over = document.getElementById("over"); over.width = W * DPR; over.height = H * DPR; const octx = over.getContext("2d");
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, W / H, 0.04, 400);
const WD = buildWorld(scene);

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
const kay = await makeActor(CAST.kay, 1536), joe = await makeActor(CAST.joe, 1280);
const kids = [["tommy", 0], ["lucy", 1], ["benny", 2]]; const kidA = []; for (const [n, s] of kids) kidA.push({ a: await makeActor(CAST[n], 1024), fn: kidK(n), seed: s, P: CAST[n] });

// Kay's walk: gait phase precomputed from speed (no foot sliding)
const KW = CAST.kay.headW * K; const kayPre = []; { let u = 0; for (let f = 0; f <= NF; f++) { const t = f / FPS, k = kayK(t); if (!k) { kayPre.push(null); continue; } const a = kayK(t - 0.03), b = kayK(t + 0.03); const v = a && b ? Math.hypot(b.x - a.x, b.z - a.z) / 0.06 : 0, vW = v / KW; if (k.mode === "walk" && vW > 0.3) { const g = GAITS.walk, sp = vW / g.v0, S = g.S0 * Math.max(0.3, Math.min(1, sp)); u = (u + (vW * g.c) / (2 * S) / FPS) % 1; } kayPre.push({ ...k, gu: u, vW }); } }

// ---------------------------------------------------------------- props
const heroLump = lump("#8e908b", 0.075); scene.add(heroLump);
const KIDX = [SPOT.tommy[0], SPOT.lucy[0], SPOT.benny[0]];
const COL = ["#e23b2e", "#f4c21f", "#2e6fe0"], COL2 = ["#2f9a4e", "#e8792a", "#c04ab0"];
const mkSet = (gray) => { const s = { lumps: [], stars: [], snow: [], extra: [] }; KIDX.forEach((x, i) => { const c = gray ? "#8e908b" : COL[i], c2 = gray ? "#8e908b" : COL2[i]; const l = lump(c, 0.06); l.position.set(x, TABLE_Y + 0.045, -0.36); scene.add(l); s.lumps.push(l); const st = doughStar(c2, 0.075); st.rotation.x = -Math.PI / 2; st.position.set(x - 0.2, TABLE_Y + 0.02, -0.12); scene.add(st); s.stars.push(st); const sn = doughSnowman(gray ? "#8e908b" : "#f4f1e8", 1); sn.position.set(x + 0.2, TABLE_Y, -0.18); scene.add(sn); s.snow.push(sn); if (!gray) { const e = lump(COL2[(i + 1) % 3], 0.05); e.position.set(x + 0.05, TABLE_Y + 0.035, 0.1); scene.add(e); s.extra.push(e); const e2 = doughStar(COL[(i + 2) % 3], 0.06); e2.rotation.set(-Math.PI / 2, 0, 0.6); e2.position.set(x - 0.05, TABLE_Y + 0.02, 0.28); scene.add(e2); s.extra.push(e2); } }); return s; };
const graySet = mkSet(true), colSet = mkSet(false);
const orn = (gray) => WD.treeSlots.map((p, i) => { const m = i % 3 === 2 ? doughSnowman(gray ? "#a9aba6" : "#f4f1e8", 1.15) : doughStar(gray ? "#a9aba6" : [...COL, ...COL2][i % 6], 0.1); if (i % 3 !== 2) m.rotation.y = 0.3; if (i % 3 === 2) m.position.copy(p).add(new THREE.Vector3(0, -0.12, 0)); else m.position.copy(p); scene.add(m); return m; });
const grayOrn = orn(true), colOrn = orn(false);
const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.4), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, map: ctex(512, 366, (c, w, h) => { c.fillStyle = "#f1ead6"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d1418"; c.font = "900 40px Georgia"; c.textAlign = "center"; c.fillText("THE DAILY STAR", w / 2, 44); c.fillRect(20, 54, w - 40, 3); c.font = "900 30px Georgia"; c.fillText("KIDS SHAPE WALL PUTTY", w / 2, 96); c.fillText("INTO XMAS ORNAMENTS!", w / 2, 130); c.fillStyle = "#cfc6ad"; c.fillRect(30, 150, 200, 190); c.fillStyle = "#8e908b"; c.save(); c.translate(130, 245); c.beginPath(); for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 30 : 70; c.lineTo(Math.cos(a) * r, -Math.sin(a) * r); } c.fill(); c.restore(); c.fillStyle = "#8a8070"; for (let i = 0; i < 11; i++) c.fillRect(250, 156 + i * 17, 230 - (i % 4) * 18, 7); }) })); paper.visible = false; scene.add(paper);
const kayRec = grp(at(rcyl(0.02, 0.02, 0.2, "#2a2228"), 0, 0, 0), at(rcyl(0.04, 0.028, 0.05, "#2a2228"), 0, 0.1, 0)); scene.add(kayRec);
const blankLabel = ctex(256, 128, (g, w, h) => { g.fillStyle = "#c9c4b4"; g.fillRect(0, 0, w, h); g.fillStyle = "#b5af9c"; for (let i = 0; i < 6; i++) g.fillRect(0, i * 22, w, 4); });
const heroMat = WD.heroCan.userData.body.material, heroLabelMap = heroMat.map;
WD.frames.forEach((fr) => fr.traverse((m) => { if (m.isMesh && m.material.side !== THREE.BackSide) m.userData.base = m.material.color.clone(); }));
const bottleVel = new THREE.Vector3(-1.2, 2.6, -0.9);

// ---------------------------------------------------------------- post
const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR); composer.setSize(W, H); composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.0002, maxblur: 0.012 }); composer.addPass(bokeh); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.1 }, vig: { value: 0.34 }, flash: { value: 0 }, warm: { value: 0.03 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,vig,flash,warm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 col=mix(vec3(l),c.rgb,sat);col=(col-.5)*1.05+.5;col+=vec3(warm,warm*.4,-warm*.6);vec2 d=vUv-.5;col*=1.-vig*dot(d,d)*1.8;col+=vec3(flash);gl_FragColor=vec4(col,1.);}" }); composer.addPass(grade);

// ---------------------------------------------------------------- dynamic canvases
let sootKey = ""; function drawSoot(t) {
  const S = t < 11.2 ? 0.82 : t < 12.2 ? lerp(0.82, 1, (t - 11.2)) : t < T.sootOff ? 1 : Math.max(0, 1 - (t - T.sootOff) / 0.7);
  const clean = t < 11.2 ? 1 : t < 12.2 ? lerp(1, 0.2, t - 11.2) : 0.2; const tEnd = Math.min(t, T.wipeB);
  const key = S.toFixed(3) + clean.toFixed(3) + (t < T.wipeA ? 0 : tEnd).toFixed(3); if (key === sootKey) return S; sootKey = key;
  const c = WD.sootCanvas.getContext("2d"), w = WD.sootCanvas.width, h = WD.sootCanvas.height; c.clearRect(0, 0, w, h); if (S <= 0) { WD.sootTex.needsUpdate = true; return 0; }
  c.globalCompositeOperation = "source-over"; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(24,20,26,${0.92 * S})`); gr.addColorStop(1, `rgba(40,34,38,${0.55 * S})`); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(10,8,12,${0.25 * S})`; const x = r() * w; c.fillRect(x, 0, 2 + r() * 6, h * (0.3 + r() * 0.7)); }
  if (t > T.wipeA) { c.globalCompositeOperation = "destination-out"; c.strokeStyle = `rgba(0,0,0,${0.95 * clean})`; c.lineWidth = 14; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); for (let tt = T.wipeA; tt <= tEnd + 1e-6; tt += 1 / 60) { const p = scrubPt(tt); const X = (p.x - 36.5) / 7 * w, Y = (3.0 - p.y) / 3.0 * h; tt === T.wipeA ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.stroke(); c.globalCompositeOperation = "source-over"; }
  WD.sootTex.needsUpdate = true; return S;
}
let chartKey = ""; function drawChart(t) {
  const d = ease((t - 20.55) / 0.95); const key = d.toFixed(3); if (key === chartKey) return; chartKey = key;
  const c = WD.chartCanvas.getContext("2d"), w = 360, h = 300; c.fillStyle = "#fbf6e6"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c2a3e"; c.font = "900 26px Georgia"; c.textAlign = "center"; c.fillText("CLEANER SALES", w / 2, 34);
  c.strokeStyle = "#c9bfa4"; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40, 60 + i * 40); c.lineTo(w - 20, 60 + i * 40); c.stroke(); } c.strokeStyle = "#1c2a3e"; c.lineWidth = 3; c.beginPath(); c.moveTo(40, 50); c.lineTo(40, 262); c.lineTo(w - 20, 262); c.stroke();
  c.fillStyle = "#1c2a3e"; c.font = "700 14px Arial"; ["'35", "'40", "'45", "'50", "'55"].forEach((s, i) => c.fillText(s, 60 + i * 66, 282));
  const pts = [[60, 200], [100, 150], [140, 110], [180, 80], [220, 74], [250, 90]]; const end = [[290, lerp(110, 200, d)], [330, lerp(120, 256, d)]];
  c.strokeStyle = d > 0.05 ? "#c8283a" : "#2f8a4e"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath(); [...pts, ...end].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  if (d > 0.3) { c.fillStyle = "#c8283a"; c.beginPath(); c.moveTo(330, 276); c.lineTo(316, 246); c.lineTo(344, 246); c.fill(); }
  WD.chartTex.needsUpdate = true;
}
// ---------------------------------------------------------------- captions (2-word chunks)
const words = await (await fetch("/playdoh/words.json")).json(); const script = (await (await fetch("/playdoh/script.txt")).text()).trim().split(/\s+/);
const groups = (() => { const g = []; let cur = []; const flush = () => { if (cur.length) { g.push({ text: cur.map((i) => script[i].replace(/[.,!?;:]$/, "")).join(" "), a: words[cur[0]].start }); cur = []; } }; words.forEach((_, i) => { cur.push(i); if (cur.length === 2 || /[.,!?;:]$/.test(script[i])) flush(); }); flush(); return g; })();
const capEl = document.getElementById("cap");

// ---------------------------------------------------------------- helpers
function handW(a, hand) { a.g.updateMatrixWorld(true); return a.g.localToWorld(new THREE.Vector3(hand[0] * K, -hand[1] * K + 0.035, 0.06)); }
function face(a, x, y, z, cp) { a.g.position.set(x, y, z); a.g.rotation.y = Math.atan2(cp.x - x, cp.z - z); }
function viewOf(cam, k, prev) { if (!k) return { fd: prev, sideK: 0.35 }; const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], L = Math.hypot(fx, fz) || 1; const rx = -fz / L, rz = fx / L; const a = kayK(k.t - 0.05), b = kayK(k.t + 0.05); if (!a || !b) return { fd: prev, sideK: 0.35 }; const hx = b.x - a.x, hz = b.z - a.z, h = Math.hypot(hx, hz); if (h < 1e-3) return { fd: prev, sideK: 0.35 }; const d = (hx * rx + hz * rz) / h; return { fd: Math.abs(d) < 0.06 ? prev : Math.sign(d), sideK: clamp(Math.abs(d), 0.22, 1) }; }
const TINT = { class: [1, 0.97, 0.93], parlor: [0.93, 0.86, 0.8], shop: [0.97, 0.95, 0.89] };
let fdKay = 1;
const STATE = {}; // per-frame actor results, so a 2nd camera (dissolve) can re-orient billboards and props

function applyCam(c) { camera.position.set(...c.pos); camera.lookAt(...c.look); camera.rotation.z += c.roll; camera.fov = c.fov; camera.updateProjectionMatrix(); const zx = ZX[c.zone]; const sx = c.zone === "class" ? -9 : -7; WD.sun.position.set(zx + sx, 7.5, 3); WD.sun.target.position.set(zx + 1, 0, -1); WD.sun.target.updateMatrixWorld(); WD.sky.position.copy(camera.position); }
// place billboards + hand-held props for the current camera
function placeFor(cp, t) {
  for (const s of Object.values(STATE)) { if (!s.vis) { s.a.g.visible = s.a.shadow.visible = false; continue; } const a = s.a, k = s.k; a.g.visible = a.shadow.visible = true; face(a, k.x, k.y + (s.o.dy || 0), k.z, cp); a.shadow.position.set(k.x, k.y + 0.012, k.z); a.shadow.scale.set(0.32, 0.13, 1); }
  // Joe scrubbing: shift him (xz) so his right hand lands on the wipe point; his arm height was solved when drawing
  const j = STATE.joe; if (j?.vis && j.o.scrub) { const p = scrubPt(t), hw = handW(joe, j.hands.R); joe.g.position.x += p.x - hw.x; joe.g.position.z += -3.3 - hw.z; joe.shadow.position.set(joe.g.position.x, 0.012, joe.g.position.z); }
  // lump
  heroLump.visible = false; const kS = STATE.kay;
  if (kS?.vis && kS.o.lump === "hands") { const l = handW(kay, kS.hands.L), r = handW(kay, kS.hands.R); heroLump.position.copy(l).add(r).multiplyScalar(0.5); heroLump.position.y += 0.01; heroLump.rotation.set(t * 3.1, t * 7.5, 0); const sq = 1 + 0.12 * Math.sin(t * 15); heroLump.scale.set(sq, 1 / sq, 1); heroLump.visible = true; }
  else if (kS?.vis && kS.o.lump === "R") { heroLump.position.copy(handW(kay, kS.hands.R)); heroLump.scale.setScalar(1); heroLump.visible = true; }
  else if (t >= T.slam - 0.04 && t < 26.4 && kS?.vis) { const u = clamp((t - (T.slam - 0.04)) / 0.06); const tp = new THREE.Vector3(-1.15, TABLE_Y + 0.05, 0.12); heroLump.position.copy(tp); const tt = Math.max(0, t - T.slam); const sq = 1 + 0.45 * Math.exp(-tt / 0.12) * Math.cos(20 * tt); heroLump.scale.set(sq, 1 / (sq * sq), sq); heroLump.scale.multiplyScalar(t > 26.12 ? 1 - ease((t - 26.12) / 0.25) : 1); heroLump.visible = u > 0 || true; }
  if (j?.vis && j.o.lump === "R") { const p = scrubPt(t); heroLump.position.set(p.x, p.y, -3.38); heroLump.scale.set(1.2, 1.2, 0.7); heroLump.rotation.set(0, 0, t * 4); heroLump.visible = true; }
  // newspaper, phones, cans, bottle
  paper.visible = !!(kS?.vis && kS.o.paper); if (paper.visible) { const l = handW(kay, kS.hands.L), r = handW(kay, kS.hands.R); paper.position.copy(l).add(r).multiplyScalar(0.5); paper.position.y += 0.12; paper.rotation.set(-0.25, kay.g.rotation.y, 0.04 * Math.sin(t * 2)); paper.translateZ(0.05); }
  kayRec.visible = !!(kS?.vis && kS.o.phone); WD.wallPhone.children[2].visible = !kayRec.visible; if (kayRec.visible) { kayRec.position.copy(handW(kay, kS.hands.R)); kayRec.rotation.set(0, kay.g.rotation.y, 0.5); }
  const jo = j?.vis ? j.o : {}; if (jo.receiver) { WD.receiver.position.copy(handW(joe, j.hands.R)).sub(WD.shop.position); WD.receiver.rotation.set(0, joe.g.rotation.y, 0.5); } else { WD.receiver.position.set(-0.3, COUNTER_Y + 0.3, -0.92); WD.receiver.rotation.set(0, 0, Math.PI / 2); }
  WD.shopPhone.position.set(-0.3, COUNTER_Y, -0.95);
  if (jo.can) { WD.heroCan.position.copy(handW(joe, j.hands.R)).sub(WD.shop.position); WD.heroCan.position.y -= 0.03; WD.heroCan.rotation.set(0, joe.g.rotation.y, 0); }
  else { WD.heroCan.position.set(2.2, COUNTER_Y + 0.11, -0.85); WD.heroCan.rotation.set(0, window.__heroRot ?? 0.8, 0); }
  if (jo.bottle) { WD.bottle.position.copy(handW(joe, j.hands.R)).sub(WD.shop.position); WD.bottle.position.y -= 0.12; WD.bottle.rotation.set(0, 0, 0.3 * Math.sin(t * 22)); }
  else if (t >= T.toss && t < 40) { const dt = t - T.toss; const p0 = new THREE.Vector3(0.75, COUNTER_Y + 0.9, -1.85); let y = p0.y + bottleVel.y * dt - 4.9 * dt * dt; let x = p0.x + bottleVel.x * dt, z = p0.z + bottleVel.z * dt; if (y < 0.08) { y = 0.08; } WD.bottle.position.set(x, Math.max(0.08, y), Math.max(-3.2, z)); WD.bottle.rotation.set(0, 0, Math.min(Math.PI / 2, dt * 9)); }
  else { WD.bottle.position.set(1.7, COUNTER_Y, -0.9); WD.bottle.rotation.set(0, 0, 0); }
}

window.renderFrame = async (f) => {
  const t = f / FPS; const C = window.__cam ? { main: { ...window.__cam }, prev: null, mix: 0 } : camAt(t); const main = C.main; const cp = new THREE.Vector3(...main.pos);
  // ------------------------------------------------ world state
  setClock(WD.clock, 10 * 3600 + 12 * 60 + t); setClock(WD.shopClock, 15 * 3600 + 40 * 60 + t); WD.fan.rotation.y = t * 5;
  const fl = 0.82 + 0.18 * Math.sin(t * 23) * Math.sin(t * 7.3); WD.lights.fire.intensity = 30 * fl; WD.furnaceGlow.material.opacity = 0.7 * fl;
  const S = drawSoot(t); WD.frames.forEach((fr) => fr.traverse((m) => { if (m.userData.base) m.material.color.copy(m.userData.base).multiplyScalar(1 - 0.65 * S); })); WD.lights.parlor.intensity = 16 * (1 - 0.35 * S);
  { const u = t < T.radiator ? 0 : clamp((t - T.radiator) / 0.35); const s = u <= 0 ? 0 : 1 + 0.25 * Math.sin(u * Math.PI * 2.5) * (1 - u); WD.radiator.visible = u > 0; WD.radiator.scale.setScalar(Math.max(0.001, s)); }
  { const n = WD.sootN, pa = WD.sootPts.geometry.attributes.position.array; const on = t > 8.6 && t < 12.7; WD.sootPts.visible = on; if (on) { for (let i = 0; i < n; i++) { const r1 = Math.sin(i * 12.9898) * 43758.5453 % 1, r2 = Math.sin(i * 78.233) * 12345.678 % 1, r3 = Math.sin(i * 39.42) * 9876.54 % 1; const u = (t * 0.32 + i / n) % 1; let x, y, z; if (u < 0.45) { const v = u / 0.45; x = 0.25 * r1 + 0.1 * Math.sin(v * 9 + i); y = -2.4 + 2.5 * v; z = -1.4 + 0.25 * r2 - 0.5 * (1 - v); } else { const v = (u - 0.45) / 0.55; x = r1 * 3.2 * v + 0.2 * Math.sin(v * 6 + i); y = 0.1 + v * (1.8 + 1.0 * Math.abs(r3)); z = -1.4 - Math.abs(r2) * 2.0 * v + 0.5 * r3 * v; } pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z; } WD.sootPts.geometry.attributes.position.needsUpdate = true; } }
  // shop: dusty/empty 19.2-22.2, labels swap to PLAY-DOH at 37.14
  const dusty = t > 19.1 && t < 22.3, toys = t >= 37.14; WD.dust.material.opacity = dusty ? 0.7 : 0; WD.dust.rotation.y = t * 0.03; WD.cobweb.visible = dusty;
  for (const c of WD.cans) { const m = c.userData.body.material; m.map = toys ? c.userData.alt : c.userData.cleanMap; m.color.setScalar(dusty ? 0.72 : 1); c.userData.lid.material.color.set(toys ? c.userData.altLid : "#8a8f98"); }
  WD.signA.visible = !toys; WD.signB.visible = toys; WD.banner1956.visible = toys; drawChart(t);
  heroMat.map = t < T.label ? blankLabel : heroLabelMap; { const s = t > T.label && t < T.label + 0.3 ? 1 + 0.12 * Math.sin((t - T.label) * 30) * (1 - (t - T.label) / 0.3) : 1; WD.heroCan.scale.set(s, 1 / s, s); }
  { const lab = t > 33.3 && t < 40; WD.bowls.forEach((b) => (b.visible = lab)); WD.cups.forEach((b) => (b.visible = lab)); WD.drops.forEach((d) => (d.visible = lab)); WD.bottle.visible = lab; }
  WD.bowls.forEach((b, i) => { const u = clamp((t - T.colors[i]) / 0.2); b.material.color.set("#8e908b").lerp(new THREE.Color(COL[i]), u); }); WD.dripPts.forEach((d, i) => { const dt = t - (T.colors[i] - 0.22); d.visible = dt > 0 && dt < 0.22; if (d.visible) d.position.set(0.35 + i * 0.42, COUNTER_Y + 0.45 - 4.9 * dt * dt * 1.8, -0.95); });
  // classroom dough: gray from Kay's slam, colourful at the finale
  { const g = t >= 26.12 && t < 39.4, c = t >= 39.4; graySet.lumps.forEach((l, i) => { const u = clamp((t - 26.12 - 0.08 * i) / 0.2); l.visible = g && u > 0; l.scale.setScalar(Math.max(0.001, ease(u)) * (1 + 0.15 * Math.sin(t * 6 + i))); });
    graySet.stars.forEach((s, i) => { const u = clamp((t - T.stars - 0.13 * i) / 0.18); s.visible = g && u > 0; s.scale.setScalar(Math.max(0.001, u < 1 ? 1.25 * ease(u) : 1)); }); graySet.snow.forEach((s, i) => { const u = clamp((t - T.snowmen - 0.13 * i) / 0.18); s.visible = g && u > 0; s.scale.setScalar(Math.max(0.001, ease(u))); });
    [...colSet.lumps, ...colSet.stars, ...colSet.snow, ...colSet.extra].forEach((m, i) => { m.visible = c; if (c) m.position.y += 0; });
    grayOrn.forEach((m, i) => { const u = clamp((t - 28.3 - 0.07 * i) / 0.15); m.visible = t >= 28.3 && t < 39.4 && u > 0; m.scale.setScalar(Math.max(0.001, ease(u))); }); colOrn.forEach((m) => (m.visible = c)); }
  // ------------------------------------------------ actors: act + draw once (pose from the main camera)
  const zones = new Set([main.zone, C.prev?.zone].filter(Boolean));
  { const k = kayPre[Math.min(NF, f)]; const vis = !!k && zones.has("class"); STATE.kay = { a: kay, k, vis }; if (vis) { const v = viewOf(main, { t }, fdKay); fdKay = v.fd; const o = actKay(CAST.kay, t, k, v); STATE.kay.o = o; STATE.kay.hands = await kay.draw(o.pose, o); } }
  { const k = joeK(t); const vis = !!k && zones.has(k.zone); STATE.joe = { a: joe, k, vis }; if (vis) { const o = actJoe(CAST.joe, t, k, { fd: 1, sideK: 0.35 }); STATE.joe.o = o; let hands = await joe.draw(o.pose, o);
      if (o.scrub) { const want = scrubPt(t).y; const handY = -hands.R[1] * K + 0.035; const dU = (handY - want) / K / CAST.joe.headW; o.pose.arms.R = { ...o.pose.arms.R, h: [o.pose.arms.R.h[0], o.pose.arms.R.h[1] + dU] }; hands = await joe.draw(o.pose, o); }
      STATE.joe.hands = hands; } }
  for (const kd of kidA) { const k = kd.fn(t); const vis = !!k && zones.has("class"); const key = "kid" + kd.seed; STATE[key] = { a: kd.a, k, vis }; if (vis) { const o = actKid(kd.P, t, k, null, kd.seed); STATE[key].o = o; STATE[key].hands = await kd.a.draw(o.pose, o); } }
  for (const s of Object.values(STATE)) if (s.vis) { const tn = TINT[s.k.zone] || [1, 1, 1]; s.a.mesh.material.color.setRGB(...tn); }
  // ------------------------------------------------ render (previous shot first when dissolving)
  const shoot = (c, isMain) => { applyCam(c); placeFor(new THREE.Vector3(...c.pos), t); const dist = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]); bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = Math.min(0.0009, 0.0011 / Math.max(0.6, dist)); bokeh.uniforms.maxblur.value = 0.012; scene.fog.near = 14; composer.render(); };
  if (C.prev && C.mix > 0.01) { shoot(C.prev, false); octx.clearRect(0, 0, over.width, over.height); octx.drawImage(renderer.domElement, 0, 0, over.width, over.height); over.style.opacity = C.mix.toFixed(3); } else over.style.opacity = "0";
  shoot(main, true);
  let blur = 0; if (!window.__cam && !C.prev) { const pc = camAt(Math.max(0, t - 1 / FPS)).main; if (pc.zone === main.zone) { const dist = Math.hypot(main.look[0] - main.pos[0], main.look[1] - main.pos[1], main.look[2] - main.pos[2]); const dl = Math.hypot(main.look[0] - pc.look[0], main.look[1] - pc.look[1], main.look[2] - pc.look[2]) + 0.35 * Math.hypot(main.pos[0] - pc.pos[0], main.pos[1] - pc.pos[1], main.pos[2] - pc.pos[2]); blur = clamp((dl * FPS / Math.max(2, dist * 2.4) - 2.6) * 2.4, 0, 7); } }
  renderer.domElement.style.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : "none";
  grade.uniforms.flash.value = t > 37.1 && t < 37.3 ? 0.25 * (1 - (t - 37.1) / 0.2) : 0; grade.uniforms.warm.value = main.zone === "parlor" && main.pos[1] < 0 ? 0.06 : 0.03;
  if (C.prev && C.mix > 0.01) { /* re-render handled above; main frame now on canvas, overlay holds the outgoing shot */ }
  let gi = -1; for (let i = 0; i < groups.length; i++) if (t >= groups[i].a - 0.03) gi = i; const gc = groups[Math.max(0, gi)]; const age = t - gc.a; capEl.textContent = gc.text; capEl.style.transform = `translate(-50%,0) scale(${(0.8 + 0.2 * Math.min(1, Math.max(0, age) / 0.1)).toFixed(3)})`; capEl.style.opacity = t > 43.95 ? "0" : "1";
  return { t };
};

// ---- audit: occlusion / readability metrics for the main camera (same contract as heist)
let OCC = null;
window.auditFrame = async (f) => {
  await window.renderFrame(f);
  const actors = [["K", kay], ["J", joe], ["T", kidA[0].a], ["L", kidA[1].a], ["B", kidA[2].a]];
  if (!OCC) { OCC = []; const skip = new Set(actors.map((a) => a[1].g)); scene.traverse((o) => { if (!o.isMesh || o.isPoints || o.isSprite) return; const m = o.material; if (!m || m.transparent || m.side === THREE.BackSide || m.depthWrite === false) return; let p = o, bad = false; while (p) { if (skip.has(p)) bad = true; p = p.parent; } if (!bad) OCC.push(o); }); }
  const rc = new THREE.Raycaster(); camera.updateMatrixWorld(true); const cp = camera.position.clone();
  const vis = OCC.filter((o) => { let p = o; while (p) { if (p.visible === false) return false; p = p.parent; } return true; });
  const hit = (dir, far) => { rc.set(cp, dir); rc.near = 0.02; rc.far = far; const h = rc.intersectObjects(vis, false); return h[0] || null; };
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const acts = actors.filter(([, a]) => a.g.visible).map(([n, a]) => { const tp = a.g.position.clone(); tp.y += 0.95 * (a === joe || a === kay ? 1.2 : 0.95); const d = tp.clone().sub(cp), dist = d.length(); d.normalize(); const ndc = tp.clone().project(camera); const inF = ndc.z < 1 && Math.abs(ndc.x) < 0.98 && ndc.y > -0.98 && ndc.y < 0.98; const h = hit(d, dist - 0.25); return { n, dist, inF, ang: Math.acos(Math.max(-1, Math.min(1, d.dot(fwd)))), blocked: !!h }; });
  acts.sort((a, b) => a.ang - b.ang); const prim = acts[0] || null;
  let inside = 0; for (const dd of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (hit(new THREE.Vector3(...dd), 0.12)) inside++;
  return { f, t: +(f / FPS).toFixed(2), cam: [cp.x, cp.y, cp.z].map((v) => +v.toFixed(2)), prim: prim && { n: prim.n, dist: +prim.dist.toFixed(1), inF: prim.inF, blocked: prim.blocked }, nact: acts.length, acts: acts.map((a) => ({ n: a.n, inF: a.inF, bl: a.blocked, d: +a.dist.toFixed(1) })), inside };
};
window.__dbg = () => ({ lump: heroLump.position.toArray().map((v) => +v.toFixed(2)), kay: kay.g.position.toArray().map((v) => +v.toFixed(2)), joe: joe.g.position.toArray().map((v) => +v.toFixed(2)), can: WD.heroCan.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) });
window.__ready = true;
