// 2D overlay drawn after post: one-word pop captions, flash frames, ink iris close.
import { easeOutBack, clamp } from './util.js';

export class Overlay {
  constructor(canvas, fps) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.fps = fps;
  }

  draw(t, film, fx) {
    const { ctx, c } = this;
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    // Composited layers (motion-blur accumulation, dissolve-out of the previous shot)
    for (const u of fx.under || []) { ctx.globalAlpha = u.alpha; ctx.drawImage(u.img, 0, 0, W, H); }
    ctx.globalAlpha = 1;

    // Flash frames (cut accents)
    if (fx.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${fx.flash})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Ink iris close (end stamp)
    if (fx.iris != null) {
      const r = fx.iris.r;
      ctx.save();
      ctx.fillStyle = '#0b0807';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(fx.iris.x, fx.iris.y, Math.max(r, 0.01), 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      if (r > 1) {
        ctx.strokeStyle = '#231a17';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(fx.iris.x, fx.iris.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Effects kit (Rick's Clips cartoon accents): impact lines, puffs, '!' marks, sparkles, sweat, speed streaks,
    // and diagram marks (arrow, ring, label) for explainer inserts. Ink colour matches the outline pass.
    for (const m of fx.marks || []) this.mark(m);

    // Caption: the word whose [t0,t1) contains t, held until the next word starts.
    const words = film.words;
    let cur = null;
    for (const w of words) if (t >= w.t0) cur = w;
    if (!cur) return;
    const next = words[words.indexOf(cur) + 1];
    const end = next ? next.t0 : cur.t1 + 0.4;
    if (t >= Math.max(cur.t1 + 0.25, end) && !next) return;
    if (fx.iris && fx.iris.r < 40) return;
    const age = (t - cur.t0) * this.fps; // frames since pop
    const p = clamp(age / 4, 0, 1);
    let s = 0.6 + 0.4 * easeOutBack(p);
    const emph = !!cur.emph;
    if (emph) s *= 1.15;
    const size = 74;
    ctx.save();
    ctx.translate(W / 2, H * 0.7);
    ctx.scale(s, s);
    ctx.font = `800 ${size}px Poppins`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowOffsetY = 4;
    ctx.shadowBlur = 6;
    ctx.lineWidth = 18; // 9 px visible outside the glyph
    ctx.strokeStyle = '#000';
    ctx.strokeText(cur.w, 0, 0);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = emph ? '#ffd84a' : '#ffffff';
    ctx.fillText(cur.w, 0, 0);
    ctx.restore();
  }

  mark(m) {
    const { ctx } = this, ink = '#1c120d', k = Math.min(1, Math.max(0, m.k)), sz = (m.size ?? 1) * 90;
    const pop = k < 0.2 ? easeOutBack(k / 0.2) : 1, fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ctx.save(); ctx.translate(m.x, m.y); ctx.globalAlpha = fade; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const wob = (i) => Math.sin(i * 12.9898) * 0.5 + 0.5;
    switch (m.type) {
      case 'impact': { // radial burst lines
        ctx.strokeStyle = ink; ctx.lineWidth = 7;
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + wob(i) * 0.3, r0 = sz * (0.55 + 0.35 * k), r1 = r0 + sz * (0.35 + 0.3 * wob(i + 3)) * pop;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
        break; }
      case 'puff': { // smoke/dust puff that swells and drifts up
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = sz * 0.28 * (0.6 + 0.8 * k), d = sz * 0.35 * (0.5 + k);
          ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.6 - k * sz * 0.4, r, 0, Math.PI * 2);
          ctx.fillStyle = m.color ?? '#efe6da'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(); }
        break; }
      case 'bang': case 'label': { // '!' / '?' over a head, or a diagram label
        const txt = m.text ?? (m.type === 'bang' ? '!' : '');
        ctx.translate(0, -sz * 0.25 * pop); ctx.scale(pop, pop); ctx.rotate((m.type === 'bang' ? -0.12 : 0));
        ctx.font = `900 ${m.type === 'bang' ? sz * 1.3 : sz * 0.6}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 14; ctx.strokeStyle = ink; ctx.strokeText(txt, 0, 0); ctx.fillStyle = m.color ?? (m.type === 'bang' ? '#ffd84a' : '#ffffff'); ctx.fillText(txt, 0, 0);
        break; }
      case 'sparkle': {
        for (let i = 0; i < 4; i++) { const a = wob(i) * 6.28, d = sz * (0.4 + 0.5 * wob(i + 7)), r = sz * 0.2 * pop * (1 - k * 0.6);
          ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.beginPath();
          for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * 0.3 : r, aa = (j / 8) * Math.PI * 2; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
          ctx.closePath(); ctx.fillStyle = m.color ?? '#fff6c8'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
        break; }
      case 'sweat': {
        ctx.translate(sz * 0.45, k * sz * 0.5); ctx.beginPath(); ctx.moveTo(0, -sz * 0.25);
        ctx.quadraticCurveTo(sz * 0.18, 0, 0, sz * 0.12); ctx.quadraticCurveTo(-sz * 0.18, 0, 0, -sz * 0.25);
        ctx.fillStyle = m.color ?? '#9fd6ff'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
        break; }
      case 'streak': { // speed lines trailing a moving thing (dir: radians, 0 = moving right)
        ctx.rotate(m.dir ?? 0); ctx.strokeStyle = m.color ?? ink; ctx.lineWidth = 5;
        for (let i = 0; i < 5; i++) { const y = (i - 2) * sz * 0.22, x0 = -sz * (0.6 + wob(i) * 0.4), len = sz * (0.6 + wob(i + 2) * 0.6) * pop;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - len, y); ctx.stroke(); }
        break; }
      case 'ring': { // diagram highlight: circle drawn on
        ctx.strokeStyle = m.color ?? '#ff4a3a'; ctx.lineWidth = 10; ctx.beginPath();
        ctx.ellipse(0, 0, sz * (m.rx ?? 1), sz * (m.ry ?? 1), -0.2, 0, Math.PI * 2 * Math.min(1, k / 0.35)); ctx.stroke();
        break; }
      case 'arrow': { // diagram arrow from (x,y) to (x2,y2), drawn on
        const dx = (m.x2 ?? m.x + sz * 2) - m.x, dy = (m.y2 ?? m.y) - m.y, d = Math.min(1, k / 0.35);
        const ex = dx * d, ey = dy * d, ang = Math.atan2(dy, dx), h = 34;
        for (const [col, w] of [[ink, 20], [m.color ?? '#ff4a3a', 11]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey);
          ctx.moveTo(ex - Math.cos(ang - 0.5) * h, ey - Math.sin(ang - 0.5) * h); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(ang + 0.5) * h, ey - Math.sin(ang + 0.5) * h); ctx.stroke(); }
        break; }
    }
    ctx.restore();
  }
}
