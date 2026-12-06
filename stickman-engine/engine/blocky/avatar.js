// Blocky toy-avatar factory: rounded-cube body parts, knit-ribbed clothes, printed face decals that snap.
// Units: U metres per "u" (head width). Total height 5u. Origin at the feet, facing +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const U = 0.36;

// ---------- shared knit / rib normal map ----------
let KNIT = null;
function knitTexture() {
  if (KNIT) return KNIT;
  const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ph = (x / W) * Math.PI * 2 * 16; // 16 ribs per tile
    const nx = Math.cos(ph) * 0.55 + (rnd() - 0.5) * 0.12, ny = (rnd() - 0.5) * 0.12 + Math.sin((y / H) * Math.PI * 2 * 6 + ph) * 0.06;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), i = (y * W + x) * 4;
    img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = nz * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  KNIT = new THREE.CanvasTexture(c); KNIT.wrapS = KNIT.wrapT = THREE.RepeatWrapping;
  return KNIT;
}
function clothMat(color, w, h) {
  const n = knitTexture().clone(); n.needsUpdate = true; n.repeat.set(Math.max(1, w * 1.9), Math.max(1, h * 1.2));
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, normalMap: n, normalScale: new THREE.Vector2(0.35, 0.35) });
}
const skinMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
const hairMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
function rb(w, h, d, mat, r = 0.08) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w * U, h * U, d * U, 4, Math.min(w, h, d) * r * U * 1.25), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- face decals ----------
export const FACES = ['neutral', 'smile', 'grin', 'wink', 'angry_shout', 'stern', 'worried', 'shocked', 'o_mouth', 'sweat_shock', 'smug', 'blink'];
const INK = '#141414';
function oval(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
function bar(g, x, y, w, h, ang) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = INK; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.restore(); }
export function drawFace(g, name, S = 512) {
  g.clearRect(0, 0, S, S);
  const k = S / 512, ex = 112 * k, ey = 230 * k, cx = 256 * k;
  const eyes = (style) => {
    for (const sg of [-1, 1]) {
      const x = cx + sg * ex;
      if (style === 'closed' || (style === 'wink' && sg > 0)) { g.strokeStyle = INK; g.lineWidth = 14 * k; g.lineCap = 'round'; g.beginPath(); g.arc(x, ey + 6 * k, 30 * k, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); continue; }
      if (style === 'shock') { oval(g, x, ey, 52 * k, 52 * k, INK); oval(g, x, ey, 40 * k, 40 * k, '#ffffff'); oval(g, x, ey + 4 * k, 15 * k, 15 * k, INK); continue; }
      if (style === 'narrow') { oval(g, x, ey + 6 * k, 30 * k, 26 * k, INK); oval(g, x + 9 * k, ey - 4 * k, 7 * k, 7 * k, '#ffffff'); continue; }
      oval(g, x, ey, 30 * k, 42 * k, INK); oval(g, x + 10 * k, ey - 14 * k, 8 * k, 8 * k, '#ffffff');
    }
  };
  const brows = (kind) => {
    const by = ey - 78 * k;
    for (const sg of [-1, 1]) {
      const a = kind === 'angry' ? sg * -0.42 : kind === 'worried' ? sg * 0.38 : kind === 'up' ? (sg > 0 ? -0.25 : 0.0) : 0;
      bar(g, cx + sg * ex, by + (kind === 'angry' ? 10 * k : 0), 92 * k, 22 * k, a);
    }
  };
  const mouth = (kind) => {
    const my = 368 * k;
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 13 * k;
    if (kind === 'smile') { g.beginPath(); g.arc(cx, my - 60 * k, 70 * k, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
    else if (kind === 'smirk') { g.beginPath(); g.moveTo(cx - 52 * k, my + 2 * k); g.quadraticCurveTo(cx + 10 * k, my + 20 * k, cx + 62 * k, my - 18 * k); g.stroke(); }
    else if (kind === 'flat') { g.beginPath(); g.moveTo(cx - 38 * k, my); g.lineTo(cx + 38 * k, my); g.stroke(); }
    else if (kind === 'frown') { g.beginPath(); g.arc(cx, my + 50 * k, 52 * k, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }
    else if (kind === 'o') { oval(g, cx, my, 26 * k, 32 * k, '#6e1a1a'); g.lineWidth = 8 * k; g.beginPath(); g.ellipse(cx, my, 26 * k, 32 * k, 0, 0, 7); g.stroke(); }
    else if (kind === 'grin' || kind === 'shout' || kind === 'scream') {
      const w = kind === 'grin' ? 86 * k : kind === 'shout' ? 100 * k : 82 * k, h = kind === 'grin' ? 70 * k : kind === 'shout' ? 92 * k : 96 * k, top = my - (kind === 'grin' ? 34 : 46) * k;
      const mp = new Path2D();
      if (kind === 'grin') { mp.moveTo(cx - w, top); mp.lineTo(cx + w, top); mp.quadraticCurveTo(cx + w, top + h * 1.4, cx, top + h); mp.quadraticCurveTo(cx - w, top + h * 1.4, cx - w, top); }
      else { mp.moveTo(cx - w, top); mp.lineTo(cx + w, top); mp.lineTo(cx + w * 0.62, top + h); mp.lineTo(cx - w * 0.62, top + h); mp.closePath(); }
      g.save(); g.fillStyle = '#6e1a1a'; g.fill(mp); g.clip(mp);
      g.fillStyle = '#ffffff'; g.fillRect(cx - w, top, w * 2, 22 * k);
      oval(g, cx, top + h + 6 * k, w * 0.55, 34 * k, '#f08aa0');
      g.restore(); g.lineWidth = 9 * k; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(mp);
    }
  };
  const sweat = () => { g.fillStyle = '#9fd3f5'; g.beginPath(); g.moveTo(cx + 205 * k, ey - 120 * k); g.quadraticCurveTo(cx + 232 * k, ey - 70 * k, cx + 220 * k, ey - 56 * k); g.arc(cx + 205 * k, ey - 62 * k, 16 * k, 0.3, Math.PI * 1.05); g.closePath(); g.fill(); g.strokeStyle = '#4a8fc0'; g.lineWidth = 5 * k; g.stroke(); };
  switch (name) {
    case 'smile': eyes(); brows('flat'); mouth('smile'); break;
    case 'grin': eyes(); brows('up'); mouth('grin'); break;
    case 'wink': eyes('wink'); brows('up'); mouth('smirk'); break;
    case 'angry_shout': eyes('narrow'); brows('angry'); mouth('shout'); break;
    case 'stern': eyes('narrow'); brows('angry'); mouth('frown'); break;
    case 'worried': eyes(); brows('worried'); mouth('frown'); break;
    case 'shocked': eyes('shock'); brows('worried'); mouth('scream'); break;
    case 'o_mouth': eyes('shock'); brows('flat'); mouth('o'); break;
    case 'sweat_shock': eyes('shock'); brows('worried'); mouth('scream'); sweat(); break;
    case 'smug': eyes('narrow'); brows('up'); mouth('smirk'); break;
    case 'blink': eyes('closed'); brows('flat'); mouth('flat'); break;
    default: eyes(); brows('flat'); mouth('flat');
  }
}

// ---------- hair / hats ----------
function addHair(head, spec) {
  const m = hairMat(spec.hairColor || '#2B2D30'), h = spec.hair || 'spiky';
  const top = 1.2; // head size in u
  if (h === 'spiky') {
    const cap = rb(1.28, 0.32, 1.28, m, 0.15); cap.position.set(0, (top / 2 + 0.08) * U, -0.02 * U); head.add(cap);
    const back = rb(1.28, 0.75, 0.3, m, 0.15); back.position.set(0, 0.2 * U, -0.52 * U); head.add(back);
    for (const [x, z, rz, s] of [[-0.35, 0.25, 0.4, 1], [0.0, 0.3, 0.05, 1.15], [0.38, 0.2, -0.45, 1], [-0.15, -0.25, 0.2, 0.9], [0.25, -0.2, -0.2, 0.95]]) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.2 * U * s, 0.42 * U * s, 4), m); sp.castShadow = true;
      sp.position.set(x * U, (top / 2 + 0.36) * U, z * U); sp.rotation.set(0, Math.PI / 4, rz); head.add(sp);
    }
    for (const sg of [-1, 1]) { const sb = rb(0.12, 0.42, 0.55, m, 0.2); sb.position.set(sg * 0.62 * U, 0.28 * U, -0.28 * U); head.add(sb); }
  } else if (h === 'flat') {
    for (let i = 0; i < 4; i++) { const s = rb(0.36, 0.38, 1.3, m, 0.25); s.position.set((-0.48 + i * 0.32) * U, (top / 2 + 0.12) * U, -0.02 * U); head.add(s); }
    const back = rb(1.3, 0.8, 0.28, m, 0.15); back.position.set(0, 0.2 * U, -0.54 * U); head.add(back);
  } else if (h === 'cap' || h === 'trucker') {
    const cm = clothMat(spec.capColor || '#2F4A8A', 1.3, 0.5);
    const crown = rb(1.3, 0.5, 1.3, cm, 0.18); crown.position.set(0, (top / 2 + 0.18) * U, 0); head.add(crown);
    const brim = rb(1.24, 0.08, 0.6, cm, 0.3); brim.position.set(0, (top / 2 - 0.02) * U, 0.82 * U); brim.rotation.x = 0.08; head.add(brim);
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.11 * U, 14, 10), new THREE.MeshStandardMaterial({ color: spec.badgeColor || '#F2C230', roughness: 0.35, metalness: 0.3 }));
    badge.scale.set(1, 1.25, 0.4); badge.position.set(0, (top / 2 + 0.2) * U, 0.66 * U); head.add(badge);
    const back = rb(1.26, 0.45, 0.25, hairMat(spec.hairColor || '#2B2D30'), 0.2); back.position.set(0, 0.2 * U, -0.52 * U); head.add(back);
  } else if (h === 'bun') {
    const cap = rb(1.28, 0.3, 1.28, m, 0.15); cap.position.set(0, (top / 2 + 0.07) * U, -0.02 * U); head.add(cap);
    const back = rb(1.28, 1.0, 0.3, m, 0.15); back.position.set(0, 0.08 * U, -0.52 * U); head.add(back);
    const bun = rb(0.6, 0.5, 0.6, m, 0.3); bun.position.set(0, (top / 2 + 0.45) * U, -0.2 * U); head.add(bun);
    const fringe = rb(1.26, 0.22, 0.2, m, 0.2); fringe.position.set(0, (top / 2 - 0.08) * U, 0.56 * U); head.add(fringe);
  } else if (h === 'side') {
    const cap = rb(1.3, 0.34, 1.3, m, 0.15); cap.position.set(0, (top / 2 + 0.09) * U, -0.02 * U); head.add(cap);
    const sweep = rb(0.8, 0.26, 0.4, m, 0.25); sweep.position.set(0.22 * U, (top / 2 + 0.06) * U, 0.5 * U); sweep.rotation.z = -0.12; head.add(sweep);
    const back = rb(1.3, 0.75, 0.3, m, 0.15); back.position.set(0, 0.2 * U, -0.52 * U); head.add(back);
  }
}

