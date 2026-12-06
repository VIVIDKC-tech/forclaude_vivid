// Toy-world town street for blocky reels. Road runs along -z from the origin toward the town sign.
// Left sidewalk (x < 0) = team L colour, right sidewalk (x > 0) = team R colour.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rb(w, h, d, mat, r = 0.06) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, Math.min(w, h, d) / 2 - 0.001)), mat); m.castShadow = m.receiveShadow = true; return m; }
const std = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function signCanvas(lines, { w = 1024, h = 512, bg = '#ffffff', border = '#232830', radius = 60 } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = border; g.beginPath(); g.roundRect(0, 0, w, h, radius); g.fill();
    g.fillStyle = bg; g.beginPath(); g.roundRect(18, 18, w - 36, h - 36, radius - 14); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of lines) { g.font = `900 ${l.size}px Nunito`; g.fillStyle = l.color || '#232830'; g.fillText(l.text, w / 2, l.y); }
  });
}

export function buildTown(scene, T) {
  const api = { root: new THREE.Group() }; scene.add(api.root); const R = api.root;
  const rnd = rng(11);
  // ground: grass
  const grassTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#49BA4D'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 5000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(80,200,90,0.5)' : 'rgba(40,150,55,0.5)'; g.fillRect(r() * w, r() * h, 3, 5); } }, [60, 60]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std('#ffffff', 0.95, { map: grassTex })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; grass.receiveShadow = true; R.add(grass);
  // asphalt road with speckle and a white centre line
  const asphalt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2E3440'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.08 + r() * 0.12})` : 'rgba(0,0,0,0.2)'; g.fillRect(r() * w, r() * h, 2, 2); } }, [3, 24]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 120), std('#ffffff', 0.9, { map: asphalt })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -40); road.receiveShadow = true; R.add(road);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 120), std('#f2f2f2', 0.6)); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.005, -40); line.receiveShadow = true; R.add(line);
  // sidewalks + curbs
  const paveTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#C3CED7'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,90,100,0.35)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }, [2, 50]);
  for (const sg of [-1, 1]) {
    const sw = rb(3.2, 0.16, 100, std('#ffffff', 0.85, { map: paveTex }), 0.04); sw.position.set(sg * 4.4, 0.08, -35); R.add(sw);
  }
  // team paint splats on each sidewalk and on the road edges
  const splat = (color, seed) => canvasTex(256, 256, (g) => { const r = rng(seed); g.fillStyle = color; g.beginPath(); g.arc(128, 128, 70, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 70 + r() * 40, s = 10 + r() * 22; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, s, 0, 7); g.fill(); } });
  api.splats = [];
  for (let i = 0; i < 18; i++) for (const sg of [-1, 1]) {
    const col = sg < 0 ? T.L.color : T.R.color;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: splat(col, 20 + i * 2 + (sg > 0 ? 1 : 0)), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 }));
    const s = 0.6 + rnd() * 0.9; m.scale.set(s, s, 1); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd() * 6;
    const onRoad = rnd() < 0.35; m.position.set(sg * (onRoad ? 1.7 + rnd() * 0.9 : 3.4 + rnd() * 2.0), onRoad ? 0.008 : 0.165, 6 - i * 3.6 - rnd() * 2); m.receiveShadow = true; R.add(m); api.splats.push(m);
  }
  // shops with striped awnings in team colours
  const shop = (x, z, team, name, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g);
    const wall = rb(4.2, 3.6, 3.2, std('#E9EEF2', 0.8), 0.12); wall.position.y = 1.8; g.add(wall);
    const roof = rb(4.5, 0.35, 3.5, std(team.color, 0.7), 0.1); roof.position.y = 3.75; g.add(roof);
    const win = rb(2.6, 1.3, 0.1, std('#9fc7dc', 0.15, { metalness: 0.2 }), 0.06); win.position.set(0, 1.6, 1.62); g.add(win);
    const stripes = canvasTex(256, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : team.color; c.fillRect(i * 32, 0, 32, h); } });
    const aw = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 1.4), std('#ffffff', 0.7, { map: stripes })); aw.position.set(0, 2.55, 2.2); aw.rotation.x = 0.35; aw.castShadow = true; g.add(aw);
    const sgn = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), std('#ffffff', 0.6, { map: signCanvas([{ text: name, size: 150, y: 140, color: team.color }], { w: 1024, h: 256, radius: 40 }) }));
    sgn.position.set(0, 3.1, 1.62); g.add(sgn);
    return g;
  };
  api.shops = [
    shop(-8.0, -2, T.L, T.L.shop1, Math.PI / 2), shop(-8.0, -9, T.L, T.L.shop2, Math.PI / 2), shop(-8.0, -16, T.L, T.L.shop3, Math.PI / 2),
    shop(8.0, -3, T.R, T.R.shop1, -Math.PI / 2), shop(8.0, -10, T.R, T.R.shop2, -Math.PI / 2), shop(8.0, -17, T.R, T.R.shop3, -Math.PI / 2),
  ];
  // blob trees
  const leaf = std('#3E9E45', 0.75), trunk = std('#7A5236', 0.85);
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const tr = rb(0.4, 1.6, 0.4, trunk, 0.1); tr.position.y = 0.8; g.add(tr); for (const [dx, dy, dz, r] of [[0, 2.3, 0, 1.0], [0.6, 2.0, 0.2, 0.7], [-0.6, 2.1, -0.1, 0.75], [0.1, 2.9, 0.1, 0.7]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), leaf); b.position.set(dx, dy, dz); b.castShadow = true; g.add(b); } R.add(g); return g; };
  for (const [x, z, s] of [[-8, 4, 1], [8.5, 4.5, 1.05], [-8.5, -23, 1.1], [8.5, -24, 1], [-12, -30, 1.3], [12, -31, 1.2], [-6.8, -40, 1.0], [7, -41, 1.1], [-15, -12, 1.4], [15, -13, 1.3]]) tree(x, z, s);
  // rolling hills
  const hillMat = std('#4FC055', 0.9);
  for (const [x, z, sx, sy] of [[0, -78, 60, 9], [-40, -70, 40, 12], [42, -72, 44, 11], [-18, -95, 50, 16], [25, -100, 60, 18]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), hillMat); h.scale.set(sx, sy, sx * 0.5); h.position.set(x, -sy * 0.35, z); h.receiveShadow = true; R.add(h); }
  // town sign at the end of the road
  const signG = new THREE.Group(); signG.position.set(0, 0, -50); R.add(signG);
  for (const sx of [-1.6, 1.6]) { const p = rb(0.22, 2.6, 0.22, std('#9aa3ad', 0.5, { metalness: 0.4 }), 0.06); p.position.set(sx, 1.3, 0); signG.add(p); }
  const board = rb(4.6, 2.2, 0.25, std('#232830', 0.6), 0.18); board.position.y = 3.2; signG.add(board);
  api.signMat = std('#ffffff', 0.6, { map: signCanvas(T.sign) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.0), api.signMat); face.position.set(0, 3.2, 0.13); signG.add(face);
  api.sign = signG; api.setSign = (lines) => { api.signMat.map = signCanvas(lines); api.signMat.needsUpdate = true; };
  // one-way sign on the left curb
  const ow = new THREE.Group(); ow.position.set(-3.05, 0, -6); R.add(ow);
  const pole = rb(0.12, 3.0, 0.12, std('#9aa3ad', 0.5, { metalness: 0.4 }), 0.04); pole.position.y = 1.5; ow.add(pole);
  const owTex = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#111'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, 60); g.lineTo(380, 60); g.lineTo(380, 25); g.lineTo(480, 80); g.lineTo(380, 135); g.lineTo(380, 100); g.lineTo(30, 100); g.fill(); g.fillStyle = '#111'; g.font = '900 44px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 200, 82); });
  const owSign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.47, 0.05), [std('#111'), std('#111'), std('#111'), std('#111'), std('#fff', 0.6, { map: owTex }), std('#fff', 0.6, { map: owTex })]);
  owSign.position.y = 2.6; owSign.castShadow = true; ow.add(owSign); api.oneWay = owSign;
  // channel signature: a tiny yellow rubber duck on the left sidewalk near the camera
  const duck = new THREE.Group(); const dm = std('#F7D23C', 0.45);
  const db = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), dm); db.scale.set(1.2, 0.85, 1); db.position.y = 0.11; duck.add(db);
  const dh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), dm); dh.position.set(0.09, 0.24, 0); duck.add(dh);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 10), std('#F28A2E', 0.5)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.19, 0.23, 0); duck.add(bk);
  duck.position.set(-3.4, 0.16, 1.5); duck.rotation.y = -0.6; duck.traverse((o) => { if (o.isMesh) o.castShadow = true; }); R.add(duck); api.duck = duck;
  // puffy clouds
  const cloudMat = std('#ffffff', 0.95, { emissive: '#ffffff', emissiveIntensity: 0.25 });
  api.clouds = [];
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), cloudMat); const r = 1.2 + rnd() * 1.2; b.scale.set(r * 1.4, r * 0.75, r); b.position.set((k - 2) * 1.7, rnd() * 0.6, rnd() * 0.8); g.add(b); } g.position.set(-45 + i * 15 + rnd() * 6, 22 + rnd() * 10, -70 - rnd() * 30); R.add(g); api.clouds.push({ g, x0: g.position.x }); }
  api.update = (t) => { for (const c of api.clouds) c.g.position.x = c.x0 + t * 0.05; };
  // sky textures
  const sky = (stops) => canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  api.skies = { day: sky([[0, '#4C8CB2'], [0.55, '#7FA6BD'], [1, '#8FAFBD']]), golden: sky([[0, '#3d7f9a'], [0.55, '#e8b48a'], [1, '#ffc58f']]), night: sky([[0, '#05070f'], [1, '#141a30']]) };
  return api;
}

