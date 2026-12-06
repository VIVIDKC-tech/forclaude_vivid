// Flat ink stickman drawn with Canvas2D onto a camera-facing billboard (Y-axis only).
// Unit H = head diameter = 200 px on the canvas. Feet baseline at FEET_Y.
import * as THREE from 'three';
import { shade, hexToRgb } from './util.js';

const INK = '#231a17';
const HEAD = '#fbfbf9';
const W = 640, HC = 780, FEET_Y = 720, U = 200; // U = H in px
const RES = 2; // canvas supersampling: drawn at 2x so close-ups keep crisp outlines
export const HEAD_M = 0.5; // head diameter in metres
const PX2M = HEAD_M / U;

// Limb targets in H units relative to the limb root (+x = character's screen right).
const POSES = {
  stand:      { R: { c: [0.10, 0.38], e: [0.16, 0.74] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] } },
  bow:        { R: { c: [0.04, 0.38], e: [0.06, 0.70] }, L: { c: [0.04, 0.38], e: [0.06, 0.70] }, tilt: 34, headDrop: 0.06 },
  'hand-on-hip': { R: { c: [0.42, 0.18], e: [0.08, 0.46] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] } },
  shrug:      { R: { c: [0.40, 0.10], e: [0.56, -0.22] }, L: { c: [0.40, 0.10], e: [0.56, -0.22] }, headTilt: -6, palms: true },
  point:      { R: { c: [0.38, -0.02], e: [0.78, -0.18] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] } },
  'hold-phone': { R: { c: [0.30, 0.42], e: [-0.06, 0.26] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] }, phone: true },
  'arms-up':  { R: { c: [0.30, -0.25], e: [0.42, -0.62] }, L: { c: [0.30, -0.25], e: [0.42, -0.62] } },
  'hold-slip': { R: { c: [0.34, 0.40], e: [0.02, 0.16] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] }, slip: true },
  'show-slip': { R: { c: [0.40, 0.05], e: [0.55, -0.35] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] }, slip: true, headTilt: 4 },
  'point-up': { R: { c: [0.30, -0.20], e: [0.64, -0.60] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] } },
  'run':      { R: { c: [0.36, -0.12], e: [0.52, -0.50] }, L: { c: [0.30, 0.20], e: [0.56, 0.06] }, legs: { R: [0.46, -0.06], L: [-0.42, 0] }, tilt: -8 },
  'show-choc': { R: { c: [0.38, 0.12], e: [0.20, -0.30] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] }, choc: true, headTilt: 6 },
  'pocket':   { R: { c: [0.30, 0.42], e: [0.06, 0.62] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] } },
  'hold-egg': { R: { c: [0.36, 0.30], e: [0.30, 0.04] }, L: { c: [0.10, 0.38], e: [0.16, 0.74] }, egg: true },
  'hands-up-shield': { R: { c: [0.30, -0.05], e: [0.05, -0.42] }, L: { c: [0.30, -0.05], e: [0.05, -0.42] }, headTilt: -8 },
  'tap':      { R: { c: [0.42, 0.0], e: [0.74, -0.30] }, L: { c: [0.16, 0.2], e: [0.30, 0.38] }, headTilt: 8 },
  'thumb':    { R: { c: [0.16, 0.24], e: [0.10, 0.44] }, L: { c: [0.50, -0.32], e: [0.42, -0.92] }, headTilt: -6 },
  'lap':      { R: { c: [0.16, 0.24], e: [0.10, 0.44] }, L: { c: [0.16, 0.24], e: [0.10, 0.44] } },
  'cheer':    { R: { c: [0.30, -0.25], e: [0.42, -0.62] }, L: { c: [0.30, -0.25], e: [0.42, -0.62] }, legs: { R: [0.3, 0], L: [-0.3, 0] } },
};

