import Link from "next/link";
import { ArrowUpRight, Car, Bike, Plane, Ship, Truck, Zap } from "lucide-react";
import type { CategoryId } from "@/lib/categories";
import { CATEGORY_MAP } from "@/lib/categories";
import type { SourceRef } from "@/lib/types";
import { hostOf, monthYear, shortDate } from "@/lib/format";
import { MachinePhoto } from "./MachinePhoto";

export function CategoryIcon({ id, size = 20, className = "" }: { id: CategoryId; size?: number; className?: string }) {
  const p = { size, strokeWidth: 1.4, className };
  switch (id) {
    case "cars":
      return <Car {...p} />;
    case "electric":
      return <Zap {...p} />;
    case "motorcycles":
      return <Bike {...p} />;
    case "trucks":
      return <Truck {...p} />;
    case "jets":
      return <Plane {...p} />;
    case "yachts":
      return <Ship {...p} />;
  }
}

export { MachinePhoto };

export function SectionHeader({ eyebrow, title, action, id }: { eyebrow?: string; title: string; action?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4" id={id}>
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-[22px] font-semibold tracking-tight sm:text-[26px]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function MachineCard({
  slug,
  name,
  category,
  image,
  score,
  sub,
  year,
}: {
  slug: string;
  name: string;
  category: CategoryId;
  image?: string | null;
  score?: number | null;
  sub?: string;
  year?: number | null;
}) {
  return (
    <Link href={`/m/${slug}${year ? `?year=${year}` : ""}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl border border-line">
        <MachinePhoto src={image} alt={name} category={category} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        {typeof score === "number" && (
          <span className="absolute right-3 top-3 rounded-full bg-[#0b0b0c]/85 px-2.5 py-1 text-[12px] font-semibold text-[#d2ae6c] backdrop-blur" title="MOTLY AI rating">
            {score}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium">{name}</p>
          <p className="truncate text-[13px] text-muted">{sub ?? CATEGORY_MAP[category].label}</p>
        </div>
        <ArrowUpRight size={16} className="mt-1 shrink-0 text-muted transition-colors group-hover:text-gold" />
      </div>
    </Link>
  );
}

export function RatingRing({ score, size = 112, label = "MOTLY AI" }: { score: number | null; size?: number; label?: string }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
      </svg>
      <div className="text-center">
        <div className="num font-semibold leading-none tracking-tight" style={{ fontSize: size * 0.3 }}>
          {score ?? "—"}
        </div>
        <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-gold-ink" style={{ fontSize: Math.max(8, size * 0.08) }}>
          {label}
        </div>
      </div>
    </div>
  );
}

export function ScoreBar({ label, score, note }: { label: string; score: number | null; note?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[14px]">
        <span>{label}</span>
        <span className={`num font-medium ${score === null ? "text-muted" : ""}`}>{score ?? "n/a"}</span>
      </div>
      <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-line">
        {score !== null && <div className="h-full rounded-full bg-gold" style={{ width: `${score}%` }} />}
      </div>
      {note && <p className="mt-2 text-[13px] leading-relaxed text-muted">{note}</p>}
    </div>
  );
}

const KIND_LABEL: Record<SourceRef["kind"], string> = {
  official: "Official",
  reference: "Reference",
  press: "Press",
  dealer: "Dealer",
  marketplace: "Marketplace",
  other: "Web",
};

export function SourceChip({ source, asOf }: { source: SourceRef | undefined; asOf?: string | null }) {
  if (!source) return <span className="text-[11px] text-muted">source unavailable</span>;
  const date = asOf ? monthYear(asOf) : source.publishedAt ? monthYear(source.publishedAt.slice(0, 10)) : null;
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] leading-5 text-muted transition-colors hover:border-gold hover:text-ink"
      title={`${source.name}\n${source.url}\nRetrieved ${shortDate(source.retrievedAt)}`}
    >
      <span className={source.kind === "official" ? "text-gold-ink" : ""}>{KIND_LABEL[source.kind]}</span>
      <span className="truncate">· {hostOf(source.url)}</span>
      {date && <span>· {date}</span>}
    </a>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center">
      {icon && <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-surface text-muted">{icon}</div>}
      <p className="font-medium">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-[14px] text-muted">{children}</div>}
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "gold" | "ok" | "warn" }) {
  const cls =
    tone === "gold"
      ? "border-gold/50 bg-gold-soft text-gold-ink"
      : tone === "ok"
        ? "border-ok/30 text-ok"
        : tone === "warn"
          ? "border-danger/30 text-danger"
          : "border-line text-ink-2";
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] ${cls}`}>{children}</span>;
}
