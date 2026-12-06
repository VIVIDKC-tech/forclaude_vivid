// 1940s Raytheon lab at x = 1400 (local coords below). Main bench along x at z = -1.5 (top y = 0.92),
// magnetron on the bench at (0.4, 0.92, -1.6) with its waveguide horn firing toward -x (popcorn/egg side).
// Radarange showroom corner at (5, 0, 1.5). Water-molecule zone (dark void) at local x = 40.
// Patent / chocolate insert table at (-4.5, 0, 1.2). Events come from film.labEvents (absolute seconds).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintedMat, inkOutline, signTexture } from '../painted.js';
import { mulberry32, clamp, easeInOutSine } from '../util.js';

function rbox(w, h, d, mat, bevel = 0.03) {
  const r = Math.min(w, h, d) * 0.5 - 0.001;
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, r)), mat);
  m.castShadow = m.receiveShadow = true; return m;
}
const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };
function cyl(rt, rb, h, mat, seg = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; }
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
function sign(w, h, o, emissive = 0) {
  const tex = signTexture(o);
  return plane(w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: emissive ? 0xffffff : 0, emissiveMap: emissive ? tex : null, emissiveIntensity: emissive }));
}
function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const DOT = softDot();
const win = (w, t) => !!w && t >= w[0] && t <= w[1];