function bean(ctx, cx, top, bw, bh) {
  const tw = bw * 0.78;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.bezierCurveTo(cx + tw * 0.62, top, cx + bw * 0.52, top + bh * 0.35, cx + bw * 0.5, top + bh * 0.68);
  ctx.bezierCurveTo(cx + bw * 0.48, top + bh * 1.02, cx + bw * 0.2, top + bh, cx, top + bh);
  ctx.bezierCurveTo(cx - bw * 0.2, top + bh, cx - bw * 0.48, top + bh * 1.02, cx - bw * 0.5, top + bh * 0.68);
  ctx.bezierCurveTo(cx - bw * 0.52, top + bh * 0.35, cx - tw * 0.62, top, cx, top);
  ctx.closePath();
}

// Rick's-Clips-style torso: a tall capsule, slightly narrower at the shoulders.
function pill(ctx, cx, top, bw, bh) {
  const tw = bw * 0.84, r = bw / 2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.bezierCurveTo(cx + tw * 0.56, top, cx + r, top + bh * 0.18, cx + r, top + bh * 0.5);
  ctx.bezierCurveTo(cx + r, top + bh * 0.9, cx + r * 0.7, top + bh, cx, top + bh);
  ctx.bezierCurveTo(cx - r * 0.7, top + bh, cx - r, top + bh * 0.9, cx - r, top + bh * 0.5);
  ctx.bezierCurveTo(cx - r, top + bh * 0.18, cx - tw * 0.56, top, cx, top);
  ctx.closePath();
}
let GRAIN = null;
function grainPattern(ctx) {
  if (!GRAIN) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), im = g.createImageData(256, 256);
    let x = 12345; const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < 256 * 256; i++) { const v = 128 + (rnd() - 0.5) * 120; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    // a few pencil-like strokes for the crayon texture on clothes
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
    for (let k = 0; k < 160; k++) { const a = rnd() * 256, b = rnd() * 256; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 6 + rnd() * 10, b + (rnd() - 0.5) * 4); g.stroke(); }
    GRAIN = c;
  }
  return ctx.createPattern(GRAIN, 'repeat');
}
// cel shadow inside the current path: an offset copy of the shape, away from the light
function celShade(ctx, pathFn, dx, dy, col, alpha) {
  ctx.save(); pathFn(); ctx.clip();
  ctx.globalAlpha = alpha; ctx.fillStyle = col;
  ctx.beginPath(); ctx.rect(-4000, -4000, 8000, 8000); ctx.save(); ctx.translate(dx, dy); pathFn(); ctx.restore();
  ctx.fill('evenodd'); ctx.restore();
}

function limb(ctx, root, c, e, w = 13) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(root[0], root[1]);
  ctx.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  ctx.stroke();
}

function dot(ctx, x, y, r, col = INK) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawEyes(ctx, cx, cy, kind) {
  const dx = 34;
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    switch (kind) {
      case 'wide':
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(x, cy, 22, 25, 0, 0, 7); ctx.fill(); ctx.stroke();
        dot(ctx, x, cy + 2, 6);
        ctx.fillStyle = INK;
        break;
      case 'happy':
        ctx.beginPath(); ctx.arc(x, cy + 8, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); break;
      case 'sleep':
        ctx.beginPath(); ctx.arc(x, cy - 4, 14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); break;
      case 'squint':
        ctx.beginPath(); ctx.moveTo(x - 12 * s, cy - 10); ctx.lineTo(x + 8 * s, cy); ctx.lineTo(x - 12 * s, cy + 10); ctx.stroke(); break;
      case 'smug':
        ctx.save(); ctx.beginPath(); ctx.rect(x - 30, cy - 3, 60, 40); ctx.clip();
        ctx.beginPath(); ctx.ellipse(x, cy + 3, 9, 11, 0, 0, 7); ctx.fill(); ctx.restore();
        ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 17, cy - 3); ctx.lineTo(x + 17, cy - 3); ctx.stroke();
        break;
      case 'lid':
        ctx.save(); ctx.beginPath(); ctx.rect(x - 30, cy - 3, 60, 40); ctx.clip();
        ctx.beginPath(); ctx.ellipse(x, cy + 2, 10, 12, 0, 0, 7); ctx.fill(); ctx.restore();
        ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 16, cy - 3); ctx.lineTo(x + 16, cy - 3); ctx.stroke(); ctx.lineWidth = 7;
        break;
      case 'side':
        ctx.beginPath(); ctx.ellipse(x + 8, cy, 9, 12, 0, 0, 7); ctx.fill(); break;
      default:
        ctx.beginPath(); ctx.ellipse(x, cy, 9, 12, 0, 0, 7); ctx.fill();
    }
  }
}

