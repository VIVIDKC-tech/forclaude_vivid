// Runtime "hand-painted" textures: base fill -> brush dabs -> pattern -> grime -> ink accents.
import * as THREE from 'three';
import { mulberry32, hexToRgb, rgbToHex } from './util.js';

const cache = new Map();

function jitterColor(hex, rnd, amt) {
  const [r, g, b] = hexToRgb(hex);
  const k = 1 + (rnd() - 0.5) * 2 * amt;
  const hue = (rnd() - 0.5) * amt * 40;
  return rgbToHex([r * k + hue, g * k, b * k - hue]);
}

function inkLine(ctx, rnd, x0, y0, x1, y1, w, alpha = 0.55) {
  ctx.save();
  ctx.strokeStyle = `rgba(35,26,23,${alpha})`;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t + (rnd() - 0.5) * w * 1.4;
    const y = y0 + (y1 - y0) * t + (rnd() - 0.5) * w * 1.4;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * opts: { base, size=1024, dabs=900, var=0.06, pattern: 'tiles'|'planks'|'panels'|'concrete'|'bricks'|'none',
 *         rep:[u,v], grime=0.5, cracks=0, seed, accent }
 */
export function paintedTexture(opts) {
  const key = JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const S = opts.size || 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(opts.seed || 7);
  ctx.fillStyle = opts.base;
  ctx.fillRect(0, 0, S, S);

  // 1. Brush mottling
  const dabs = opts.dabs ?? 900;
  for (let i = 0; i < dabs; i++) {
    ctx.save();
    ctx.globalAlpha = 0.03 + rnd() * 0.06;
    ctx.fillStyle = jitterColor(opts.base, rnd, opts.var ?? 0.07);
    ctx.translate(rnd() * S, rnd() * S);
    ctx.rotate(rnd() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, S * (0.02 + rnd() * 0.07), S * (0.01 + rnd() * 0.03), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Pattern
  const p = opts.pattern || 'none';
  const line = opts.lineColor || 'rgba(35,26,23,0.22)';
  if (p === 'tiles' || p === 'bricks') {
    const nx = opts.cells?.[0] || 8, ny = opts.cells?.[1] || 8;
    const cw = S / nx, ch = S / ny;
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const off = p === 'bricks' && y % 2 ? cw / 2 : 0;
        ctx.fillStyle = jitterColor(opts.base, rnd, 0.05);
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x * cw + off + 3, y * ch + 3, cw - 6, ch - 6);
        ctx.globalAlpha = 1;
        if (p === 'bricks' && off) {
          ctx.fillStyle = jitterColor(opts.base, rnd, 0.05);
          ctx.globalAlpha = 0.5;
          ctx.fillRect(off - cw + 3, y * ch + 3, cw - 6, ch - 6);
          ctx.globalAlpha = 1;
        }
      }
    ctx.strokeStyle = line;
    ctx.lineWidth = S / 200;
    for (let y = 0; y <= ny; y++) inkLine(ctx, rnd, 0, y * ch, S, y * ch, S / 260, 0.25);
    for (let y = 0; y < ny; y++)
      for (let x = 0; x <= nx; x++) {
        const off = p === 'bricks' && y % 2 ? cw / 2 : 0;
        inkLine(ctx, rnd, x * cw + off, y * ch, x * cw + off, (y + 1) * ch, S / 260, 0.22);
      }
  } else if (p === 'planks') {
    const n = opts.cells?.[0] || 6;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = jitterColor(opts.base, rnd, 0.08);
      ctx.globalAlpha = 0.45;
      ctx.fillRect(0, (i * S) / n, S, S / n);
      ctx.globalAlpha = 1;
      inkLine(ctx, rnd, 0, (i * S) / n, S, (i * S) / n, S / 300, 0.35);
      for (let g = 0; g < 5; g++) {
        const y = (i + rnd()) * (S / n);
        inkLine(ctx, rnd, rnd() * S * 0.3, y, S * (0.6 + rnd() * 0.4), y + (rnd() - 0.5) * 8, S / 900, 0.12);
      }
    }
  } else if (p === 'panels') {
    const n = opts.cells?.[0] || 3;
    for (let i = 1; i < n; i++) inkLine(ctx, rnd, (i * S) / n, 0, (i * S) / n, S, S / 300, 0.35);
    ctx.fillStyle = 'rgba(35,26,23,0.35)';
    for (let i = 0; i <= n; i++)
      for (let y = 0; y < 10; y++) {
        ctx.beginPath();
        ctx.arc((i * S) / n + (i ? -10 : 10), (y + 0.5) * (S / 10), S / 220, 0, 7);
        ctx.fill();
      }
  } else if (p === 'concrete') {
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }

  // 3. Grime toward the bottom edge (cheap baked AO)
  const grime = opts.grime ?? 0.4;
  if (grime > 0) {
    const g = ctx.createLinearGradient(0, S * 0.55, 0, S);
    g.addColorStop(0, 'rgba(30,20,20,0)');
    g.addColorStop(1, `rgba(30,20,20,${0.28 * grime})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 120 * grime; i++) {
      ctx.globalAlpha = 0.04 + rnd() * 0.05;
      ctx.fillStyle = '#2a1f1c';
      ctx.beginPath();
      ctx.ellipse(rnd() * S, S * (0.7 + rnd() * 0.3), 10 + rnd() * 50, 4 + rnd() * 14, 0, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 4. Ink cracks
  for (let i = 0; i < (opts.cracks || 0); i++) {
    let x = rnd() * S, y = rnd() * S;
    for (let k = 0; k < 4; k++) {
      const nx = x + (rnd() - 0.5) * 90, ny = y + (rnd() - 0.3) * 90;
      inkLine(ctx, rnd, x, y, nx, ny, 2.5, 0.45);
      x = nx; y = ny;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  if (opts.rep) tex.repeat.set(opts.rep[0], opts.rep[1]);
  cache.set(key, tex);
  return tex;
}

export function paintedMat(opts, extra = {}) {
  return new THREE.MeshStandardMaterial({
    map: paintedTexture(opts),
    roughness: extra.roughness ?? 0.8,
    metalness: extra.metalness ?? 0.05,
    ...extra,
  });
}

// Inverted-hull ink outline, only for hero props.
export function inkOutline(mesh, scale = 1.025, opacity = 0.85) {
  const m = new THREE.MeshBasicMaterial({ color: 0x231a17, side: THREE.BackSide, transparent: opacity < 1, opacity });
  const o = new THREE.Mesh(mesh.geometry, m);
  o.scale.setScalar(scale);
  o.userData.isOutline = true;
  mesh.add(o);
  return o;
}

// Canvas texture with big readable text (signs / screens).
export function signTexture({ w = 1024, h = 256, bg = '#1d2b4a', fg = '#ffffff', lines = [], font = 'Poppins', border = null, seed = 3, glow = false }) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(seed);
  for (let i = 0; i < 200; i++) {
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = rnd() > 0.5 ? '#fff' : '#000';
    ctx.beginPath();
    ctx.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 60, 8 + rnd() * 20, rnd() * 3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = h * 0.05;
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const L of lines) {
    ctx.font = `${L.weight || 800} ${L.size}px ${font}`;
    ctx.fillStyle = L.color || fg;
    if (glow) { ctx.shadowColor = L.color || fg; ctx.shadowBlur = L.size * 0.25; }
    ctx.fillText(L.text, L.x ?? w / 2, L.y);
    ctx.shadowBlur = 0;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}
