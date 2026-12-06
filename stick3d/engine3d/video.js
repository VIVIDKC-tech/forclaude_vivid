import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { buildWorld, SX, SZ } from "./world.js";
import { FPS, NF, T, samK, rashidK, AMARA, groundY, tauTable, trainX, doorOpen, nightK, CAR0X, CARZ } from "./anim.js";
import { simStall } from "./stall.js";
import { setClock } from "./clock.js";
import { okoye, danny } from "./rig/defs2.js";
import { idlePose } from "./rig/motion.js";
import { camAt } from "./cam.js";
import { actSam, actRashid, actAmara } from "./acting.js";
import { buildCharacter } from "./rig/char.js";
import { CHARS } from "./rig/defs.js";
import { GAITS, clamp, sm, lerp } from "./rig/motion.js";

const q = new URLSearchParams(location.search); const DPR = +(q.get("dpr") || 1);
const W = 720, H = 1280, K = 0.0023;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(DPR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById("stage").appendChild(renderer.domElement);
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 400);
const world = buildWorld(scene);
const [rashidP, amaraP, samP] = CHARS;

// ---------------- actors (animated 2D rig drawn per frame onto a billboard)
async function makeActor(P, px) {
  const Wd = P.headW; const probe = buildCharacter({ ...P, mood: "smile" }, "pr"); const Bs = Math.max((-probe.top + 0.9 * Wd) * 1.22, 3.6 * Wd), yBot = 0.18 * Wd;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = px; const ctx = canvas.getContext("2d"); const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(Bs * K, Bs * K), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, fog: false })); mesh.position.y = (Bs / 2 - yBot) * K + 0.035;
  const g = new THREE.Group(); g.add(mesh); scene.add(g);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x0a0620, transparent: true, opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const img = new Image(); let n = 0;
  return { P, g, shadow, Bs, Wd, async draw(pose, o) {
    const r = buildCharacter({ ...P, mood: o.mood, sweat: o.sweat, look: o.look, faceShift: o.faceShift, blink: o.blink, noShadow: true, pose }, "a");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-Bs / 2} ${yBot - Bs} ${Bs} ${Bs}"><defs>${r.defs}</defs>${r.body}</svg>`;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); ctx.clearRect(0, 0, px, px); ctx.drawImage(img, 0, 0, px, px); tex.needsUpdate = true; return r.hands; } };
}
const sam = await makeActor(samP, 1024), rashid = await makeActor(rashidP, 1024), amara = await makeActor(amaraP, 768);
const pOld = await makeActor(okoye, 512), pYoung = await makeActor(danny, 512);
for (const [a, P] of [[pOld, okoye], [pYoung, danny]]) { const pose = idlePose(P, 0, 1, { arms: { L: { e: [-0.2, 0.35], h: [-0.05, 0.62], front: true, hr: 1.5 }, R: { e: [0.2, 0.35], h: [0.05, 0.62], front: true, hr: 1.5 } } }); await a.draw(pose, { mood: "smile", sweat: 0, look: 0, faceShift: P.faceShift ?? 0, blink: false }); a.shadow.visible = false; }

// ---------------- precompute
const tau = tauTable(); const sim = simStall(world.pieces, tau, NF, Math.round(T.hit * FPS), { x: SX + 0.05, y: 0.9, z: SZ + 0.6 }); const stallFrames = sim.frames; window.__bounces = sim.events;
const WmS = samP.headW * K, WmR = rashidP.headW * K;
function speedAt(fn, t) { const a = fn(t - 0.03), b = fn(t + 0.03); return Math.hypot(b.x - a.x, b.z - a.z) / 0.06; }
function precompute(fn, Wm, gait, runModes) { const out = []; let u = 0; for (let f = 0; f <= NF; f++) { const t = f / FPS, k = fn(t), v = speedAt(fn, t), vW = v / Wm; const sp = vW / gait.v0, S = gait.S0 * Math.max(0.3, Math.min(1, sp)); if (runModes.includes(k.mode) && vW > 0.4) u = (u + (vW * gait.c) / (2 * S) / FPS) % 1; out.push({ ...k, v, vW, u }); } return out; }
const samS = precompute(samK, WmS, GAITS.run, ["run", "land2"]), rasS = precompute(rashidK, WmR, GAITS.waddle, ["charge"]);
// foot-strike dust puffs
const puffs = []; for (const [S, who] of [[samS, "s"], [rasS, "r"]]) for (let f = 1; f <= NF; f++) { const a = S[f - 1], b = S[f]; if (!(b.mode === "run" || b.mode === "charge") || b.v < 2) continue; if (Math.floor(b.u * 2) !== Math.floor(a.u * 2) || (a.u > 0.9 && b.u < 0.1)) puffs.push({ t: f / FPS, x: b.x + (Math.random() - 0.5) * 0.0, z: b.z + 0.1, y: b.y, life: 0.42, size: who === "s" ? 0.5 : 0.65, op: 0.35 }); }
for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; puffs.push({ t: T.hit + 0.02 * i, x: SX + 0.1 + Math.cos(a) * (0.3 + 0.9 * (i % 3) / 3), z: SZ + 0.55 + Math.sin(a) * 0.5, y: 0.4 + 0.5 * ((i * 7) % 5) / 5, life: 1.8, size: 1.3 + 0.5 * (i % 4), op: 0.6, slow: true }); }
const caps = await (await fetch("/vo/words.json")).json(); const script = (await (await fetch("/vo/script.txt")).text()).trim().split(/\s+/);
const groups = (() => { const g = []; let cur = []; const flush = () => { if (cur.length) { g.push({ text: cur.map((i) => script[i].replace(/[.,!?;:]$/, "")).join(" "), a: caps[cur[0]].start }); cur = []; } }; caps.forEach((_, i) => { cur.push(i); if (cur.length === 2 || /[.,!?;:]$/.test(script[i])) flush(); }); flush(); return g; })();
const capEl = document.getElementById("cap");

