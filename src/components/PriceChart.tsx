"use client";

import { useMemo, useRef, useState } from "react";

export type ChartPoint = { t: number; label: string; amount: number; display: string; note: string };

/**
 * Single-series price history. 2px line, 8px markers, recessive grid,
 * crosshair + tooltip that snaps to the nearest point. The price tables on the
 * page carry the same values for readers who don't hover.
 */
export function PriceChart({ points, currency, title }: { points: ChartPoint[]; currency: string; title: string }) {
  const W = 640;
  const H = 220;
  const pad = { l: 56, r: 16, t: 16, b: 28 };
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const { xs, ys, ticks, minT, maxT } = useMemo(() => {
    const ts = points.map((p) => p.t);
    const vs = points.map((p) => p.amount);
    const minT = Math.min(...ts);
    const maxT = Math.max(...ts);
    let lo = Math.min(...vs);
    let hi = Math.max(...vs);
    if (lo === hi) {
      lo *= 0.9;
      hi *= 1.1;
    }
    const span = hi - lo;
    lo = Math.max(0, lo - span * 0.15);
    hi = hi + span * 0.15;
    const x = (t: number) => pad.l + (maxT === minT ? (W - pad.l - pad.r) / 2 : ((t - minT) / (maxT - minT)) * (W - pad.l - pad.r));
    const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
    const ticks = [0, 0.5, 1].map((f) => lo + (hi - lo) * f).map((v) => ({ v, y: y(v) }));
    return { xs: points.map((p) => x(p.t)), ys: points.map((p) => y(p.amount)), ticks, minT, maxT };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);

  const compact = (v: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(v);
  const yearOf = (t: number) => new Date(t).getUTCFullYear();

  const onMove = (e: React.PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    xs.forEach((x, i) => {
      if (Math.abs(x - px) < Math.abs(xs[best] - px)) best = i;
    });
    setHover(best);
  };

  const d = xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  const h = hover !== null ? points[hover] : null;

  return (
    <figure className="relative">
      <figcaption className="mb-2 text-[13px] font-medium text-ink-2">{title}</figcaption>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none"
        role="img"
        aria-label={`${title}: ${points.map((p) => `${p.label} ${p.display}`).join("; ")}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t.v}>
            <line x1={pad.l} x2={W - pad.r} y1={t.y} y2={t.y} stroke="var(--line)" strokeWidth="1" />
            <text x={pad.l - 8} y={t.y + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {compact(t.v)}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 8} fontSize="11" fill="var(--muted)">
          {yearOf(minT)}
        </text>
        {maxT !== minT && (
          <text x={W - pad.r} y={H - 8} textAnchor="end" fontSize="11" fill="var(--muted)">
            {yearOf(maxT)}
          </text>
        )}
        {hover !== null && <line x1={xs[hover]} x2={xs[hover]} y1={pad.t} y2={H - pad.b} stroke="var(--line-strong)" strokeWidth="1" />}
        <path d={d} fill="none" stroke="var(--chart-line)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {xs.map((x, i) => (
          <circle key={i} cx={x} cy={ys[i]} r={hover === i ? 5.5 : 4} fill="var(--chart-line)" stroke="var(--elevated)" strokeWidth="2" />
        ))}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-line bg-elevated px-3 py-2 text-[12px] shadow-soft"
          style={{ left: `${(xs[hover] / W) * 100}%`, top: 8 }}
        >
          <div className="num text-[14px] font-semibold text-ink">{h.display}</div>
          <div className="flex items-center gap-1.5 text-muted">
            <span className="inline-block h-[2px] w-3 rounded" style={{ background: "var(--chart-line)" }} />
            {h.label}
          </div>
          <div className="text-muted">{h.note}</div>
        </div>
      )}
    </figure>
  );
}
