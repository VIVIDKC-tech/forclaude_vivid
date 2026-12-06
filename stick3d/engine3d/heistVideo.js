import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { buildHeist, FLOOR, ROOF, PED, BREAKER, ZIP_A, setHands } from "./heistWorld.js";
import { FPS, NF, T, samK, rasK, amaK, handleAt, ZIPD, barAxis, tauTable, FIRE, TARGETS, DART_SPEED, MUZ_H, powerK, alarmK, hatchAngle, leverAngle, BURSTS, hue } from "./heistAnim.js";
import { camAt } from "./heistCam.js";
import { actSam, actAmara, actRashid } from "./heistActing.js";
import { buildCharacter } from "./rig/char.js";
import { CHARS } from "./rig/defs3.js";
import { GAITS, clamp, sm, lerp } from "./rig/motion.js";
import { ctex, glowTex, plane } from "./lib.js";

const q = new URLSearchParams(location.search); const DPR = +(q.get("dpr") || 1);
const W = 720, H = 1280, K = 0.0023;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(DPR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById("stage").appendChild(renderer.domElement);
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 900);
const HW = buildHeist(scene); scene.background = new THREE.Color("#05061a");
const [rashidP, amaraP, samP] = CHARS;

async function makeActor(P, px) {
  const Wd = P.headW; const probe = buildCharacter({ ...P, mood: "smile" }, "pr"); const Bs = Math.max((-probe.top + 0.9 * Wd) * 1.22, 3.6 * Wd), yBot = 0.18 * Wd;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = px; const ctx = canvas.getContext("2d"); const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(Bs * K, Bs * K), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, fog: false })); mesh.position.y = (Bs / 2 - yBot) * K + 0.035;
  const g = new THREE.Group(); g.add(mesh); scene.add(g);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x05030f, transparent: true, opacity: 0.35, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const img = new Image();
  return { P, g, shadow, Bs, hands: null, async draw(pose, o) {
    const r = buildCharacter({ ...P, mood: o.mood, sweat: o.sweat, look: o.look, faceShift: o.faceShift, blink: o.blink, noShadow: true, pose }, "a");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-Bs / 2} ${yBot - Bs} ${Bs} ${Bs}"><defs>${r.defs}</defs>${r.body}</svg>`;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); ctx.clearRect(0, 0, px, px); ctx.drawImage(img, 0, 0, px, px); tex.needsUpdate = true; this.hands = r.hands; return r.hands; } };
}
const sam = await makeActor(samP, 1024), rashid = await makeActor(rashidP, 1024), amara = await makeActor(amaraP, 1024);

