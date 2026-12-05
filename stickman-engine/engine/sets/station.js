// "Kawamori" commuter platform: painted-diorama set with 40+ dressing props.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintedMat, paintedTexture, inkOutline, signTexture } from '../painted.js';
import { mulberry32 } from '../util.js';

function rbox(w, h, d, mat, bevel = 0.04) {
  const r = Math.min(w, h, d) * 0.5 - 0.001;
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, r)), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function at(m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; return m; }

function plane(w, h, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.receiveShadow = true;
  return m;
}

function sign(w, h, texOpts, emissive = 0) {
  const tex = signTexture(texOpts);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: emissive ? 0xffffff : 0x000000, emissiveMap: emissive ? tex : null, emissiveIntensity: emissive });
  const m = plane(w, h, mat);
  return m;
}

// Dynamic LED text screen (redrawn when text changes).
class Screen {
  constructor(w, h, pxW, pxH, intensity = 1.6) {
    this.c = document.createElement('canvas');
    this.c.width = pxW; this.c.height = pxH;
    this.ctx = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: intensity, roughness: 0.35 });
    this.mesh = plane(w, h, this.mat);
    this.key = '';
  }
  draw(key, fn) {
    if (key === this.key) return;
    this.key = key;
    fn(this.ctx, this.c.width, this.c.height);
    this.tex.needsUpdate = true;
  }
}

