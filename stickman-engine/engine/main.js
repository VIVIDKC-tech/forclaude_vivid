// Engine core: the whole film is a pure function renderFrame(i).
import * as THREE from 'three';
import { buildStation } from './sets/station.js';
import { buildOffice, buildCab } from './sets/extra.js';
import { buildRural } from './sets/rural.js';
import { buildSub } from './sets/sub.js';
import { buildLab } from './sets/lab.js';
import { buildPlane } from './sets/plane.js';
import { makeCast } from './character.js';
import { makePost, GRADES } from './post.js';
import { Overlay } from './overlay.js';
import { lerp, clamp, easeInOutSine, easeOutExpo, easeOutBack, noise1, mulberry32 } from './util.js';

const SETS = { station: buildStation };

function lensToFov(mm) {
  // 9:16 frame on a 36 mm-tall vertical "sensor": vertical FOV from focal length.
  return (2 * Math.atan(18 / mm) * 180) / Math.PI;
}
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export async function boot({ filmUrl, glCanvas, overlayCanvas, captions = true }) {
  const film = await (await fetch(filmUrl)).json();
  const { width: W, height: H, fps } = film;
  await document.fonts.load('800 74px Poppins');
  await document.fonts.load('700 60px Poppins');
  await document.fonts.load('600 40px Poppins');

  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Look: Rick's-Clips-style is the default (soft ink, rc characters, no shake/grain/vignette, idle sway,
  // linear dissolves). film.look = 'classic' restores the engine's original defaults for older films.
  const CLASSIC = film.look === 'classic';
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e9dcc8', 22, 60);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 200);

  // Lighting preset: morning platform (warm sun, sky fill, a red alarm light we can switch on).
  const hemi = new THREE.HemisphereLight('#cfe0ff', '#6a5040', 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffe9c4", 2.6);
  sun.position.set(9, 11, 5);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -8, near: 1, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const alarm = new THREE.PointLight("#ff3b30", 0, 5, 2);
  alarm.position.set(-2.6, 2.6, 1.6);
  scene.add(alarm);
  const underFill = new THREE.PointLight("#fff1dc", 2.5, 10, 1.5); // canopy lamps bounce
  underFill.position.set(0, 4.0, 2.5);
  scene.add(underFill);

  const set = SETS[film.set](scene);
  const extra = {};
  if ((film.extraSets || []).includes('office')) extra.office = buildOffice(scene, 200, { monitor: film.officeMonitor });
  if ((film.extraSets || []).includes('cab')) extra.cab = buildCab(scene, 400);
  if ((film.extraSets || []).includes('sub')) { extra.sub = buildSub(scene, 800); Object.assign(set.skies, extra.sub.skies); }
  if ((film.extraSets || []).includes('lab')) { extra.lab = buildLab(scene, 1400); Object.assign(set.skies, extra.lab.skies); }
  if ((film.extraSets || []).includes('plane')) { extra.plane = buildPlane(scene, 2000); Object.assign(set.skies, extra.plane.skies); }
  if ((film.extraSets || []).includes('rural')) { extra.rural = buildRural(scene, 600); Object.assign(set.skies, extra.rural.skies); }

  // Surface detail (Rick's Clips fine-detail / sharpness checks): a near-white weave + speckle multiplied into
  // every untextured lit set material, so walls, seats and hulls carry small marks instead of flat fills.
  if (!CLASSIC && film.surfaceDetail !== false) {
    const dc = document.createElement('canvas'); dc.width = dc.height = 256; const dx = dc.getContext('2d');
    dx.fillStyle = '#fff'; dx.fillRect(0, 0, 256, 256);
    const rr = mulberry32(7);
    for (let y = 0; y < 256; y += 4) { dx.fillStyle = `rgba(90,70,55,${0.09 + rr() * 0.06})`; dx.fillRect(0, y, 256, 1); }
    for (let x = 0; x < 256; x += 6) { dx.fillStyle = `rgba(90,70,55,${0.03 + rr() * 0.03})`; dx.fillRect(x, 0, 1, 256); }
    for (let n = 0; n < 1600; n++) { const a = 0.14 + rr() * 0.24; dx.fillStyle = `rgba(60,45,35,${a})`; dx.fillRect(rr() * 256, rr() * 256, 1 + rr() * 2, 1 + rr() * 2); }
    for (let n = 0; n < 40; n++) { dx.strokeStyle = `rgba(60,45,35,${0.08 + rr() * 0.08})`; dx.lineWidth = 1; dx.beginPath(); const x0 = rr() * 256, y0 = rr() * 256; dx.moveTo(x0, y0); dx.lineTo(x0 + (rr() - 0.5) * 30, y0 + (rr() - 0.5) * 30); dx.stroke(); }
    const detailTex = new THREE.CanvasTexture(dc); detailTex.colorSpace = THREE.SRGBColorSpace;
    detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.repeat.set(3, 3); detailTex.anisotropy = 4;
    scene.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.uv) return;
      for (const m of [].concat(o.material)) {
        if (!m || m.map || m.transparent || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) continue;
        m.map = detailTex; m.needsUpdate = true;
      }
    });
  }

  // Lighting presets: sun follows the active set (shadow camera re-centred per shot).
  const LIGHTS = {
    'morning-platform': { origin: [0, 0, 0], sun: '#ffe9c4', sunI: 2.6, dir: [9, 11, 5], sky: 'morning', hemi: ['#cfe0ff', '#6a5040', 0.85], under: 2.5, exposure: 0.95, fog: '#e9dcc8' },
    'evening-platform': { origin: [0, 0, 0], sun: '#ffa060', sunI: 2.4, dir: [-12, 5, 6], sky: 'evening', hemi: ['#b9a0d8', '#5a3a40', 0.7], under: 4, exposure: 0.95, fog: '#d9a088' },
    'office': { origin: [200, 0, 0], sun: '#fff1dc', sunI: 1.6, dir: [3, 6, 8], sky: 'day', hemi: ['#e8eefc', '#7a5a40', 0.9], under: 0, exposure: 1.0, fog: '#e9dcc8' },
    'snow-day': { origin: [600, 0, 0], sun: '#f2f5ff', sunI: 1.5, dir: [6, 12, 8], sky: 'snow-day', hemi: ['#dfe8f5', '#9aa8b8', 1.3], under: 0, exposure: 0.92, fog: '#dfe6ee', fogNear: 14, fogFar: 70, lamp: 0 },
    'snow-morning': { origin: [600, 0, 0], sun: '#ffd9b0', sunI: 1.8, dir: [-10, 5, 8], sky: 'snow-morning', hemi: ['#a9bfdc', '#6a7a9a', 1.0], under: 0, exposure: 0.95, fog: '#c9d3e6', fogNear: 14, fogFar: 70, lamp: 6 },
    'snow-evening': { origin: [600, 0, 0], sun: '#ff9a60', sunI: 1.8, dir: [12, 4, 6], sky: 'snow-evening', hemi: ['#8a7ab8', '#4a4060', 0.85], under: 0, exposure: 0.95, fog: '#c8a0a8', fogNear: 14, fogFar: 70, lamp: 10 },
    'sub-in': { origin: [808, 0, 0], sun: '#9ab8d8', sunI: 0.0, dir: [0, 10, 2], sky: 'deep', hemi: ['#ffe2b8', '#3a3a48', 0.9], under: 0, exposure: 1.0, fog: '#1a2230', fogNear: 30, fogFar: 90, sub: 'warm' },
    'sub-red': { origin: [808, 0, 0], sun: '#ff3030', sunI: 0.0, dir: [0, 10, 2], sky: 'deep', hemi: ['#ff6a50', '#300808', 0.55], under: 0, exposure: 1.05, fog: '#200606', fogNear: 30, fogFar: 90, sub: 'red', flicker: true },
    'sub-gas': { origin: [808, 0, 0], sun: '#80ff60', sunI: 0.0, dir: [0, 10, 2], sky: 'deep', hemi: ['#9cff7a', '#102008', 0.6], under: 0, exposure: 1.05, fog: '#1c3a14', fogNear: 3, fogFar: 22, sub: 'gas' },
    'ocean': { origin: [800, 0, 0], sun: '#9fd8ff', sunI: 2.2, dir: [2, 14, 3], sky: 'deep', hemi: ['#5fb4e8', '#06121e', 1.0], under: 0, exposure: 1.0, fog: '#0b3550', fogNear: 4, fogFar: 46, sub: 'ocean' },
    'pipe': { origin: [800, 0, 0], sun: '#ffffff', sunI: 0.0, dir: [0, 10, 0], sky: 'black', hemi: ['#9fb0c0', '#101010', 0.5], under: 0, exposure: 1.0, fog: '#05070a', fogNear: 3, fogFar: 26, sub: 'pipe' },
    'surface': { origin: [1100, 0, 0], sun: '#fff1dc', sunI: 2.4, dir: [8, 12, 6], sky: 'storm', hemi: ['#c8d4e0', '#304050', 1.0], under: 0, exposure: 0.95, fog: '#9aa8b8', fogNear: 30, fogFar: 160, sub: 'surface' },
    'surface-dusk': { origin: [1100, 0, 0], sun: '#ff8a50', sunI: 2.0, dir: [-12, 4, 6], sky: 'dusk', hemi: ['#7a6a98', '#20202c', 0.8], under: 0, exposure: 0.95, fog: '#6a5a78', fogNear: 30, fogFar: 160, sub: 'surface' },
    'lab': { origin: [1400, 0, -1], sun: '#fff1dc', sunI: 0.9, dir: [-3, 8, 6], sky: 'lab', hemi: ['#ffe6c4', '#2c3a52', 0.75], under: 0, exposure: 1.0, fog: '#2a241e', fogNear: 14, fogFar: 40, lab: 'lab' },
    'lab-dim': { origin: [1400, 0, -1], sun: '#9ab8d8', sunI: 0.3, dir: [-3, 8, 6], sky: 'lab', hemi: ['#9ab0c8', '#1a1612', 0.4], under: 0, exposure: 1.0, fog: '#1a1612', fogNear: 10, fogFar: 30, lab: 'lab-dim' },
    'cabin': { origin: [2000, 0, 0], sun: '#fff1dc', sunI: 0.0, dir: [2, 8, 6], sky: 'cabin', hemi: ['#ffe6c4', '#2c3a52', 0.55], under: 0, exposure: 0.76, fog: '#2a241e', fogNear: 14, fogFar: 40 },
    'air': { origin: [2200, 0, 0], sun: '#fff1d8', sunI: 0.0, dir: [-6, 10, 6], sky: 'air', hemi: ['#cfe4ff', '#8a7a5a', 0.9], under: 0, exposure: 0.72, fog: '#d8e6f2', fogNear: 60, fogFar: 260 },
    'hangar': { origin: [2400, 0, 0], sun: '#ffe6c0', sunI: 1.2, dir: [-4, 10, 8], sky: 'hangar', hemi: ['#ffe2b8', '#4a4a58', 1.0], under: 0, exposure: 1.15, fog: '#2a2620', fogNear: 22, fogFar: 60 },
    'void': { origin: [1440, 1.5, 0], sun: '#bfe8ff', sunI: 0.6, dir: [2, 6, 8], sky: 'void', hemi: ['#4a7aa8', '#02060c', 0.6], under: 0, exposure: 1.0, fog: '#02060c', fogNear: 12, fogFar: 40, lab: 'void' },
    'cab-day': { origin: [400, 0, -4], sun: '#fff1dc', sunI: 3.0, dir: [6, 10, -4], sky: 'day', hemi: ['#cfe0ff', '#5a6a40', 1.0], under: 0, exposure: 0.95, fog: '#cfe0f0' },
  };
  const cast = makeCast(film.cast, CLASSIC ? 'classic' : 'rc');
  for (const c of Object.values(cast)) scene.add(c.group);

  const post = makePost(renderer, scene, camera, W, H);
  overlayCanvas.width = W;
  overlayCanvas.height = H;
  const overlay = new Overlay(overlayCanvas, fps);
  const totalFrames = Math.round(film.duration * fps);

  const sunDir = new THREE.Vector3().subVectors(sun.position, sun.target.position).normalize();
  const camRight = new THREE.Vector3();

  function shotAt(t) {
    let s = film.shots[0];
    for (const sh of film.shots) if (t >= sh.t0) s = sh;
    return s;
  }

  function placeCamera(shot, t) {
    const c = shot.camera;
    const u = clamp((t - shot.t0) / (shot.t1 - shot.t0), 0, 1);
    let e;
    if (c.move === 'snapZoom') e = 0.82 * easeOutExpo(Math.min(u / 0.12, 1)) + 0.18 * easeInOutSine(u);
    else e = easeInOutSine(u);
    let pos;
    if (c.move === 'glide') {
      // Chained camera travel through timed keys {t, pos, look, lens, roll} (absolute times).
      // Time -> key index via a monotone cubic (Fritsch-Carlson): moves chain without stopping,
      // the shot starts in motion and settles (slows, does not stop) at its end.
      if (!c._g) {
        const K = c.keys, n = K.length, T = K.map((k) => k.t);
        const d = []; for (let k = 0; k < n - 1; k++) d.push(1 / (T[k + 1] - T[k]));
        const m = [d[0]];
        for (let k = 1; k < n - 1; k++) m.push(d[k - 1] * d[k] > 0 ? (2 * d[k - 1] * d[k]) / (d[k - 1] + d[k]) : 0);
        m.push(d[n - 2] * (c.settle ?? 0.35));
        m[0] = d[0] * (c.launch ?? 1.0);
        c._g = { T, m, pos: new THREE.CatmullRomCurve3(K.map((k) => v3(k.pos)), false, 'centripetal'), look: new THREE.CatmullRomCurve3(K.map((k) => v3(k.look)), false, 'centripetal') };
      }
      const { T, m } = c._g, K = c.keys, n = K.length;
      const tt = clamp(t, T[0], T[n - 1]);
      let k = 0; while (k < n - 2 && tt > T[k + 1]) k++;
      const h = T[k + 1] - T[k], s = (tt - T[k]) / h;
      const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
      const idx = clamp(h00 * k + h10 * h * m[k] + h01 * (k + 1) + h11 * h * m[k + 1], 0, n - 1);
      const w = idx / (n - 1), k0 = Math.min(Math.floor(idx), n - 2), f = idx - k0;
      camera.position.copy(c._g.pos.getPoint(w));
      camera.fov = lensToFov(lerp(K[k0].lens ?? 30, K[k0 + 1].lens ?? 30, f)); camera.updateProjectionMatrix();
      camera.lookAt(c._g.look.getPoint(w));
      camera.rotateZ(lerp(K[k0].roll ?? 0, K[k0 + 1].roll ?? 0, f) * Math.PI / 180);
      const shg = (c.shake ?? film.camShake ?? 0) * (Math.PI / 180);
      if (shg) { camera.rotateX(noise1(t * 1.3, 3) * shg); camera.rotateY(noise1(t * 1.1, 7) * shg); }
      return;
    }
    if (c.move === 'path') {
      // Catmull-Rom fly-through; optional absolute window [c.t0, c.t1] for the motion itself
      if (!c._curve) { c._curve = new THREE.CatmullRomCurve3(c.path.map(v3), false, 'centripetal'); c._look = new THREE.CatmullRomCurve3((c.looks || [c.lookAt, c.lookAt]).map(v3), false, 'centripetal'); }
      const a = c.t0 ?? shot.t0, b = c.t1 ?? shot.t1;
      const w = clamp((t - a) / (b - a), 0, 1);
      const ee = c.ease === 'in' ? w ** 2.2 : c.ease === 'out' ? 1 - (1 - w) ** 2.2 : c.ease === 'linear' ? w : w * w * w * (w * (w * 6 - 15) + 10);
      pos = c._curve.getPoint(ee);
      camera.position.copy(pos);
      camera.fov = lensToFov(c.lens || 40); camera.updateProjectionMatrix();
      camera.lookAt(c._look.getPoint(ee));
      const shp = (c.shake ?? film.camShake ?? (CLASSIC ? 0.1 : 0)) * (Math.PI / 180);
      camera.rotateX(noise1(t * 1.3, 3) * shp); camera.rotateY(noise1(t * 1.1, 7) * shp);
      if (c.roll) camera.rotateZ(lerp(c.roll[0], c.roll[1], ee) * Math.PI / 180);
      return;
    }
    const from = v3(c.from), to = v3(c.to);
    const look = c.lookAtTo ? v3(c.lookAt).lerp(v3(c.lookAtTo), e) : v3(c.lookAt);
    if (c.move === 'arc') {
      // orbit around the look target, interpolating angle and radius
      const a0 = Math.atan2(from.x - look.x, from.z - look.z), a1 = Math.atan2(to.x - look.x, to.z - look.z);
      const r0 = Math.hypot(from.x - look.x, from.z - look.z), r1 = Math.hypot(to.x - look.x, to.z - look.z);
      const a = lerp(a0, a1, e), r = lerp(r0, r1, e);
      pos = new THREE.Vector3(look.x + Math.sin(a) * r, lerp(from.y, to.y, e), look.z + Math.cos(a) * r);
    } else pos = from.lerp(to, e);
    camera.position.copy(pos);
    camera.fov = lensToFov(c.lens || 40);
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    // handheld drift (deterministic noise), in degrees
    const sh = (c.shake ?? film.camShake ?? (CLASSIC ? 0.15 : 0)) * (Math.PI / 180);
    camera.rotateX(noise1(t * 1.3, 3) * sh);
    camera.rotateY(noise1(t * 1.1, 7) * sh);
    camera.rotateZ(noise1(t * 0.9, 11) * sh * 0.6);
  }

  function actorState(actor, local, t, id) {
    // accumulate keys up to the local time
    const st = { pose: 'stand', eyes: 'dot', brows: 'flat', mouth: 'line', extras: [] };
    let popAt = null, talk = null;
    for (const k of actor.keys) {
      if (k.at > local) break;
      for (const f of ['pose', 'eyes', 'brows', 'mouth', 'extras', 'slip', 'lean', 'stance', 'sit']) if (k[f] !== undefined) st[f] = k[f];
      if (k.pop) popAt = k.at;
      if (k.talk) talk = k.talk;
    }
    // lip-flap on quoted lines (about 9 changes per second)
    if (talk && local >= talk[0] && local < talk[1]) {
      const n = Math.floor((local - talk[0]) * 9);
      st.mouth = ['open-shout', 'line', 'o', 'smirk'][n % 4];
    }
    // idle life: breathing + seeded blinks
    const seed = id.charCodeAt(0) * 13 + id.length;
    let squash = 1 + Math.sin(t * 2 * Math.PI * 0.4 + seed) * 0.015;
    const r = mulberry32(seed);
    let blink = false;
    for (let bt = 0.8 + r() * 1.5; bt < film.duration; bt += 2.5 + r() * 1.5) if (t >= bt && t < bt + 2 / fps) blink = true;
    if (st.eyes === 'sleep' || st.eyes === 'happy') blink = false;
    // pop: squash 0.82 for 2 frames then overshoot 1.08, settle by frame 6
    if (popAt !== null) {
      const f = (local - popAt) * fps;
      if (f < 2) squash *= 0.82;
      else if (f < 8) squash *= 1 + 0.08 * Math.sin(((f - 2) / 6) * Math.PI) ;
    }
    // idle sway (Rick's Clips P081): a slow body sway and head bob, never fully still
    const idleSway = film.idleSway ?? (CLASSIC ? 0 : 1.3);
    if (idleSway) {
      const ph = t * 2 * Math.PI;
      st.tilt = +((st.lean || 0) + Math.sin(ph * 0.33 + seed) * idleSway).toFixed(2);
      st.headTilt = +(Math.sin(ph * 0.27 + seed * 1.7) * idleSway * 1.6).toFixed(2);
    } else if (st.lean) st.tilt = st.lean;
    st.squash = +squash.toFixed(4);
    st.blink = blink;
    if (st.extras.includes('sweat')) st.sweatY = Math.round(((local * fps) % 20) * 2);
    return st;
  }

  function renderScene(shot, t, i) {
    const local = t - shot.t0;
    placeCamera(shot, t);
    camera.updateMatrixWorld();
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    // Lighting preset for this shot
    const L = LIGHTS[shot.light || 'morning-platform'];
    const o = new THREE.Vector3(...L.origin);
    sun.target.position.copy(o).add(new THREE.Vector3(0, 0, -1));
    sun.position.copy(sun.target.position).add(new THREE.Vector3(...L.dir));
    sun.color.set(L.sun); sun.intensity = L.sunI;
    sunDir.subVectors(sun.position, sun.target.position).normalize();
    // shot.lightKeys: [{at (shot-local s), k (multiplier)}] light changes within a shot; shot.flicker: 0..1
    let lk = 1;
    if (!shot.lightKeys && !CLASSIC && film.lightDrift !== false) { const si = film.shots.indexOf(shot), k = easeInOutSine(clamp(local / Math.max(0.5, shot.t1 - shot.t0), 0, 1)); lk = si % 2 ? 1.08 - 0.16 * k : 0.92 + 0.16 * k; }
    if (shot.lightKeys?.length) {
      const ks = shot.lightKeys; lk = ks[0].k;
      for (let j = 0; j < ks.length; j++) { if (local >= ks[j].at) { lk = ks[j].k; const nx = ks[j + 1]; if (nx && local < nx.at) lk = lerp(ks[j].k, nx.k, easeInOutSine((local - ks[j].at) / (nx.at - ks[j].at))); } }
    }
    if (shot.flicker) { const fr = Math.floor(t * 12); lk *= 1 - shot.flicker * 0.35 * (mulberry32(fr * 31 + 5)() > 0.7 ? 1 : 0); }
    hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2] * lk;
    underFill.intensity = L.under * lk; sun.intensity *= lk;
    renderer.toneMappingExposure = L.exposure * (CLASSIC ? 1 : (film.exposureScale ?? 0.94));
    scene.background = set.skies ? set.skies[L.sky] : scene.background;
    scene.fog.color.set(L.fog); scene.fog.near = L.fogNear ?? 22; scene.fog.far = L.fogFar ?? 60;
    if (extra.rural) { extra.rural.lamp.intensity = L.lamp ?? 0; extra.rural.update(t); }
    if (extra.sub) extra.sub.update(t, film, L, shot);
    if (extra.lab) extra.lab.update(t, film, L, shot);
    if (extra.plane) extra.plane.update(t, film, L, shot);
    const lightSide = clamp(sunDir.dot(camRight) * 1.6, -1, 1);

    // Train(s): each entry {from, depart}; the latest one whose 'from' has passed drives the train.
    const tr = film.train;
    let dep = 0;
    for (const e of film.trains || [{ from: 0, depart: 0 }]) if (t >= e.from) dep = e.depart;
    const tt = Math.max(0, t - dep);
    set.train.position.x = tr.x0 + tr.v * tt + 0.5 * tr.a * tt * tt;

    // Rural train: latest entry whose 'from' has passed: {from, mode: park|arrive|depart|pass|gone, at, xs}
    if (extra.rural && film.ruralTrain) {
      let e = film.ruralTrain[0];
      for (const k of film.ruralTrain) if (t >= k.from) e = k;
      const xs = e.xs ?? 0, a = e.a ?? 1.4;
      let x = xs;
      if (e.mode === 'arrive') x = xs - 0.5 * a * Math.max(0, e.at - t) ** 2;
      else if (e.mode === 'depart') x = xs + 0.5 * a * Math.max(0, t - e.at) ** 2;
      else if (e.mode === 'pass') x = xs + (e.v ?? 14) * (t - e.at);
      else if (e.mode === 'gone') x = 400;
      extra.rural.train.position.x = x;
    }

    // Screens: time-keyed specs (absolute time). Legacy films fall back to the demo behaviour.
    let alarmOn = false;
    if (film.screens) {
      const pick = (arr) => { let k = null; for (const e of arr || []) if (t >= e.at) k = e; return k; };
      const ck = pick(film.screens.clock);
      if (ck) {
        const sp = { ...ck.spec };
        if (ck.blink) sp.tailRed = Math.floor((t - ck.at) / 0.22) % 2 === 0;
        if (ck.crackAt != null) sp.crack = +clamp((t - ck.crackAt) / 0.2, 0, 1).toFixed(2);
        if (ck.live) { const sec = Math.floor(ck.live.base + (t - ck.at)); const hh = Math.floor(sec / 3600), mm = Math.floor(sec / 60) % 60, ss = sec % 60; sp.big = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; }
        delete sp.crackAt; set.drawClock(sp);
      }
      const bk = pick(film.screens.board);
      if (bk) {
        const sp = { ...bk.spec };
        sp.flash = bk.flashFor ? t < bk.at + bk.flashFor && Math.floor((t - bk.at) / 0.16) % 2 === 0 : false;
        alarmOn = !!bk.alarm;
        set.drawBoard(sp);
      }
      const nk = pick(film.screens.notice);
      if (nk && extra.rural) extra.rural.drawNotice(nk.spec);
      const pk = pick(film.screens.phone);
      if (pk) { const sp = { ...pk.spec }; if (pk.pinsFrom != null) sp.pins = +clamp((t - pk.pinsFrom) / (pk.pinsDur || 1.5), 0, 1).toFixed(2); set.drawPhone(sp); }
    }
    const apology = alarmOn;
    alarm.intensity = alarmOn ? 5 : 0;

    // Grade per shot
    const g = GRADES[shot.grade] || GRADES['morning-platform'];
    const u = post.grade.uniforms;
    u.uLift.value.set(...g.lift.map((v) => v + (CLASSIC ? 0 : (film.post?.shadowLift ?? 0.012)))); u.uGain.value.set(...g.gain.map((v) => v * (CLASSIC ? 1 : (film.post?.highlights ?? 1.06)))); u.uSat.value = g.sat * (CLASSIC ? 1 : (film.post?.saturation ?? 0.9));
    u.uShadowTint.value.set(...g.shadowTint); u.uHighTint.value.set(...g.highTint);
    u.uVignette.value = film.post?.vignette ?? (CLASSIC ? g.vignette : 0); u.uGrain.value = film.post?.grain ?? (CLASSIC ? 0.025 : 0); u.uSharpen.value = film.post?.sharpen ?? 0; u.uContrast.value = film.post?.contrast ?? (CLASSIC ? 1 : 1.25); u.uTexel.value.set(1 / W, 1 / H); u.uSeed.value = (i * 7.31) % 100;
    post.bloom.strength = shot.bloom ?? g.bloom;
    { const iu = post.ink.uniforms, ik = film.post?.ink ?? (CLASSIC ? 0 : 1); iu.uInk.value = shot.ink ?? ik; iu.uWidth.value = film.post?.inkWidth ?? 2.6; iu.uCrease.value = film.post?.inkCrease ?? (CLASSIC ? 0.006 : 0.0038); }

    // Atmosphere
    set.rayMat.uniforms.uTime.value = t;
    set.updateDust(t);

    // Characters
    const visible = new Set();
    const reactor = shot.reactor ?? (shot.actors?.[0]?.id);
    const autoReact = !CLASSIC && film.autoReact !== false && shot.autoReact !== false;
    for (const a of shot.actors || []) {
      const ch = cast[a.id];
      visible.add(a.id);
      ch.group.position.set(...a.pos);
      ch.face(camera, a.tint);
      const st = actorState(a, local, t, a.id);
      if (autoReact && a.id === reactor) {
        let e = null;
        for (const w of film.words || []) if (w.emph && w.t0 >= shot.t0 && w.t0 <= t) e = w.t0;
        const f = e === null ? 99 : (t - e) * fps;
        const own = a.keys.some((k) => k.pop && Math.abs(k.at + shot.t0 - (e ?? -9)) < 0.3);
        if (f < 8 && !own) {
          if (f < 2) st.squash *= 0.86; else st.squash *= 1 + 0.06 * Math.sin(((f - 2) / 6) * Math.PI);
          ch.group.position.y += 0.07 * Math.sin(clamp(f / 8, 0, 1) * Math.PI);
        }
      }
      st.lightSide = +lightSide.toFixed(2);
      if (a.rim && apology) st.rim = a.rim;
      ch.draw(st);
    }
    for (const [id, ch] of Object.entries(cast)) ch.group.visible = visible.has(id);

    post.composer.render();
  }

  // Offscreen 2D canvases for dissolves and motion-blur accumulation
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const bufPrev = mk(), bufAcc = mk();
  const ctxPrev = bufPrev.getContext('2d'), ctxAcc = bufAcc.getContext('2d');

  // Held stills: Rick's Clips freeze the whole picture for 8-10 frames late in about half the shots (P078),
  // and the film ends on a still picture (P027). shot.hold = [from, to] (shot-local s) overrides; hold: false disables.
  function sceneTime(shot, t) {
    if (CLASSIC || film.holds === false || shot.hold === false) return t;
    const si = film.shots.indexOf(shot), dur = shot.t1 - shot.t0, last = si === film.shots.length - 1;
    let h = shot.hold;
    if (!h && last) h = [dur - 0.45, dur + 1];
    else if (!h && dur >= 2.2 && (si % 2 === 1 || dur >= 5)) h = [dur - 0.7, dur - 0.4];
    if (!h) return t;
    const local = t - shot.t0;
    return local >= h[0] && local < h[1] ? shot.t0 + h[0] : t;
  }

  function renderFrame(i) {
    const t = i / fps;
    const shot = shotAt(t);
    const local = t - shot.t0;
    const under = [];
    // Dissolve: render the previous shot (time keeps running) and fade it out over the new one
    const D = shot.dissolve ?? 0.3;
    const si = film.shots.indexOf(shot);
    if (shot.transitionIn === 'dissolve' && si > 0 && local < D) {
      renderScene(film.shots[si - 1], t, i);
      ctxPrev.clearRect(0, 0, W, H); ctxPrev.drawImage(glCanvas, 0, 0, W, H);
    }
    // Motion blur: average several sub-frames across the shutter inside blur windows
    const bw = (shot.blur || []).find((b) => t >= b[0] && t <= b[1]);
    if (bw) {
      const S = bw[2] || 8, shutter = (bw[3] ?? 1) / fps;
      for (let j = 0; j < S; j++) {
        const tj = clamp(t + (j / (S - 1) - 0.5) * shutter, shot.t0, shot.t1 - 1e-4);
        renderScene(shot, tj, i);
        ctxAcc.globalAlpha = 1 / (j + 1); ctxAcc.drawImage(glCanvas, 0, 0, W, H);
      }
      ctxAcc.globalAlpha = 1;
      under.push({ img: bufAcc, alpha: 1 });
    } else renderScene(shot, sceneTime(shot, t), i);
    if (shot.transitionIn === 'dissolve' && si > 0 && local < D) {
      const k = clamp(local / D, 0, 1);
      under.push({ img: bufPrev, alpha: 1 - ((film.dissolveLinear ?? !CLASSIC) ? k : easeInOutSine(k)) });
    }

    // Overlay FX
    const fx = { flash: 0, iris: null, under, marks: [] };
    // film.fx: [{at, type, dur?, actor?|pos?, to?, text?, color?, size?}] -> screen-space effect marks
    const toScreen = (v) => { const p = v.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, ok: p.z < 1 }; };
    for (const e of film.fx || []) {
      const dur = e.dur ?? 0.5;
      if (t < e.at || t > e.at + dur) continue;
      let wp;
      if (e.actor && cast[e.actor]?.group.visible !== false && (shot.actors || []).some((a) => a.id === e.actor)) { wp = cast[e.actor].group.position.clone(); wp.y += e.dy ?? 1.6; }
      else if (e.pos) wp = new THREE.Vector3(...e.pos); else wp = null;
      const sp = wp ? toScreen(wp) : { x: W / 2, y: H * 0.42, ok: true };
      if (!sp.ok) continue;
      const m = { ...e, x: sp.x, y: sp.y, k: (t - e.at) / dur };
      if (e.to) { const q = toScreen(new THREE.Vector3(...e.to)); m.x2 = q.x; m.y2 = q.y; }
      fx.marks.push(m);
    }
    if (shot.transitionIn === 'flash') {
      const f = local * fps;
      if (f < 2) fx.flash = 0.9; else if (f < 4) fx.flash = 0.35;
    }
    const iris = shot.iris;
    if (iris && t >= iris.t0) {
      let target;
      if (iris.point) target = new THREE.Vector3(...iris.point);
      else { target = cast[iris.target].group.position.clone(); target.y += iris.targetY || 1; }
      const p = target.project(camera);
      const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
      const k = clamp((t - iris.t0) / (iris.t1 - iris.t0), 0, 1);
      const r0 = Math.hypot(W, H);
      fx.iris = { x, y, r: lerp(r0, 0, easeInOutSine(k) ** 1.2) };
      if (k >= 1) fx.iris.r = 0;
    }
    overlay.draw(t, captions ? film : { ...film, words: [] }, fx);
    return { t, shot: shot.id };
  }

  return { film, renderFrame, totalFrames, fps, W, H };
}
