// Tiny rural station in deep snow, placed at x = 600 in the shared scene.
// Platform top is y = 0 (actors stand at y 0). Track at z = -2.6. A single diesel car runs on +x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintedMat, inkOutline, signTexture } from '../painted.js';
import { mulberry32 } from '../util.js';

function rbox(w, h, d, mat, bevel = 0.04) {
  const r = Math.min(w, h, d) * 0.5 - 0.001;
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, r)), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
function sign(w, h, o, emissive = 0) {
  const tex = signTexture(o);
  return plane(w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: emissive ? 0xffffff : 0, emissiveMap: emissive ? tex : null, emissiveIntensity: emissive }));
}

export function buildRural(scene, X = 600) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const rnd = mulberry32(81);
  const api = { root: g, origin: new THREE.Vector3(X, 0, 0) };

  const snow = paintedMat({ base: '#eef3f8', dabs: 900, rep: [20, 20], seed: 82, grime: 0 }, { roughness: 0.95 });
  const snowSoft = paintedMat({ base: '#e6edf5', dabs: 300, seed: 83, grime: 0 }, { roughness: 0.95 });
  const wood = paintedMat({ base: '#8a5a32', pattern: 'planks', cells: [6], rep: [4, 1], seed: 84, grime: 0.3 });
  const woodDark = paintedMat({ base: '#5a3a22', pattern: 'planks', cells: [3], seed: 85, grime: 0.3 });
  const steel = paintedMat({ base: '#4a5560', dabs: 80, seed: 86 }, { metalness: 0.4, roughness: 0.4 });

  // Ground: snowfield 0.7 m below platform top
  const ground = plane(260, 260, snow); ground.rotation.x = -Math.PI / 2; at(ground, 0, -0.7, -60); g.add(ground);
  // Track bed and rails, partly snowed over
  const bed = plane(260, 2.6, paintedMat({ base: '#9aa3ad', pattern: 'concrete', rep: [60, 1], seed: 87 }, { roughness: 1 }));
  bed.rotation.x = -Math.PI / 2; at(bed, 0, -0.68, -2.6); g.add(bed);
  for (const z of [-1.9, -3.3]) { const r = rbox(260, 0.12, 0.1, steel, 0.02); at(r, 0, -0.58, z); g.add(r); }
  for (let x = -60; x <= 60; x += 1.1) { const s = rbox(0.26, 0.07, 2.2, woodDark, 0.02); at(s, x, -0.64, -2.6); g.add(s); }

  // Short wooden platform (8 m), snow on top edges
  const plat = rbox(8, 0.7, 2.6, wood, 0.05); at(plat, 0, -0.35, 0.1); g.add(plat); inkOutline(plat, 1.01, 0.7);
  const platSnow = rbox(8.05, 0.08, 2.65, snowSoft, 0.04); at(platSnow, 0, 0.0, 0.1); platSnow.position.y = -0.02; g.add(platSnow);
  const edge = rbox(8, 0.06, 0.18, paintedMat({ base: '#f5c518', dabs: 60, seed: 88 }), 0.02); at(edge, 0, 0.02, -1.05); g.add(edge);
  // Steps down at the side
  for (let i = 0; i < 3; i++) { const st = rbox(1.0, 0.2, 0.5, wood, 0.03); at(st, 4.5 + i * 0.5, -0.12 - i * 0.22, 0.6); g.add(st); }

  // Tiny shelter hut
  const hut = new THREE.Group(); at(hut, -2.6, 0, 0.6); g.add(hut);
  const hutBody = rbox(2.2, 2.2, 1.6, paintedMat({ base: '#b5763d', pattern: 'planks', cells: [8], seed: 89, grime: 0.4 }), 0.05); at(hutBody, 0, 1.1, 0); hut.add(hutBody); inkOutline(hutBody, 1.01, 0.8);
  const roof = rbox(2.6, 0.22, 2.0, paintedMat({ base: '#6a2f2a', dabs: 120, seed: 90 }), 0.05); at(roof, 0, 2.3, 0); hut.add(roof);
  const roofSnow = rbox(2.65, 0.28, 2.05, snowSoft, 0.12); at(roofSnow, 0, 2.5, 0); hut.add(roofSnow);
  const door = plane(0.7, 1.5, paintedMat({ base: '#3e2a1a', dabs: 60, seed: 91 })); at(door, 0.45, 0.76, 0.81); hut.add(door);
  const win = plane(0.6, 0.5, new THREE.MeshStandardMaterial({ color: '#ffd89a', emissive: '#ffb860', emissiveIntensity: 1.2 })); at(win, -0.5, 1.35, 0.81); hut.add(win);
  const winF = rbox(0.7, 0.6, 0.04, woodDark, 0.02); at(winF, -0.5, 1.35, 0.795); hut.add(winF);

  // Station name sign on two posts
  const nameSign = sign(2.4, 0.62, { w: 1200, h: 310, bg: '#ffffff', fg: '#1f3566', lines: [{ text: 'KAMI-SHIRATAKI', size: 120, y: 120 }, { text: '◀ SHIRATAKI        OKUSHIRATAKI ▶', size: 46, y: 240, weight: 600 }], border: '#2f5fd0', seed: 92 });
  at(nameSign, 1.6, 1.95, 0.55); g.add(nameSign);
  for (const x of [0.55, 2.65]) { const p = rbox(0.09, 2.0, 0.09, steel, 0.02); at(p, x, 1.0, 0.5); g.add(p); }
  const nameSnow = rbox(2.45, 0.08, 0.12, snowSoft, 0.03); at(nameSnow, 1.6, 2.3, 0.55); g.add(nameSnow);

  // Notice board (drawable): stands near the hut, facing the camera side (+z)
  const nc = document.createElement('canvas'); nc.width = 1024; nc.height = 720;
  const nTex = new THREE.CanvasTexture(nc); nTex.colorSpace = THREE.SRGBColorSpace; nTex.anisotropy = 8;
  const notice = plane(1.6, 1.125, new THREE.MeshStandardMaterial({ map: nTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: nTex, emissiveIntensity: 0.35 }));
  at(notice, -0.35, 1.45, 1.36); g.add(notice);
  const nFrame = rbox(1.72, 1.24, 0.06, woodDark, 0.03); at(nFrame, -0.35, 1.45, 1.32); g.add(nFrame);
  for (const x of [-1.05, 0.35]) { const p = rbox(0.08, 1.0, 0.08, woodDark, 0.02); at(p, x, 0.45, 1.32); g.add(p); }
  const nSnow = rbox(1.75, 0.08, 0.14, snowSoft, 0.03); at(nSnow, -0.35, 2.1, 1.33); g.add(nSnow);
  let nKey = '';
  // spec: { bg, title, lines:[{text,size,y,color,weight}], stamp:{text,color} }
  api.drawNotice = (spec) => {
    const k = JSON.stringify(spec); if (k === nKey) return; nKey = k;
    const ctx = nc.getContext('2d'), w = 1024, h = 720;
    ctx.fillStyle = spec.bg || '#fbf6e8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#231a17'; ctx.lineWidth = 10; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (spec.title) { ctx.fillStyle = spec.titleBg || '#2f5fd0'; ctx.fillRect(14, 14, w - 28, 130); ctx.fillStyle = '#fff'; ctx.font = '800 84px Poppins'; ctx.fillText(spec.title, w / 2, 82); }
    for (const L of spec.lines || []) { ctx.font = `${L.weight || 800} ${L.size || 80}px Poppins`; ctx.fillStyle = L.color || '#231a17'; ctx.fillText(L.text, L.x ?? w / 2, L.y); }
    if (spec.stamp) {
      ctx.save(); ctx.translate(w * 0.72, h * 0.72); ctx.rotate(-0.25);
      ctx.strokeStyle = ctx.fillStyle = spec.stamp.color || '#d9342b'; ctx.lineWidth = 14; ctx.globalAlpha = 0.9;
      ctx.strokeRect(-210, -70, 420, 140); ctx.font = '800 100px Poppins'; ctx.fillText(spec.stamp.text, 0, 6); ctx.restore();
    }
    nTex.needsUpdate = true;
  };
  api.notice = notice;

  // Lamp post with warm light
  const lp = rbox(0.1, 3.2, 0.1, steel, 0.02); at(lp, 3.6, 1.6, 0.9); g.add(lp);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf80', emissiveIntensity: 3 }));
  at(lampHead, 3.6, 3.2, 0.9); g.add(lampHead);
  const lampLight = new THREE.PointLight('#ffcf80', 0, 9, 1.6); lampLight.position.set(3.6, 3.0, 1.2); g.add(lampLight);
  api.lamp = lampLight;

  // Pine trees with snow caps, and soft snowy hills
  const pine = paintedMat({ base: '#2f5a3e', dabs: 200, seed: 93 });
  const addPine = (x, z, s) => {
    const tg = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.15 * s, 0.8 * s, 8), woodDark); trunk.position.y = 0.4 * s; tg.add(trunk);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry((1.2 - i * 0.3) * s, 1.4 * s, 10), pine); c.position.y = (1.2 + i * 0.75) * s; c.castShadow = true; tg.add(c);
      const cap = new THREE.Mesh(new THREE.ConeGeometry((0.75 - i * 0.18) * s, 0.55 * s, 10), snowSoft); cap.position.y = (1.75 + i * 0.75) * s; tg.add(cap);
    }
    at(tg, x, -0.7, z); g.add(tg);
  };
  for (let i = 0; i < 60; i++) {
    const side = rnd() > 0.35 ? -1 : 1;
    const z = side < 0 ? -7 - rnd() * 50 : 6 + rnd() * 30;
    addPine(-50 + rnd() * 100, z, 0.9 + rnd() * 1.6);
  }
  for (const [x, z] of [[-9, 3.5], [8, 4.5], [-6, -6], [10, -7]]) addPine(x, z, 1.4);
  const hillMat = paintedMat({ base: '#e3eaf2', dabs: 600, seed: 94, grime: 0 });
  for (let i = 0; i < 7; i++) { const hm = new THREE.Mesh(new THREE.SphereGeometry(14 + rnd() * 10, 20, 12), hillMat); hm.scale.y = 0.3; at(hm, -60 + i * 20 + rnd() * 6, -2, -75 - rnd() * 15); g.add(hm); }
  // Snow mounds on the platform corners
  for (const [x, z] of [[-3.9, 1.2], [3.9, 1.1], [-3.8, -0.8]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), snowSoft); m.scale.y = 0.4; at(m, x, 0.0, z); g.add(m); }

  // ---- Single-car diesel train (moves along x) ----
  const train = new THREE.Group();
  const liv = document.createElement('canvas'); liv.width = 2048; liv.height = 340;
  {
    const ctx = liv.getContext('2d');
    ctx.fillStyle = '#f1ede4'; ctx.fillRect(0, 0, 2048, 340);
    ctx.fillStyle = '#5b9bd5'; ctx.fillRect(0, 232, 2048, 26); ctx.fillStyle = '#7d4fc9'; ctx.fillRect(0, 262, 2048, 12);
    for (let x = 120; x < 2000; x += 210) { ctx.fillStyle = '#25406b'; ctx.beginPath(); ctx.roundRect(x, 60, 150, 110, 14); ctx.fill(); ctx.strokeStyle = '#231a17'; ctx.lineWidth = 6; ctx.stroke(); }
    for (const x of [40, 1900]) { ctx.fillStyle = '#d9d4c9'; ctx.fillRect(x, 50, 90, 250); ctx.strokeStyle = '#231a17'; ctx.lineWidth = 6; ctx.strokeRect(x, 50, 90, 250); }
    ctx.strokeStyle = 'rgba(35,26,23,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 2042, 334);
  }
  const lt = new THREE.CanvasTexture(liv); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
  const side = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.45 });
  const plain = paintedMat({ base: '#ece8df', dabs: 200, seed: 95, grime: 0.4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(20, 3.0, 2.8), [plain, plain, plain, plain, side, side]);
  body.castShadow = true; at(body, 0, 1.15, -2.6); inkOutline(body, 1.006, 0.9); train.add(body);
  const roofT = rbox(19.6, 0.3, 2.4, snowSoft, 0.1); at(roofT, 0, 2.75, -2.6); train.add(roofT);
  const nose = rbox(0.5, 2.8, 2.8, plain, 0.2); at(nose, 10.1, 1.15, -2.6); train.add(nose);
  const shield = plane(2.2, 1.0, new THREE.MeshStandardMaterial({ color: '#25406b', roughness: 0.3 })); shield.rotation.y = Math.PI / 2; at(shield, 10.36, 1.9, -2.6); shield.rotation.y = Math.PI / 2; train.add(shield);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#fff1b0', emissiveIntensity: 5 })); at(hl, 10.38, 0.5, -2.0); train.add(hl);
  const hl2 = hl.clone(); hl2.position.z = -3.2; train.add(hl2);
  g.add(train);
  api.train = train;

  // ---- Snowfall: deterministic flakes in a box around the platform ----
  const N = 2500, pos = new Float32Array(N * 3), base = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { base[i * 4] = -14 + rnd() * 28; base[i * 4 + 1] = rnd() * 9; base[i * 4 + 2] = -12 + rnd() * 24; base[i * 4 + 3] = 0.5 + rnd() * 0.7; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flake = document.createElement('canvas'); flake.width = flake.height = 32;
  { const c = flake.getContext('2d'); const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
  const fTex = new THREE.CanvasTexture(flake);
  const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.09, map: fTex, transparent: true, depthWrite: false, color: '#ffffff' }));
  flakes.frustumCulled = false; g.add(flakes);
  api.update = (t) => {
    for (let i = 0; i < N; i++) {
      const sp = base[i * 4 + 3];
      let y = base[i * 4 + 1] - t * sp; y = ((y % 9) + 9) % 9 - 0.7;
      pos[i * 3] = base[i * 4] + Math.sin(t * 0.7 + i) * 0.25;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = base[i * 4 + 2] + Math.cos(t * 0.5 + i * 1.3) * 0.2;
    }
    sg.attributes.position.needsUpdate = true;
  };

  const mkSky = (stops) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const ctx = c.getContext('2d'); const gr = ctx.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); ctx.fillStyle = gr; ctx.fillRect(0, 0, 16, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  api.skies = {
    'snow-day': mkSky([[0, '#9fb4cc'], [0.6, '#d3dde8'], [1, '#eef2f6']]),
    'snow-morning': mkSky([[0, '#4d6a9e'], [0.55, '#a9bfdc'], [1, '#f7d9c0']]),
    'snow-evening': mkSky([[0, '#2c2f6b'], [0.45, '#7a5a9e'], [0.8, '#e08a6a'], [1, '#ffc28a']]),
  };
  return api;
}
