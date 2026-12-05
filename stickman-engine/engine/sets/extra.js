// Extra sets placed far from the station in the same scene: office (x = 200) and driver's cab (x = 400).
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

export function buildOffice(scene, X = 200, opts = {}) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const rnd = mulberry32(5);
  const floor = plane(14, 10, paintedMat({ base: '#a8743f', pattern: 'planks', cells: [8], rep: [3, 3], seed: 41 }, { roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallMat = paintedMat({ base: '#e7dcc6', dabs: 900, rep: [3, 1], seed: 42, grime: 0.4, cracks: 1 });
  const back = plane(14, 5, wallMat); at(back, 0, 2.5, -3); g.add(back);
  const left = plane(10, 5, wallMat); left.rotation.y = Math.PI / 2; at(left, -5, 2.5, 2, Math.PI / 2); g.add(left);
  const right = plane(10, 5, wallMat); at(right, 5, 2.5, 2, -Math.PI / 2); g.add(right);
  const ceil = plane(14, 10, paintedMat({ base: '#f1ece2', pattern: 'tiles', cells: [6, 6], rep: [3, 2], seed: 43, grime: 0.1 }));
  ceil.rotation.x = Math.PI / 2; at(ceil, 0, 4.2, 2); g.add(ceil);
  const wainscot = plane(14, 1.0, paintedMat({ base: '#2f5fd0', dabs: 400, rep: [3, 1], seed: 44 })); at(wainscot, 0, 0.5, -2.98); g.add(wainscot);
  // window with city view (emissive painted sky + buildings)
  const win = document.createElement('canvas'); win.width = 1024; win.height = 640;
  { const c = win.getContext('2d'); const gr = c.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#7fb6ee'); gr.addColorStop(1, '#f3e1c2'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 14; i++) { const x = i * 80 + rnd() * 30, hh = 160 + rnd() * 320; c.fillStyle = ['#8fa3bf', '#a9b8cc', '#7c8fae'][i % 3]; c.fillRect(x, 640 - hh, 70, hh); c.fillStyle = '#e8eef7'; for (let y = 640 - hh + 20; y < 620; y += 40) for (let k = 0; k < 3; k++) c.fillRect(x + 8 + k * 22, y, 12, 18); } }
  const winTex = new THREE.CanvasTexture(win); winTex.colorSpace = THREE.SRGBColorSpace;
  const glass = plane(3.6, 2.2, new THREE.MeshStandardMaterial({ map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.8 })); at(glass, 2.2, 2.4, -2.97); g.add(glass);
  const frameMat = paintedMat({ base: '#f4f1ea', dabs: 100, seed: 45 });
  for (const [w, h, x, y] of [[3.9, 0.15, 2.2, 3.55], [3.9, 0.15, 2.2, 1.25], [0.15, 2.4, 0.3, 2.4], [0.15, 2.4, 4.1, 2.4], [0.1, 2.2, 2.2, 2.4]]) { const f = rbox(w, h, 0.12, frameMat, 0.03); at(f, x, y, -2.92); g.add(f); }
  // desk + monitor + papers + mug
  const wood = paintedMat({ base: '#6b4a2e', pattern: 'planks', cells: [4], seed: 46 });
  const desk = rbox(2.8, 0.12, 1.2, wood, 0.04); at(desk, 0, 0.82, -0.4); g.add(desk); inkOutline(desk, 1.01, 0.8);
  for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.1], [1.3, 0.1]]) { const l = rbox(0.1, 0.8, 0.1, wood, 0.02); at(l, x, 0.4, z); g.add(l); }
  const mon = rbox(0.9, 0.55, 0.06, paintedMat({ base: '#20242c', dabs: 50, seed: 47 }), 0.03); at(mon, -0.6, 1.25, -0.75); g.add(mon);
  const scr = sign(0.8, 0.45, { w: 512, h: 288, bg: '#1d2b4a', lines: opts.monitor || [{ text: 'ATTENDANCE', size: 46, y: 70 }, { text: 'Pip: LATE?', size: 60, y: 170, color: '#ffb347' }] }, 0.9);
  at(scr, -0.6, 1.25, -0.715); g.add(scr);
  const paperMat = paintedMat({ base: '#fbf8f0', dabs: 40, seed: 48 });
  for (let i = 0; i < 5; i++) { const p = plane(0.3, 0.4, paperMat); p.rotation.x = -Math.PI / 2; p.rotation.z = rnd() - 0.5; at(p, 0.3 + rnd() * 0.6, 0.885 + i * 0.002, -0.5 + rnd() * 0.3); g.add(p); }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.15, 16), paintedMat({ base: '#d9342b', dabs: 30, seed: 49 })); at(mug, 1.0, 0.96, -0.2); mug.castShadow = true; g.add(mug);
  // wall clock, posters, filing cabinet, plant, ceiling lights
  const clockFace = sign(0.7, 0.7, { w: 256, h: 256, bg: '#ffffff', fg: '#231a17', lines: [{ text: '9:00', size: 70, y: 130 }], border: '#231a17' });
  at(clockFace, -2.4, 3.2, -2.97); g.add(clockFace);
  const poster = sign(1.3, 1.7, { w: 400, h: 520, bg: '#f5c518', fg: '#231a17', lines: [{ text: 'BE ON', size: 80, y: 180 }, { text: 'TIME.', size: 80, y: 280 }, { text: 'every time.', size: 40, y: 380, weight: 600 }], border: '#231a17', seed: 9 });
  at(poster, -3.8, 2.4, -2.97); g.add(poster);
  const cab = rbox(0.8, 1.4, 0.6, paintedMat({ base: '#9aa0a8', pattern: 'panels', cells: [1], seed: 50 }), 0.04); at(cab, 4.2, 0.7, -2.5); g.add(cab);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.45, 16), paintedMat({ base: '#6b4a2e', dabs: 60, seed: 51 })); at(pot, -4.2, 0.22, -2.3); g.add(pot);
  const leaf = paintedMat({ base: '#4caf50', dabs: 100, seed: 52 });
  for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2 + rnd() * 0.1, 10, 8), leaf); at(l, -4.2 + (rnd() - 0.5) * 0.4, 0.7 + rnd() * 0.7, -2.3 + (rnd() - 0.5) * 0.4); l.castShadow = true; g.add(l); }
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff2d6', emissiveIntensity: 2 });
  for (const x of [-2, 2]) { const l = rbox(1.6, 0.06, 0.4, lampMat, 0.02); at(l, x, 4.15, 0); l.castShadow = false; g.add(l); }
  const key = new THREE.PointLight('#fff1dc', 18, 14, 1.6); key.position.set(1, 3.6, 1.5); g.add(key);
  return { root: g, origin: new THREE.Vector3(X, 0, 0) };
}