// ---------------- post
const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR); composer.setSize(W, H); composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 6, aperture: 0.00006, maxblur: 0.012 }); composer.addPass(bokeh); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.14 }, vig: { value: 0.34 }, warm: { value: 0.5 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,vig,warm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 col=mix(vec3(l),c.rgb,sat);col=(col-.5)*1.06+.5;col+=vec3(warm,0.,-warm)*.04;vec2 d=vUv-.5;col*=1.-vig*dot(d,d)*1.8;gl_FragColor=vec4(col,1.);}" }); composer.addPass(grade);

const cA = new THREE.Color("#fff0d4"), cB = new THREE.Color("#9fa8ff"), gA = new THREE.Color("#6a5aa0"), gB = new THREE.Color("#4d3680"), fA = new THREE.Color("#f0b890"), fB = new THREE.Color("#6a3f93");
let lastLook = null, lastPos = null, fdS = 1, fdR = 1, fdA = 1;
const tmp = new THREE.Vector3();
function view(cam, hx, hz, prevFd) { const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], L = Math.hypot(fx, fz) || 1; const rx = -fz / L, rz = fx / L; const h = Math.hypot(hx, hz); if (h < 1e-3) return { fd: prevFd, sideK: 0.35 }; const d = (hx * rx + hz * rz) / h; return { fd: Math.abs(d) < 0.06 ? prevFd : Math.sign(d), sideK: clamp(Math.abs(d), 0.22, 1) }; }
function hand(a, h, off = [0, 0]) { a.g.updateMatrixWorld(true); return a.g.localToWorld(new THREE.Vector3(h[0] * K + off[0], -h[1] * K + 0.035 + off[1], 0.05)); }