// ---------- avatar ----------
export class Avatar {
  constructor(id, spec) {
    this.id = id; this.spec = spec;
    const S = spec.scale || 1;
    const root = new THREE.Group(); root.name = id; root.scale.setScalar(S); this.root = root;
    const body = new THREE.Group(); root.add(body); this.body = body; // bob + lean
    const shirt = spec.shirt || '#1D79D9', pants = spec.pants || '#22262E', shoes = spec.shoes || shirt, skin = spec.skin || '#D6C8B8';
    // legs (pivot at hip y = 2u)
    this.legs = [-1, 1].map((sg) => {
      const piv = new THREE.Group(); piv.position.set(sg * 0.5 * U, 2 * U, 0); body.add(piv);
      const leg = rb(0.98, 1.72, 0.98, clothMat(pants, 1, 1.7), 0.08); leg.position.y = -0.86 * U; piv.add(leg);
      const shoe = rb(1.0, 0.32, 1.0, clothMat(shoes, 1, 0.3), 0.12); shoe.position.y = -1.84 * U; piv.add(shoe);
      if (spec.shoeStripe !== false) for (const z of [-0.12, 0.12]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.03 * U, 0.2 * U, 0.06 * U), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.6 })); st.position.set(sg * 0.505 * U, -1.84 * U, z * U); piv.add(st); }
      return piv;
    });
    // torso
    const torso = rb(2, 2, 1, clothMat(shirt, 2, 2), 0.06); torso.position.y = 3 * U; body.add(torso); this.torso = torso;
    this.addClothes(spec, torso, shirt);
    // arms (pivot at shoulder top)
    this.arms = [-1, 1].map((sg) => {
      const piv = new THREE.Group(); piv.position.set(sg * 1.5 * U, 3.92 * U, 0); body.add(piv);
      const sleeve = rb(0.98, 1.42, 0.98, clothMat(spec.sleeve || shirt, 1, 1.4), 0.08); sleeve.position.y = -0.63 * U; piv.add(sleeve);
      const hand = rb(0.9, 0.66, 0.9, skinMat(skin), 0.14); hand.position.y = -1.6 * U; piv.add(hand);
      return piv;
    });
    // neck + head (head pivot at neck so it can tilt)
    const neck = rb(0.5, 0.16, 0.5, skinMat(skin), 0.2); neck.position.y = 4.06 * U; body.add(neck);
    const headPiv = new THREE.Group(); headPiv.position.y = 4.12 * U; body.add(headPiv); this.headPiv = headPiv;
    const head = rb(1.2, 1.2, 1.2, skinMat(skin), 0.1); head.position.y = 0.6 * U; headPiv.add(head); this.head = head;
    addHair(head, spec);
    // face decal
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = this.faceCanvas.height = 512;
    this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.12 * U, 1.12 * U), new THREE.MeshStandardMaterial({ map: this.faceTex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.position.z = 0.602 * U; head.add(face);
    this._face = null; this.setFace(spec.face || 'smile');
  }
  addClothes(spec, torso, shirt) {
    const top = spec.top || 'hoodie', dark = new THREE.Color(shirt).multiplyScalar(0.78);
    if (top === 'hoodie') {
      const pocket = rb(1.2, 0.55, 0.06, clothMat('#' + dark.getHexString(), 1.2, 0.5), 0.2); pocket.position.set(0, -0.55 * U, 0.5 * U); torso.add(pocket);
      for (const sg of [-1, 1]) { const s = rb(0.07, 0.55, 0.06, new THREE.MeshStandardMaterial({ color: '#f1f1f1', roughness: 0.5 }), 0.4); s.position.set(sg * 0.22 * U, 0.55 * U, 0.53 * U); torso.add(s); }
      const hood = rb(1.6, 0.3, 1.0, clothMat(shirt, 1.6, 0.3), 0.3); hood.position.set(0, 0.98 * U, -0.1 * U); torso.add(hood);
    } else if (top === 'jacket') {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.05 * U, 1.9 * U, 0.04 * U), new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 0.5, roughness: 0.4 })); zip.position.z = 0.51 * U; torso.add(zip);
      const stripe = rb(2.04, 0.18, 1.04, clothMat(spec.stripe || '#f4f4f4', 2, 0.2), 0.3); stripe.position.y = 0.2 * U; torso.add(stripe);
    } else if (top === 'uniform') {
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06 * U, 10, 8), new THREE.MeshStandardMaterial({ color: '#F2C230', metalness: 0.4, roughness: 0.4 })); b.position.set(0, (0.5 - i * 0.45) * U, 0.52 * U); torso.add(b); }
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.13 * U, 14, 10), new THREE.MeshStandardMaterial({ color: '#F2C230', metalness: 0.4, roughness: 0.35 })); badge.scale.set(1, 1.25, 0.4); badge.position.set(0.55 * U, 0.45 * U, 0.52 * U); torso.add(badge);
    } else if (top === 'vest') { // trucker: vest panels over a tee
      for (const sg of [-1, 1]) { const p = rb(0.7, 1.9, 0.08, clothMat(spec.vest || '#F2C230', 0.7, 1.9), 0.2); p.position.set(sg * 0.66 * U, 0, 0.5 * U); torso.add(p); }
    } else if (top === 'tee') {
      const col = rb(0.7, 0.12, 0.06, clothMat('#' + dark.getHexString(), 0.7, 0.1), 0.4); col.position.set(0, 0.92 * U, 0.5 * U); torso.add(col);
    }
  }
  setProp(kind) {
    this.props ||= {};
    for (const [k, m] of Object.entries(this.props)) m.visible = k === kind;
    if (kind && !this.props[kind]) {
      let m;
      if (kind === 'box') { m = rb(2.2, 1.5, 1.6, new THREE.MeshStandardMaterial({ color: '#c49a62', roughness: 0.85 }), 0.04); m.position.set(0, 2.9 * U, 1.45 * U); const tape = new THREE.Mesh(new THREE.BoxGeometry(2.22 * U, 0.12 * U, 0.35 * U), new THREE.MeshStandardMaterial({ color: '#d9c28a', roughness: 0.5 })); tape.position.y = 0.75 * U; m.add(tape); }
      this.body.add(m); this.props[kind] = m;
    }
  }
  setFace(name) { if (name === this._face) return; this._face = name; drawFace(this.faceCtx, name); this.faceTex.needsUpdate = true; }
  // pose: arms/legs in degrees (x = forward swing, z = out to the side). Positive x raises forward.
  setPose(p = {}) {
    const d = Math.PI / 180;
    const [aL, aR] = this.arms, [lL, lR] = this.legs;
    aL.rotation.set(-(p.armL ?? 0) * d, 0, -(p.armLz ?? 0) * d); aR.rotation.set(-(p.armR ?? 0) * d, 0, (p.armRz ?? 0) * d);
    lL.rotation.set(-(p.legL ?? 0) * d, 0, 0); lR.rotation.set(-(p.legR ?? 0) * d, 0, 0);
    this.headPiv.rotation.set(-(p.headTilt ?? 0) * d, (p.headTurn ?? 0) * d, (p.headRoll ?? 0) * d);
    this.body.position.y = (p.bob ?? 0) * U; this.body.rotation.x = (p.lean ?? 0) * d;
  }
}

