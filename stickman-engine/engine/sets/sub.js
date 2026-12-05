// Submarine set at x = 800: hull interior (control room x 0..8, head x 8..11), battery bay under the floor,
// exterior shell in open ocean, a pipe tunnel for fly-throughs, and a surface scene at local x = 300.
// Hull axis runs along x, centre (0, 1.4, 0), radius 2.6; interior floor at y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintedMat, inkOutline, signTexture } from '../painted.js';
import { mulberry32, clamp, easeInOutSine } from '../util.js';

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
const R = 2.6, CY = 1.4;

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const DOT = softDot();

// Deterministic particle stream: particles spawn at `from` (+ spread), travel along `vel`, live `life` seconds.
function stream(parent, { n, color, size, opacity = 1, additive = false, seed = 1 }) {
  const rnd = mulberry32(seed);
  const pos = new Float32Array(n * 3), ph = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { ph[i * 4] = rnd(); ph[i * 4 + 1] = rnd() * 2 - 1; ph[i * 4 + 2] = rnd() * 2 - 1; ph[i * 4 + 3] = rnd() * 2 - 1; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size, map: DOT, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; parent.add(pts);
  return {
    pts, mat,
    // o: {from:[x,y,z], vel:[x,y,z], spread:[x,y,z], life, t0, gravity, fade}
    update(t, o, on) {
      pts.visible = on; if (!on) return;
      const age0 = t - o.t0;
      for (let i = 0; i < n; i++) {
        let a = ((age0 / o.life) + ph[i * 4]) % 1; if (a < 0) a += 1;
        const s = a * o.life;
        pos[i * 3] = o.from[0] + o.vel[0] * s + ph[i * 4 + 1] * o.spread[0] * (0.3 + a);
        pos[i * 3 + 1] = o.from[1] + o.vel[1] * s + ph[i * 4 + 2] * o.spread[1] * (0.3 + a) - 0.5 * (o.gravity || 0) * s * s;
        pos[i * 3 + 2] = o.from[2] + o.vel[2] * s + ph[i * 4 + 3] * o.spread[2] * (0.3 + a);
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = (o.opacity ?? 1) * clamp(age0 / 0.25, 0, 1);
    },
  };
}

function makeExterior(mats) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 32, 48, 1, true), mats.hullOut);
  shell.rotation.z = Math.PI / 2; shell.position.y = CY; shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const bow = new THREE.Mesh(new THREE.SphereGeometry(R + 0.08, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), mats.hullOut);
  bow.rotation.z = -Math.PI / 2; bow.scale.set(1, 2.2, 1); bow.position.set(16, CY, 0); g.add(bow);
  const stern = new THREE.Mesh(new THREE.ConeGeometry(R + 0.08, 9, 40, 1, true), mats.hullOut);
  stern.rotation.z = Math.PI / 2; stern.position.set(-20.5, CY, 0); g.add(stern);
  for (const [ry, rz] of [[0, 0], [0, Math.PI / 2]]) { const fin = rbox(2.4, 0.12, 4.4, mats.hullOut, 0.04); fin.rotation.x = rz; at(fin, -23, CY, 0); g.add(fin); }
  const prop = new THREE.Group(); at(prop, -25.2, CY, 0); g.add(prop);
  for (let k = 0; k < 4; k++) { const b = rbox(0.1, 1.4, 0.35, mats.brass, 0.03); b.rotation.x = (k * Math.PI) / 2; b.position.y = 0; const bb = new THREE.Group(); bb.rotation.x = (k * Math.PI) / 2; b.position.set(0, 0.7, 0); bb.add(b); prop.add(bb); }
  const tower = rbox(5, 2.6, 1.7, mats.hullOut, 0.5); at(tower, 3, CY + R + 1.0, 0); g.add(tower); inkOutline(tower, 1.01, 0.8);
  for (const sz of [1, -1]) {
    const num = sign(3.2, 1.0, { w: 900, h: 280, bg: '#3d4650', fg: '#f4f1ea', lines: [{ text: 'U-1206', size: 200, y: 145 }] });
    at(num, 3, CY + R + 1.1, sz * 0.865, sz > 0 ? 0 : Math.PI); g.add(num);
  }
  for (const [x, h] of [[2.2, 2.2], [3.4, 1.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h, 10), mats.steelDark); at(m, x, CY + R + 2.3 + h / 2, 0); g.add(m); }
  // deck rail line
  const deck = rbox(26, 0.12, 1.2, mats.deck, 0.03); at(deck, 0, CY + R + 0.02, 0); g.add(deck);
  // porthole rings on the outside at the head (x 9.5)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 12, 32), mats.brass); at(ring, 9.5, 1.7, R + 0.02); g.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshStandardMaterial({ color: '#ffd89a', emissive: '#ffb860', emissiveIntensity: 1.4 }));
  at(glass, 9.5, 1.7, R + 0.1); g.add(glass);
  for (let k = 0; k < 6; k++) { const pg = glass.clone(); pg.position.x = -6 + k * 2.4; if (Math.abs(pg.position.x - 9.5) > 0.6) g.add(pg); }
  return g;
}