export function buildLab(scene, X = 1400) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const api = { g };
  const M = {
    floor: paintedMat({ base: '#8a8378', pattern: 'concrete', rep: [4, 3], seed: 401, grime: 0.5 }, { roughness: 0.85 }),
    brick: paintedMat({ base: '#9a5a44', pattern: 'bricks', cells: [10, 20], rep: [3, 1.5], seed: 402, grime: 0.4 }, { roughness: 0.9 }),
    cream: paintedMat({ base: '#d9d0b8', dabs: 400, seed: 403, grime: 0.3 }, { roughness: 0.85 }),
    green: paintedMat({ base: '#5f7a64', dabs: 300, seed: 404, grime: 0.3 }, { roughness: 0.8 }),
    wood: paintedMat({ base: '#8a5a34', pattern: 'planks', cells: [6], rep: [2, 1], seed: 405 }, { roughness: 0.7 }),
    steel: paintedMat({ base: '#7d8790', dabs: 120, seed: 406, grime: 0.3 }, { roughness: 0.4, metalness: 0.55 }),
    steelDark: paintedMat({ base: '#30373e', dabs: 80, seed: 407 }, { roughness: 0.45, metalness: 0.5 }),
    copper: paintedMat({ base: '#c06a3a', dabs: 60, seed: 408 }, { roughness: 0.3, metalness: 0.8 }),
    red: paintedMat({ base: '#b82a22', dabs: 60, seed: 409 }, { roughness: 0.45, metalness: 0.2 }),
    enamel: paintedMat({ base: '#e8e2cf', dabs: 120, seed: 410 }, { roughness: 0.35, metalness: 0.1 }),
    paper: new THREE.MeshStandardMaterial({ color: '#c9a46a', roughness: 0.9 }),
  };

  // ---------------- Room ----------------
  const floor = plane(16, 12, M.floor); floor.rotation.x = -Math.PI / 2; at(floor, 0, 0, 0); g.add(floor);
  const back = plane(16, 6, M.brick); at(back, 0, 3, -5); g.add(back);
  const wains = plane(16, 1.2, M.green); at(wains, 0, 0.6, -4.99); g.add(wains);
  const left = plane(12, 6, M.brick); at(left, -8, 3, 1, Math.PI / 2); g.add(left);
  const right = plane(12, 6, M.cream); at(right, 8, 3, 1, -Math.PI / 2); g.add(right);
  const ceil = plane(16, 12, M.steelDark); ceil.rotation.x = Math.PI / 2; at(ceil, 0, 5, 1); g.add(ceil);
  // tall factory windows on the back wall (cool daylight)
  const paneMat = new THREE.MeshStandardMaterial({ color: '#cfe4f2', emissive: '#bcdcf0', emissiveIntensity: 0.55, roughness: 0.2 });
  for (const wx of [-5, -1.5, 2]) {
    const fr = rbox(2.2, 2.6, 0.12, M.steelDark, 0.02); at(fr, wx, 3.0, -4.95); g.add(fr);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const p = plane(0.62, 0.56, paneMat); at(p, wx - 0.68 + i * 0.68, 2.05 + j * 0.62, -4.87); g.add(p); }
  }
  const wallSign = sign(3.4, 0.6, { w: 1100, h: 200, bg: '#1f2a3a', fg: '#f4e7c4', lines: [{ text: 'RAYTHEON', size: 140, y: 108 }] });
  at(wallSign, 5.2, 3.6, -4.9); g.add(wallSign);
  const danger = sign(0.9, 0.6, { w: 600, h: 400, bg: '#f2d03a', fg: '#1a1a1a', border: '#1a1a1a', lines: [{ text: 'DANGER', size: 110, y: 150 }, { text: 'HIGH VOLTAGE', size: 62, y: 290 }] });
  at(danger, 2.6, 1.95, -1.99); g.add(danger);

  // hanging lamps (warm pools)
  api.lamps = [];
  for (const lx of [-3.5, 0.2, 4.0]) {
    const shade = cyl(0.08, 0.38, 0.28, M.green, 20); at(shade, lx, 3.6, -0.8); g.add(shade);
    const cord = cyl(0.01, 0.01, 1.3, M.steelDark, 6); at(cord, lx, 4.35, -0.8); g.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffd98a', emissiveIntensity: 3 })); at(bulb, lx, 3.47, -0.8); g.add(bulb);
    const pl = new THREE.PointLight('#ffd49a', 9, 9, 1.4); pl.position.set(lx, 3.3, -0.8); pl.castShadow = lx === 0.2; if (pl.castShadow) pl.shadow.mapSize.set(1024, 1024); g.add(pl); api.lamps.push(pl);
  }
  const daylight = new THREE.PointLight('#bcd6ff', 6, 14, 1.2); daylight.position.set(-1.5, 3, -3.5); g.add(daylight);

  // ---------------- Main bench ----------------
  const top = rbox(6.4, 0.08, 1.0, M.wood, 0.02); at(top, 0, 0.88, -1.6); g.add(top);
  for (const [lx, lz] of [[-3.05, -2.0], [3.05, -2.0], [-3.05, -1.2], [3.05, -1.2]]) { const l = rbox(0.08, 0.86, 0.08, M.steelDark, 0.01); at(l, lx, 0.43, lz); g.add(l); }
  const shelf = rbox(6.2, 0.04, 0.8, M.steelDark, 0.01); at(shelf, 0, 0.25, -1.6); g.add(shelf);
  for (let i = 0; i < 4; i++) { const b = rbox(0.35, 0.3, 0.3, i % 2 ? M.steel : M.green, 0.03); at(b, -2.6 + i * 0.6, 0.42, -1.7); g.add(b); }
  // bench clutter: meters, tubes, a notebook
  for (const [mx, col] of [[2.2, '#1f2a3a'], [-2.6, '#2d3a2e']]) {
    const meter = rbox(0.42, 0.34, 0.26, M.steelDark, 0.03); at(meter, mx, 1.09, -1.85); g.add(meter);
    const face = sign(0.32, 0.22, { w: 320, h: 220, bg: '#f4efe0', fg: col, lines: [{ text: '◠', size: 160, y: 140 }] }); at(face, mx, 1.12, -1.715); g.add(face);
  }
  const book = rbox(0.3, 0.03, 0.22, M.red, 0.01); at(book, -1.9, 0.935, -1.35, 0.3); g.add(book);

  // ---------------- Magnetron (hero prop) ----------------
  const mag = new THREE.Group(); at(mag, 0.4, 0.92, -1.6); g.add(mag); api.mag = mag;
  const body = cyl(0.17, 0.17, 0.22, M.copper, 32); body.position.y = 0.2; mag.add(body); inkOutline(body, 1.04, 0.9);
  for (let i = 0; i < 7; i++) { const fin = cyl(0.26, 0.26, 0.012, M.copper, 32); fin.position.y = 0.11 + i * 0.03; mag.add(fin); }
  const horseshoe = new THREE.Group(); mag.add(horseshoe);
  for (const sz of [-1, 1]) { const leg = rbox(0.12, 0.5, 0.1, M.red, 0.03); leg.position.set(0, 0.27, sz * 0.3); horseshoe.add(leg); inkOutline(leg, 1.05, 0.9); }
  const yoke = rbox(0.12, 0.12, 0.72, M.red, 0.04); yoke.position.set(0, 0.56, 0); horseshoe.add(yoke); inkOutline(yoke, 1.05, 0.9);
  const ant = cyl(0.025, 0.025, 0.22, M.steel, 10); ant.position.set(0, 0.42, 0); mag.add(ant);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), M.steel); dome.position.set(0, 0.54, 0); mag.add(dome);
  // waveguide arm + horn facing -x
  const guide = rbox(0.5, 0.1, 0.16, M.steel, 0.01); guide.position.set(-0.38, 0.2, 0); mag.add(guide);
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 0.3, 4, 1, true), M.steel); horn.rotation.z = Math.PI / 2; horn.rotation.x = Math.PI / 4; horn.position.set(-0.76, 0.2, 0); horn.castShadow = true; mag.add(horn); inkOutline(horn, 1.04, 0.9);
  // glow core: emissive ring + point light (the hum)
  const coreMat = new THREE.MeshStandardMaterial({ color: '#ffb36b', emissive: '#ff8a3a', emissiveIntensity: 0, roughness: 0.3 });
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 40), coreMat); core.rotation.x = Math.PI / 2; core.position.y = 0.2; mag.add(core);
  const magLight = new THREE.PointLight('#ff9a50', 0, 3.2, 1.6); magLight.position.set(0, 0.35, 0.25); mag.add(magLight);
  // power cable to the cabinet
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 0.98, -1.75), new THREE.Vector3(1.4, 0.95, -1.95), new THREE.Vector3(2.2, 0.7, -2.1), new THREE.Vector3(2.6, 0.9, -2.2)]), 30, 0.025, 8), M.steelDark);
  g.add(cable);
  const cab = rbox(0.9, 1.9, 0.6, M.green, 0.05); at(cab, 3.1, 0.95, -2.25); g.add(cab);
  api.cabLamps = [];
  for (let i = 0; i < 3; i++) {
    const dial = cyl(0.09, 0.09, 0.03, M.enamel, 20); dial.rotation.x = Math.PI / 2; at(dial, 2.85 + i * 0.25, 1.45, -1.94); g.add(dial);
    const lm = new THREE.MeshStandardMaterial({ color: i === 0 ? '#ff3a2a' : '#5cff6a', emissive: i === 0 ? '#ff3a2a' : '#5cff6a', emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), lm); at(lamp, 2.85 + i * 0.25, 1.2, -1.94); g.add(lamp); api.cabLamps.push(lm);
  }

  // radar dish in the back corner
  const dpts = []; for (let k = 0; k <= 16; k++) { const r = (k / 16) * 1.1; dpts.push(new THREE.Vector2(r, (r * r) / 1.6)); }
  const dishMat = paintedMat({ base: '#b8c0c6', dabs: 120, seed: 411, grime: 0.3 }, { roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide });
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dpts, 40), dishMat); dish.rotation.x = Math.PI / 2 - 0.55; at(dish, -6.0, 2.4, -3.6); dish.rotation.z = 0.35; dish.castShadow = true; g.add(dish); inkOutline(dish, 1.02, 0.8);
  const feed = cyl(0.03, 0.03, 0.75, M.steelDark, 8); feed.rotation.x = Math.PI / 2 - 0.55; at(feed, -6.0 - 0.12, 2.4 + 0.27, -3.6 + 0.38); feed.rotation.z = 0.35; g.add(feed);
  const stand = cyl(0.08, 0.14, 2.3, M.steelDark, 12); at(stand, -6.0, 1.15, -3.75); g.add(stand);

  // ---------------- Popcorn + egg ----------------
  const bag = rbox(0.2, 0.26, 0.14, M.paper, 0.02); at(bag, -0.75, 1.05, -1.5, 0.2); g.add(bag); inkOutline(bag, 1.04, 0.8);
  const kernelMat = new THREE.MeshStandardMaterial({ color: '#f2c53a', roughness: 0.5 });
  const popMat = new THREE.MeshStandardMaterial({ color: '#fbf4de', roughness: 0.9 });
  const NP = 70, rnd = mulberry32(77);
  const pops = [];
  for (let i = 0; i < NP; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.011, 1), kernelMat); m.castShadow = true; m.userData.sc = [0.8 + rnd() * 0.5, 0.7 + rnd() * 0.5, 0.8 + rnd() * 0.5];
    const home = [-0.75 + (rnd() - 0.5) * 0.5, 0.94, -1.5 + (rnd() - 0.5) * 0.4];
    m.position.set(...home); g.add(m);
    pops.push({ m, home, delay: rnd() * 2.0, vx: (rnd() - 0.5) * 1.2, vy: 1.4 + rnd() * 1.6, vz: 0.2 + rnd() * 0.9, spin: rnd() * 10 });
  }
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), M.enamel.clone()); egg.material.color.set('#f7efe0');
  egg.scale.set(1, 1.3, 1); at(egg, -0.35, 1.0, -1.25); egg.castShadow = true; g.add(egg); inkOutline(egg, 1.06, 0.9); api.egg = egg;
  const eggCup = cyl(0.05, 0.035, 0.06, M.enamel, 16); at(eggCup, -0.35, 0.95, -1.25); g.add(eggCup);
  // egg burst spray (yolk + white), toward +z (coworker side)
  function spray(n, color, size, seed) {
    const r = mulberry32(seed), pos = new Float32Array(n * 3), ph = [];
    for (let i = 0; i < n; i++) ph.push([r() * 2 - 1, r(), r() * 2 - 1, 0.6 + r() * 0.8]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: DOT, color, transparent: true, depthWrite: false })); pts.frustumCulled = false; pts.visible = false; g.add(pts);
    return { pts, update(t, t0, from, dir) {
      const age = t - t0; pts.visible = age >= 0 && age < 1.6; if (!pts.visible) return;
      for (let i = 0; i < n; i++) { const [a, b, c, sp] = ph[i]; const s = Math.min(age, 0.9);
        pos[i * 3] = from[0] + (dir[0] + a * 0.9) * s * sp; pos[i * 3 + 1] = from[1] + (dir[1] + b * 1.2) * s * sp - 3.0 * s * s; pos[i * 3 + 2] = from[2] + (dir[2] + c * 0.6) * s * sp; }
      geo.attributes.position.needsUpdate = true; pts.material.opacity = clamp(1.6 - age, 0, 1);
    } };
  }
  const yolk = spray(60, '#ffc21a', 0.07, 81), white = spray(80, '#fbf6ea', 0.06, 82);

  // ---------------- Waves (invisible made visible) ----------------
  const waveMat = new THREE.MeshBasicMaterial({ color: '#5fe0ff', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const waves = [];
  for (let i = 0; i < 7; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), waveMat.clone()); w.rotation.y = Math.PI / 2; w.visible = false; g.add(w); waves.push(w); }
  const HORN = new THREE.Vector3(0.4 - 0.9, 1.12, -1.6);

  // ---------------- Chocolate bar insert + patent + metal box (side table) ----------------
  const table = rbox(1.8, 0.06, 1.0, M.wood, 0.02); at(table, -4.5, 0.86, 1.2); g.add(table);
  for (const [lx, lz] of [[-5.3, 0.8], [-3.7, 0.8], [-5.3, 1.6], [-3.7, 1.6]]) { const l = rbox(0.06, 0.84, 0.06, M.steelDark, 0.01); at(l, lx, 0.42, lz); g.add(l); }
  const choc = new THREE.Group(); at(choc, -4.9, 0.9, 1.35, 0.25); g.add(choc); api.choc = choc;
  const bar = rbox(0.26, 0.03, 0.1, new THREE.MeshStandardMaterial({ color: '#4e2a16', roughness: 0.35 }), 0.008); bar.position.y = 0.02; choc.add(bar);
  const wrap = rbox(0.09, 0.036, 0.106, new THREE.MeshStandardMaterial({ color: '#c2281e', roughness: 0.5 }), 0.008); wrap.position.set(0.1, 0.02, 0); choc.add(wrap);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({ color: '#5a321c', roughness: 0.15, metalness: 0.1 })); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.03, 0.004, 0); pool.scale.setScalar(0.01); choc.add(pool);
  const patent = sign(0.62, 0.8, { w: 620, h: 800, bg: '#f3ecd8', fg: '#2a2420', lines: [
    { text: 'UNITED STATES PATENT OFFICE', size: 34, y: 70 }, { text: 'METHOD OF TREATING', size: 50, y: 170 }, { text: 'FOODSTUFFS', size: 50, y: 230 },
    { text: 'Percy L. Spencer', size: 40, y: 330 }, { text: 'Application October 8, 1945', size: 30, y: 400 }, { text: '— Fig. 1 —', size: 30, y: 500 }] });
  patent.rotation.x = -Math.PI / 2; at(patent, -4.25, 0.895, 1.15); patent.rotation.z = -0.12; g.add(patent);
  const stampMat = new THREE.MeshBasicMaterial({ map: signTexture({ w: 512, h: 256, bg: 'rgba(0,0,0,0)', fg: '#c8221c', border: '#c8221c', lines: [{ text: 'FILED', size: 110, y: 160 }] }), transparent: true, opacity: 0, depthWrite: false });
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), stampMat); stamp.rotation.x = -Math.PI / 2; stamp.rotation.z = 0.3; at(stamp, -4.12, 0.9, 1.4); g.add(stamp);
  // metal box prototype (on the floor by the table)
  const box = new THREE.Group(); at(box, -2.2, 0.92, -1.45, 0.15); g.add(box); api.box = box;
  const shell = rbox(0.5, 0.36, 0.4, M.steel, 0.02); shell.position.y = 0.18; box.add(shell); inkOutline(shell, 1.03, 0.9);
  const doorPiv = new THREE.Group(); doorPiv.position.set(-0.25, 0.18, 0.205); box.add(doorPiv);
  const door = rbox(0.5, 0.34, 0.02, M.steelDark, 0.01); door.position.set(0.25, 0, 0); doorPiv.add(door);
  const knob = cyl(0.02, 0.02, 0.03, M.enamel, 10); knob.rotation.x = Math.PI / 2; knob.position.set(0.46, 0, 0.02); doorPiv.add(knob);

  // ---------------- Radarange (1947) ----------------
  const rr = new THREE.Group(); at(rr, 5.2, 0, 1.4, -0.45); g.add(rr); api.rr = rr;
  const rrBody = rbox(0.95, 1.95, 0.75, M.enamel, 0.06); rrBody.position.y = 0.975; rr.add(rrBody); inkOutline(rrBody, 1.015, 0.9);
  const rrDoor = rbox(0.7, 0.55, 0.04, M.steel, 0.02); rrDoor.position.set(0, 1.05, 0.39); rr.add(rrDoor);
  const rrWin = plane(0.48, 0.3, new THREE.MeshStandardMaterial({ color: '#1a1e22', emissive: '#ffb060', emissiveIntensity: 0, roughness: 0.2 })); rrWin.position.set(0, 1.07, 0.413); rr.add(rrWin); api.rrWin = rrWin;
  const rrPlate = sign(0.82, 0.2, { w: 820, h: 200, bg: '#1f2a3a', fg: '#f4e7c4', lines: [{ text: 'RADARANGE', size: 120, y: 112 }] }); rrPlate.position.set(0, 1.7, 0.38); rr.add(rrPlate);
  const rrBadge = sign(0.4, 0.09, { w: 400, h: 90, bg: '#b82a22', fg: '#ffffff', lines: [{ text: 'RAYTHEON', size: 60, y: 56 }] }); rrBadge.position.set(0, 0.32, 0.38); rr.add(rrBadge);
  for (let i = 0; i < 3; i++) { const d = cyl(0.05, 0.05, 0.03, M.steelDark, 16); d.rotation.x = Math.PI / 2; d.position.set(-0.2 + i * 0.2, 0.62, 0.39); rr.add(d); }
  for (let i = 0; i < 6; i++) { const v = rbox(0.6, 0.015, 0.02, M.steelDark, 0.005); v.position.set(0, 1.42 + i * 0.035, 0.38); rr.add(v); }

  // ---------------- Molecule zone (local x = 40): dark void with water molecules ----------------
  const mz = new THREE.Group(); at(mz, 40, 1.5, 0); g.add(mz); api.mz = mz;
  const mzLight = new THREE.PointLight('#bfe8ff', 0, 12, 1.2); mzLight.position.set(0, 2, 4); mz.add(mzLight);
  const oMat = new THREE.MeshStandardMaterial({ color: '#e8453a', roughness: 0.35, emissive: '#3a0806', emissiveIntensity: 0.4 });
  const hMat = new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.35 });
  const mols = []; const mr = mulberry32(91);
  for (let i = 0; i < 26; i++) {
    const mol = new THREE.Group();
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), oMat); mol.add(o); inkOutline(o, 1.06, 0.9);
    for (const sg of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), hMat); h.position.set(sg * 0.15, -0.12, 0); mol.add(h); inkOutline(h, 1.08, 0.9); }
    const home = new THREE.Vector3((mr() - 0.5) * 3.2, (mr() - 0.5) * 4.4, (mr() - 0.5) * 2.0);
    mol.position.copy(home); mol.rotation.set(mr() * 6, mr() * 6, mr() * 6); mz.add(mol);
    mols.push({ mol, home, ph: mr() * 100, rs: [mr() * 2 - 1, mr() * 2 - 1, mr() * 2 - 1] });
  }
  // kernel outline ring around the molecules
  const shellRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 8, 64), new THREE.MeshStandardMaterial({ color: '#f2c53a', emissive: '#8a6a10', emissiveIntensity: 0.6 }));
  shellRing.scale.set(0.8, 1.05, 1); at(shellRing, 0, 0, -1.2); mz.add(shellRing);

  const mkSky = (stops) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const ctx = c.getContext('2d'); const gr = ctx.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); ctx.fillStyle = gr; ctx.fillRect(0, 0, 16, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  api.skies = { lab: mkSky([[0, '#2a241e'], [1, '#14110e']]), void: mkSky([[0, '#0a1a2c'], [1, '#02060c']]) };

  // ---------------- Per-frame update ----------------
  api.update = (t, film, L, shot) => {
    const E = film.labEvents || {};
    const mode = shot.labMode || L.lab || 'lab';
    // hum: magnetron glow pulses while on
    const on = win(E.magOn, t) || (E.magOn && E.magOn.length === 1 && t >= E.magOn[0]);
    const hum = on ? 0.75 + 0.25 * Math.sin(t * 2 * Math.PI * 7.5) * Math.sin(t * 2 * Math.PI * 1.3) : 0;
    coreMat.emissiveIntensity = on ? 2.5 + 2 * hum : 0;
    magLight.intensity = on ? 3 + 3 * hum : 0;
    api.cabLamps[0].emissiveIntensity = on ? 3 : 0.2; api.cabLamps[1].emissiveIntensity = on ? 2.5 : 0.2; api.cabLamps[2].emissiveIntensity = on ? (Math.floor(t * 3) % 2 ? 2.5 : 0.3) : 0.2;
    for (const l of api.lamps) l.intensity = mode === 'lab-dim' ? 2.5 : 9;
    // waves out of the horn
    const wOn = win(E.waves, t);
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i]; w.visible = wOn; if (!wOn) continue;
      const a = ((t - E.waves[0]) * 1.1 + i / waves.length) % 1;
      w.position.set(HORN.x - a * 1.4, HORN.y, HORN.z); w.scale.setScalar(0.08 + a * 0.55); w.material.opacity = 0.95 * (1 - a) * clamp((t - E.waves[0]) / 0.3, 0, 1);
    }
    // popcorn: kernels hop, then pop (swap to white puff, scale up) and fly across the bench
    const P0 = E.popcorn ? E.popcorn[0] : 1e9;
    for (const p of pops) {
      const age = t - P0 - p.delay;
      if (age < 0) { const j = t > P0 - 0.0 && t >= P0 ? 0.004 : 0; p.m.position.set(p.home[0], p.home[1] + (age > -0.5 && t >= P0 ? Math.abs(Math.sin(t * 40 + p.spin)) * 0.02 : 0), p.home[2]); p.m.material = kernelMat; p.m.scale.setScalar(1); p.m.visible = !E.popcornHide || t < E.popcornHide; continue; }
      p.m.material = popMat; p.m.scale.set(2.3 * p.m.userData.sc[0], 2.3 * p.m.userData.sc[1], 2.3 * p.m.userData.sc[2]);
      const s = Math.min(age, 1.2);
      let y = p.home[1] + p.vy * s - 4.0 * s * s; if (y < 0.94) y = 0.94;
      p.m.position.set(p.home[0] + p.vx * s, y, p.home[2] + p.vz * s * 0.6);
      p.m.rotation.set(p.spin * s, p.spin * 0.7 * s, 0);
      p.m.visible = !E.popcornHide || t < E.popcornHide;
    }
    // egg: tremble -> swell -> burst
    const tr = E.eggTremble ?? 1e9, sw = E.eggSwell ?? 1e9, bu = E.eggBurst ?? 1e9;
    const swell = t >= sw ? easeInOutSine(clamp((t - sw) / Math.max(0.1, bu - sw), 0, 1)) : 0;
    const shake = t >= tr && t < bu ? (0.004 + swell * 0.01) : 0;
    egg.visible = t < bu;
    egg.position.set(-0.35 + Math.sin(t * 71) * shake, 1.0 + 0.06 * swell + Math.abs(Math.sin(t * 53)) * shake, -1.25 + Math.cos(t * 63) * shake);
    egg.scale.set(1 + 0.5 * swell, 1.3 + 0.55 * swell, 1 + 0.5 * swell);
    const from = [-0.35, 1.05, -1.25], dir = E.eggDir || [0.3, 1.2, 2.2];
    yolk.update(t, bu, from, dir); white.update(t, bu, from, dir);
    // chocolate melt
    const cm = E.chocMelt ? clamp((t - E.chocMelt[0]) / (E.chocMelt[1] - E.chocMelt[0]), 0, 1) : 0;
    bar.scale.set(1 + 0.2 * cm, 1 - 0.45 * cm, 1 + 0.25 * cm); bar.position.y = 0.02 - 0.01 * cm; pool.scale.setScalar(0.01 + 1.25 * cm);
    patent.visible = stamp.visible = t >= (E.patentShow ?? 0);
    box.visible = t >= (E.boxShow ?? 0);
    // box door + patent stamp
    doorPiv.rotation.y = E.boxClose != null ? -1.6 * (1 - easeInOutSine(clamp((t - E.boxClose) / 0.35, 0, 1))) : -1.6;
    const st = E.stamp != null ? clamp((t - E.stamp) / 0.12, 0, 1) : 0;
    stampMat.opacity = st; stamp.scale.setScalar(1 + 0.6 * (1 - st));
    // radarange window glow
    rrWin.material.emissiveIntensity = E.rrOn != null && t >= E.rrOn ? 1.4 + 0.3 * Math.sin(t * 9) : 0;
    // molecules: idle drift, violent jiggle when shaking
    const jig = E.jiggle ? clamp((t - E.jiggle[0]) / 0.4, 0, 1) * (t <= E.jiggle[1] ? 1 : 0) : 0;
    mzLight.intensity = mode === 'void' ? 14 : 0;
    for (const m of mols) {
      const a = 0.05 + jig * 0.12, f = 1 + jig * 7;
      m.mol.position.set(m.home.x + Math.sin(t * 3 * f + m.ph) * a, m.home.y + Math.sin(t * 3.7 * f + m.ph * 1.3) * a, m.home.z + Math.sin(t * 2.9 * f + m.ph * 0.7) * a);
      m.mol.rotation.set(m.rs[0] * t * (0.4 + jig * 9), m.rs[1] * t * (0.4 + jig * 9), m.rs[2] * t * (0.3 + jig * 7));
    }
    shellRing.material.emissiveIntensity = 0.6 + jig * 2.5 * (0.5 + 0.5 * Math.sin(t * 30));
  };
  return api;
}