// Named poses as a pure function of time (seconds). Toy-stiff, no squash.
export function poseAt(name, t, o = {}) {
  const ph = o.phase || 0;
  switch (name) {
    case 'walk': { const s = Math.sin((t + ph) * Math.PI * 2 * (o.rate || 1)); return { legL: 30 * s, legR: -30 * s, armL: -30 * s, armR: 30 * s, bob: 0.03 * Math.abs(Math.cos((t + ph) * Math.PI * 2)) }; }
    case 'chant': { const s = 0.5 + 0.5 * Math.cos((t + ph) * Math.PI * 2 * (o.rate || 3)); const a = 120 + 40 * s; return { armL: a, armR: a, armLz: 12, armRz: 12, headTilt: -3 }; }
    case 'wave': return { armR: 150 + 15 * Math.sin((t + ph) * Math.PI * 2 * 3), armRz: 10, armL: 0 };
    case 'point': return { armR: 90, armL: 0 };
    case 'stern': return { armL: 0, armR: 0, armLz: 6, armRz: 6 };
    case 'cheer': return { armL: 150, armR: 150, armLz: 25, armRz: 25 };
    case 'shrug': return { armL: 35, armR: 35, armLz: 40, armRz: 40, headRoll: 6 };
    case 'arms-out': return { armLz: 70, armRz: 70 };
    case 'drive': return { armL: 70, armR: 70, legL: 80, legR: 80 };
    default: { const b = Math.sin((t + ph) * Math.PI * 2 * 0.5); return { armLz: 3, armRz: 3, bob: 0.005 * b }; }
  }
}