export function buildStation(scene) {
  const rnd = mulberry32(42);
  const root = new THREE.Group();
  scene.add(root);
  const api = { root };

  // ---------- Materials ----------
  const floorMat = paintedMat({ base: '#c9c2b6', pattern: 'tiles', cells: [6, 6], rep: [8, 3], seed: 11, cracks: 3, grime: 0.3 }, { roughness: 0.55 });
  const tactileMat = paintedMat({ base: '#f2c230', pattern: 'tiles', cells: [10, 2], rep: [24, 1], seed: 12, grime: 0.2 }, { roughness: 0.7 });
  const edgeMat = paintedMat({ base: '#e8e1d2', dabs: 500, rep: [10, 1], seed: 13, grime: 0.6 });
  const gravelMat = paintedMat({ base: '#7a6656', pattern: 'concrete', rep: [10, 2], seed: 14, grime: 0.2 }, { roughness: 1 });
  const wallMat = paintedMat({ base: '#d6e4df', pattern: 'tiles', cells: [8, 10], rep: [6, 2], seed: 15, grime: 0.7, cracks: 2 }, { roughness: 0.7 });
  const wallLowMat = paintedMat({ base: '#2f8f87', pattern: 'tiles', cells: [8, 4], rep: [6, 1], seed: 16, grime: 0.5 }, { roughness: 0.6 });
  const canopyMat = paintedMat({ base: '#e9e4da', pattern: 'panels', cells: [4], rep: [6, 2], seed: 17, grime: 0.3 });
  const steelMat = paintedMat({ base: '#3f5563', dabs: 400, rep: [1, 2], seed: 18, grime: 0.4 }, { roughness: 0.5, metalness: 0.3 });
  const orangeMat = paintedMat({ base: '#f28a2e', dabs: 300, seed: 19, grime: 0.2 }, { roughness: 0.55 });
  const woodMat = paintedMat({ base: '#a8743f', pattern: 'planks', cells: [5], seed: 20, grime: 0.2 });

  // ---------- Platform ----------
  const platform = rbox(30, 1.2, 8.2, floorMat, 0.06);
  at(platform, 0, -0.6, 1.9);
  root.add(platform);
  const lip = rbox(30, 0.16, 0.3, edgeMat, 0.04); at(lip, 0, -0.04, -2.05); root.add(lip);
  const tactile = plane(30, 0.42, tactileMat); tactile.rotation.x = -Math.PI / 2; at(tactile, 0, 0.012, -1.55); root.add(tactile);
  // painted "MIND THE GAP" on the floor
  const gap = plane(2.4, 0.34, new THREE.MeshStandardMaterial({ map: signTexture({ w: 1024, h: 150, bg: '#c9c2b6', fg: '#ffffff', lines: [{ text: 'MIND THE GAP', size: 110, y: 78 }] }), transparent: true, opacity: 0.85, roughness: 0.6 }));
  gap.rotation.x = -Math.PI / 2; at(gap, -0.6, 0.014, -1.05); root.add(gap);

  // Track bed + rails
  const bed = plane(40, 6, gravelMat); bed.rotation.x = -Math.PI / 2; at(bed, 0, -1.25, -4.6); root.add(bed);
  for (const z of [-3.2, -4.6]) {
    const rail = rbox(40, 0.12, 0.1, steelMat, 0.02); at(rail, 0, -1.12, z); root.add(rail);
  }
  for (let i = -18; i <= 18; i++) { const s = rbox(0.28, 0.08, 2.0, woodMat, 0.02); at(s, i * 1.05, -1.2, -3.9); root.add(s); }

  // ---------- Back wall (beyond the tracks) ----------
  const wall = plane(44, 8, wallMat); at(wall, 0, 2.6, -7.2); root.add(wall);
  const wallLow = plane(44, 1.6, wallLowMat); at(wallLow, 0, -0.45, -7.18); root.add(wallLow);
  const ad = (txt, sub, col, x, y, seed) => {
    const s = sign(2.2, 3.0, { w: 512, h: 700, bg: col, lines: [{ text: txt, size: 86, y: 250 }, { text: sub, size: 44, y: 380, weight: 600 }], border: '#231a17', seed });
    at(s, x, y, -7.15); root.add(s);
    const fr = rbox(2.36, 3.16, 0.06, steelMat, 0.02); at(fr, x, y, -7.2); root.add(fr);
  };
  ad('PUNCTUAL', 'since 1965', '#d9342b', -7.5, 3.4, 1);
  ad('RAMEN', 'hot · 300', '#f28a2e', 7.6, 3.4, 2);
  ad('BE ON', 'TIME.', '#2f5fd0', 13, 3.4, 3);
  const stn = sign(5.2, 1.0, { w: 1300, h: 250, bg: '#ffffff', fg: '#1f3566', lines: [{ text: 'KAWAMORI', size: 150, y: 120 }], border: '#2fb5a6', seed: 4 });
  at(stn, 0.4, 5.3, -7.1); root.add(stn);
  const plat = sign(1.6, 1.6, { w: 400, h: 400, bg: '#2fb5a6', lines: [{ text: '2', size: 300, y: 215 }], border: '#ffffff', seed: 5 });
  at(plat, -3.4, 5.3, -7.1); root.add(plat);
  // wall pipes and vents
  for (const y of [6.1, 6.45]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 44, 12), steelMat); p.rotation.z = Math.PI / 2; at(p, 0, y, -7.0); p.castShadow = true; root.add(p); }
  for (const x of [-11, -4.6, 3.8, 10.5]) { const v = rbox(0.9, 0.5, 0.08, steelMat, 0.02); at(v, x, 1.2, -7.12); root.add(v); }

  // ---------- Train ----------
  const train = new THREE.Group();
  const livery = document.createElement('canvas');
  livery.width = 4096; livery.height = 900;
  {
    const ctx = livery.getContext('2d');
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, 4096, 900);
    const r2 = mulberry32(9);
    for (let i = 0; i < 800; i++) { ctx.globalAlpha = 0.05; ctx.fillStyle = r2() > 0.5 ? '#d8d2c6' : '#ffffff'; ctx.beginPath(); ctx.ellipse(r2() * 4096, r2() * 900, 40 + r2() * 120, 10 + r2() * 30, r2() * 3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2fb5a6'; ctx.fillRect(0, 610, 4096, 70);
    ctx.fillStyle = '#f28a2e'; ctx.fillRect(0, 690, 4096, 26);
    for (let x = 60; x < 4096; x += 512) {
      // doors
      ctx.fillStyle = '#d9d4c9'; ctx.fillRect(x, 150, 170, 600);
      ctx.strokeStyle = '#231a17'; ctx.lineWidth = 8; ctx.strokeRect(x, 150, 170, 600);
      ctx.beginPath(); ctx.moveTo(x + 85, 150); ctx.lineTo(x + 85, 750); ctx.stroke();
      ctx.fillStyle = '#1f3566'; ctx.fillRect(x + 18, 200, 50, 190); ctx.fillRect(x + 102, 200, 50, 190);
      // windows
      ctx.fillStyle = '#25406b'; ctx.beginPath(); ctx.roundRect(x + 220, 170, 250, 240, 28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + 240, 390); ctx.lineTo(x + 330, 190); ctx.lineTo(x + 370, 190); ctx.lineTo(x + 280, 390); ctx.fill();
    }
    ctx.fillStyle = '#231a17'; ctx.font = '800 80px Poppins'; ctx.fillText('LINE 7', 330, 560); ctx.fillText('LINE 7', 2378, 560);
    ctx.strokeStyle = 'rgba(35,26,23,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 4090, 894);
  }
  const livTex = new THREE.CanvasTexture(livery); livTex.colorSpace = THREE.SRGBColorSpace; livTex.anisotropy = 8;
  const trainSide = new THREE.MeshStandardMaterial({ map: livTex, roughness: 0.45, metalness: 0.1 });
  const trainPlain = paintedMat({ base: '#ece8df', dabs: 300, seed: 21, grime: 0.5 }, { roughness: 0.5 });
  const roof = paintedMat({ base: '#9aa0a8', dabs: 300, seed: 22, grime: 0.3 }, { roughness: 0.6, metalness: 0.2 });
  for (let car = 0; car < 3; car++) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(17.6, 3.3, 2.8), [trainPlain, trainPlain, roof, trainPlain, trainSide, trainSide]);
    body.castShadow = body.receiveShadow = true;
    at(body, -car * 18, 0.75, -3.85);
    inkOutline(body, 1.006, 0.9);
    train.add(body);
    const top = rbox(17.2, 0.3, 2.4, roof, 0.1); at(top, -car * 18, 2.5, -3.85); train.add(top);
  }
  // rounded cab nose on the lead car
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(1.4, 0.6, 6, 16), trainPlain);
  nose.rotation.x = Math.PI / 2; nose.scale.set(1, 1.0, 1.2); at(nose, 8.8, 0.75, -3.85); nose.castShadow = true; train.add(nose);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#fff1b0', emissiveIntensity: 4 }));
  at(lamp, 10.0, 0.0, -3.0); train.add(lamp);
  root.add(train);
  api.train = train;

  // ---------- Canopy (covers the back half of the platform) ----------
  const canopy = rbox(30, 0.35, 6.4, canopyMat, 0.08); at(canopy, 0, 4.6, 3.4); root.add(canopy);
  const canopyEdge = rbox(30, 0.5, 0.22, orangeMat, 0.06); at(canopyEdge, 0, 4.45, 0.2); root.add(canopyEdge);
  for (const x of [-9, -4.8, 4.8, 9]) {
    const col = rbox(0.42, 4.6, 0.42, steelMat, 0.08); at(col, x, 2.3, 1.2); root.add(col);
    const band = rbox(0.48, 0.5, 0.48, orangeMat, 0.06); at(band, x, 1.0, 1.2); root.add(band);
  }
  // lamps under the canopy
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff2d6', emissiveIntensity: 2.2 });
  for (const x of [-7, -2.4, 2.4, 7]) { const l = rbox(1.6, 0.08, 0.3, lampMat, 0.03); at(l, x, 4.39, 2.2); l.castShadow = false; root.add(l); }

  // ---------- Hero: platform clock (two-line LED) ----------
  const clock = new THREE.Group();
  const housing = rbox(1.9, 0.95, 0.3, paintedMat({ base: '#23272f', dabs: 200, seed: 23 }, { roughness: 0.4, metalness: 0.3 }), 0.08);
  clock.add(housing);
  inkOutline(housing, 1.03, 0.9);
  const clockScreen = new Screen(1.72, 0.8, 1024, 476, 0.75);
  at(clockScreen.mesh, 0, 0, 0.16); clock.add(clockScreen.mesh);
  for (const x of [-0.6, 0.6]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), steelMat); at(rod, x, 0.9, 0); clock.add(rod); }
  at(clock, 1.7, 3.5, 0.55); root.add(clock);
  api.clock = clock;
  // spec: { top:[label,value], bottom:[label,valueMain,valueTail], tailRed, crack (0..1) }
  api.drawClock = (spec) => clockScreen.draw(JSON.stringify(spec), (ctx, w, h) => {
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    const row = (label, main, tail, y, red) => {
      ctx.font = '700 64px Poppins'; ctx.fillStyle = '#7f8796'; ctx.textAlign = 'left'; ctx.fillText(label, 40, y);
      ctx.textAlign = 'right'; ctx.font = '800 120px Poppins'; ctx.shadowBlur = 6;
      const tw = tail ? ctx.measureText(tail).width : 0;
      ctx.shadowColor = ctx.fillStyle = '#ffb347'; ctx.fillText(main, w - 40 - tw, y + 12);
      if (tail) { ctx.shadowColor = ctx.fillStyle = red ? '#ff3b30' : '#ffb347'; ctx.fillText(tail, w - 40, y + 12); }
      ctx.shadowBlur = 0;
    };
    if (spec.top) row(spec.top[0], spec.top[1], spec.top[2], 100, spec.topRed);
    if (spec.bottom) row(spec.bottom[0], spec.bottom[1], spec.bottom[2], 335, spec.tailRed);
    if (spec.big) { ctx.textAlign = 'center'; ctx.font = '800 210px Poppins'; ctx.shadowBlur = 8; ctx.shadowColor = ctx.fillStyle = spec.bigColor || '#ffb347'; ctx.fillText(spec.big, w / 2, h / 2 + 14); ctx.shadowBlur = 0; }
    if (spec.top && spec.bottom) { ctx.strokeStyle = '#2a2f3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, 225); ctx.lineTo(w - 30, 225); ctx.stroke(); }
    if (spec.crack) {
      const r = mulberry32(77); ctx.strokeStyle = 'rgba(235,240,255,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const cx = w * 0.62, cy = h * 0.55, n = Math.round(9 * spec.crack);
      for (let i = 0; i < n; i++) {
        let x = cx, y = cy, ang = (i / 9) * Math.PI * 2 + r();
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) { ang += (r() - 0.5) * 0.8; const L = 40 + r() * 70; x += Math.cos(ang) * L; y += Math.sin(ang) * L; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
  });

  // ---------- Hero: departure board ----------
  const board = new THREE.Group();
  const bHousing = rbox(3.1, 1.5, 0.3, paintedMat({ base: '#1f3566', dabs: 200, seed: 24 }, { roughness: 0.4, metalness: 0.2 }), 0.08);
  board.add(bHousing);
  inkOutline(bHousing, 1.02, 0.9);
  const bScreen = new Screen(2.9, 1.3, 1280, 574, 0.7);
  at(bScreen.mesh, 0, 0, 0.16); board.add(bScreen.mesh);
  for (const x of [-1.1, 1.1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), steelMat); at(rod, x, 1.05, 0); board.add(rod); }
  at(board, -2.6, 3.55, 0.55); root.add(board);
  api.board = board;
  // spec: { bg, lines:[{text,size,y,color,align,x,weight}], flash }
  api.drawBoard = (spec) => bScreen.draw(JSON.stringify(spec), (ctx, w, h) => {
    ctx.fillStyle = spec.flash ? (spec.flashBg || '#ff3b30') : (spec.bg || '#0b1530'); ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    for (const L of spec.lines || []) {
      ctx.textAlign = L.align || 'center';
      ctx.font = `${L.weight || 800} ${L.size || 70}px Poppins`;
      ctx.fillStyle = L.color || '#ffffff';
      ctx.fillText(L.text, L.x ?? (L.align === 'left' ? 50 : L.align === 'right' ? w - 50 : w / 2), L.y);
    }
  });

  // ---------- POV phone (stick arms holding a phone), placed at x = -14 on the platform ----------
  const pov = document.createElement('canvas'); pov.width = 1024; pov.height = 1536;
  const povTex = new THREE.CanvasTexture(pov); povTex.colorSpace = THREE.SRGBColorSpace; povTex.anisotropy = 8;
  const povMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshBasicMaterial({ map: povTex, transparent: true, alphaTest: 0.02, toneMapped: false }));
  povMesh.position.set(-14, 1.2, 2.0); povMesh.renderOrder = 3; root.add(povMesh);
  api.pov = povMesh;
  let povKey = '';
  api.drawPhone = (spec) => {
    const k = JSON.stringify(spec); if (k === povKey) return; povKey = k;
    const ctx = pov.getContext('2d'); ctx.clearRect(0, 0, 1024, 1536);
    // stick arms from the bottom edge
    ctx.strokeStyle = '#231a17'; ctx.lineWidth = 26; ctx.lineCap = 'round';
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(512 + sg * 420, 1540); ctx.quadraticCurveTo(512 + sg * 380, 1250, 512 + sg * 300, 1080); ctx.stroke(); }
    // phone body
    ctx.fillStyle = '#20242c'; ctx.beginPath(); ctx.roundRect(232, 120, 560, 1020, 60); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#231a17'; ctx.stroke();
    // screen
    ctx.fillStyle = '#f7f7fb'; ctx.beginPath(); ctx.roundRect(258, 150, 508, 960, 40); ctx.fill();
    ctx.fillStyle = '#d9342b'; ctx.fillRect(258, 200, 508, 90);
    ctx.fillStyle = '#fff'; ctx.font = '800 50px Poppins'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BREAKING', 512, 247);
    ctx.fillStyle = '#231a17'; ctx.font = '800 54px Poppins';
    (spec.headline || []).forEach((t, i) => ctx.fillText(t, 512, 380 + i * 66));
    // world map card with pins
    ctx.fillStyle = '#cfe6f5'; ctx.beginPath(); ctx.roundRect(290, 640, 444, 260, 24); ctx.fill();
    ctx.fillStyle = '#9fd08a';
    for (const [x, y, rx, ry] of [[380, 730, 70, 45], [470, 800, 40, 60], [580, 720, 80, 40], [660, 820, 40, 30], [620, 790, 30, 25]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.3, 0, 7); ctx.fill(); }
    const pins = Math.round((spec.pins || 0) * 9);
    const pp = [[360, 710], [400, 760], [470, 790], [560, 700], [600, 735], [650, 700], [680, 820], [480, 850], [330, 760]];
    for (let i = 0; i < pins; i++) { ctx.fillStyle = '#d9342b'; ctx.beginPath(); ctx.arc(pp[i][0], pp[i][1], 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.fillStyle = '#7f8796'; ctx.font = '700 40px Poppins'; ctx.fillText(spec.sub || '', 512, 980);
    ctx.fillStyle = '#231a17'; ctx.font = '800 44px Poppins'; ctx.fillText(spec.count || '', 512, 1050);
    // hands
    ctx.fillStyle = '#231a17'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(512 + sg * 292, 1070, 34, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(512 + sg * 292 - 10, 1060, 6, 0, 7); ctx.fill(); }
    povTex.needsUpdate = true;
  };

  // ---------- Dressing ----------
  // bench
  const bench = new THREE.Group();
  const seat = rbox(2.4, 0.12, 0.6, woodMat, 0.04); at(seat, 0, 0.5, 0); bench.add(seat);
  const back = rbox(2.4, 0.5, 0.1, woodMat, 0.04); at(back, 0, 0.85, 0.28); bench.add(back);
  for (const x of [-1, 1]) { const leg = rbox(0.1, 0.5, 0.5, steelMat, 0.02); at(leg, x, 0.25, 0); bench.add(leg); }
  at(bench, -5.6, 0, 3.6, Math.PI); root.add(bench);
  // vending machine
  const vm = rbox(1.1, 2.0, 0.8, paintedMat({ base: '#d9342b', dabs: 300, seed: 25, grime: 0.4 }, { roughness: 0.4 }), 0.06); at(vm, 6.3, 1.0, 3.6); root.add(vm);
  const vmPanel = sign(0.8, 1.1, { w: 300, h: 420, bg: '#fff6e0', fg: '#231a17', lines: [{ text: 'COLD', size: 70, y: 80 }, { text: '¥120', size: 60, y: 340 }], seed: 6 }, 0.6);
  at(vmPanel, 6.3, 1.25, 3.19); vmPanel.rotation.y = Math.PI; root.add(vmPanel);
  // bins, cones, plants, cameras, speakers
  const binMat = paintedMat({ base: '#4caf50', dabs: 200, seed: 26 });
  for (const [x, z] of [[-3.6, 2.6], [3.9, 2.7]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 16), binMat); at(b, x, 0.4, z); b.castShadow = true; root.add(b); }
  const coneMat = paintedMat({ base: '#f28a2e', dabs: 120, seed: 27 });
  for (const x of [-10.5, -9.8]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 16), coneMat); at(c, x, 0.28, -0.6); c.castShadow = true; inkOutline(c, 1.06, 0.8); root.add(c); }
  const potMat = paintedMat({ base: '#6b4a2e', dabs: 100, seed: 28 }), leafMat = paintedMat({ base: '#4caf50', dabs: 200, seed: 29 });
  for (const x of [-8.2, 8.2]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 16), potMat); at(pot, x, 0.25, 4.2); pot.castShadow = true; root.add(pot);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22 + rnd() * 0.1, 10, 8), leafMat); at(l, x + (rnd() - 0.5) * 0.4, 0.75 + rnd() * 0.5, 4.2 + (rnd() - 0.5) * 0.4); l.castShadow = true; root.add(l); }
  }
  const camBox = rbox(0.4, 0.22, 0.22, paintedMat({ base: '#e8e1d2', dabs: 80, seed: 30 }), 0.04); at(camBox, -0.4, 4.15, 0.5, -0.4); root.add(camBox);
  const rec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff3b30', emissiveIntensity: 5 })); at(rec, -0.25, 4.17, 0.62); root.add(rec);
  for (const x of [-6.5, 5.2]) { const sp = rbox(0.4, 0.3, 0.25, steelMat, 0.05); at(sp, x, 4.15, 0.5); root.add(sp); }
  // floor stand-behind-the-line sign
  const warn = sign(1.4, 0.8, { w: 512, h: 300, bg: '#f5c518', fg: '#231a17', lines: [{ text: 'STAND BEHIND', size: 62, y: 110 }, { text: 'THE LINE', size: 62, y: 200 }], border: '#231a17', seed: 7 });
  at(warn, -6.8, 1.5, 1.42); root.add(warn);
  const warnPost = rbox(0.08, 1.2, 0.08, steelMat, 0.02); at(warnPost, -6.8, 0.6, 1.35); root.add(warnPost);
  // timetable poster on a column
  const tt = sign(0.9, 1.3, { w: 300, h: 440, bg: '#ffffff', fg: '#1f3566', lines: [{ text: 'TIMETABLE', size: 40, y: 40 }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ text: `09:${(44 + i * 7) % 60}`.padEnd(5, '0') + '  H', size: 34, y: 100 + i * 45, weight: 600 }))], border: '#2fb5a6', seed: 8 });
  at(tt, 4.8, 2.1, 1.42); root.add(tt);
  // scattered litter: cups and papers
  const paperMat = paintedMat({ base: '#f4f1ea', dabs: 40, seed: 31 });
  for (let i = 0; i < 6; i++) { const p = plane(0.25, 0.18, paperMat); p.rotation.x = -Math.PI / 2; p.rotation.z = rnd() * 3; at(p, (rnd() - 0.5) * 14, 0.015, 1.5 + rnd() * 3); root.add(p); }

  // ---------- Sky (morning / evening) ----------
  const mkSky = (stops) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const ctx = c.getContext('2d'); const g = ctx.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => g.addColorStop(o, col)); ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  api.skies = { morning: mkSky([[0, '#6fa8e8'], [0.6, '#bcd8f2'], [1, '#f6e2c8']]), evening: mkSky([[0, '#3b3f8f'], [0.45, '#b06aa8'], [0.8, '#f29a5c'], [1, '#ffd08a']]), day: mkSky([[0, '#5d9fe6'], [0.7, '#b9dbf5'], [1, '#e8f1f7']]) };
  scene.background = api.skies.morning;

  // ---------- Atmosphere: god-ray slab + dust motes ----------
  const rayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffe9c4') }, uOpacity: { value: 0.16 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uColor; uniform float uOpacity;
      float h(float n){ return fract(sin(n)*43758.5453); }
      float n1(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.0),f*f*(3.0-2.0*f)); }
      void main(){ float streak = 0.55 + 0.45*n1(vUv.x*18.0 + uTime*0.3);
        float fade = smoothstep(0.0,0.25,vUv.y) * smoothstep(1.0,0.55,vUv.y) * smoothstep(0.0,0.15,vUv.x) * smoothstep(1.0,0.85,vUv.x);
        gl_FragColor = vec4(uColor * streak * fade * uOpacity, 1.0); }`,
  });
  api.rays = [];
  for (const x of [-6, 0.5, 7]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9), rayMat);
    r.position.set(x, 3.4, -1.4); r.rotation.set(0.0, -0.55, 0.42);
    root.add(r); api.rays.push(r);
  }
  api.rayMat = rayMat;
  const N = 400, pos = new Float32Array(N * 3), seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 16; pos[i * 3 + 1] = rnd() * 4.5; pos[i * 3 + 2] = -2 + rnd() * 6; seeds[i] = rnd(); }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
  const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.035, map: dustTex, transparent: true, depthWrite: false, color: '#fff3d6', opacity: 0.8, blending: THREE.AdditiveBlending }));
  root.add(dust);
  api.updateDust = (t) => {
    const a = dustGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      a[i * 3] = pos[i * 3] + Math.sin(t * 0.4 + s * 20) * 0.25 + t * 0.05;
      a[i * 3 + 1] = pos[i * 3 + 1] + Math.sin(t * 0.3 + s * 40) * 0.2;
      a[i * 3 + 2] = pos[i * 3 + 2] + Math.cos(t * 0.35 + s * 30) * 0.2;
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return api;
}