function drawBrows(ctx, cx, cy, kind) {
  ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
  const y = cy - 36;
  const seg = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  switch (kind) {
    case 'raised': seg(cx - 50, y - 10, cx - 20, y - 14); seg(cx + 20, y - 14, cx + 50, y - 10); break;
    case 'angry': seg(cx - 52, y - 8, cx - 16, y + 6); seg(cx + 16, y + 6, cx + 52, y - 8); break;
    case 'worried': seg(cx - 50, y + 2, cx - 18, y - 10); seg(cx + 18, y - 10, cx + 50, y + 2); break;
    case 'oneup': seg(cx - 50, y, cx - 18, y); seg(cx + 18, y - 14, cx + 50, y - 6); break;
    case 'none': break;
    default: seg(cx - 50, y - 2, cx - 18, y - 2); seg(cx + 18, y - 2, cx + 50, y - 2);
  }
}

function drawMouth(ctx, cx, cy, kind) {
  const y = cy + 42;
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (kind) {
    case 'smirk':
      ctx.beginPath(); ctx.moveTo(cx - 20, y + 2); ctx.quadraticCurveTo(cx + 8, y + 6, cx + 24, y - 8); ctx.stroke(); break;
    case 'o':
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, y, 9, 11, 0, 0, 7); ctx.fill(); break;
    case 'open-shout':
      ctx.fillStyle = '#3a1512';
      ctx.beginPath(); ctx.moveTo(cx - 28, y - 10); ctx.lineTo(cx + 28, y - 10); ctx.quadraticCurveTo(cx + 28, y + 30, cx, y + 30); ctx.quadraticCurveTo(cx - 28, y + 30, cx - 28, y - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2564f'; ctx.beginPath(); ctx.ellipse(cx, y + 20, 13, 7, 0, 0, 7); ctx.fill();
      break;
    case 'grin-teeth':
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.roundRect(cx - 30, y - 12, 60, 24, 10); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 15, y - 12); ctx.lineTo(cx + i * 15, y + 12); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - 30, y); ctx.lineTo(cx + 30, y); ctx.stroke();
      break;
    case 'grimace':
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(cx - 30, y + 6); ctx.quadraticCurveTo(cx, y - 14, cx + 30, y + 6); ctx.lineTo(cx + 26, y + 14); ctx.quadraticCurveTo(cx, y - 2, cx - 26, y + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'frown':
      ctx.beginPath(); ctx.arc(cx, y + 18, 18, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
    case 'smile':
      ctx.beginPath(); ctx.arc(cx, y - 10, 20, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); break;
    default:
      ctx.beginPath(); ctx.moveTo(cx - 14, y); ctx.lineTo(cx + 14, y); ctx.stroke();
  }
}