// ---------------- precompute
const tau = tauTable();
const Wm = { S: samP.headW * K, A: amaraP.headW * K, R: rashidP.headW * K };
const adj = (g) => ({ ...g, S0: g.S0 * 1.25, v0: g.v0 * 1.35 });
const gaitS = (m) => (["walk", "sneak", "toHandle", "ropeReach", "offRope"].includes(m) ? GAITS.walk : ["sprint", "run", "dash", "stairs"].includes(m) ? GAITS.run : null);
const gaitA = (m) => (["walk", "toHandle", "ropeReachA"].includes(m) ? adj(GAITS.walk) : ["run", "stairs", "offRope"].includes(m) ? adj(GAITS.run) : null);
const gaitR = (m) => (m === "creep" ? { ...GAITS.waddle, S0: 0.3, v0: 4 } : m === "charge" ? GAITS.waddle : null);
function pre(fn, wm, gf) { const out = []; let u = 0; for (let f = 0; f <= NF; f++) { const t = f / FPS, k = fn(t); if (!k) { out.push(null); continue; } const a = fn(t - 0.03), b = fn(t + 0.03); const v = a && b ? Math.hypot(b.x - a.x, b.z - a.z) / 0.06 : 0, vW = v / wm; const g = gf(k.mode); if (g && vW > 0.3) { const sp = vW / g.v0, S = g.S0 * Math.max(0.3, Math.min(1, sp)); u = (u + (vW * g.c) / (2 * S) / FPS) % 1; } out.push({ ...k, gu: u, vW, v }); } return out; }
const SS = pre(samK, Wm.S, gaitS), AA = pre(amaK, Wm.A, gaitA), RR = pre(rasK, Wm.R, gaitR);
// darts
const stIdx = (i) => HW.statues[i]; const worldPt = (i, j) => { const s = stIdx(i); s.updateMatrixWorld(true); return s.localToWorld(new THREE.Vector3(...s.userData.splat[j])); };
const SHOTS = FIRE.map((tf, n) => { const [si, sj] = TARGETS[n]; let B; if (si >= 0) B = worldPt(si, sj); else B = new THREE.Vector3(sj === 0 ? -0.35 : 0.4, FLOOR + 0.9 + 0.12 * n % 3, PED.z + 0.78); const A = new THREE.Vector3(2.2 + (n % 3) * 0.04, FLOOR + MUZ_H, 6.95); return { tf, A, B, dur: A.distanceTo(B) / DART_SPEED, si, sj, n }; });
const words = await (await fetch("/heistvo/words.json")).json(); const script = (await (await fetch("/heistvo/script.txt")).text()).trim().split(/\s+/);
const groups = (() => { const g = []; let cur = []; const flush = () => { if (cur.length) { g.push({ text: cur.map((i) => script[i].replace(/[.,!?;:]$/, "")).join(" "), a: words[cur[0]].start }); cur = []; } }; words.forEach((_, i) => { cur.push(i); if (cur.length === 2 || /[.,!?;:]$/.test(script[i])) flush(); }); flush(); return g; })();
const capEl = document.getElementById("cap");
// paper prop (blueprint)
const paper = new THREE.Group(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.44), new THREE.MeshBasicMaterial({ map: ctex(256, 180, (g, Wd, Ht) => { g.fillStyle = "#2a63b8"; g.fillRect(0, 0, Wd, Ht); g.strokeStyle = "#9fd0ff"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 22, 0); g.lineTo(i * 22, Ht); g.stroke(); } for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 22); g.lineTo(Wd, i * 22); g.stroke(); } g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(30, 30, 190, 110); g.beginPath(); g.moveTo(125, 30); g.lineTo(125, 140); g.stroke(); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(125, 85, 12, 0, 7); g.fill(); g.strokeStyle = "#ff4a5a"; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(20, 160); g.lineTo(125, 85); g.stroke(); }), side: THREE.DoubleSide, fog: false })); paper.add(m); paper.visible = false; scene.add(paper); }

// ---------------- post
const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR); composer.setSize(W, H); composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 8, aperture: 0.00006, maxblur: 0.014 }); composer.addPass(bokeh); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.18 }, vig: { value: 0.38 }, flash: { value: 0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,vig,flash;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 col=mix(vec3(l),c.rgb,sat);col=(col-.5)*1.07+.5;vec2 d=vUv-.5;col*=1.-vig*dot(d,d)*1.8;col+=vec3(flash);gl_FragColor=vec4(col,1.);}" }); composer.addPass(grade);

let fdS = 1, fdA = 1, fdR = 1;
function view(cam, hx, hz, prev, stat) { const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], L = Math.hypot(fx, fz) || 1; const rx = -fz / L, rz = fx / L; const h = Math.hypot(hx, hz); if (stat || h < 1e-3) return { fd: prev, sideK: 0.35 }; const d = (hx * rx + hz * rz) / h; return { fd: Math.abs(d) < 0.06 ? prev : Math.sign(d), sideK: clamp(Math.abs(d), 0.22, 1) }; }
function placeByHand(a, hand, target, camPos) { const gx = target.x, gz = target.z; const yaw = Math.atan2(camPos.x - gx, camPos.z - gz); const lx = hand[0] * K, ly = -hand[1] * K + 0.035; const rx = Math.cos(yaw), rz = -Math.sin(yaw); a.g.position.set(target.x - rx * lx, target.y - ly, target.z - rz * lx); a.g.rotation.y = yaw; }
function handW(a, hand) { a.g.updateMatrixWorld(true); return a.g.localToWorld(new THREE.Vector3(hand[0] * K, -hand[1] * K + 0.035, 0.06)); }
const fk = (arr, f) => arr[Math.max(0, Math.min(NF, f))];