// Delivery truck in the third side's colour; the driver window can roll down.
export function buildTruck(color) {
  const g = new THREE.Group();
  const body = std(color, 0.55), dark = std('#22262E', 0.7), glass = std('#1d2a36', 0.1, { metalness: 0.4 });
  const cargo = rb(2.4, 2.4, 4.0, std('#E9EEF2', 0.7), 0.15); cargo.position.set(0, 1.75, -1.6); g.add(cargo);
  // cab built from panels so the left window is a real opening (driver visible inside)
  const inner = std('#1b1f26', 0.9);
  const cabLow = rb(2.4, 1.2, 1.9, body, 0.18); cabLow.position.set(0, 1.15, 1.4); g.add(cabLow);
  const roof = rb(2.4, 0.3, 1.9, body, 0.12); roof.position.set(0, 2.42, 1.4); g.add(roof);
  const rightWall = rb(0.12, 0.75, 1.9, body, 0.04); rightWall.position.set(1.14, 1.98, 1.4); g.add(rightWall);
  const backWall = rb(2.4, 0.75, 0.14, body, 0.04); backWall.position.set(0, 1.98, 0.52); g.add(backWall);
  const pillarF = rb(0.12, 0.75, 0.25, body, 0.04); pillarF.position.set(-1.14, 1.98, 2.24); g.add(pillarF);
  const pillarB = rb(0.12, 0.75, 0.3, body, 0.04); pillarB.position.set(-1.14, 1.98, 0.62); g.add(pillarB);
  const cabIn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 1.6), new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.9, side: THREE.BackSide })); cabIn.position.set(0, 1.98, 1.4); g.add(cabIn);
  const seat = rb(0.9, 0.7, 0.3, inner, 0.08); seat.position.set(-0.45, 1.85, 0.78); g.add(seat);
  const hood = rb(2.3, 0.9, 1.0, body, 0.18); hood.position.set(0, 1.0, 2.6); g.add(hood);
  const wind = rb(2.1, 0.9, 0.06, glass, 0.04); wind.position.set(0, 2.0, 2.36); wind.rotation.x = -0.12; g.add(wind);
  const grille = rb(1.6, 0.5, 0.06, dark, 0.05); grille.position.set(0, 0.95, 3.11); g.add(grille);
  const bump = rb(2.4, 0.3, 0.3, std('#9aa3ad', 0.4, { metalness: 0.5 }), 0.1); bump.position.set(0, 0.55, 3.15); g.add(bump);
  const lights = [];
  for (const sg of [-1, 1]) { const l = rb(0.4, 0.3, 0.08, std('#fff6d8', 0.2, { emissive: '#fff1c0', emissiveIntensity: 2.5 }), 0.06); l.position.set(sg * 0.85, 1.15, 3.12); g.add(l); lights.push(l); }
  for (const [x, z] of [[-1.15, 2.2], [1.15, 2.2], [-1.15, -2.4], [1.15, -2.4]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 24), dark); w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); w.castShadow = true; g.add(w); }
  // side window (left side, x = -1.2) that slides down
  const win = rb(0.05, 0.72, 1.3, std('#2a3a48', 0.1, { metalness: 0.3, transparent: true, opacity: 0.85 }), 0.02); win.position.set(-1.16, 1.98, 1.43); g.add(win);
  const sideTxt = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), std('#ffffff', 0.6, { map: signCanvas([{ text: 'MIDDLE', size: 190, y: 250, color }], { w: 1024, h: 512, bg: '#E9EEF2', border: '#E9EEF2' }), transparent: false }));
  sideTxt.rotation.y = -Math.PI / 2; sideTxt.position.set(-1.21, 1.9, -1.6); g.add(sideTxt);
  const hl = new THREE.SpotLight('#fff1c0', 0, 30, 0.45, 0.5, 1.2); hl.position.set(0, 1.2, 3.2); hl.target.position.set(0, 0.5, 12); g.add(hl, hl.target);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, win, lights, headlight: hl, setWindow(k) { win.position.y = 1.98 - k * 0.74; }, setLights(on) { for (const l of lights) l.material.emissiveIntensity = on ? 6 : 2.5; hl.intensity = on ? 60 : 0; } };
}