window.renderFrame = async (f) => {
  const t = f / FPS, cam = window.__cam ? window.__cam : camAt(t); camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.rotation.z += cam.roll; camera.fov = cam.fov; camera.updateProjectionMatrix();
  // ---- actors
  const sk = samS[f], rk = rasS[f]; const hdg = (S, ff) => { const a = S[Math.max(0, ff - 1)], b = S[Math.min(NF, ff + 1)]; return [b.x - a.x, b.z - a.z]; };
  const sh = hdg(samS, f), rh = hdg(rasS, f);
  const vs = view(cam, sh[0], sh[1], fdS); fdS = vs.fd; const vr = view(cam, rh[0], rh[1], fdR); fdR = vr.fd;
  sam.g.visible = sam.shadow.visible = sk.mode !== "gone";
  if (sam.g.visible) { sam.g.position.set(sk.x, sk.y, sk.z); const o = actSam(samP, t, sk, vs); const hands = await sam.draw(o.pose, o); sam.g.rotation.y = Math.atan2(camera.position.x - sk.x, camera.position.z - sk.z); sam.hands = hands;
    const gy = groundY(sk.x, sk.z), air = Math.max(0, sk.y - gy); sam.shadow.position.set(sk.x, gy + 0.015, sk.z); const ss = (0.45 * (1 - 0.45 * Math.min(1, air / 1.5))); sam.shadow.scale.set(ss, ss * 0.4, 1); sam.shadow.material.opacity = 0.32 * (1 - 0.6 * Math.min(1, air / 1.5)); }
  rashid.g.position.set(rk.x, rk.y, rk.z); const ro = actRashid(rashidP, t, rk, vr); const rhands = await rashid.draw(ro.pose, ro); rashid.g.rotation.y = Math.atan2(camera.position.x - rk.x, camera.position.z - rk.z);
  { const gy = groundY(rk.x, rk.z), air = Math.max(0, rk.y - gy); rashid.shadow.position.set(rk.x, gy + 0.015, rk.z); const ss = 0.55 * (1 - 0.4 * Math.min(1, air / 1.5)); rashid.shadow.scale.set(ss, ss * 0.4, 1); }
  amara.g.visible = amara.shadow.visible = t > 12.0;
  if (amara.g.visible) { const gy = 1.0; amara.g.position.set(AMARA.x, gy, AMARA.z); const o = actAmara(amaraP, t, { fd: 1, sideK: 0.5 }); await amara.draw(o.pose, o); amara.g.rotation.y = Math.atan2(camera.position.x - AMARA.x, camera.position.z - AMARA.z); amara.shadow.position.set(AMARA.x, gy + 0.015, AMARA.z); amara.shadow.scale.set(0.45, 0.18, 1); }
  for (const [a, P, lx] of [[pOld, okoye, -3.7], [pYoung, danny, 3.3]]) { const px = CAR0X + trainX(t) + lx, pz = CARZ - 0.93; a.g.position.set(px, 1.52 - (P.leg + 0.06 * P.headW) * K, pz); a.g.rotation.y = Math.atan2(camera.position.x - px, camera.position.z - pz); }
  // ---- props in hands
  const br = world.broom, orange = world.orange; br.visible = true; orange.visible = false;
  const ease = sm, yaw = rashid.g.rotation.y; const gH = rk.y; // ground height under Rashid
  const handP = hand(rashid, rhands.R), handH = Math.max(0.2, handP.y - gH);
  const put = (pos, roll, grip) => { br.position.copy(pos); br.rotation.set(0, yaw, 0); br.rotateZ(roll); br.translateY(-grip); };
  if (t < 9.37) { // standing on the ground exactly where his right hand will close on it
    const hp = grabHandWorld(); put(new THREE.Vector3(hp.x, hp.y, hp.z), -0.1, grabH); }
  else if (ro.hold === "broom") {
    const ts = t - 9.37; const arriveK = rk.mode === "arrive" ? ease((t - 17.65) / 0.35) : 0;
    const grip = lerp(lerp(grabH, 0.85, ease(ts / 0.3)), handH, arriveK); const roll = lerp(lerp(-0.1, (-0.35 + 0.18 * Math.sin(t * 18)) * (rk.mode === "charge" ? 1 : 0.6), ease(ts / 0.25)), -0.05, arriveK);
    put(handP, roll, grip); brk.base = null; }
  else if (ro.hold === "drop" || ro.hold === "orange") { // broom topples about its bristle end, resting on the ground
    if (!brk.base) { const hp0 = hand(rashid, rhands.R); brk.base = new THREE.Vector3(rk.x - 0.75, gH, rk.z - 0.35); }
    const ds = Math.max(0, t - 18.4), roll = -1.5 * (1 - Math.exp(-ds / 0.13) * Math.cos(ds * 11)); br.position.copy(brk.base); br.rotation.set(0, yaw, 0); br.rotateZ(roll); br.position.y = gH + 0.06 + 0.0; }
  world.fist.visible = ro.hold === "broom" && t >= 9.37; if (world.fist.visible) { rashid.g.updateMatrixWorld(true); world.fist.position.copy(rashid.g.localToWorld(new THREE.Vector3(rhands.R[0] * K, -rhands.R[1] * K + 0.035, 0.12))); world.fist.rotation.set(0, yaw, 0); }
  if (ro.hold === "orange") { orange.position.copy(hand(rashid, rhands.R, [0.0, 0.05])); orange.visible = true; }
  // ---- stall pieces
  const sf = stallFrames[f]; world.pieces.forEach((p, i) => { const s = sf[i]; if (p.g) { p.g.position.set(s[0], s[1], s[2]); const sq = s[7], st = s[8]; p.g.scale.set(1 + 0.42 * sq - 0.05 * st, 1 - 0.48 * sq + 0.13 * st, 1 + 0.42 * sq - 0.05 * st); p.m.quaternion.set(s[3], s[4], s[5], s[6]); } else { p.m.position.set(s[0], s[1], s[2]); p.m.quaternion.set(s[3], s[4], s[5], s[6]); } });
  // ---- train, doors, clock
  world.train.position.x = trainX(t); const open = doorOpen(t); world.doorCar.doors.forEach((lf, i) => { lf.position.x = (i ? 1 : -1) * (0.45 + 0.9 * open); });
  { const x = t + 0.6; const sec = 58 + Math.floor(x) + sm((x - Math.floor(x)) / 0.1); const u = clamp((t - 1.4) / 0.2), snap = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; setClock(world.clock, 7, 59 + (t >= 1.4 ? snap : 0), t >= 1.4 ? (x - 2.0) % 60 : sec); }
  // ---- lighting blend (golden hour -> dusk)
  const k = nightK(t); world.sun.intensity = 3.4 * (1 - k) + 0.15; world.moon.intensity = 2.1 * k; world.hemi.color.copy(cA).lerp(cB, k); world.hemi.groundColor.copy(gA).lerp(gB, k); world.hemi.intensity = lerp(1.2, 1.0, k);
  world.pts.forEach((p) => (p.intensity = 11 * k)); scene.fog.color.copy(fA).lerp(fB, k); scene.fog.near = lerp(20, 18, k); scene.fog.far = lerp(95, 95, k); scene.background = scene.fog.color;
  world.domeB.material.opacity = 1 - k; world.domeC.material.opacity = k; world.domeB.visible = k < 0.999; world.domeC.visible = k > 0.001; world.domeB.position.copy(camera.position); world.domeC.position.copy(camera.position);
  grade.uniforms.warm.value = lerp(0.5, 0.0, k); grade.uniforms.vig.value = lerp(0.3, 0.42, k);
  // ---- dust poofs
  let pi = 0; const tauNow = tau[f]; for (const p of puffs) { const age = p.slow ? (tauNow - tau[Math.round(p.t * FPS)]) : (t - p.t); if (age < 0 || age > p.life) continue; if (pi >= world.poofs.length) break; const s = world.poofs[pi++]; const u = age / p.life; s.visible = true; s.position.set(p.x, p.y + (p.slow ? 0.5 * u : 0.15 * u), p.z); s.scale.setScalar(p.size * (0.5 + u)); s.material.opacity = p.op * (1 - u) * (1 - u); }
  for (; pi < world.poofs.length; pi++) world.poofs[pi].visible = false;
  // ---- DoF + whip blur
  const dist = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]); bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = Math.min(0.00022, 0.00045 / Math.max(2, dist)); bokeh.uniforms.maxblur.value = 0.012;
  let blur = 0; if (!window.__cam) { const pc = camAt(Math.max(0, t - 1 / FPS)); const dl = Math.hypot(cam.look[0] - pc.look[0], cam.look[1] - pc.look[1], cam.look[2] - pc.look[2]) + 0.35 * Math.hypot(cam.pos[0] - pc.pos[0], cam.pos[1] - pc.pos[1], cam.pos[2] - pc.pos[2]); blur = clamp((dl * FPS / Math.max(6, dist * 2.2) - 2.5) * 3.2, 0, 9); }
  renderer.domElement.style.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : "none";
  composer.render();
  // ---- caption (1-2 words, word-synced, pop-in)
  let gi = -1; for (let i = 0; i < groups.length; i++) if (t >= groups[i].a - 0.03) gi = i; const gcap = groups[Math.max(0, gi)]; const age = t - gcap.a; capEl.textContent = gcap.text; capEl.style.transform = `translate(-50%,0) scale(${(0.78 + 0.22 * Math.min(1, Math.max(0, age) / 0.12)).toFixed(3)})`;
  capEl.style.opacity = t > 20.35 ? "0" : "1";
  return { t, mode: sk.mode };
};
const lerpA = (a, b, u) => a + (b - a) * u;
const brk = { base: null };
const ro0 = actRashid(rashidP, 9.37, rashidK(9.37), { fd: 1, sideK: 0.5 }); const r0 = buildCharacter({ ...rashidP, mood: ro0.mood, sweat: ro0.sweat, look: ro0.look, faceShift: ro0.faceShift, noShadow: true, pose: ro0.pose }, 'g0');
const grabH = Math.max(0.2, -r0.hands.R[1] * K + 0.035);
function grabHandWorld() { rashid.g.updateMatrixWorld(true); return rashid.g.localToWorld(new THREE.Vector3(r0.hands.R[0] * K, -r0.hands.R[1] * K + 0.035, 0.05)); }
window.__ready = true;
