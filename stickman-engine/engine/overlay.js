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
}