function drawHair(ctx, cx, cy, rx, ry, kind, col) {
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  if (kind === 'tuft') {
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.92, cy - ry * 0.25);
    ctx.quadraticCurveTo(cx - rx * 0.9, cy - ry * 1.08, cx - rx * 0.05, cy - ry * 1.02);
    ctx.quadraticCurveTo(cx + rx * 0.2, cy - ry * 1.45, cx + rx * 0.1, cy - ry * 1.55);
    ctx.quadraticCurveTo(cx + rx * 0.55, cy - ry * 1.35, cx + rx * 0.42, cy - ry * 0.98);
    ctx.quadraticCurveTo(cx + rx * 0.95, cy - ry * 0.95, cx + rx * 0.92, cy - ry * 0.3);
    ctx.quadraticCurveTo(cx + rx * 0.5, cy - ry * 0.62, cx + rx * 0.05, cy - ry * 0.55);
    ctx.quadraticCurveTo(cx - rx * 0.45, cy - ry * 0.5, cx - rx * 0.92, cy - ry * 0.25);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'bob') {
    // bangs over the forehead (the long back part is drawn behind the head)
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry * 0.12, rx * 1.04, ry * 1.0, 0, Math.PI * 1.0, Math.PI * 2.0);
    ctx.quadraticCurveTo(cx + rx * 0.7, cy - ry * 0.35, cx + rx * 0.35, cy - ry * 0.45);
    ctx.quadraticCurveTo(cx + rx * 0.1, cy - ry * 0.3, cx - rx * 0.15, cy - ry * 0.5);
    ctx.quadraticCurveTo(cx - rx * 0.5, cy - ry * 0.32, cx - rx * 1.04, cy - ry * 0.12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'side-part') {
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry * 0.1, rx * 1.02, ry * 1.0, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(cx + rx * 0.4, cy - ry * 0.75, cx - rx * 0.3, cy - ry * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function drawCap(ctx, cx, cy, rx, ry, col) {
  // Conductor cap: crown + band + visor + badge
  const top = cy - ry * 1.05;
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.88, cy - ry * 0.55);
  ctx.quadraticCurveTo(cx - rx * 1.25, top - ry * 0.35, cx, top - ry * 0.42);
  ctx.quadraticCurveTo(cx + rx * 1.25, top - ry * 0.35, cx + rx * 0.88, cy - ry * 0.55);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(col, 0.6);
  ctx.beginPath(); ctx.roundRect(cx - rx * 0.88, cy - ry * 0.72, rx * 1.76, ry * 0.26, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#16120f';
  ctx.beginPath(); ctx.moveTo(cx - rx * 0.86, cy - ry * 0.46); ctx.quadraticCurveTo(cx, cy - ry * 0.22, cx + rx * 0.86, cy - ry * 0.46);
  ctx.lineTo(cx + rx * 0.7, cy - ry * 0.5); ctx.quadraticCurveTo(cx, cy - ry * 0.36, cx - rx * 0.7, cy - ry * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f5c518';
  ctx.beginPath(); ctx.moveTo(cx, cy - ry * 1.12); ctx.lineTo(cx + 16, cy - ry * 0.98); ctx.lineTo(cx, cy - ry * 0.8); ctx.lineTo(cx - 16, cy - ry * 0.98); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4; ctx.stroke();
}

export class Character {
  constructor(id, spec) {
    this.id = id;
    this.spec = spec;
    this.canvas = document.createElement('canvas');
    this.canvas.width = W * RES; this.canvas.height = HC * RES;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, toneMapped: false });
    // Canvas row FEET_Y lands at local y = 0 (plane centre sits (FEET_Y - HC/2) px above the feet).
    const geo = new THREE.PlaneGeometry(W * PX2M, HC * PX2M).translate(0, (FEET_Y - HC / 2) * PX2M, 0);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    this.mesh.renderOrder = 2;
    this.group = new THREE.Group();
    this.group.add(this.mesh);
    this.lastKey = '';
  }

  // state: { pose, eyes, brows, mouth, extras[], squash, tilt, lightSide, tint, rim, blink }
  draw(st) {
    const key = JSON.stringify(st);
    if (key === this.lastKey) return;
    this.lastKey = key;
    const s = this.spec, ctx = this.ctx;
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.clearRect(0, 0, W, HC);
    const P = POSES[st.pose] || POSES.stand;
    const cx = W / 2;
    const RC = (s.style ?? this.defaultStyle) === 'rc';
    const bw = (RC ? 0.74 : (s.bodyW || 0.95)) * U * (RC ? (s.bodyW || 1) : 1), bh = (s.bodyH || 0.95) * U * (RC ? 1.04 : 1);
    const legLen = (s.legH || (RC ? 1.15 : 1.05)) * U * (st.sit ? 0.5 : 1);
    const hipY = FEET_Y - legLen;
    const bodyTop = hipY - bh + 8;
    const rx = RC ? U * 0.54 : U / 2, ry = RC ? rx : U * 0.46;
    const headCy = bodyTop + (RC ? 30 : 22) - ry + (P.headDrop || 0) * U;
    const body = RC ? pill : bean;
    const LW = RC ? 9 : 13;
    const L = st.lightSide ?? 0.5;
    const sq = st.squash ?? 1;

    // Legs (not tilted, not squashed)
    for (const sgn of [-1, 1]) {
      const root = [cx + sgn * bw * 0.17, hipY - 4];
      const lg = P.legs ? P.legs[sgn > 0 ? 'R' : 'L'] : null;
      const foot = lg ? [cx + lg[0] * U, FEET_Y - 10 + lg[1] * U] : [cx + sgn * U * (st.stance ?? s.stance ?? 0.2), FEET_Y - 10];
      if (st.sit) {
        // seated, seen from the front: thighs foreshortened outward, shins straight down
        const knee = [root[0] + sgn * U * 0.2, root[1] + U * 0.1], ft = [knee[0] + sgn * 4, FEET_Y - 4];
        ctx.strokeStyle = INK; ctx.lineWidth = LW; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(root[0], root[1]); ctx.lineTo(knee[0], knee[1]); ctx.lineTo(ft[0], ft[1]); ctx.quadraticCurveTo(ft[0] + sgn * 10, ft[1] + 2, ft[0] + sgn * 28, ft[1] - 1); ctx.stroke();
      } else if (RC) {
        const fy = FEET_Y - 4;
        const ft = [foot[0], fy];
        limb(ctx, root, [root[0] + sgn * 4, (root[1] + fy) / 2], ft, LW);
        // small hooked foot pointing outward
        ctx.beginPath(); ctx.moveTo(ft[0], ft[1]); ctx.quadraticCurveTo(ft[0] + sgn * 10, ft[1] + 2, ft[0] + sgn * 30, ft[1] - 1); ctx.lineWidth = LW; ctx.stroke();
      } else {
      limb(ctx, root, [root[0] + sgn * 6, (root[1] + foot[1]) / 2], foot);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(foot[0] + sgn * 14, FEET_Y - 8, 24, 11, 0, 0, 7); ctx.fill();
      }
    }

    ctx.save();
    // squash around the hip, tilt around the hip
    ctx.translate(cx, hipY);
    ctx.rotate(((P.tilt || 0) + (st.tilt || 0)) * Math.PI / 180);
    ctx.scale(1 / Math.sqrt(sq), sq);
    ctx.translate(-cx, -hipY);

    // Body
    const col = s.color;
    body(ctx, cx, bodyTop, bw, bh);
    const g = ctx.createLinearGradient(cx - bw / 2 * Math.sign(L || 1), 0, cx + bw / 2 * Math.sign(L || 1), 0);
    g.addColorStop(0, shade(col, 0.78));
    g.addColorStop(0.55, col);
    g.addColorStop(1, shade(col, 1.08));
    ctx.fillStyle = RC ? col : g; ctx.fill();
    ctx.save(); ctx.clip();
    const vg = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + bh);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = vg; ctx.fillRect(0, bodyTop, W, bh);
    // outfit details
    const ex = s.extras || [];
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
    if (ex.includes('collar')) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(cx - 34, bodyTop + 4); ctx.lineTo(cx, bodyTop + 46); ctx.lineTo(cx + 34, bodyTop + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (ex.includes('lapels')) {
      ctx.fillStyle = '#f4f1ea';
      ctx.beginPath(); ctx.moveTo(cx - 40, bodyTop); ctx.lineTo(cx, bodyTop + 120); ctx.lineTo(cx + 40, bodyTop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(col, 0.7);
      for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sg * 40, bodyTop - 2); ctx.lineTo(cx + sg * 6, bodyTop + 118); ctx.lineTo(cx + sg * 30, bodyTop + 60); ctx.lineTo(cx + sg * 62, bodyTop + 30); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#fbfbf9'; ctx.beginPath(); ctx.roundRect(cx - bw * 0.36, bodyTop + 52, 26, 8, 2); ctx.fill(); // pocket square
    }
    if (ex.includes('tie')) {
      ctx.fillStyle = '#d9342b';
      ctx.beginPath(); ctx.moveTo(cx, bodyTop + 30); ctx.lineTo(cx + 12, bodyTop + 50); ctx.lineTo(cx + 7, bodyTop + 110); ctx.lineTo(cx, bodyTop + 122); ctx.lineTo(cx - 7, bodyTop + 110); ctx.lineTo(cx - 12, bodyTop + 50); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (ex.includes('buttons')) for (let i = 0; i < 3; i++) dot(ctx, cx + (ex.includes('tie') ? 34 : 0), bodyTop + 70 + i * 34, 6, '#f5c518');
    if (ex.includes('stripe')) { ctx.fillStyle = '#f5c518'; ctx.fillRect(cx - bw, bodyTop + bh * 0.78, bw * 2, 12); }
    const tag = ex.find((e) => e.startsWith('nametag:'));
    if (tag) {
      ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(cx - 46, bodyTop + 72); ctx.rotate(-0.06);
      ctx.beginPath(); ctx.roundRect(-30, -16, 60, 32, 6); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '800 15px Poppins'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tag.slice(8), 0, 1); ctx.restore();
    }
    ctx.restore();
    if (RC) {
      const sd = Math.sign(L || 1);
      celShade(ctx, () => body(ctx, cx, bodyTop, bw, bh), sd * bw * 0.22, -bh * 0.04, shade(col, 0.55), 0.55);
      ctx.save(); body(ctx, cx, bodyTop, bw, bh); ctx.clip(); ctx.globalAlpha = 0.16; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = grainPattern(ctx); ctx.fillRect(0, 0, W, HC); ctx.restore();
    }
    body(ctx, cx, bodyTop, bw, bh);
    ctx.strokeStyle = INK; ctx.lineWidth = RC ? 11 : 12; ctx.stroke();
    if (st.rim) { ctx.save(); ctx.strokeStyle = st.rim; ctx.lineWidth = 5; ctx.globalAlpha = 0.9; ctx.translate(Math.sign(L) * 4, 0); body(ctx, cx, bodyTop, bw - 14, bh - 6); ctx.restore(); }

    if (ex.includes('scarf')) {
      ctx.fillStyle = '#d9342b'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.roundRect(cx - bw * 0.42, bodyTop - 6, bw * 0.84, 34, 16); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(cx + bw * 0.12, bodyTop + 14, 30, 74, 8); ctx.fill(); ctx.stroke();
    }
    // Arms
    const armY = bodyTop + bh * 0.3;
    for (const [side, sgn] of [['R', 1], ['L', -1]]) {
      const a = P[side];
      const root = [cx + sgn * bw * (RC ? 0.44 : 0.4), armY];
      const c = [root[0] + sgn * a.c[0] * U, root[1] + a.c[1] * U];
      const e = [root[0] + sgn * a.e[0] * U, root[1] + a.e[1] * U];
      limb(ctx, root, c, e, RC ? LW : 12);
      dot(ctx, e[0], e[1], RC ? 9 : 12);
      if (!RC) dot(ctx, e[0] - 3, e[1] - 4, 2.2, '#ffffff'); // house touch: highlight spark
      if (P.slip && side === 'R') {
        ctx.save(); ctx.translate(e[0] - 4, e[1] - 40); ctx.rotate(-0.12);
        ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(-52, -40, 104, 74, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.font = '800 15px Poppins'; ctx.textAlign = 'center';
        const sl = st.slip || {};
        ctx.fillText(sl.title ?? 'DELAY SLIP', 0, -18); ctx.font = '700 22px Poppins'; ctx.fillStyle = sl.color || INK; ctx.fillText(sl.big ?? '+7 MIN', 0, 8);
        if (sl.stamp !== '') {
          ctx.strokeStyle = sl.stampColor || '#d9342b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(30, 18, 14, 0, 7); ctx.stroke();
          ctx.fillStyle = sl.stampColor || '#d9342b'; ctx.font = '800 10px Poppins'; ctx.fillText(sl.stamp ?? 'OK', 30, 22);
        }
        ctx.restore();
        dot(ctx, e[0], e[1], 12);
      }
      if (P.choc && side === 'R') {
        // melted chocolate smeared over the palm, with drips
        ctx.save(); ctx.fillStyle = '#5a321c'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(e[0] - 40, e[1] - 74, 80, 96, 10); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4; for (const gy of [-42, -10]) { ctx.beginPath(); ctx.moveTo(e[0] - 36, e[1] + gy); ctx.lineTo(e[0] + 36, e[1] + gy); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(e[0], e[1] - 72); ctx.lineTo(e[0], e[1] + 20); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 4;
        for (const [dx, len] of [[-26, 46], [4, 70], [28, 34]]) { ctx.beginPath(); ctx.roundRect(e[0] + dx - 8, e[1] + 10, 16, len, 8); ctx.fill(); ctx.beginPath(); ctx.arc(e[0] + dx, e[1] + 10 + len, 11, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,230,200,0.55)'; ctx.beginPath(); ctx.ellipse(e[0] - 18, e[1] - 56, 14, 6, -0.4, 0, 7); ctx.fill();
        ctx.restore();
      }
      if (P.egg && side === 'R') {
        ctx.save(); ctx.fillStyle = '#fbf3e4'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(e[0], e[1] - 62, 50, 66, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(e[0] - 18, e[1] - 92, 12, 18, -0.3, 0, 7); ctx.fill(); ctx.restore();
        dot(ctx, e[0], e[1], 12);
      }
      if (P.phone && side === 'R') {
        ctx.save(); ctx.translate(e[0] - 6, e[1] - 26); ctx.rotate(-0.15);
        ctx.fillStyle = '#20242c'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(-20, -36, 40, 70, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6fd3ff'; ctx.fillRect(-14, -28, 28, 50);
        ctx.restore();
        dot(ctx, e[0], e[1], 12);
      }
    }

    // Head (tilt slightly)
    ctx.save();
    ctx.translate(cx, headCy);
    ctx.rotate(((P.headTilt || 0) + (st.headTilt || 0)) * Math.PI / 180);
    ctx.translate(-cx, -headCy);
    if (s.hair === 'bob') {
      ctx.fillStyle = s.hairColor || '#1e1b22'; ctx.strokeStyle = INK; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.roundRect(cx - rx * 1.12, headCy - ry * 0.7, rx * 2.24, ry * 1.75, [rx, rx, 26, 26]); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(cx, headCy, rx, ry, 0, 0, 7);
    if (RC) {
      ctx.fillStyle = s.skin || '#f6f1ea'; ctx.fill();
      const sd = Math.sign(L || 1), hp = () => { ctx.beginPath(); ctx.ellipse(cx, headCy, rx, ry, 0, 0, 7); };
      celShade(ctx, hp, sd * rx * 0.28, -ry * 0.22, '#c9b8a8', 0.55);
      ctx.save(); hp(); ctx.clip(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = grainPattern(ctx); ctx.fillRect(0, 0, W, HC); ctx.restore();
      hp(); ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.stroke();
    } else {
    const hg = ctx.createRadialGradient(cx + L * 46, headCy - 30, 10, cx + L * 30, headCy - 10, rx * 1.25);
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.6, HEAD); hg.addColorStop(1, '#cfd2de');
    ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
    // tiny highlight
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(cx + L * 52, headCy - 50, 12, 6, -0.5 * Math.sign(L || 1), 0, 7); ctx.fill();
    }
    if (s.hair && s.hair !== 'none' && s.hair !== 'cap') drawHair(ctx, cx, headCy, rx, ry, s.hair, s.hairColor || '#5a3a22');
    const fy = headCy + (RC ? 10 : 6);
    drawBrows(ctx, cx, fy, st.brows || 'flat');
    drawEyes(ctx, cx, fy, st.blink ? 'sleep' : st.eyes || 'dot');
    drawMouth(ctx, cx, fy, st.mouth || 'line');
    if (s.glasses) {
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + sg * 34, fy - 2, 26, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - 9, fy - 6); ctx.quadraticCurveTo(cx, fy - 14, cx + 9, fy - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 60, fy - 6); ctx.lineTo(cx - rx * 0.98, fy - 14); ctx.moveTo(cx + 60, fy - 6); ctx.lineTo(cx + rx * 0.98, fy - 14); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sg * 34 - 8, fy - 12, 8, 4, -0.6, 0, 7); ctx.fill(); }
    }
    if (s.mustache) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx - 16, fy + 26, 18, 8, 0.2, 0, 7); ctx.ellipse(cx + 16, fy + 26, 18, 8, -0.2, 0, 7); ctx.fill(); }
    const exs = st.extras || [];
    if (exs.includes('blush')) { ctx.fillStyle = 'rgba(239,120,140,0.45)'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sg * 58, fy + 26, 16, 9, 0, 0, 7); ctx.fill(); } }
    if (exs.includes('egg')) {
      // yolk + white splattered across the face, dripping
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.fillStyle = '#fbf6ea';
      ctx.beginPath();
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = (k % 2 ? 62 : 84); const x = cx - 10 + Math.cos(a) * r, y = fy - 4 + Math.sin(a) * r * 0.8; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      ctx.fillStyle = '#ffc21a'; ctx.beginPath(); ctx.ellipse(cx + 8, fy + 4, 30, 24, 0.3, 0, 7); ctx.fill(); ctx.stroke();
      for (const [dx, len] of [[-40, 50], [24, 70], [52, 36]]) { ctx.fillStyle = dx === 24 ? '#ffc21a' : '#fbf6ea'; ctx.beginPath(); ctx.roundRect(cx + dx - 7, fy + 40, 14, len, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx + dx, fy + 40 + len, 9, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(cx, fy - 6, 10, 5, -0.5, 0, 7); ctx.fill();
      ctx.restore();
    }
    if (exs.includes('sweat')) {
      ctx.fillStyle = '#9fd8ff'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      const sx = cx + rx * 0.82, sy = fy - 30 + (st.sweatY || 0);
      ctx.beginPath(); ctx.moveTo(sx, sy - 22); ctx.quadraticCurveTo(sx + 14, sy, sx, sy + 8); ctx.quadraticCurveTo(sx - 14, sy, sx, sy - 22); ctx.fill(); ctx.stroke();
    }
    if (s.hair === 'cap') drawCap(ctx, cx, headCy, rx, ry, s.capColor || '#1f3566');
    ctx.restore();
    ctx.restore();

    this.tex.needsUpdate = true;
  }

  face(camera, tint) {
    const p = this.group.position;
    this.group.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    this.mat.color.set(tint || '#ffffff');
  }
}

export function makeCast(castSpec, defaultStyle = 'rc') {
  const out = {};
  for (const [id, spec] of Object.entries(castSpec)) { out[id] = new Character(id, spec); out[id].defaultStyle = defaultStyle; }
  return out;
}
