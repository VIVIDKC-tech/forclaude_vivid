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
  { const rc = document.createElement('canvas'); rc.width = 128; rc.height = 1024; const rx2 = rc.getContext('2d');
    rx2.fillStyle = '#8a2e34'; rx2.fillRect(0, 0, 128, 1024); rx2.fillStyle = '#e0b860'; rx2.fillRect(8, 0, 6, 1024); rx2.fillRect(114, 0, 6, 1024);
    for (let y = 16; y < 1024; y += 48) { rx2.fillStyle = '#c8a050'; rx2.beginPath(); rx2.moveTo(64, y); rx2.lineTo(84, y + 20); rx2.lineTo(64, y + 40); rx2.lineTo(44, y + 20); rx2.closePath(); rx2.fill(); rx2.fillStyle = '#5a1e22'; rx2.beginPath(); rx2.arc(64, y + 20, 6, 0, 7); rx2.fill(); }
    const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, 6);
    const runner = plane(LEN - 0.6, 0.62, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.95 })); runner.rotation.x = -Math.PI / 2; runner.rotation.z = Math.PI / 2; runner.material.map.rotation = 0; runner.position.y = 0.008; g.add(runner);
    runner.geometry = new THREE.PlaneGeometry(0.62, LEN - 0.6); runner.rotation.set(-Math.PI / 2, 0, Math.PI / 2); }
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
  // ground seen from altitude: crop fields with rows, roads, a river, villages with roofs, tree clumps
  const gc = document.createElement('canvas'); gc.width = gc.height = 2048; { const gg = gc.getContext('2d'), r = mulberry32(540);
    const F = ['#7a9a4a', '#a8b45a', '#5f8a44', '#c9b46a', '#8aa860', '#b89a5a', '#9ab070', '#6f9450'];
    const cell = 128;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const x = i * cell, y = j * cell; gg.fillStyle = F[(r() * F.length) | 0]; gg.fillRect(x, y, cell + 1, cell + 1);
      gg.strokeStyle = 'rgba(40,50,20,0.22)'; gg.lineWidth = 2; const ang = r() < 0.5; for (let k = 6; k < cell; k += 9) { gg.beginPath(); if (ang) { gg.moveTo(x + k, y); gg.lineTo(x + k, y + cell); } else { gg.moveTo(x, y + k); gg.lineTo(x + cell, y + k); } gg.stroke(); }
      gg.strokeStyle = 'rgba(60,70,30,0.6)'; gg.lineWidth = 3; gg.strokeRect(x + 1, y + 1, cell - 2, cell - 2); }
    // river
    gg.strokeStyle = '#4a86b8'; gg.lineWidth = 26; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(0, 300); for (let x = 0; x <= 2048; x += 64) gg.lineTo(x, 300 + Math.sin(x / 260) * 180 + x * 0.25); gg.stroke();
    gg.strokeStyle = '#7fb4d8'; gg.lineWidth = 8; gg.stroke();
    // roads: a grid of main roads + a few diagonals, with a centre dash
    const road = (pts, w) => { gg.lineCap = 'round'; gg.lineJoin = 'round'; gg.strokeStyle = '#6a6660'; gg.lineWidth = w; gg.beginPath(); gg.moveTo(...pts[0]); for (const p of pts.slice(1)) gg.lineTo(...p); gg.stroke();
      gg.strokeStyle = '#e8e0c8'; gg.lineWidth = 2; gg.setLineDash([12, 12]); gg.stroke(); gg.setLineDash([]); };
    for (const y of [512, 1408]) road([[0, y], [2048, y + 40]], 16);
    for (const x of [768, 1664]) road([[x, 0], [x - 60, 2048]], 16);
    road([[0, 1900], [900, 1100], [2048, 900]], 12); road([[200, 0], [520, 900], [400, 2048]], 10);
    // villages: houses with roofs + shadows along the roads, and a town block
    const house = (x, y, a) => { gg.save(); gg.translate(x, y); gg.rotate(a); const w = 14 + r() * 10, h = 10 + r() * 8;
      gg.fillStyle = 'rgba(0,0,0,0.25)'; gg.fillRect(-w / 2 + 3, -h / 2 + 3, w, h); gg.fillStyle = ['#b8452e', '#8a3a2a', '#c8b8a0', '#6a6a72', '#d8d0c0'][(r() * 5) | 0]; gg.fillRect(-w / 2, -h / 2, w, h);
      gg.strokeStyle = 'rgba(0,0,0,0.35)'; gg.lineWidth = 1.5; gg.beginPath(); gg.moveTo(-w / 2, 0); gg.lineTo(w / 2, 0); gg.stroke(); gg.restore(); };
    for (const [cx, cy, n, rad] of [[760, 520, 70, 120], [1660, 1420, 90, 150], [400, 1500, 40, 90], [1300, 300, 35, 80], [1650, 520, 45, 90]]) {
      for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad; house(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (r() < 0.5 ? 0 : 1.57) + (r() - 0.5) * 0.1); } }
    for (let k = 0; k < 160; k++) house(768 + (r() - 0.5) * 30 - 60 * (k / 160), (k / 160) * 2048, 0); // ribbon houses along a road
    // tree clumps + hedgerow dots
    for (let k = 0; k < 2600; k++) { const x = r() * 2048, y = r() * 2048, s2 = 3 + r() * 6; gg.fillStyle = 'rgba(0,0,0,0.2)'; gg.beginPath(); gg.arc(x + 2, y + 2, s2, 0, 7); gg.fill(); gg.fillStyle = ['#3f6a32', '#4f7a3a', '#2f5a2a'][(r() * 3) | 0]; gg.beginPath(); gg.arc(x, y, s2, 0, 7); gg.fill(); }
    // a few lakes and quarries
    for (let k = 0; k < 4; k++) { gg.fillStyle = '#5a92c0'; gg.beginPath(); gg.ellipse(r() * 2048, r() * 2048, 40 + r() * 60, 25 + r() * 30, r() * 3, 0, 7); gg.fill(); }
  }
  const gTex = new THREE.CanvasTexture(gc); gTex.colorSpace = THREE.SRGBColorSpace; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(5, 5); gTex.anisotropy = 8;
  const ground = plane(1200, 1200, new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -90; S.add(ground); api.ground = ground;
  const skySun = new THREE.DirectionalLight('#fff1d8', 0); skySun.position.set(-30, 40, 30); skySun.target = P; S.add(skySun); api.skySun = skySun;

  // crack factory: a branching ink crack drawn progressively on a transparent decal
  const makeCrack = (parent, pos, size = 1.6, seed = 99, angle = -0.75) => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const segs = []; const r = mulberry32(seed); const grow = (a0, b0, a, len, d) => { if (d > 4 || len < 10) return; const a2 = a0 + Math.cos(a) * len, b2 = b0 + Math.sin(a) * len; segs.push([a0, b0, a2, b2, d]); grow(a2, b2, a + (r() - 0.5) * 0.9, len * 0.75, d + 1); if (r() < 0.55) grow(a2, b2, a + (r() < 0.5 ? 0.8 : -0.8), len * 0.55, d + 1); };
    grow(256, 256, angle, 70, 0); grow(256, 256, angle + 2.95, 55, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.position.copy(pos); parent.add(m); let drawn = -1;
    return { mesh: m, draw: (k) => { m.visible = k > 0; const n = Math.round(k * segs.length); if (n === drawn) return; drawn = n; x.clearRect(0, 0, 512, 512); x.lineCap = 'round'; x.strokeStyle = '#1a0f0a';
      for (let i = 0; i < n; i++) { const [a, b, cc, d, dep] = segs[i]; x.lineWidth = 9 - dep * 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); } tex.needsUpdate = true; } };
  };
  const darkIn = new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.9 });
  // a Comet fuselage section with square windows on +z (used for the breakup jet and the tank test article)
  const fuselage = (len, nWin, x0) => {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(FR, FR, len, 48), [white, darkIn, darkIn]); body.rotation.z = Math.PI / 2; body.castShadow = body.receiveShadow = true; grp.add(body);
    const ln = rbox(len, 0.16, 0.04, navy, 0.01); ln.position.set(0, 0.05, FR - 0.005); grp.add(ln);
    const wins = [];
    for (let i = 0; i < nWin; i++) { const fr = rbox(0.5, 0.5, 0.06, silver, 0.03); fr.position.set(x0 + i * 1.15, 0.42, FR - 0.01); grp.add(fr);
      const pn = rbox(0.38, 0.38, 0.07, new THREE.MeshStandardMaterial({ color: '#2a3d58', roughness: 0.15, metalness: 0.3, emissive: '#1a2a40', emissiveIntensity: 0.4 }), 0.02); pn.position.copy(fr.position); pn.position.z += 0.008; grp.add(pn); wins.push(fr); }
    return { grp, body, wins };
  };

  // ---- the breakup jet (sky zone, 70 m behind the hero jet): two halves that tear apart on planeEvents.breakup
  const J2 = new THREE.Group(); at(J2, 70, 0, 0); S.add(J2); api.jet2 = J2;
  const j2f = new THREE.Group(), j2r = new THREE.Group(); J2.add(j2f, j2r);
  { const f = fuselage(10, 7, -3.6); f.grp.position.x = -5; j2f.add(f.grp);
    const n2 = new THREE.Mesh(new THREE.SphereGeometry(FR, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), white); n2.rotation.z = Math.PI / 2; n2.scale.set(1, 2.0, 1); n2.position.x = -10; j2f.add(n2);
    for (const sz of [-1, 1]) { const w = new THREE.Mesh(wingGeo, silver); w.rotation.x = sz * Math.PI / 2; w.position.set(-2.4, -0.7, 0); j2f.add(w); }
    const r2 = fuselage(10, 7, -3.6); r2.grp.position.x = 5; j2r.add(r2.grp);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(FR, 0.35, 6, 48), white); t2.rotation.z = -Math.PI / 2; t2.position.set(13, 0.35, 0); j2r.add(t2);
    const f2 = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }), white); f2.position.set(10.6, 0.8, -0.1); j2r.add(f2);
    for (const sz of [-1, 1]) { const h = new THREE.Mesh(hGeo, silver); h.rotation.x = sz * Math.PI / 2; h.position.set(11.8, 0.5, 0); j2r.add(h); }
    api.j2crack = makeCrack(j2r, new THREE.Vector3(-3.3, 0.6, FR + 0.05), 1.8, 41, -1.2);
  }
  J2.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // ======================= HANGAR: the 1954 water-tank test (local x = 400) =======================
  const HG = new THREE.Group(); at(HG, 400, 0, 0); g.add(HG); api.hangar = HG;
  const HM = {
    concrete: paintedMat({ base: '#8f897c', pattern: 'tiles', cells: [6, 6], rep: [4, 4], seed: 560, lineColor: 'rgba(40,30,20,0.18)', grime: 0.3 }, { roughness: 0.95 }),
    wall: paintedMat({ base: '#5d6e74', pattern: 'planks', cells: [14], rep: [3, 1], seed: 561, lineColor: 'rgba(0,0,0,0.28)', grime: 0.25 }, { roughness: 0.8 }),
    rust: paintedMat({ base: '#a8562e', dabs: 300, seed: 562, grime: 0.3 }, { roughness: 0.7 }),
    yellow: paintedMat({ base: '#e8b53a', dabs: 200, seed: 563 }, { roughness: 0.6 }),
    crate: paintedMat({ base: '#9a7046', pattern: 'planks', cells: [4], rep: [1, 1], seed: 564 }, { roughness: 0.8 }),
  };
  { const fl = plane(60, 40, HM.concrete); fl.rotation.x = -Math.PI / 2; HG.add(fl);
    const bw = plane(60, 16, HM.wall); at(bw, 0, 8, -12); HG.add(bw);
    for (const sx of [-1, 1]) { const sw = plane(30, 16, HM.wall); at(sw, sx * 26, 8, 3, -sx * Math.PI / 2); HG.add(sw); }
    for (let tx = -24; tx <= 24; tx += 6) { const tr = rbox(0.3, 0.5, 26, M.dark, 0.02); at(tr, tx, 11, 0); HG.add(tr); const cord = cyl(0.01, 0.01, 2.6, M.dark, 4); at(cord, tx, 9.7, 1); HG.add(cord);
      const shade = cyl(0.12, 0.6, 0.35, M.steel, 16); at(shade, tx, 8.3, 1); HG.add(shade); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#ffd890', emissiveIntensity: 2.2 })); at(bulb, tx, 8.08, 1); HG.add(bulb); const pl = new THREE.PointLight('#ffcf90', 9, 16, 1.4); pl.position.set(tx, 7.8, 1); HG.add(pl); }
    // the tank: steel frame + glass walls + water
    const TL = 16, TW = 6, TH = 4.6;
    for (const x of [-TL / 2, -TL / 4, 0, TL / 4, TL / 2]) for (const z of [-TW / 2, TW / 2]) { const post = rbox(0.22, TH, 0.22, HM.rust, 0.02); at(post, x, TH / 2, z); HG.add(post); }
    for (const z of [-TW / 2, TW / 2]) for (const y of [0.15, TH]) { const beam = rbox(TL + 0.2, 0.22, 0.22, HM.rust, 0.02); at(beam, 0, y, z); HG.add(beam); }
    for (const x of [-TL / 2, TL / 2]) { const beam = rbox(0.22, 0.22, TW, HM.rust, 0.02); at(beam, x, TH, 0); HG.add(beam); }
    const glass = new THREE.MeshStandardMaterial({ color: '#9fd0e8', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false });
    const front = plane(TL, TH, glass); at(front, 0, TH / 2, TW / 2); HG.add(front);
    const water = rbox(TL - 0.1, TH - 0.6, TW - 0.1, new THREE.MeshStandardMaterial({ color: '#3f8cbf', roughness: 0.2, transparent: true, opacity: 0.32, depthWrite: false }), 0.02); at(water, 0, (TH - 0.6) / 2 + 0.05, 0); HG.add(water);
    const surf = plane(TL - 0.1, TW - 0.1, new THREE.MeshStandardMaterial({ color: '#7fc4e8', roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false })); surf.rotation.x = -Math.PI / 2; surf.position.y = TH - 0.5; HG.add(surf); api.tankSurf = surf;
    // walkway along the front + railing, ladder, pump, pipes, gauges
    const walk = rbox(TL + 2, 0.12, 1.2, M.steel, 0.02); at(walk, 0, TH + 0.06, TW / 2 + 0.7); HG.add(walk);
    for (let x = -TL / 2 - 1; x <= TL / 2 + 1; x += 2) { const rp = rbox(0.05, 1.0, 0.05, HM.yellow, 0.01); at(rp, x, TH + 0.6, TW / 2 + 1.25); HG.add(rp); }
    const rail = rbox(TL + 2, 0.06, 0.06, HM.yellow, 0.01); at(rail, 0, TH + 1.1, TW / 2 + 1.25); HG.add(rail);
    for (let y = 0.4; y < TH; y += 0.4) { const rung = rbox(0.6, 0.04, 0.04, M.steel, 0.01); at(rung, TL / 2 + 1.4, y, TW / 2 + 0.3); HG.add(rung); }
    for (const sx of [-0.3, 0.3]) { const st = rbox(0.06, TH + 1, 0.06, M.steel, 0.01); at(st, TL / 2 + 1.4 + sx, (TH + 1) / 2, TW / 2 + 0.3); HG.add(st); }
    const pump = rbox(2.2, 1.6, 1.4, HM.yellow, 0.08); at(pump, -TL / 2 - 2.6, 0.8, 2.2); HG.add(pump);
    const motor = cyl(0.5, 0.5, 1.2, M.dark, 20); motor.rotation.z = Math.PI / 2; at(motor, -TL / 2 - 2.6, 1.9, 2.2); HG.add(motor);
    api.pumpFly = cyl(0.35, 0.35, 0.12, M.steel, 12); api.pumpFly.rotation.z = Math.PI / 2; at(api.pumpFly, -TL / 2 - 1.9, 1.9, 2.2); HG.add(api.pumpFly);
    for (const [y, z] of [[0.9, 1.6], [1.4, 2.6]]) { const pipe = cyl(0.12, 0.12, 2.4, HM.rust, 12); pipe.rotation.z = Math.PI / 2; at(pipe, -TL / 2 - 0.6, y, z); HG.add(pipe); }
    for (let k = 0; k < 3; k++) { const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshStandardMaterial({ color: '#f4efe2' })); at(gauge, -TL / 2 - 2.0 + k * 0.5, 1.1, 2.91); HG.add(gauge);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20), M.dark); ring.position.copy(gauge.position); HG.add(ring); }
    // props: crates, barrels, workbench with clipboards, tool cart, hoses
    const r = mulberry32(570);
    for (const [x, z, s2] of [[-14, -6, 1.2], [-12.6, -6.4, 0.9], [-13.4, -6, 0.7], [12, -7, 1.1], [13.4, -6.6, 0.8], [17, 4, 1.0], [18.2, 4.6, 0.7]]) { const cr = rbox(s2, s2, s2, HM.crate, 0.03); at(cr, x, s2 / 2 + (s2 < 0.8 && r() < 0.5 ? 1.0 : 0), z, r() * 0.4); HG.add(cr); }
    for (const [x, z] of [[-15.5, 4.5], [-16.2, 3.6], [15.5, -4], [16.3, -4.6]]) { const br = cyl(0.42, 0.42, 1.1, r() < 0.5 ? HM.rust : paintedMat({ base: '#3a6a4a', dabs: 120, seed: 571 }), 18); at(br, x, 0.55, z); HG.add(br); }
    const bench = rbox(3, 0.1, 1, M.wood, 0.02); at(bench, -11.5, 1.0, 5.4); HG.add(bench);
    for (const lx of [-1.3, 1.3]) { const lg = rbox(0.08, 1.0, 0.9, M.dark, 0.01); at(lg, -11.5 + lx, 0.5, 5.4); HG.add(lg); }
    for (let k = 0; k < 3; k++) { const cb = rbox(0.3, 0.02, 0.4, new THREE.MeshStandardMaterial({ color: '#f3efe2' }), 0.005); at(cb, -12.4 + k * 0.8, 1.07, 5.4, r() * 0.5); HG.add(cb); }
    const mug = cyl(0.06, 0.05, 0.12, HM.yellow, 12); at(mug, -10.6, 1.11, 5.2); HG.add(mug);
    // signs: TEST TANK + the flight counter
    const tankSign = sign(3.2, 0.7, { w: 960, h: 210, bg: '#f2e6c8', fg: '#2a2622', lines: [{ text: 'PRESSURE TEST TANK', size: 96, y: 135 }] }, 0); at(tankSign, 0, TH + 1.6, TW / 2 + 1.3); HG.add(tankSign);
    const cc = document.createElement('canvas'); cc.width = 512; cc.height = 256; const cx = cc.getContext('2d'); const ctex = new THREE.CanvasTexture(cc); ctex.colorSpace = THREE.SRGBColorSpace;
    const counter = plane(2.4, 1.2, new THREE.MeshStandardMaterial({ map: ctex, emissive: '#ffffff', emissiveMap: ctex, emissiveIntensity: 0.55, roughness: 0.6 })); at(counter, -6, 6.2, -11.9); HG.add(counter);
    let lastN = -1; api.drawCounter = (n) => { if (n === lastN) return; lastN = n; cx.fillStyle = '#16191c'; cx.fillRect(0, 0, 512, 256); cx.strokeStyle = '#e8b53a'; cx.lineWidth = 10; cx.strokeRect(8, 8, 496, 240);
      cx.fillStyle = '#e8b53a'; cx.font = '700 44px Poppins'; cx.textAlign = 'center'; cx.fillText('FLIGHTS', 256, 70); cx.fillStyle = '#ffefc2'; cx.font = '800 120px Poppins'; cx.fillText(String(n).padStart(4, '0'), 256, 200); ctex.needsUpdate = true; };
    api.drawCounter(0);
    // the test article: a Comet fuselage section in the water
    const ta = fuselage(12, 9, -4.6); ta.grp.position.set(2.0, 2.1, 0); HG.add(ta.grp); api.testFus = ta; // window 4 sits between tank posts (x = 0 and 4)
    // skin panel that tears open at the corner of window 4
    const w4 = ta.wins[4];
    api.tankCrack = makeCrack(ta.grp, new THREE.Vector3(w4.position.x + 0.3, w4.position.y + 0.3, FR + 0.06), 1.4, 77, -0.8);
    const flap = rbox(0.7, 0.5, 0.04, white, 0.01); const hinge = new THREE.Group(); hinge.position.set(w4.position.x + 0.25, w4.position.y + 0.25, FR + 0.02); hinge.add(flap); flap.position.set(0.35, 0.25, 0); ta.grp.add(hinge); api.flap = hinge; hinge.visible = false;
  }
  // hangar floor dressing: painted safety lines, hatched zones, oil stains, puddles, drain grates, hoses, cables, tool chest, lockers, wall windows
  { const r = mulberry32(580);
    const paint = (w, d, col, x, z, ry = 0, o = 0.85) => { const m = plane(w, d, new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, transparent: o < 1, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.012, z); HG.add(m); return m; };
    for (const z of [4.1, -4.1]) paint(20, 0.16, '#e8b53a', 0, z); for (const x of [-10, 10]) paint(0.16, 8.3, '#e8b53a', x, 0);
    for (let k = 0; k < 8; k++) paint(0.5, 1.6, k % 2 ? '#1c1c1c' : '#e8b53a', -14.4 + k * 0.5, 2.2, 0.6, 0.9); // hatched pump zone
    for (let k = 0; k < 14; k++) { const st = new THREE.Mesh(new THREE.CircleGeometry(0.3 + r() * 0.7, 20), new THREE.MeshStandardMaterial({ color: '#2a241e', transparent: true, opacity: 0.25 + r() * 0.25, depthWrite: false, roughness: 0.3 })); st.rotation.x = -Math.PI / 2; st.scale.y = 0.5 + r() * 0.6; st.position.set((r() - 0.5) * 36, 0.014, (r() - 0.5) * 18); HG.add(st); }
    for (const [x, z] of [[-3, 3.6], [5, 3.8], [8.5, 3.5]]) { const pd = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshStandardMaterial({ color: '#5a7a8a', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.6, depthWrite: false })); pd.rotation.x = -Math.PI / 2; pd.scale.y = 0.45; pd.position.set(x, 0.016, z); HG.add(pd); }
    for (const x of [-6, 6]) { const gr = rbox(1.2, 0.03, 0.4, M.dark, 0.005); at(gr, x, 0.015, 5.2); HG.add(gr); for (let k = 0; k < 7; k++) { const sl = rbox(0.06, 0.035, 0.36, M.steel, 0.005); at(sl, x - 0.5 + k * 0.165, 0.02, 5.2); HG.add(sl); } }
    const hosePts = []; for (let k = 0; k <= 30; k++) hosePts.push(new THREE.Vector3(-12 + k * 0.35, 0.06, 3.2 + Math.sin(k * 0.6) * 0.6));
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 80, 0.06, 8), paintedMat({ base: '#c84a2a', dabs: 60, seed: 581 })); HG.add(hose);
    const cablePts = []; for (let k = 0; k <= 30; k++) cablePts.push(new THREE.Vector3(9 + k * 0.4, 0.03, 4.6 + Math.sin(k * 0.5) * 0.3));
    HG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 80, 0.03, 6), M.dark));
    const chest = rbox(1.0, 1.1, 0.55, paintedMat({ base: '#b8352e', dabs: 120, seed: 582 }), 0.04); at(chest, -9.6, 0.55, 5.6); HG.add(chest);
    for (let k = 0; k < 4; k++) { const dr = rbox(0.9, 0.02, 0.02, M.steel, 0.005); at(dr, -9.6, 0.25 + k * 0.24, 5.88); HG.add(dr); }
    for (let k = 0; k < 5; k++) { const lk = rbox(0.6, 2.0, 0.5, paintedMat({ base: '#4a6a5a', dabs: 80, seed: 583 + k }), 0.03); at(lk, 18 + k * 0.62, 1.0, -11.6); HG.add(lk); const vent = rbox(0.3, 0.02, 0.01, M.dark, 0.002); at(vent, 18 + k * 0.62, 1.7, -11.34); HG.add(vent); }
    for (let k = 0; k < 6; k++) { const wn = plane(2.2, 1.4, new THREE.MeshStandardMaterial({ color: '#cfe2f0', emissive: '#bcd8f0', emissiveIntensity: 0.6 })); at(wn, -20 + k * 7.5, 9.6, -11.95); HG.add(wn);
      for (const [w, h, dx, dy] of [[2.3, 0.08, 0, 0.7], [2.3, 0.08, 0, -0.7], [0.08, 1.5, -1.1, 0], [0.08, 1.5, 1.1, 0], [0.06, 1.4, 0, 0], [2.2, 0.06, 0, 0]]) { const mu = rbox(w, h, 0.05, M.dark, 0.01); at(mu, -20 + k * 7.5 + dx, 9.6 + dy, -11.92); HG.add(mu); } }
    for (const [x, z] of [[-6, -9], [6, -9]]) { const chain = cyl(0.02, 0.02, 4, M.steel, 4); at(chain, x, 9, z); HG.add(chain); const hook = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 12, 4.5), M.steel); at(hook, x, 6.9, z); HG.add(hook); }
    const poster = sign(1.4, 1.0, { w: 560, h: 400, bg: '#f2e6c8', fg: '#b8352e', lines: [{ text: 'SAFETY', size: 110, y: 150 }, { text: 'FIRST', size: 110, y: 300 }] }, 0); at(poster, 14, 2.4, -11.9); HG.add(poster);
    const rugMat = paintedMat({ base: '#7a3a2e', pattern: 'tiles', cells: [8, 4], rep: [1, 1], seed: 585, lineColor: 'rgba(240,200,120,0.35)' }, { roughness: 0.95 });
    const mat2 = rbox(9.5, 0.02, 3.2, rugMat, 0.005); at(mat2, 14, 0.01, -0.6); HG.add(mat2); // rubber work mat under the stress rig
  }
  // stress-diagram rig (in the hangar, right of the tank): two skin panels, a square and a round window, with animated stress flow
  { const rig = new THREE.Group(); at(rig, 14, 0, -1); HG.add(rig); api.rig = rig;
    const skinC = document.createElement('canvas'); skinC.width = skinC.height = 512; const sk = skinC.getContext('2d'); sk.fillStyle = '#d9dcdc'; sk.fillRect(0, 0, 512, 512);
    sk.strokeStyle = 'rgba(70,70,70,0.35)'; sk.lineWidth = 3; for (let k = 0; k <= 4; k++) { sk.beginPath(); sk.moveTo(0, k * 128); sk.lineTo(512, k * 128); sk.stroke(); sk.beginPath(); sk.moveTo(k * 128, 0); sk.lineTo(k * 128, 512); sk.stroke(); }
    sk.fillStyle = 'rgba(60,60,60,0.55)'; for (let a = 8; a < 512; a += 16) for (const b of [6, 122, 134, 250, 262, 378, 390, 506]) { sk.beginPath(); sk.arc(a, b, 2.4, 0, 7); sk.fill(); sk.beginPath(); sk.arc(b, a, 2.4, 0, 7); sk.fill(); }
    const skinTex = new THREE.CanvasTexture(skinC); skinTex.colorSpace = THREE.SRGBColorSpace;
    const skinMat = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.45, metalness: 0.35 });
    api.stress = [];
    for (const [kind, px] of [['square', -2.2], ['round', 2.2]]) {
      const panel = rbox(3.8, 3.8, 0.12, skinMat, 0.03); at(panel, px, 2.6, 0); rig.add(panel);
      const stand = rbox(0.16, 0.8, 0.16, M.dark, 0.02); at(stand, px, 0.4, 0); rig.add(stand); const foot = rbox(1.2, 0.08, 0.6, M.dark, 0.02); at(foot, px, 0.04, 0); rig.add(foot);
      const hole = new THREE.Mesh(new THREE.ShapeGeometry(kind === 'square' ? roundRectShape(1.2, 1.2, 0.04) : roundRectShape(0.95, 1.3, 0.47), 16), new THREE.MeshStandardMaterial({ color: '#1f2c40', roughness: 0.2, emissive: '#22344e', emissiveIntensity: 0.5 }));
      at(hole, px, 2.6, 0.065); rig.add(hole);
      const bz = new THREE.Mesh(new THREE.ShapeGeometry(kind === 'square' ? roundRectShape(1.36, 1.36, 0.06) : roundRectShape(1.1, 1.46, 0.54), 16), bezelMat); at(bz, px, 2.6, 0.062); rig.add(bz);
      const sc = document.createElement('canvas'); sc.width = sc.height = 768; const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
      const ov = plane(3.8, 3.8, new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false })); at(ov, px, 2.6, 0.075); rig.add(ov);
      const label = sign(1.4, 0.36, { w: 560, h: 144, bg: kind === 'square' ? '#c8452e' : '#3a8a5a', fg: '#fff', lines: [{ text: kind === 'square' ? 'SQUARE' : 'ROUND', size: 96, y: 104 }] }, 0.3); at(label, px, 4.85, 0.1); rig.add(label);
      api.stress.push({ kind, ctx: sc.getContext('2d'), tex: stex, crack: kind === 'square' ? makeCrack(rig, new THREE.Vector3(px + 0.75, 2.6 + 0.75, 0.09), 1.1, 13, -0.78) : null });
    }
  }
  // draw animated stress flow lines around a window (k = how strongly stress shows, 0..1; heat = corner glow 0..1)
  const drawStress = (st, t, k, heat) => {
    const x = st.ctx, N = 768, U = N / 3.8; x.clearRect(0, 0, N, N); if (k <= 0) { st.tex.needsUpdate = true; return; }
    const sq = st.kind === 'square', hw = sq ? 0.68 : 0.55, hh = sq ? 0.68 : 0.73;
    const bump = (xx) => sq ? (Math.abs(xx) < hw ? 1 : Math.exp(-(((Math.abs(xx) - hw) / 0.12) ** 2))) : Math.exp(-((xx / (hw * 1.25)) ** 2)) * (Math.abs(xx) < hw ? 1 : 1);
    x.globalAlpha = k; x.lineCap = 'round';
    for (let i = -9; i <= 9; i++) { if (i === 0) continue; const y0 = i * 0.19;
      x.beginPath(); let first = true;
      for (let xx = -1.9; xx <= 1.9; xx += 0.02) { let yy = y0; const lim = (sq ? hh : hh * Math.sqrt(Math.max(0, 1 - (xx / (hw * 1.05)) ** 2))) + 0.06;
        if (sq) { if (Math.abs(y0) < hh + 0.35) yy = Math.sign(y0) * Math.max(Math.abs(y0), (hh + 0.04 + Math.abs(y0) * 0.08) * bump(xx) + Math.abs(y0) * (1 - bump(xx))); }
        else { if (Math.abs(y0) < hh + 0.5) yy = Math.sign(y0) * Math.max(Math.abs(y0) * (1 - bump(xx)) + (hh + 0.06 + Math.abs(y0) * 0.18) * bump(xx), lim); }
        const X = N / 2 + xx * U, Y = N / 2 - yy * U; if (first) { x.moveTo(X, Y); first = false; } else x.lineTo(X, Y); }
      const near = Math.abs(y0) < hh + 0.35; x.setLineDash([22, 16]); x.lineDashOffset = -t * 90;
      x.strokeStyle = near ? (sq ? '#d8402a' : '#2f8a5a') : '#2a3550'; x.lineWidth = near ? 7 : 5; x.stroke(); }
    x.setLineDash([]);
    if (sq && heat > 0) for (const [cxx, cyy] of [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]]) {
      const X = N / 2 + cxx * U, Y = N / 2 - cyy * U, r = 70 + 18 * Math.sin(t * 9);
      const gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, `rgba(255,70,30,${0.85 * heat})`); gr.addColorStop(1, 'rgba(255,70,30,0)'); x.fillStyle = gr; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }
    x.globalAlpha = 1; st.tex.needsUpdate = true;
  };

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
  api.skies = { cabin: mkSky([[0, '#2a241e'], [1, '#14110e']]), air: paintSky(), hangar: mkSky([[0, '#2a2620'], [1, '#14110e']]) };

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
    crack.visible = ck > 0 && (E.crackHide == null || t < E.crackHide); drawCrack(easeInOutSine(ck));
    // breakup jet: halves tear apart and tumble after E.breakup
    if (E.breakup != null) {
      const bk = Math.max(0, t - E.breakup);
      api.j2crack.draw(clamp((t - E.breakup + 0.6) / 0.6, 0, 1));
      j2r.position.set(bk * 2.2, -bk * bk * 2.4, bk * 0.8); j2r.rotation.set(bk * 0.3, bk * 0.2, -bk * 0.55);
      j2f.position.set(-bk * 0.6, -bk * bk * 1.4, 0); j2f.rotation.z = bk * 0.25;
      J2.position.y = Math.sin(t * 0.9 + 1) * 0.25;
    } else api.j2crack.draw(0);
    // swell: the hero jet's cabin balloons as it climbs (E.swell [t0,t1])
    if (E.swell) { const k = clamp((t - E.swell[0]) / (E.swell[1] - E.swell[0]), 0, 1); const sw = 1 + 0.07 * Math.sin(k * Math.PI) * (0.6 + 0.4 * Math.sin(t * 7));
      fus.scale.set(sw, 1, sw); belly.scale.set(sw, 1, sw); P.rotation.z += -0.12 * Math.sin(Math.min(1, k * 1.4) * Math.PI / 2); }
    // hangar: pump cycles squeeze the test fuselage; the flight counter runs; the skin splits at window 4
    if (E.pump) { const on = t >= E.pump[0] && t <= E.pump[1]; const ph = Math.max(0, Math.sin((t - E.pump[0]) * Math.PI * 2 * 1.4));
      const sw = on ? 1 + 0.035 * ph : 1; api.testFus.grp.scale.set(1, sw, sw); api.pumpFly.rotation.x = t * (on ? 14 : 2); api.tankSurf.position.y = 4.1 + (on ? 0.03 * ph : 0); }
    if (E.counter) { const [c0, c1, n0, n1] = E.counter; const k = clamp((t - c0) / (c1 - c0), 0, 1); api.drawCounter(Math.round(n0 + (n1 - n0) * (k * k))); }
    if (E.split != null) { const k = clamp((t - E.split) / 0.35, 0, 1); api.tankCrack.draw(clamp((t - E.split + 0.25) / 0.35, 0, 1)); api.flap.visible = k > 0; api.flap.rotation.set(-0.9 * easeInOutSine(k), 0.5 * easeInOutSine(k), 0); }
    else api.tankCrack.draw(0);
    // stress diagram: E.stress = {square:[t0,t1], heat:[t0,t1], round:[t0,t1], crack:[t0,t1]}
    const SE = E.stress;
    if (SE && L.sky === 'hangar') {
      const vis = (r) => (r ? clamp((t - r[0]) / 0.4, 0, 1) * clamp((r[1] - t) / 0.4 + 1, 0, 1) : 0);
      const heat = SE.heat ? clamp((t - SE.heat[0]) / 0.6, 0, 1) : 0;
      drawStress(api.stress[0], t, vis(SE.square), heat); drawStress(api.stress[1], t, vis(SE.round), 0);
      api.stress[0].crack.draw(SE.crack ? clamp((t - SE.crack[0]) / (SE.crack[1] - SE.crack[0]), 0, 1) : 0);
    }
  };
  return api;
}