// Classroom split down the middle (team L on the left, team R on the right). Built at x = 60.
export function buildClass(scene, T, X = 60) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std('#c9a77c', 0.8)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  for (const [sg, c] of [[-1, T.L.color], [1, T.R.color]]) { const half = new THREE.Mesh(new THREE.PlaneGeometry(6, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, transparent: true, opacity: 0.18, polygonOffset: true, polygonOffsetFactor: -1 })); half.rotation.x = -Math.PI / 2; half.position.set(sg * 3, 0.002, 0); g.add(half); }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 12), std('#f4f4f4', 0.6)); line.rotation.x = -Math.PI / 2; line.position.y = 0.004; g.add(line);
  const wall = rb(12, 4, 0.3, std('#E3E8DA', 0.85), 0.05); wall.position.set(0, 2, -4.2); g.add(wall);
  const side = rb(0.3, 4, 12, std('#E3E8DA', 0.85), 0.05); side.position.set(-6, 2, 1.8); g.add(side); const side2 = side.clone(); side2.position.x = 6; g.add(side2);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.9), std('#ffffff', 0.7, { map: canvasTex(1024, 360, (c, w, h) => { c.fillStyle = '#2d4a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a6a44'; c.lineWidth = 22; c.strokeRect(0, 0, w, h); c.font = '900 120px Nunito'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = T.L.chant; c.fillText('LEFT', w * 0.27, h / 2); c.fillStyle = T.R.chant; c.fillText('RIGHT', w * 0.73, h / 2); c.fillStyle = '#f4f4f4'; c.fillRect(w / 2 - 4, 30, 8, h - 60); }) }));
  board.position.set(0, 2.3, -4.04); g.add(board);
  const deskMat = std('#a07850', 0.7), legMat = std('#5b6068', 0.5, { metalness: 0.4 });
  const desks = [];
  for (const sg of [-1, 1]) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = sg * (0.95 + c * 1.45), z = -1.8 + r * 1.9;
    const top = rb(1.2, 0.08, 0.7, deskMat, 0.03); top.position.set(x, 0.74, z); g.add(top);
    for (const [dx, dz] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) { const l = rb(0.06, 0.72, 0.06, legMat, 0.02); l.position.set(x + dx, 0.36, z + dz); g.add(l); }
    const chair = rb(0.55, 0.06, 0.5, std(sg < 0 ? T.L.color : T.R.color, 0.6), 0.03); chair.position.set(x, 0.45, z + 0.62); g.add(chair);
    desks.push([X + x, z + 0.62]);
  }
  return { g, desks };
}