export function buildSub(scene, X = 800) {
  const root = new THREE.Group(); root.position.x = X; scene.add(root);
  const rnd = mulberry32(201);
  const api = { root };
  const mats = {
    hullOut: paintedMat({ base: '#4a5560', pattern: 'panels', cells: [6], rep: [8, 2], seed: 202, grime: 0.6 }, { roughness: 0.55, metalness: 0.35 }),
    hullIn: paintedMat({ base: '#9aa89a', pattern: 'panels', cells: [5], rep: [10, 3], seed: 203, grime: 0.5 }, { roughness: 0.6, metalness: 0.15 }),
    steel: paintedMat({ base: '#7d8790', dabs: 120, seed: 204, grime: 0.3 }, { roughness: 0.4, metalness: 0.5 }),
    steelDark: paintedMat({ base: '#2c333a', dabs: 80, seed: 205 }, { roughness: 0.4, metalness: 0.5 }),
    brass: paintedMat({ base: '#c89b3c', dabs: 60, seed: 206 }, { roughness: 0.3, metalness: 0.7 }),
    red: paintedMat({ base: '#c8302a', dabs: 60, seed: 207 }, { roughness: 0.4 }),
    deck: paintedMat({ base: '#5a4a3a', pattern: 'planks', cells: [8], seed: 208 }),
    floor: paintedMat({ base: '#5c6266', pattern: 'tiles', cells: [8, 8], rep: [12, 2], seed: 209, grime: 0.5 }, { roughness: 0.6, metalness: 0.3 }),
  };

  // ---------------- Underwater group (hull, interior, battery bay) ----------------
  const subG = new THREE.Group(); root.add(subG); api.subG = subG;
  const ext = makeExterior(mats); subG.add(ext);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 32, 48, 1, true), mats.hullIn.clone());
  inner.material.side = THREE.BackSide; inner.rotation.z = Math.PI / 2; inner.position.y = CY; inner.receiveShadow = true; subG.add(inner);
  const halfW = Math.sqrt(R * R - CY * CY);
  // Floor: solid except a grating over the battery bay at x 8..11
  const fl1 = plane(24, halfW * 2, mats.floor); fl1.rotation.x = -Math.PI / 2; at(fl1, -4, 0, 0); subG.add(fl1);
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  { const c = gc.getContext('2d'); c.fillStyle = '#4a5054'; for (let k = 0; k < 256; k += 32) { c.fillRect(k, 0, 9, 256); c.fillRect(0, k, 256, 9); } }
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(6, 8);
  const grate = plane(4, halfW * 2, new THREE.MeshStandardMaterial({ map: gt, alphaMap: gt, transparent: false, alphaTest: 0.3, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
  grate.rotation.x = -Math.PI / 2; at(grate, 9.5, 0, 0); subG.add(grate);
  const fl2 = plane(5, halfW * 2, mats.floor); fl2.rotation.x = -Math.PI / 2; at(fl2, 13.5, 0, 0); subG.add(fl2);
  const bayFloor = plane(30, 3.2, mats.steelDark); bayFloor.rotation.x = -Math.PI / 2; at(bayFloor, 0, -1.05, 0); subG.add(bayFloor);

  // Bulkheads with door openings (x = 0 and x = 8), solid at x = 11
  const bulk = (x, door) => {
    // Bulkhead above the floor only (the battery bay runs under it); the door is a notch in the outline
    const sh = new THREE.Shape(), th = Math.asin(-CY / R);
    sh.moveTo(halfW, -CY); sh.absarc(0, 0, R - 0.01, th, Math.PI - th, false);
    if (door) { sh.lineTo(-0.45, -CY); sh.lineTo(-0.45, -CY + 1.95); sh.lineTo(0.45, -CY + 1.95); sh.lineTo(0.45, -CY); }
    sh.lineTo(halfW, -CY);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 48), mats.hullIn.clone()); m.material.side = THREE.DoubleSide;
    at(m, x, CY, 0, Math.PI / 2); m.receiveShadow = true; subG.add(m);
    return m;
  };
  bulk(0, true); bulk(8, true); bulk(11, false); bulk(-12, false);
  // Hatch door of the head (slides along z to close the opening at x = 8)
  const door = rbox(0.1, 1.95, 0.95, mats.steel, 0.03); at(door, 8.0, 0.975, 1.0); subG.add(door); inkOutline(door, 1.02, 0.8);
  const wheelD = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), mats.red); wheelD.rotation.y = Math.PI / 2; door.add(wheelD); wheelD.position.set(-0.07, 0.1, 0);
  api.door = door;

  // ---- Head (toilet room) x 8..11 ----
  const head = new THREE.Group(); subG.add(head);
  const bowlPts = []; for (let k = 0; k <= 10; k++) { const a = k / 10; bowlPts.push(new THREE.Vector2(0.12 + 0.2 * Math.sin(a * 1.4), a * 0.45)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 32), mats.steel); bowl.castShadow = true; at(bowl, 9.3, 0, -1.3); head.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 32), mats.steelDark); rim.rotation.x = Math.PI / 2; at(rim, 9.3, 0.46, -1.3); head.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.27, 32), new THREE.MeshStandardMaterial({ color: '#2a5a7a', roughness: 0.1, metalness: 0.3 })); water.rotation.x = -Math.PI / 2; at(water, 9.3, 0.4, -1.3); head.add(water);
  inkOutline(bowl, 1.04, 0.8);
  const pipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 12), mats.steel); at(pipeV, 9.3, 1.1, -1.78); head.add(pipeV);
  // flush lever (pivots at its base)
  const leverG = new THREE.Group(); at(leverG, 8.85, 1.0, -1.7); head.add(leverG);
  const lever = rbox(0.07, 0.5, 0.07, mats.red, 0.02); lever.position.y = 0.25; leverG.add(lever);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mats.steelDark); knob.position.y = 0.5; leverG.add(knob);
  api.lever = leverG;
  // valve wheel on the pipe
  const valveG = new THREE.Group(); at(valveG, 9.75, 1.15, -1.62); head.add(valveG);
  const vw = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 28), mats.red); valveG.add(vw); inkOutline(vw, 1.05, 0.8);
  for (let k = 0; k < 3; k++) { const sp = rbox(0.38, 0.03, 0.03, mats.red, 0.01); sp.rotation.z = (k * Math.PI) / 3; valveG.add(sp); }
  api.valve = valveG;
  // instruction card + warning sign
  const card = sign(0.9, 1.15, { w: 600, h: 770, bg: '#f4efe0', fg: '#231a17', border: '#231a17', lines: [{ text: 'FLUSHING', size: 70, y: 70 }, { text: 'PROCEDURE', size: 58, y: 135 },
    ...['Close valve A', 'Open valve B', 'Check pressure', 'Pull lever', 'Open valve C', 'Blow air (3 sec)', 'Close valve C', 'Close valve B', 'Open valve A', 'Report to officer'].map((s, k) => ({ text: `${k + 1}. ${s}`, size: 40, y: 205 + k * 55, weight: 600 }))], seed: 210 });
  at(card, 10.35, 1.55, -1.75); head.add(card);
  const warn = sign(1.4, 0.42, { w: 900, h: 270, bg: '#f5c518', fg: '#231a17', border: '#231a17', lines: [{ text: 'AUTHORIZED', size: 100, y: 95 }, { text: 'PERSONNEL ONLY', size: 74, y: 200 }], seed: 211 });
  at(warn, 9.3, 2.35, -1.7); head.add(warn);
  // inner porthole ring at the head (+z wall)
  const pr = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 12, 32), mats.brass); at(pr, 9.5, 1.7, R - 0.05); head.add(pr);
  // head lamp
  const lampMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf80', emissiveIntensity: 2.5 }));
  at(lampMesh, 9.5, 3.55, 0); head.add(lampMesh);

  // ---- Valve panel on bulkhead x = 11 (faces -x) ----
  const panel = rbox(0.12, 1.5, 2.2, mats.steelDark, 0.05); at(panel, 10.92, 1.45, 0.3); subG.add(panel);
  const valveLamps = [], valveWheels = [];
  for (let k = 0; k < 3; k++) {
    const z = -0.45 + k * 0.75;
    const wg = new THREE.Group(); at(wg, 10.82, 1.2, z, -Math.PI / 2); subG.add(wg);
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 28), mats.red); wg.add(w); inkOutline(w, 1.05, 0.8);
    for (let s = 0; s < 3; s++) { const sp = rbox(0.42, 0.035, 0.035, mats.red, 0.01); sp.rotation.z = (s * Math.PI) / 3; wg.add(sp); }
    valveWheels.push(wg);
    const lm = new THREE.MeshStandardMaterial({ color: '#202020', emissive: '#000000', emissiveIntensity: 3 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), lm); at(lamp, 10.84, 1.75, z); subG.add(lamp); valveLamps.push(lm);
    const n = sign(0.22, 0.22, { w: 128, h: 128, bg: '#f4efe0', fg: '#231a17', lines: [{ text: String(k + 1), size: 100, y: 68 }] });
    at(n, 10.85, 1.98, z, -Math.PI / 2); subG.add(n);
  }

  // ---- Control room x 0..8 ----
  const peri = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.2, 14), mats.steel); at(peri, 3, 1.9, 0.2); subG.add(peri);
  const periH = rbox(0.5, 0.3, 0.3, mats.steelDark, 0.06); at(periH, 3, 1.6, 0.35); subG.add(periH);
  for (const z of [-1.2, 1.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 30, 10), mats.brass); p.rotation.z = Math.PI / 2; at(p, 0, 3.35, z); subG.add(p); }
  for (const z of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 30, 10), mats.steel); p.rotation.z = Math.PI / 2; at(p, 0, 3.6, z); subG.add(p); }
  // dial panels on the -z wall
  for (let k = 0; k < 4; k++) {
    const dc = document.createElement('canvas'); dc.width = 512; dc.height = 256; const c = dc.getContext('2d');
    c.fillStyle = '#2c333a'; c.fillRect(0, 0, 512, 256);
    for (let d = 0; d < 3; d++) { const cx = 90 + d * 165; c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(cx, 128, 62, 0, 7); c.fill(); c.strokeStyle = '#231a17'; c.lineWidth = 8; c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(cx, 128); const a = rnd() * 6; c.lineTo(cx + Math.cos(a) * 48, 128 + Math.sin(a) * 48); c.strokeStyle = '#c8302a'; c.stroke(); }
    const tx = new THREE.CanvasTexture(dc); tx.colorSpace = THREE.SRGBColorSpace;
    const dp = plane(1.5, 0.75, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5 })); at(dp, 0.9 + k * 1.8, 1.7, -1.9); subG.add(dp);
  }
  // red alarm lamps on the ceiling
  const alarmMat = new THREE.MeshStandardMaterial({ color: '#3a0a0a', emissive: '#ff2a20', emissiveIntensity: 0 });
  for (const x of [1.5, 5.5, 9.5]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), alarmMat); at(a, x, 3.75, 0.9); subG.add(a); }

  // ---- Interior lights ----
  const warmLights = [];
  for (const x of [1.5, 5.5, 9.5]) { const l = new THREE.PointLight('#ffd9a0', 7, 9, 1.4); l.position.set(x, 3.2, 0.3); subG.add(l); warmLights.push(l); }
  const redLights = [];
  for (const x of [1.5, 5.5, 9.5]) { const l = new THREE.PointLight('#ff2a20', 0, 9, 1.4); l.position.set(x, 3.3, 0.6); subG.add(l); redLights.push(l); }
  const bayLight = new THREE.PointLight('#ffd9a0', 0, 10, 1.2); bayLight.position.set(9.5, -0.15, 0.9); subG.add(bayLight);
  const spot = new THREE.SpotLight('#fff1dc', 0, 8, 0.38, 0.5, 1.2); spot.position.set(9.3, 3.6, -0.6); spot.target.position.set(9.3, 0.3, -1.3); subG.add(spot, spot.target);

  // ---- Battery bay under the head floor ----
  const batMat = paintedMat({ base: '#6b7a44', dabs: 120, seed: 212, grime: 0.4 }, { roughness: 0.6 });
  for (let k = 0; k < 8; k++) for (const z of [-0.7, 0.7]) {
    const b = rbox(0.75, 0.8, 0.6, batMat, 0.04); at(b, 6.2 + k * 0.95, -0.65, z); subG.add(b); inkOutline(b, 1.02, 0.7);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), mats.red); at(pl, 6.0 + k * 0.95, -0.2, z); subG.add(pl);
    const mi = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), mats.steelDark); at(mi, 6.4 + k * 0.95, -0.2, z); subG.add(mi);
  }
  const batLabel = sign(1.6, 0.36, { w: 800, h: 180, bg: '#f5c518', fg: '#231a17', border: '#231a17', lines: [{ text: '⚡ BATTERY ROOM', size: 90, y: 95 }] });
  at(batLabel, 9.5, -0.45, -1.5); subG.add(batLabel);

  // ---- Ocean dressing around the hull ----
  const seabed = plane(400, 400, paintedMat({ base: '#1e3a40', pattern: 'concrete', rep: [40, 40], seed: 213 }, { roughness: 1 }));
  seabed.rotation.x = -Math.PI / 2; at(seabed, 0, -26, 0); root.add(seabed);
  const raysMat = new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const rays = new THREE.Group(); root.add(rays);
  for (let k = 0; k < 10; k++) { const r = plane(2 + rnd() * 3, 60, raysMat); at(r, -20 + k * 5 + rnd() * 3, 14, -6 - rnd() * 14, rnd()); r.rotation.z = 0.25; rays.add(r); }
  const snow = stream(root, { n: 900, color: '#bfe6ff', size: 0.06, opacity: 0.7, seed: 214 });
  // pressure arrows (cones pointing at the hull)
  const arrows = new THREE.Group(); subG.add(arrows); arrows.visible = false;
  const arrowMat = new THREE.MeshStandardMaterial({ color: '#bfe8ff', emissive: '#6fc8ff', emissiveIntensity: 1.6, roughness: 0.4 });
  const arrowList = [];
  for (let k = 0; k < 7; k++) for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2 + k * 0.4;
    const g2 = new THREE.Group(); g2.position.set(-12 + k * 4, CY, 0); g2.rotation.x = ang; arrows.add(g2);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 16), arrowMat); cone.rotation.x = Math.PI; g2.add(cone);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 10), arrowMat); g2.add(shaft);
    arrowList.push({ g2, cone, shaft });
  }

  // ---- Particles inside ----
  const jet = stream(subG, { n: 600, color: '#d8f2ff', size: 0.07, opacity: 0.95, seed: 215 });
  const gas = stream(subG, { n: 420, color: '#7dff5a', size: 0.9, opacity: 0.22, seed: 216 });
  const gasUp = stream(subG, { n: 300, color: '#7dff5a', size: 1.1, opacity: 0.18, seed: 217 });
  const drip = stream(subG, { n: 400, color: '#bfe6ff', size: 0.06, opacity: 0.9, seed: 218 });

  // ---------------- Pipe tunnel (local 0,-60,60 running along -z) ----------------
  const pipeG = new THREE.Group(); at(pipeG, 0, -60, 60); root.add(pipeG);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 44, 40, 1, true), paintedMat({ base: '#6a7070', pattern: 'panels', cells: [3], rep: [2, 10], seed: 219, grime: 0.8 }, { roughness: 0.5, metalness: 0.5 }));
  tube.material.side = THREE.BackSide; tube.rotation.x = Math.PI / 2; pipeG.add(tube);
  for (let k = 0; k < 20; k++) { const rr = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 8, 40), new THREE.MeshStandardMaterial({ color: '#2c333a', emissive: k % 4 === 0 ? '#ffcf80' : '#000000', emissiveIntensity: 1.2 })); rr.position.z = 20 - k * 2.1; pipeG.add(rr); }
  const pipeEnd = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshStandardMaterial({ color: '#0b3550', emissive: '#1f6a9a', emissiveIntensity: 1.2 })); pipeEnd.position.z = -21.5; pipeG.add(pipeEnd);
  const pipeLight = new THREE.PointLight('#ffd9a0', 3, 14, 1.2); pipeLight.position.set(0, 0.3, 6); pipeG.add(pipeLight);
  const air = stream(pipeG, { n: 500, color: '#ffffff', size: 0.05, opacity: 0.8, seed: 220 });
  const flood = stream(pipeG, { n: 900, color: '#9fdcff', size: 0.12, opacity: 0.9, seed: 221 });

  // ---------------- Surface scene at local x = 300 ----------------
  const surf = new THREE.Group(); at(surf, 300, 0, 0); root.add(surf);
  const wc = document.createElement('canvas'); wc.width = wc.height = 512;
  { const c = wc.getContext('2d'); c.fillStyle = '#1f4a5a'; c.fillRect(0, 0, 512, 512); const r2 = mulberry32(9); for (let k = 0; k < 900; k++) { c.globalAlpha = 0.12; c.fillStyle = r2() > 0.5 ? '#6fa8b8' : '#0f2a36'; c.beginPath(); c.ellipse(r2() * 512, r2() * 512, 20 + r2() * 40, 3 + r2() * 5, 0, 0, 7); c.fill(); } }
  const wtx = new THREE.CanvasTexture(wc); wtx.wrapS = wtx.wrapT = THREE.RepeatWrapping; wtx.repeat.set(30, 30); wtx.colorSpace = THREE.SRGBColorSpace;
  const sea = plane(500, 500, new THREE.MeshStandardMaterial({ map: wtx, roughness: 0.25, metalness: 0.2 })); sea.rotation.x = -Math.PI / 2; surf.add(sea);
  const surfSub = makeExterior(mats); surf.add(surfSub); api.surfSub = surfSub;
  const planeMat = paintedMat({ base: '#4a5a3a', dabs: 80, seed: 222 }, { roughness: 0.5 });
  const planes = [];
  for (let k = 0; k < 3; k++) {
    const pg = new THREE.Group(); surf.add(pg);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 4, 6, 12), planeMat); body.rotation.z = Math.PI / 2; pg.add(body);
    const wing = rbox(1.4, 0.12, 9, planeMat, 0.04); pg.add(wing);
    const tail = rbox(0.8, 0.1, 3, planeMat, 0.03); tail.position.x = -2.4; pg.add(tail);
    const fin = rbox(0.8, 1.2, 0.1, planeMat, 0.03); fin.position.set(-2.4, 0.6, 0); pg.add(fin);
    for (const z of [-2.2, 2.2]) { const en = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.2, 12), planeMat); en.rotation.z = Math.PI / 2; en.position.set(0.6, -0.1, z); pg.add(en); }
    pg.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    planes.push(pg);
  }
  const spray = stream(surf, { n: 700, color: '#ffffff', size: 0.25, opacity: 0.9, seed: 223 });

  // ---------------- Skies ----------------
  const mkSky = (stops) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const ctx = c.getContext('2d'); const gr = ctx.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); ctx.fillStyle = gr; ctx.fillRect(0, 0, 16, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  api.skies = {
    deep: mkSky([[0, '#2a7fb0'], [0.45, '#0b3550'], [1, '#02101c']]),
    black: mkSky([[0, '#05070a'], [1, '#000000']]),
    storm: mkSky([[0, '#5a6878'], [0.6, '#9aa8b8'], [1, '#c8d0d8']]),
    dusk: mkSky([[0, '#2c2f6b'], [0.5, '#8a5a8a'], [0.85, '#e0805a'], [1, '#ffb070']]),
  };

  const pick = (arr, t) => { let k = null; for (const e of arr || []) if (t >= e.from) k = e; return k; };
  const win = (w, t) => w && t >= w[0] && t <= w[1];

  // ---------------- Per-frame update ----------------
  api.update = (t, film, L, shot) => {
    const E = film.subEvents || {};
    const mode = shot.subMode || L.sub;
    // sub poses (underwater hull and surface hull)
    const track = (arr, g, def) => {
      const e = pick(arr, t);
      if (!e || t > e.to + (e.hold ?? 1e9)) { g.position.y = def.y; g.rotation.z = def.p; return; }
      const k = easeInOutSine(clamp((t - e.from) / (e.to - e.from), 0, 1));
      g.position.y = e.y0 + (e.y1 - e.y0) * k; g.rotation.z = ((e.p0 + (e.p1 - e.p0) * k) * Math.PI) / 180;
    };
    track(E.subTrack, subG, { y: 0, p: 0 });
    track(E.surfaceTrack, surfSub, { y: 0, p: 0 });
    // lights
    const flick = L.flicker ? (Math.sin(t * 37) * Math.sin(t * 11.3) > 0.15 ? 1 : 0.25) : 1;
    for (const l of warmLights) l.intensity = mode === 'warm' ? 7 : mode === 'gas' ? 2.5 : 0;
    for (const l of redLights) l.intensity = mode === 'red' ? 9 * flick : mode === 'gas' ? 3 : 0;
    alarmMat.emissiveIntensity = mode === 'red' || mode === 'gas' ? 5 * flick : 0;
    bayLight.intensity = mode === 'gas' ? 10 : mode === 'warm' ? 14 : 0;
    spot.intensity = mode === 'spot' ? 40 : 0;
    if (mode === 'spot') for (const l of warmLights) l.intensity = 0;
    lampMesh.material.emissiveIntensity = mode === 'spot' ? 0.1 : 2.5;
    // door, lever, valve
    door.position.z = E.doorClose != null ? 1.0 - clamp((t - E.doorClose) / 0.35, 0, 1) * 1.0 : 1.0;
    leverG.rotation.x = E.lever != null ? -clamp((t - E.lever) / 0.2, 0, 1) * 1.0 : 0;
    valveG.rotation.z = E.valveTurn != null ? -Math.max(0, t - E.valveTurn) * 5 : 0;
    // valve panel lamps and wheels
    const vs = pick(E.valves, t);
    for (let k = 0; k < 3; k++) {
      const s = vs ? vs.s[k] : 'off';
      const col = s === 'green' ? '#4cff6a' : s === 'red' ? (Math.floor(t * 6) % 2 ? '#ff2a20' : '#400808') : '#000000';
      valveLamps[k].emissive.set(col); valveLamps[k].color.set(s === 'off' ? '#202020' : col);
      valveWheels[k].rotation.z = s === 'green' ? -(t - vs.from) * 4 : 0;
    }
    // ocean bits
    rays.visible = mode === 'ocean';
    snow.update(t, { from: [0, -6, 0], vel: [0.1, -0.15, 0], spread: [30, 14, 18], life: 30, t0: 0, opacity: 0.6 }, mode === 'ocean');
    // pressure arrows
    const pOn = win(E.pressure, t); arrows.visible = pOn;
    if (pOn) {
      const k = clamp((t - E.pressure[0]) / 0.6, 0, 1), squeeze = E.squeezeAt != null && t >= E.squeezeAt ? 0.4 + 0.15 * Math.sin((t - E.squeezeAt) * 20) : 0;
      for (const a of arrowList) { const d = R + 0.5 + (1 - easeInOutSine(k)) * 4 + 0.3 * Math.sin(t * 6 + a.g2.rotation.x * 3) - squeeze; a.cone.position.y = d; a.shaft.position.y = d + 0.9; }
    }
    // water jet into the new guy's face
    jet.update(t, { from: [9.3, 0.5, -1.3], vel: [0.2, 1.6, 1.25], spread: [0.1, 0.08, 0.1], life: 0.7, t0: E.jet ? E.jet[0] : 0, gravity: 1.2 }, win(E.jet, t));
    // gas in the bay and rising into the cabin
    gas.update(t, { from: [9.5, -0.9, 0], vel: [0.0, 0.25, 0.0], spread: [2.6, 0.3, 1.2], life: 6, t0: E.gas ? E.gas[0] : 0, opacity: 0.1 }, win(E.gas, t));
    gasUp.update(t, { from: [6.5, -0.5, 0], vel: [0, 0.6, 0], spread: [5, 0.5, 1.5], life: 7, t0: E.gasUp ? E.gasUp[0] : 0, opacity: 0.1 }, win(E.gasUp, t));
    drip.update(t, { from: [9.5, -0.05, 0.3], vel: [0, -1.2, 0], spread: [1.5, 0.05, 0.6], life: 0.8, t0: E.drip ? E.drip[0] : 0, gravity: 4 }, win(E.drip, t));
    // pipe: air blast away from camera, flood toward camera
    pipeLight.intensity = mode === 'pipe' ? 3 : 0;
    air.update(t, { from: [0, 0, 18], vel: [0, 0, -30], spread: [0.5, 0.5, 2], life: 1.3, t0: 0 }, win(E.airBlast, t));
    flood.update(t, { from: [0, 0, -21], vel: [0, 0, 22], spread: [0.55, 0.55, 1.5], life: 1.6, t0: E.flood ? E.flood[0] : 0 }, win(E.flood, t));
    // surface: planes circling, spray when rising
    for (let k = 0; k < planes.length; k++) {
      const a = t * 0.55 + (k * Math.PI * 2) / 3, r = 15 + k * 3;
      planes[k].position.set(Math.cos(a) * r, 11 + k * 2.5, Math.sin(a) * r);
      planes[k].rotation.set(0, -a - Math.PI, 0); planes[k].rotateX(-0.45);
    }
    spray.update(t, { from: [0, 0.3, 0], vel: [0, 3.5, 0], spread: [14, 1.2, 2.4], life: 1.2, t0: E.spray ? E.spray[0] : 0, gravity: 5 }, win(E.spray, t));
  };
  return api;
}
