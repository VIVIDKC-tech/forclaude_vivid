// Airliner set at x = 2000 (local coords below).
//  - Cabin interior at local (0,0,0): aisle along x, fuselage axis at y = 1.25, inner radius 1.9.
//    Seats every 0.9 m (rows), window seats at z = ±1.05, aisle seats at z = ±0.55. Windows at y = 1.3.
//  - Sky zone at local x = 200: the 1952 jet airliner (square windows) flying toward -x above clouds.
// Events come from film.planeEvents (absolute seconds). Window shape per shot: shot.windows = 'round' | 'square'.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintedMat, signTexture } from '../painted.js';
import { mulberry32, clamp, easeInOutSine } from '../util.js';

function rbox(w, h, d, mat, bevel = 0.03) {
  const r = Math.min(w, h, d) * 0.5 - 0.001;
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, r)), mat);
  m.castShadow = m.receiveShadow = true; return m;
}
const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };
function cyl(rt, rb, h, mat, seg = 24, open = false) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat); m.castShadow = m.receiveShadow = true; return m; }
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
function sign(w, h, o, emissive = 0) {
  const tex = signTexture(o);
  return plane(w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: emissive ? 0xffffff : 0, emissiveMap: emissive ? tex : null, emissiveIntensity: emissive }));
}
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
// painted sky-with-clouds texture for window panes
function cloudPane(seed, warm = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, warm ? '#7fb6ee' : '#6fa9ea'); gr.addColorStop(0.65, '#bfe0fb'); gr.addColorStop(1, '#f4ead8');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  const r = mulberry32(seed);
  for (let k = 0; k < 7; k++) { const x = r() * 256, y = 180 + r() * 170, s = 30 + r() * 50; g.fillStyle = 'rgba(255,255,255,0.92)'; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + (j - 2) * s * 0.45, y - Math.sin(j / 4 * Math.PI) * s * 0.35, s * (0.45 + r() * 0.2), 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildPlane(scene, X = 2000) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const api = { g };
  const M = {
    wall: paintedMat({ base: '#e9e2d2', dabs: 500, seed: 501, grime: 0.15 }, { roughness: 0.7, side: THREE.BackSide }),
    panel: paintedMat({ base: '#ded6c4', dabs: 300, seed: 502 }, { roughness: 0.6 }),
    carpet: paintedMat({ base: '#2f4f7a', pattern: 'tiles', cells: [24, 24], rep: [3, 1], seed: 503, lineColor: 'rgba(240,200,90,0.18)' }, { roughness: 0.95 }),
    seat: paintedMat({ base: '#c8452e', dabs: 400, seed: 504, var: 0.1 }, { roughness: 0.85 }),
    seatB: paintedMat({ base: '#2d6a8a', dabs: 400, seed: 505, var: 0.1 }, { roughness: 0.85 }),
    cover: paintedMat({ base: '#f3eee2', dabs: 200, seed: 506 }, { roughness: 0.8 }),
    steel: paintedMat({ base: '#8a939b', dabs: 100, seed: 507 }, { roughness: 0.4, metalness: 0.5 }),
    dark: paintedMat({ base: '#2b2f36', dabs: 80, seed: 508 }, { roughness: 0.6 }),
    wood: paintedMat({ base: '#8a5a34', pattern: 'planks', cells: [5], rep: [1, 1], seed: 509 }, { roughness: 0.7 }),
  };

  // ======================= CABIN =======================
  const R = 1.9, AY = 1.25, LEN = 15;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 48, 1, true), M.wall); shell.rotation.z = Math.PI / 2; at(shell, 0, AY, 0); shell.receiveShadow = true; g.add(shell);
  const floorW = 2 * Math.sqrt(R * R - AY * AY);
  const floor = plane(LEN, floorW, M.carpet); floor.rotation.x = -Math.PI / 2; at(floor, 0, 0.0, 0); g.add(floor);
  // end bulkheads: front with a curtain + signs, back with galley
  for (const [ex, ry] of [[-LEN / 2 + 0.05, Math.PI / 2], [LEN / 2 - 0.05, -Math.PI / 2]]) {
    const bh = new THREE.Mesh(new THREE.CircleGeometry(R, 48), M.panel); at(bh, ex, AY, 0, ry); g.add(bh);
  }
  const curtain = rbox(0.06, 1.9, 1.0, paintedMat({ base: '#7a2a3a', pattern: 'planks', cells: [9], rep: [1, 1], seed: 510, lineColor: 'rgba(0,0,0,0.25)' }, { roughness: 0.9 }), 0.02);
  at(curtain, -LEN / 2 + 0.3, 0.95, 0); g.add(curtain);
  const exitS = sign(0.6, 0.22, { w: 600, h: 220, bg: '#1d3a22', fg: '#9dff9d', lines: [{ text: 'EXIT', size: 150, y: 150 }] }, 0.9); at(exitS, -LEN / 2 + 0.32, 2.15, 0, Math.PI / 2); g.add(exitS);
  // ceiling: centre panel, light strip, overhead bins both sides
  const ceil = rbox(LEN, 0.06, 1.1, M.panel, 0.02); at(ceil, 0, 2.62, 0); g.add(ceil);
  const stripMat = new THREE.MeshStandardMaterial({ color: '#fff3d8', emissive: '#ffdca0', emissiveIntensity: 0.7 });
  for (const sz of [-0.5, 0.5]) { const strip = rbox(LEN - 0.4, 0.03, 0.08, stripMat, 0.01); at(strip, 0, 2.58, sz); g.add(strip); }
  for (const sz of [-1, 1]) {
    for (let bx = -6.8; bx < 6.8; bx += 1.8) {
      const bin = rbox(1.74, 0.42, 0.62, M.panel, 0.05); bin.rotation.x = sz * 0.28; at(bin, bx + 0.87, 2.2, sz * 1.15); g.add(bin);
      const lip = rbox(1.6, 0.05, 0.04, M.steel, 0.01); at(lip, bx + 0.87, 2.0, sz * 0.86); g.add(lip);
      const latch = rbox(0.16, 0.06, 0.03, M.dark, 0.01); at(latch, bx + 0.87, 2.05, sz * 0.85); g.add(latch);
    }
    // passenger service units: reading lights + seatbelt signs
    for (let rx = -6.3; rx <= 6.3; rx += 0.9) {
      const psu = rbox(0.5, 0.05, 0.3, M.panel, 0.01); at(psu, rx, 1.96, sz * 0.95); g.add(psu);
      const rl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe2a8', emissiveIntensity: ((rx * 7) | 0) % 3 === 0 ? 2 : 0.1 }));
      rl.rotation.x = Math.PI / 2; at(rl, rx - 0.1, 1.932, sz * 0.95); g.add(rl);
    }
  }
  const belt = sign(0.5, 0.16, { w: 500, h: 160, bg: '#2a2a2a', fg: '#ffcf4a', lines: [{ text: 'FASTEN SEAT BELT', size: 60, y: 100 }] }, 0.8);
  belt.rotation.x = Math.PI / 2 + 0.25; at(belt, 1.2, 2.53, 0); g.add(belt);

  // windows: one per row on both sides; frame (cream bezel) + pane; shape swaps round <-> square per shot
  const roundShape = roundRectShape(0.3, 0.42, 0.14), squareShape = roundRectShape(0.4, 0.4, 0.025);
  const geo = { round: [new THREE.ShapeGeometry(roundRectShape(0.42, 0.56, 0.2), 10), new THREE.ShapeGeometry(roundShape, 10)], square: [new THREE.ShapeGeometry(roundRectShape(0.52, 0.52, 0.06), 4), new THREE.ShapeGeometry(squareShape, 4)] };
  api.windows = [];
  const bezelMat = new THREE.MeshStandardMaterial({ color: '#f1ead9', roughness: 0.5 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#d8cfbb', roughness: 0.7 });
  let wi = 0;
  for (let rx = -6.3; rx <= 6.3; rx += 0.9) {
    for (const sz of [-1, 1]) {
      const y = 1.3, z = sz * (Math.sqrt(R * R - (y - AY) ** 2) - 0.035);
      const grp = new THREE.Group(); at(grp, rx + 0.05, y, z, sz > 0 ? Math.PI : 0); g.add(grp);
      const bez = new THREE.Mesh(geo.round[0], bezelMat); grp.add(bez);
      const pane = new THREE.Mesh(geo.round[1], new THREE.MeshBasicMaterial({ map: cloudPane(600 + wi), toneMapped: true })); pane.position.z = 0.012; pane.scale.setScalar(1); grp.add(pane);
      // pull-down shade half open on some windows
      const sh = rbox(0.36, 0.18, 0.01, shadeMat, 0.004); sh.position.set(0, 0.2, 0.02); sh.visible = (wi % 5) === 2; grp.add(sh);
      api.windows.push({ bez, pane, sh }); wi++;
    }
  }
  api.setWindows = (kind) => { for (const w of api.windows) { w.bez.geometry = geo[kind][0]; w.pane.geometry = geo[kind][1]; } };

  // seat rows
  const rnd = mulberry32(5150);
  api.seats = [];
  for (let rx = -6.3; rx <= 6.3; rx += 0.9) {
    for (const sz of [-1, 1]) for (const zz of [0.55, 1.05]) {
      const z = sz * zz, mat = (Math.round(rx / 0.9) + (zz > 1 ? 1 : 0)) % 2 ? M.seat : M.seatB;
      const s = new THREE.Group(); at(s, rx, 0, z); g.add(s);
      const cush = rbox(0.42, 0.12, 0.46, mat, 0.04); cush.position.set(0.02, 0.46, 0); s.add(cush);
      const back = rbox(0.1, 0.62, 0.46, mat, 0.05); back.position.set(0.24, 0.8, 0); back.rotation.z = -0.12; s.add(back);
      const cov = rbox(0.11, 0.16, 0.4, M.cover, 0.03); cov.position.set(0.28, 1.04, 0); cov.rotation.z = -0.12; s.add(cov);
      for (const az of [-0.24, 0.24]) { const arm = rbox(0.4, 0.05, 0.05, M.dark, 0.01); arm.position.set(0.04, 0.66, az); s.add(arm); }
      const leg = rbox(0.04, 0.4, 0.4, M.steel, 0.01); leg.position.set(0.05, 0.2, 0); s.add(leg);
      // seat-back pocket with a magazine, tray table latch (on the aisle-facing back side, -x)
      const mag = rbox(0.015, 0.22, 0.16, new THREE.MeshStandardMaterial({ color: ['#d94a3a', '#f2c53a', '#3a8ad9', '#5ab06a'][(rnd() * 4) | 0], roughness: 0.7 }), 0.004);
      mag.position.set(0.31, 0.68, (rnd() - 0.5) * 0.15); mag.rotation.z = -0.12; s.add(mag);
      api.seats.push(s);
      // under-seat bag on some
      if (rnd() < 0.3) { const bag = rbox(0.3, 0.2, 0.25, new THREE.MeshStandardMaterial({ color: ['#6a4a2a', '#2a3a5a', '#7a2a2a'][(rnd() * 3) | 0], roughness: 0.9 }), 0.05); at(bag, rx - 0.2, 0.1, z); g.add(bag); }
    }
  }
  // aisle props: drinks cart down the front, a backpack, cups on armrests, pillow
  const cart = new THREE.Group(); at(cart, -4.6, 0, 0); g.add(cart);
  { const body = rbox(0.75, 0.95, 0.36, M.steel, 0.03); body.position.y = 0.52; cart.add(body);
    const top = rbox(0.78, 0.03, 0.39, M.dark, 0.01); top.position.y = 1.0; cart.add(top);
    for (let i = 0; i < 6; i++) { const can = cyl(0.03, 0.03, 0.11, new THREE.MeshStandardMaterial({ color: ['#d9342b', '#f2c53a', '#3a8ad9'][i % 3], roughness: 0.3, metalness: 0.4 }), 12); can.position.set(-0.28 + i * 0.11, 1.07, 0.06); cart.add(can); }
    const pot = cyl(0.06, 0.07, 0.18, M.steel, 14); pot.position.set(0.25, 1.1, -0.08); cart.add(pot);
    const stripe = rbox(0.76, 0.06, 0.365, new THREE.MeshStandardMaterial({ color: '#c8452e', roughness: 0.6 }), 0.01); stripe.position.y = 0.8; cart.add(stripe); }
  const pack = rbox(0.32, 0.38, 0.2, new THREE.MeshStandardMaterial({ color: '#e0a040', roughness: 0.9 }), 0.08); at(pack, 2.25, 0.19, 0.12, 0.4); g.add(pack);
  for (const [x, z] of [[0.65, -0.3], [-1.15, 0.8], [2.45, -0.8]]) { const cup = cyl(0.035, 0.028, 0.09, new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.5 }), 12); at(cup, x, 0.735, z); g.add(cup); }
  const pillow = rbox(0.3, 0.12, 0.22, new THREE.MeshStandardMaterial({ color: '#9ad0e8', roughness: 0.95 }), 0.06); at(pillow, 3.2, 1.2, 1.25, 0.3); g.add(pillow);

  // cabin lights: warm ceiling pools + cool daylight through the windows
  api.cabinLights = [];
  for (const lx of [-4.5, 0, 4.5]) { const pl = new THREE.PointLight('#ffc98a', 4.5, 6, 1.5); pl.position.set(lx, 2.3, 0); g.add(pl); api.cabinLights.push(pl); }
  api.winLights = [];
  for (const [lx, lz] of [[-2.2, 1.6], [0.2, 1.6], [2.3, 1.6], [0.1, -1.6]]) { const pl = new THREE.PointLight('#a9c8ff', 5, 3.4, 1.3); pl.position.set(lx, 1.35, lz); g.add(pl); api.winLights.push(pl); }
  const sunBeamMat = new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.045, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  if (false) for (let rx = -5.4; rx <= 5.4; rx += 1.8) { const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.5, 2.4, 16, 1, true), sunBeamMat); beam.rotation.x = 1.0; at(beam, rx + 0.05, 0.85, 0.85); g.add(beam); }

  // ======================= SKY: the 1952 jet airliner =======================
  const S = new THREE.Group(); at(S, 200, 0, 0); g.add(S); api.sky = S;
  const P = new THREE.Group(); S.add(P); api.jet = P; // nose toward -x
  const white = paintedMat({ base: '#f4f2ec', pattern: 'tiles', cells: [5, 2], rep: [1, 1], seed: 520, lineColor: 'rgba(60,50,40,0.10)' }, { roughness: 0.45, metalness: 0.1 });
  const silver = paintedMat({ base: '#b9c0c6', dabs: 200, seed: 521, grime: 0.2 }, { roughness: 0.35, metalness: 0.55 });
  const navy = new THREE.MeshStandardMaterial({ color: '#1f3566', roughness: 0.5 });
  const FR = 1.5, FL = 20;
  const fus = cyl(FR, FR, FL, 48); fus.rotation.z = Math.PI / 2; fus.material = white; P.add(fus);
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(FR + 0.004, FR + 0.004, FL, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), silver); belly.rotation.z = Math.PI / 2; P.add(belly);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(FR, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), white); nose.rotation.z = Math.PI / 2; nose.scale.set(1, 2.0, 1); nose.position.x = -FL / 2; nose.castShadow = true; P.add(nose);
  // cockpit windscreen
  for (const sz of [-1, 1]) { const ws = rbox(0.5, 0.32, 0.05, navy, 0.02); ws.position.set(-FL / 2 - 1.55, 0.72, sz * 0.62); ws.rotation.y = sz * 0.6; ws.rotation.z = 0.5; P.add(ws); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(FR, 0.35, 6, 48), white); tail.rotation.z = -Math.PI / 2; tail.position.set(FL / 2 + 3, 0.35, 0); tail.castShadow = true; P.add(tail);
  // cheatline + square windows along both sides
  for (const sz of [-1, 1]) {
    const line = rbox(FL + 1, 0.16, 0.04, navy, 0.01); line.position.set(0, 0.05, sz * (FR - 0.005)); P.add(line);
    api.jetWins = api.jetWins || [];
    for (let i = 0; i < 14; i++) {
      const fr = rbox(0.5, 0.5, 0.06, silver, 0.03); fr.position.set(-FL / 2 + 2.6 + i * 1.15, 0.42, sz * (FR - 0.01)); P.add(fr);
      const pn = rbox(0.38, 0.38, 0.07, new THREE.MeshStandardMaterial({ color: '#2a3d58', roughness: 0.15, metalness: 0.3, emissive: '#1a2a40', emissiveIntensity: 0.4 }), 0.02); pn.position.copy(fr.position); pn.position.z += sz * 0.008; P.add(pn);
      if (sz > 0) api.jetWins.push(fr);
    }
  }
  // swept wings with buried engines (four intakes at the roots)
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.lineTo(5.2, 13); wingShape.lineTo(6.8, 13); wingShape.lineTo(6.4, 0); wingShape.lineTo(0, 0);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  for (const sz of [-1, 1]) {
    const w = new THREE.Mesh(wingGeo, silver); w.rotation.x = sz * Math.PI / 2; w.position.set(-2.2, -0.7, 0); w.castShadow = w.receiveShadow = true; P.add(w);
    for (const k of [0, 1]) { const intake = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 20), silver); intake.rotation.y = Math.PI / 2; intake.position.set(-2.5 + k * 0.3, -0.6, sz * (FR + 0.35 + k * 0.62)); P.add(intake);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), new THREE.MeshBasicMaterial({ color: '#101216' })); hole.rotation.y = -Math.PI / 2; hole.position.copy(intake.position); hole.position.x -= 0.02; P.add(hole); }
  }
  const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.lineTo(3.4, 4.4); finShape.lineTo(4.8, 4.4); finShape.lineTo(5.0, 0); finShape.lineTo(0, 0);
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }), white); fin.position.set(FL / 2 + 0.6, 0.8, -0.1); fin.castShadow = true; P.add(fin);
  const finBand = rbox(1.2, 1.2, 0.24, navy, 0.05); finBand.position.set(FL / 2 + 4.3, 3.3, 0); P.add(finBand);
  const hShape = new THREE.Shape(); hShape.moveTo(0, 0); hShape.lineTo(2.2, 4.2); hShape.lineTo(3.2, 4.2); hShape.lineTo(3.4, 0); hShape.lineTo(0, 0);
  const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.14, bevelEnabled: false });
  for (const sz of [-1, 1]) { const h = new THREE.Mesh(hGeo, silver); h.rotation.x = sz * Math.PI / 2; h.position.set(FL / 2 + 1.8, 0.5, 0); P.add(h); }
  // crack decal by the camera-side window #5 (grows on planeEvents.crack)
  const crackC = document.createElement('canvas'); crackC.width = crackC.height = 512; const cg = crackC.getContext('2d');
  const crackTex = new THREE.CanvasTexture(crackC); crackTex.colorSpace = THREE.SRGBColorSpace;
  const crackSegs = []; { const r = mulberry32(99); const grow = (x, y, a, len, depth) => { if (depth > 4 || len < 10) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; crackSegs.push([x, y, x2, y2, depth]); grow(x2, y2, a + (r() - 0.5) * 0.9, len * 0.75, depth + 1); if (r() < 0.55) grow(x2, y2, a + (r() < 0.5 ? 0.8 : -0.8), len * 0.55, depth + 1); };
    grow(256, 256, -0.75, 70, 0); grow(256, 256, 2.2, 55, 1); }
  const crackMat = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false });
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), crackMat); const w5 = api.jetWins[5];
  crack.position.set(w5.position.x + 0.25, w5.position.y + 0.25, FR + 0.05); P.add(crack); api.crack = crack;
  let crackDrawn = -1;
  const drawCrack = (k) => { const n = Math.round(k * crackSegs.length); if (n === crackDrawn) return; crackDrawn = n; cg.clearRect(0, 0, 512, 512); cg.lineCap = 'round'; cg.strokeStyle = '#1a0f0a';
    for (let i = 0; i < n; i++) { const [a, b, c, d, dep] = crackSegs[i]; cg.lineWidth = 9 - dep * 1.6; cg.beginPath(); cg.moveTo(a, b); cg.lineTo(c, d); cg.stroke(); } crackTex.needsUpdate = true; };
  // clouds: painted puffs streaming past (+x relative motion), and a patchwork ground far below
  const cloudMat = paintedMat({ base: '#fbfaf7', dabs: 1400, var: 0.12, seed: 530 }, { roughness: 1, emissive: '#eef2f8', emissiveIntensity: 0.3 });
  const clouds = []; { const r = mulberry32(531);
    for (let i = 0; i < 70; i++) { const cl = new THREE.Group(); const n = 4 + ((r() * 4) | 0), sc = 1.2 + r() * 3.5;
      for (let j = 0; j < n; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), cloudMat); b.scale.set(sc * (0.8 + r() * 0.6), sc * (0.55 + r() * 0.4), sc * (0.7 + r() * 0.5)); b.position.set((j - n / 2) * sc * 0.9, Math.sin(j / n * Math.PI) * sc * 0.4, (r() - 0.5) * sc); cl.add(b); }
      const home = new THREE.Vector3((r() - 0.5) * 240, -6 - r() * 26 + (r() < 0.2 ? 14 : 0), (r() - 0.5) * 120);
      if (Math.abs(home.z) < 14 && home.y > -10) home.z += 30 * Math.sign(home.z || 1);
      cl.position.copy(home); S.add(cl); clouds.push({ cl, home }); } }
  const gc = document.createElement('canvas'); gc.width = gc.height = 1024; { const gg = gc.getContext('2d'), r = mulberry32(540); const F = ['#7a9a4a', '#a8b45a', '#5f8a44', '#c9b46a', '#8aa860', '#b89a5a'];
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { gg.fillStyle = F[(r() * F.length) | 0]; gg.fillRect(i * 64 + (r() - 0.5) * 10, j * 64 + (r() - 0.5) * 10, 66, 66); }
    }
  const gTex = new THREE.CanvasTexture(gc); gTex.colorSpace = THREE.SRGBColorSpace; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(8, 8);
  const ground = plane(1200, 1200, new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -90; S.add(ground); api.ground = ground;
  const skySun = new THREE.DirectionalLight('#fff1d8', 0); skySun.position.set(-30, 40, 30); skySun.target = P; S.add(skySun); api.skySun = skySun;

  const paintSky = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#2f63b0'); gr.addColorStop(0.5, '#749fcc'); gr.addColorStop(0.85, '#d6c4a8'); gr.addColorStop(1, '#e0b484');
    x.fillStyle = gr; x.fillRect(0, 0, 512, 1024);
    const r = mulberry32(777);
    for (let k = 0; k < 60; k++) { x.globalAlpha = 0.05 + r() * 0.1; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(r() * 512, 200 + r() * 700, 60 + r() * 140, 6 + r() * 14, (r() - 0.5) * 0.2, 0, 7); x.fill(); }
    for (let k = 0; k < 900; k++) { x.globalAlpha = 0.04; x.fillStyle = r() < 0.5 ? '#1a3a6a' : '#ffffff'; x.fillRect(r() * 512, r() * 1024, 3, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const mkSky = (stops) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const ctx = c.getContext('2d'); const gr = ctx.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); ctx.fillStyle = gr; ctx.fillRect(0, 0, 16, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  api.skies = { cabin: mkSky([[0, '#2a241e'], [1, '#14110e']]), air: paintSky() };

  api.update = (t, film, L, shot) => {
    const E = film.planeEvents || {};
    api.setWindowsCached = api.setWindowsCached || '';
    const kind = shot.windows || 'round';
    if (api.setWindowsCached !== kind) { api.setWindows(kind); api.setWindowsCached = kind; }
    // the jet: gentle bob + bank; clouds stream past at speed
    P.position.set(0, Math.sin(t * 0.9) * 0.25, 0); P.rotation.x = Math.sin(t * 0.6) * 0.04; P.rotation.z = Math.sin(t * 0.45) * 0.015;
    const v = E.speed ?? 8; // slower background: fewer 'new pictures' per second (Rick's Clips 18.7-25.5)
    for (const c of clouds) { let x = c.home.x + (t * v) % 240; if (x > 120) x -= 240; c.cl.position.x = x; }
    ground.material.map.offset.x = -(t * 0.004) % 1;
    skySun.intensity = L.sky === 'air' ? 2.4 : 0;
    // light moves inside every shot: the plane banks, daylight swells through the windows and the sun swings
    const bank = 0.5 + 0.5 * Math.sin(t * 1.3 - 0.6);
    for (const [i, pl] of api.winLights.entries()) pl.intensity = (i === 3 ? 2 : 3 + 2.2 * bank);
    skySun.position.set(-30 + 20 * Math.sin(t * 0.5), 40, 30 * Math.cos(t * 0.5));
    const ck = E.crack ? clamp((t - E.crack[0]) / (E.crack[1] - E.crack[0]), 0, 1) : 0;
    crack.visible = ck > 0; drawCrack(easeInOutSine(ck));
  };
  return api;
}