// Blocky dog for the "even the dogs pick a side" gag
export function makeDog(color, collar) {
  const g = new THREE.Group(), m = clothMat(color, 1, 1), k = 0.62;
  const body = rb(1.0 * k, 0.9 * k, 2.0 * k, m, 0.15); body.position.y = 1.15 * k * U; g.add(body);
  const head = rb(1.0 * k, 0.95 * k, 0.95 * k, m, 0.15); head.position.set(0, 1.8 * k * U, 1.15 * k * U); g.add(head);
  const snout = rb(0.6 * k, 0.4 * k, 0.45 * k, m, 0.2); snout.position.set(0, 1.62 * k * U, 1.75 * k * U); g.add(snout);
  const nose = rb(0.25 * k, 0.18 * k, 0.12 * k, hairMat('#1a1a1a'), 0.3); nose.position.set(0, 1.74 * k * U, 1.98 * k * U); g.add(nose);
  for (const sg of [-1, 1]) {
    const ear = rb(0.24 * k, 0.5 * k, 0.24 * k, hairMat('#3a2a1e'), 0.3); ear.position.set(sg * 0.42 * k * U, 2.32 * k * U, 1.0 * k * U); g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07 * k * U, 10, 8), hairMat('#111')); eye.position.set(sg * 0.22 * k * U, 1.98 * k * U, 1.63 * k * U); g.add(eye);
  }
  for (const [x, z] of [[-0.3, 0.7], [0.3, 0.7], [-0.3, -0.7], [0.3, -0.7]]) { const l = rb(0.3 * k, 0.75 * k, 0.3 * k, m, 0.2); l.position.set(x * k * U, 0.38 * k * U, z * k * U); g.add(l); }
  const tail = rb(0.18 * k, 0.6 * k, 0.18 * k, m, 0.3); tail.position.set(0, 1.6 * k * U, -1.05 * k * U); tail.rotation.x = -0.6; g.add(tail);
  const col = rb(1.04 * k, 0.16 * k, 1.0 * k, clothMat(collar, 1, 0.2), 0.3); col.position.set(0, 1.42 * k * U, 1.15 * k * U); g.add(col);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