window.renderFrame = async (f) => {
  const t = f / FPS, cam = window.__cam ? window.__cam : camAt(t); const cp = new THREE.Vector3(...cam.pos);
  camera.position.copy(cp); camera.lookAt(...cam.look); camera.rotation.z += cam.roll; camera.fov = cam.fov; camera.updateProjectionMatrix();
  const hd = (arr) => { const a = fk(arr, f - 1), b = fk(arr, f + 1); return a && b ? [b.x - a.x, b.z - a.z] : [0, 0]; };
  const ks = SS[f], ka = AA[f], kr = RR[f];
  // ------------------------------------------------ world state
  const pw = powerK(t); HW.lights.forEach((l) => (l.intensity = 22 * pw)); HW.facadeSpots.forEach((s) => (s.intensity = t < T.power ? 150 : 0)); HW.flood.forEach((o) => (o.visible = t < T.power || (t > T.power && t < T.power + 0.5 && Math.sin(t * 60) > 0)));
  HW.chand.forEach((o) => { if (o.material) o.material.opacity = 0.65 * pw; else o.traverse?.((c) => { if (c.material && c.isSprite) c.material.opacity = 0.65 * pw; }); });
  const AL = alarmK(t), fl = 0.5 + 0.5 * Math.sin(t * 9.5); HW.alarm.forEach((a, i) => { a.l.intensity = 85 * AL * (i ? 1 - fl : fl); a.bulb.material.emissiveIntensity = 3 * AL * (i ? 1 - fl : fl); a.b.rotation.y = t * 6; }); HW.alarmGlow.forEach((g, i) => (g.material.opacity = 0.9 * AL * (i ? 1 - fl : fl))); HW.hemi.color.set("#8aa0e6").lerp(new THREE.Color("#ff3a4a"), 0.16 * AL * (0.4 + 0.6 * fl));
  HW.hatch.rotation.x = -hatchAngle(t); HW.moonbeam.visible = t > 16.2; HW.lever.rotation.x = leverAngle(t); HW.breakerGlow.material.opacity = t > 14.2 && t < 14.8 ? 0.9 * (1 - (t - 14.2) / 0.6) : 0;
  const lz = t >= 19.2 && t < 34.6; HW.lasers.forEach((g, i) => { g.visible = lz && (t > 19.2 + i * 0.03) && (t < 34.3 || Math.sin(t * 50 + i) > 0); }); HW.cams.forEach((c, i) => (c.rotation.y = 0.5 * Math.sin(t * 0.7 + i * 2)));
  // clock (real time, midnight at the strike) + watch + strike rings
  { const s = t - T.strike; const sec12 = ((43200 + s) % 43200 + 43200) % 43200; const hh = Math.floor(sec12 / 3600), mm = Math.floor((sec12 % 3600) / 60), ss = sec12 % 60; const fr = ss - Math.floor(ss); const u = clamp(fr / 0.14), snap = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; const sq = Math.floor(ss) + snap; HW.faces.forEach((h) => setHands(h, hh, mm + sq / 60, sq)); setHands(HW.watchHands, hh, mm + sq / 60, sq); }
  // ------------------------------------------------ actors
  const vS = view(cam, ...hd(SS), fdS, !ks || !!ks.h), vA = view(cam, ...hd(AA), fdA, !ka || !!ka.h), vR = view(cam, ...hd(RR), fdR, !kr); fdS = vS.fd; fdA = vA.fd; fdR = vR.fd;
  const vis = (k, t0, t1) => k && t >= t0 && t < t1;
  sam.g.visible = sam.shadow.visible = vis(ks, 9.7, 55.3); amara.g.visible = amara.shadow.visible = vis(ka, 9.7, 55.7); rashid.g.visible = rashid.shadow.visible = vis(kr, 25.2, 99);
  const actors = [[sam, samP, ks, vS, actSam], [amara, amaraP, ka, vA, actAmara], [rashid, rashidP, kr, vR, actRashid]]; const hndl = handleAt(t);
  let sH = null, rH = null, aH = null;
  for (const [a, P, k, v, act] of actors) {
    if (!a.g.visible) continue; const o = act(P, t, k, v, {}); const hands = await a.draw(o.pose, o); const dy = o.dy || 0;
    { const out = k.y > 10.5 || k.y < -50 || t > 47; const AL2 = alarmK(t) * (0.5 + 0.5 * Math.sin(t * 9.5)); const pw2 = 0.55 + 0.45 * powerK(t);
      let r = out ? 0.74 : 0.95 * (0.7 + 0.3 * pw2), g = out ? 0.8 : 0.92 * (0.7 + 0.3 * pw2), b = out ? 1.0 : 0.9 * (0.7 + 0.3 * pw2);
      if (!out) { r += 0.12 * AL2; g -= 0.22 * alarmK(t); b -= 0.2 * alarmK(t); }
      a.g.children[0].material.color.setRGB(Math.min(1, r), Math.max(0.4, g), Math.max(0.4, b)); }
    if (o.grip) { let tg; if (o.grip.target === "lever") { HW.lever.updateMatrixWorld(true); tg = HW.lever.localToWorld(new THREE.Vector3(0, 0.46, 0.05)); } else if (o.grip.target === "bar") { tg = new THREE.Vector3(hndl.x + barAxis.x * o.grip.off, hndl.y - 0.56, hndl.z + barAxis.z * o.grip.off); } else tg = new THREE.Vector3(...o.grip.target); placeByHand(a, hands[o.grip.hand], tg, cp); a.shadow.visible = false; }
    else { a.g.position.set(k.x, k.y + dy, k.z); a.g.rotation.y = Math.atan2(cp.x - k.x, cp.z - k.z); a.shadow.position.set(k.x, k.y + 0.015, k.z); const air = Math.min(1, dy / 1.5); a.shadow.scale.set(0.5 * (1 - 0.4 * air), 0.2 * (1 - 0.4 * air), 1); }
    a.o = o; if (a === sam) sH = hands; if (a === rashid) rH = hands; if (a === amara) aH = hands;
  }
  // ------------------------------------------------ props
  const ro = rashid.o, ao = amara.o;
  paper.visible = !!(amara.g.visible && ao?.props?.paper?.on && aH); if (paper.visible) { const l = handW(amara, aH.L), r = handW(amara, aH.R); paper.position.copy(l).add(r).multiplyScalar(0.5); paper.rotation.set(-0.3, amara.g.rotation.y, 0); paper.scale.setScalar(0.4 + 0.6 * clamp(ao.props.paper.unfold ?? 1)); }
  HW.mug.visible = !!(rashid.g.visible && ro?.props?.mug?.on && rH); HW.steam.forEach((s) => (s.visible = false));
  if (HW.mug.visible) { const p = handW(rashid, rH.R); HW.mug.position.copy(p); HW.mug.rotation.set(0, rashid.g.rotation.y, 0); if (ro.props.mug.steam) HW.steam.forEach((s, i) => { const ph = ((t * 0.9 + i / HW.steam.length) % 1); s.visible = true; s.position.set(p.x + 0.04 * Math.sin(ph * 9 + i), p.y + 0.1 + ph * 0.45, p.z + 0.02); s.scale.setScalar(0.1 + ph * 0.28); s.material.opacity = 0.5 * (1 - ph); }); }
  HW.flash.visible = !!(rashid.g.visible && ro?.props?.flash?.on && rH); if (HW.flash.visible) { const p = handW(rashid, rH.L); HW.flash.position.copy(p); const sw = Math.sin(t * 1.8) * 0.7; const aim = new THREE.Vector3(Math.sin(sw) + 0.3, -0.18, -Math.cos(sw)).normalize(); HW.flash.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim); }
  HW.blaster.visible = !!(rashid.g.visible && ro?.props?.gun?.on && rH); if (HW.blaster.visible) { const g = ro.props.gun; const p = handW(rashid, rH.R); if (g.drop) { const dt = Math.max(0, t - 46.8), y = Math.max(FLOOR + 0.1, p.y - 4.9 * dt * dt); HW.blaster.position.set(p.x, y, p.z); HW.blaster.rotation.set(0, 0.5, Math.min(1.4, dt * 3)); } else { HW.blaster.position.copy(p); const tgt = g.aim ? new THREE.Vector3(0, FLOOR + 1.0, -13.5) : new THREE.Vector3(p.x, 0, p.z + 0.5); const m = new THREE.Matrix4().lookAt(p, tgt, new THREE.Vector3(0, 1, 0)); const qq = new THREE.Quaternion().setFromRotationMatrix(m); const adjq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); HW.blaster.quaternion.copy(qq).multiply(adjq); HW.blaster.translateX(-0.04 - 0.07 * (g.recoil || 0)); } }
  // card on the pedestal / in Rashid's hand
  { let show = false; if (t > 33.7) { const c = ro?.props?.card; if (!c || c.state === "pedestal") { HW.card.position.set(0.0, FLOOR + 1.84, PED.z); HW.card.rotation.set(0, 0.2, 0); show = true; } else if (rH) { const p = handW(rashid, rH.R); HW.card.position.copy(p).add(new THREE.Vector3(0, c.state === "read" ? 0.02 : 0.05, 0.1)); HW.card.rotation.set(-0.2, rashid.g.rotation.y, 0); HW.card.scale.setScalar(c.state === "read" ? 2.2 : 1.3); show = true; } } HW.card.visible = show && t > 33.7; if (!(ro?.props?.card && ro.props.card.state !== "pedestal")) HW.card.scale.setScalar(1); }
  // watch: on cushion -> Sam's hand -> backpack; dome lifts and is set on the floor
  { const w = HW.watch; if (t < 33.0) { w.visible = true; if (w.parent !== HW.pedestal) { HW.pedestal.add(w); w.position.set(0, 1.76, 0); } w.rotation.set(0, 0, 0); } else if (t < 33.9 && sH) { if (w.parent !== scene) scene.add(w); const p = handW(sam, sH.R); const u = clamp((t - 33.0) / 0.35); const src = new THREE.Vector3(PED.x, FLOOR + 2.0, PED.z); w.position.copy(src).lerp(p, ease3(u)); w.visible = true; w.rotation.set(0, sam.g.rotation.y, 0); w.scale.setScalar(1 - 0.5 * clamp((t - 33.5) / 0.4)); } else w.visible = false;
    const d = HW.dome3; if (d.parent !== scene) scene.add(d); const rise = t < 31.6 ? 0 : t < 32.3 ? ease3((t - 31.6) / 0.7) : 1, slide = t < 32.3 ? 0 : ease3((t - 32.3) / 0.7); d.position.set(PED.x + (-1.65 - PED.x) * slide, FLOOR + 1.5 + rise * 0.9 * (1 - slide) + 0 - (slide * 1.5), PED.z + 0.0); if (slide >= 1) d.position.y = FLOOR + 0.0; d.rotation.z = -0.25 * slide * (1 - ease3(clamp((t - 32.9) / 0.1))); }
  // zip handle
  HW.handle.visible = t > 48.5 && t < 55.4; if (HW.handle.visible) { const hp = t < 49.2 ? ZIP_A : hndl; HW.handle.position.copy(hp); HW.handle.lookAt(hp.x + barAxis.x, hp.y, hp.z + barAxis.z); }
  // ------------------------------------------------ darts + splats (bullet time)
  HW.darts.forEach((d) => (d.visible = false)); HW.splats.forEach((s) => (s.visible = false));
  for (const sh of SHOTS) { const d = HW.darts[sh.n]; const dtau = tau[f] - tau[Math.round(sh.tf * FPS)] + (t - sh.tf - (tau[f] - tau[Math.round(sh.tf * FPS)])) * 0; if (t < sh.tf) continue; const p = dtau / sh.dur; const pos = new THREE.Vector3().lerpVectors(sh.A, sh.B, clamp(p)); if (p < 1) pos.y -= 0.6 * 4 * clamp(p) * (1 - clamp(p)) * 0 + 0.0; d.visible = true; d.position.copy(pos); const dir = new THREE.Vector3().subVectors(sh.B, sh.A).normalize(); d.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); if (p >= 1) { const hitT = sh.dur; d.position.copy(sh.B).addScaledVector(dir, -0.04); if (sh.si >= 0) { const m = stIdx(sh.si).userData.splatMeshes[sh.sj]; m.visible = true; const pop = clamp((dtau - hitT) / 0.12); m.scale.setScalar(0.3 + 0.7 * pop); m.lookAt(sh.B.clone().add(new THREE.Vector3(sh.si < 3 ? 1 : -1, 0, 0))); m.rotation.set(0, sh.si < 3 ? Math.PI / 2 : -Math.PI / 2, 0); } } }
  // ------------------------------------------------ fireworks
  { const pos = HW.fw.geometry.attributes.position.array, col = HW.fw.geometry.attributes.color.array; let n = 0; const PER = 110; for (const [bt, cx, cy, cz, h] of BURSTS) { for (let i = 0; i < PER; i++) { const idx = n * 3; n++; const dt = t - bt; if (dt < 0 || dt > 2.6) { pos[idx] = 0; pos[idx + 1] = -999; pos[idx + 2] = 0; col[idx] = col[idx + 1] = col[idx + 2] = 0; continue; } const a1 = (i * 2.399963) % (Math.PI * 2), z = 1 - 2 * ((i + 0.5) / PER), r = Math.sqrt(1 - z * z); const sp = 14 + (i % 5) * 1.5; const k = 1.8, d = (1 - Math.exp(-k * dt)) / k; pos[idx] = cx + Math.cos(a1) * r * sp * d; pos[idx + 1] = cy + z * sp * d - 4.5 * dt * dt; pos[idx + 2] = cz + Math.sin(a1) * r * sp * d; const life = Math.max(0, 1 - dt / 2.4), c = hue((h + (i % 3) * 0.06) % 1); const flick = 0.75 + 0.25 * Math.sin(t * 30 + i); col[idx] = c.r * life * flick * 1.2; col[idx + 1] = c.g * life * flick * 1.2; col[idx + 2] = c.b * life * flick * 1.2; } } for (; n < HW.fwN; n++) { const idx = n * 3; pos[idx + 1] = -999; col[idx] = col[idx + 1] = col[idx + 2] = 0; } HW.fw.geometry.attributes.position.needsUpdate = true; HW.fw.geometry.attributes.color.needsUpdate = true; }
  HW.dust.visible = cam.pos[1] < 11 && Math.abs(cam.pos[0]) < 12 && Math.abs(cam.pos[2]) < 19;
  // ------------------------------------------------ DoF + whip blur + flash
  const dist = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]); bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = Math.min(0.0004, 0.0006 / Math.max(1.4, dist)); bokeh.uniforms.maxblur.value = 0.014;
  let blur = 0; if (!window.__cam) { const pc = camAt(Math.max(0, t - 1 / FPS)); const dl = Math.hypot(cam.look[0] - pc.look[0], cam.look[1] - pc.look[1], cam.look[2] - pc.look[2]) + 0.35 * Math.hypot(cam.pos[0] - pc.pos[0], cam.pos[1] - pc.pos[1], cam.pos[2] - pc.pos[2]); blur = clamp((dl * FPS / Math.max(6, dist * 2.4) - 3.0) * 2.6, 0, 8); }
  renderer.domElement.style.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : "none"; grade.uniforms.flash.value = (t > 14.22 && t < 14.4 ? 0.35 : 0) + (t > 34.55 && t < 34.75 ? 0.2 : 0);
  HW.dome.position.copy(camera.position); HW.moon.target.updateMatrixWorld();
  composer.render();
  let gi = -1; for (let i = 0; i < groups.length; i++) if (t >= groups[i].a - 0.03) gi = i; const gc = groups[Math.max(0, gi)]; const age = t - gc.a; capEl.textContent = gc.text; capEl.style.transform = `translate(-50%,0) scale(${(0.78 + 0.22 * Math.min(1, Math.max(0, age) / 0.12)).toFixed(3)})`; capEl.style.opacity = t > 61.9 ? "0" : "1";
  return { t };
};
function ease3(u) { u = clamp(u); return u * u * (3 - 2 * u); }
// ---- audit: occlusion / readability metrics for the camera path
let OCC = null;
window.auditFrame = async (f) => {
  await window.renderFrame(f);
  if (!OCC) { OCC = []; const skip = new Set([sam.g, amara.g, rashid.g]); scene.traverse((o) => { if (!o.isMesh || o.isPoints || o.isSprite) return; const m = o.material; if (!m || m.transparent || m.side === THREE.BackSide || m.depthWrite === false || m.visible === false) return; let p = o, bad = false; while (p) { if (skip.has(p)) bad = true; p = p.parent; } if (!bad) OCC.push(o); }); }
  const rc = new THREE.Raycaster(); camera.updateMatrixWorld(true); const cp = camera.position.clone();
  const vis = OCC.filter((o) => { let p = o; while (p) { if (p.visible === false) return false; p = p.parent; } return true; });
  const hit = (dir, far) => { rc.set(cp, dir); rc.near = 0.02; rc.far = far; const h = rc.intersectObjects(vis, false); return h[0] || null; };
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const acts = [["S", sam], ["A", amara], ["R", rashid]].filter(([, a]) => a.g.visible).map(([n, a]) => { const tp = a.g.position.clone(); tp.y += 0.55; const d = tp.clone().sub(cp), dist = d.length(); d.normalize(); const ndc = tp.clone().project(camera); const inF = ndc.z < 1 && Math.abs(ndc.x) < 0.98 && ndc.y > -0.98 && ndc.y < 0.98; const h = hit(d, dist - 0.2); return { n, dist, inF, ang: Math.acos(Math.max(-1, Math.min(1, d.dot(fwd)))), blocked: !!h, hit: h ? [h.point.x, h.point.y, h.point.z].map((v) => +v.toFixed(1)) : null, hd: h ? +h.distance.toFixed(2) : 0 }; });
  acts.sort((a, b) => a.ang - b.ang); const prim = acts[0] || null;
  let near = 0, tot = 0; const refD = prim ? prim.dist : 8;
  for (const sx of [-0.8, -0.4, 0, 0.4, 0.8]) for (const sy of [-0.8, -0.5, -0.2, 0.1, 0.4, 0.7]) { const dd = new THREE.Vector3(sx, sy, 0.5).unproject(camera).sub(cp).normalize(); const h = hit(dd, 60); tot++; if (h && h.distance < Math.max(1.2, 0.5 * refD)) near++; }
  let inside = 0; for (const dd of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (hit(new THREE.Vector3(...dd), 0.3)) inside++;
  return { f, t: +(f / FPS).toFixed(2), cam: cam3(cp), prim: prim && { n: prim.n, dist: +prim.dist.toFixed(1), inF: prim.inF, blocked: prim.blocked, hit: prim.hit, hd: prim.hd }, any: acts.filter((a) => a.inF && !a.blocked).length, nact: acts.length, acts: acts.map((a) => ({ n: a.n, inF: a.inF, bl: a.blocked, d: +a.dist.toFixed(1), hf: +(1.7 / (2 * a.dist * Math.tan(camera.fov * Math.PI / 360))).toFixed(2) })), nearFrac: +(near / tot).toFixed(2), inside };
};
function cam3(v) { return [v.x, v.y, v.z].map((x) => +x.toFixed(1)); }

window.__ready = true;