export function buildCab(scene, X = 400) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const rnd = mulberry32(8);
  // outside world: ground, track running to -Z, signal posts, fence, hills
  const grass = plane(60, 120, paintedMat({ base: '#7fae5a', pattern: 'concrete', rep: [12, 24], seed: 61, grime: 0.1 }, { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; at(grass, 0, -0.01, -50); g.add(grass);
  const ballast = plane(3.2, 120, paintedMat({ base: '#8a7564', pattern: 'concrete', rep: [1, 30], seed: 62 }, { roughness: 1 })); ballast.rotation.x = -Math.PI / 2; at(ballast, 0, 0.0, -50); g.add(ballast);
  const steel = paintedMat({ base: '#5b6670', dabs: 80, seed: 63 }, { metalness: 0.4, roughness: 0.4 });
  for (const x of [-0.75, 0.75]) { const r = rbox(0.1, 0.12, 120, steel, 0.02); at(r, x, 0.08, -50); g.add(r); }
  const wood = paintedMat({ base: '#6b4a2e', pattern: 'planks', cells: [3], seed: 64 });
  for (let z = 2; z > -110; z -= 1.1) { const s = rbox(2.4, 0.08, 0.26, wood, 0.02); at(s, 0, 0.03, z); g.add(s); }
  const signals = [];
  for (const z of [-14, -46]) {
    const post = rbox(0.18, 3.6, 0.18, steel, 0.04); at(post, 2.0, 1.8, z); g.add(post);
    const head = rbox(0.55, 1.2, 0.35, paintedMat({ base: '#20242c', dabs: 40, seed: 65 }), 0.08); at(head, 2.0, 3.6, z); g.add(head); inkOutline(head, 1.04, 0.9);
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: '#2a1a1a', emissive: '#ff3b30', emissiveIntensity: 0 })); at(red, 2.0, 3.95, z + 0.18); g.add(red);
    const grn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: '#0f3010', emissive: '#4cff6a', emissiveIntensity: 6 })); at(grn, 2.0, 3.3, z + 0.18); g.add(grn);
    signals.push(grn);
  }
  for (let i = 0; i < 30; i++) { const p = rbox(0.08, 1.0, 0.08, wood, 0.02); at(p, -3.2, 0.5, 2 - i * 4); g.add(p); }
  const hillMat = paintedMat({ base: '#6f9c56', dabs: 600, seed: 66, grime: 0 });
  for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(8 + rnd() * 6, 20, 12), hillMat); h.scale.y = 0.35; at(h, -25 + i * 10 + rnd() * 4, -1, -90 - rnd() * 10); g.add(h); }
  // cab interior: floor, side walls, roof, windshield frame, console
  const inMat = paintedMat({ base: '#d6d9de', dabs: 500, seed: 67, grime: 0.4 });
  const cabG = new THREE.Group(); at(cabG, 0, 1.0, 3.2); g.add(cabG);
  const floor = rbox(3.0, 0.1, 3.0, paintedMat({ base: '#3f4650', pattern: 'tiles', cells: [6, 6], seed: 68 }), 0.02); at(floor, 0, 0, 0); cabG.add(floor);
  for (const sx of [-1.5, 1.5]) { const w = rbox(0.1, 2.4, 3.0, inMat, 0.03); at(w, sx, 1.2, 0); cabG.add(w); }
  const roof = rbox(3.0, 0.12, 3.0, inMat, 0.03); at(roof, 0, 2.4, 0); cabG.add(roof);
  const fMat = paintedMat({ base: '#2f8f87', dabs: 200, seed: 69 });
  for (const [w, h, x, y] of [[3.0, 0.35, 0, 2.25], [3.0, 1.05, 0, 0.55], [0.22, 2.4, -1.39, 1.2], [0.22, 2.4, 1.39, 1.2], [0.08, 1.3, 0, 1.55]]) { const f = rbox(w, h, 0.18, fMat, 0.04); at(f, x, y, -1.45); cabG.add(f); }
  const console = rbox(2.6, 0.18, 0.8, paintedMat({ base: '#20242c', dabs: 100, seed: 70 }), 0.05); console.rotation.x = 0.35; at(console, 0, 1.12, -1.05); cabG.add(console);
  const dialTex = signTexture({ w: 512, h: 160, bg: '#20242c', fg: '#6fd3ff', lines: [{ text: '62 km/h   ● ATS   9:44:20', size: 44, y: 80 }] });
  const dial = plane(1.6, 0.5, new THREE.MeshStandardMaterial({ map: dialTex, emissive: 0xffffff, emissiveMap: dialTex, emissiveIntensity: 0.9 }));
  dial.rotation.x = -1.22; at(dial, 0, 1.23, -1.0); cabG.add(dial);
  const lever = rbox(0.08, 0.4, 0.08, steel, 0.02); lever.rotation.x = -0.4; at(lever, 0.8, 1.35, -0.9); cabG.add(lever);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), paintedMat({ base: '#d9342b', dabs: 20, seed: 71 })); at(knob, 0.8, 1.55, -0.98); cabG.add(knob);
  const tag = sign(0.8, 0.22, { w: 512, h: 140, bg: '#f5c518', fg: '#231a17', lines: [{ text: 'POINT & CALL', size: 70, y: 74 }] }); at(tag, -0.9, 2.0, -1.34); cabG.add(tag);
  return { root: g, origin: new THREE.Vector3(X, 0, 0), signals };
}
