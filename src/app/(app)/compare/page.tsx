import Link from "next/link";
import { cookies } from "next/headers";
import { GitCompareArrows, X } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { aiEnabled } from "@/lib/ai/client";
import { CATEGORY_MAP, type SpecDef } from "@/lib/categories";
import { cardsFor } from "@/lib/cards";
import { convert, money } from "@/lib/format";
import { getMachinesBySlugs } from "@/lib/machines";
import { getFxRates } from "@/lib/sources/fx";
import type { Fact, MachineRecord } from "@/lib/types";
import { RATING_KEYS } from "@/lib/types";
import { CompareAdd, CompareVerdict } from "@/components/CompareClient";
import { Empty, MachinePhoto, RatingRing, SectionHeader } from "@/components/ui";
import { clearCompareAction, removeFromCompareAction } from "../actions";

export const metadata = { title: "Compare" };

type Cell = { text: string; num: number | null };

function bestIndex(cells: Cell[], better?: "higher" | "lower") {
  if (!better) return -1;
  const nums = cells.map((c) => c.num);
  if (nums.filter((n) => n !== null).length < 2) return -1;
  let best = -1;
  nums.forEach((n, i) => {
    if (n === null) return;
    if (best === -1 || (better === "higher" ? n > nums[best]! : n < nums[best]!)) best = i;
  });
  return best;
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requireUser("/compare");
  const sp = await searchParams;
  const jar = await cookies();
  const fromUrl = (sp.m ?? "").split(",").filter((s) => /^[a-z0-9-]{1,80}$/.test(s));
  const slugs = (fromUrl.length ? fromUrl : (jar.get("motly_compare")?.value ?? "").split(",").filter(Boolean)).slice(0, 4);
  const currency = jar.get("motly_currency")?.value ?? user.currency;

  if (!slugs.length)
    return (
      <div className="container-x py-10">
        <h1 className="text-[32px] font-semibold tracking-tight">Compare</h1>
        <p className="mt-1 text-muted">Put up to four machines side by side — specs, prices, safety and MOTLY AI ratings.</p>
        <div className="mt-6">
          <CompareAdd disabled={false} />
        </div>
        <div className="mt-10">
          <Empty title="Nothing to compare yet" icon={<GitCompareArrows size={18} />}>
            Add machines above, or tap <span className="font-medium text-ink">Compare</span> on any machine profile.
          </Empty>
        </div>
      </div>
    );

  const [map, fx, cards] = await Promise.all([getMachinesBySlugs(slugs), getFxRates(), cardsFor(slugs)]);
  const machines = slugs.map((s) => map.get(s)).filter((m): m is MachineRecord => !!m);
  const names = Object.fromEntries(machines.map((m) => [m.identity.slug, m.ai?.canonicalName ?? m.identity.name]));
  const rates = fx ? { date: fx.date, rates: fx.rates } : null;

  // Spec rows: union of the categories' spec definitions, in order.
  const specDefs: SpecDef[] = [];
  for (const m of machines) for (const s of CATEGORY_MAP[m.identity.category].specs) if (!specDefs.some((x) => x.key === s.key)) specDefs.push(s);
  const fact = (m: MachineRecord, k: string): Fact | undefined => m.ai?.specs[k] ?? m.base?.specs[k];
  const units = (k: string) => new Set(machines.map((m) => fact(m, k)?.unit).filter(Boolean));

  const priceOf = (m: MachineRecord, types: string[]) => {
    const ps = (m.ai?.prices ?? []).filter((p) => types.includes(p.type) && p.kind !== "outdated");
    const conv = ps.map((p) => ({ p, v: convert(p.amount, p.currency, currency, rates) })).filter((x) => x.v !== null);
    conv.sort((a, b) => a.v! - b.v!);
    return conv[0] ?? null;
  };

  const rows: { group: string; label: string; cells: Cell[]; better?: "higher" | "lower" }[] = [];
  rows.push({ group: "MOTLY AI", label: "Overall rating", better: "higher", cells: machines.map((m) => ({ text: m.ai?.rating.overall?.toString() ?? "—", num: m.ai?.rating.overall ?? null })) });
  for (const r of RATING_KEYS)
    rows.push({
      group: "MOTLY AI",
      label: r.label,
      better: "higher",
      cells: machines.map((m) => {
        const s = m.ai?.rating.scores[r.key]?.score ?? null;
        return { text: s?.toString() ?? "—", num: s };
      }),
    });
  for (const [label, types] of [
    ["Starting price", ["starting_msrp"]],
    ["Lowest new price", ["current_new", "by_variant", "starting_msrp"]],
    ["Lowest used price", ["used_low"]],
  ] as const)
    rows.push({
      group: `Price (${currency})`,
      label,
      better: "lower",
      cells: machines.map((m) => {
        const x = priceOf(m, [...types]);
        return { text: x ? money(x.v!, currency) : "—", num: x?.v ?? null };
      }),
    });
  rows.push({
    group: `Price (${currency})`,
    label: "Published running cost",
    cells: machines.map((m) => {
      const c = m.ai?.costs[0];
      return { text: c ? `${money(c.amount, c.currency)} ${c.period}` : "—", num: null };
    }),
  });
  for (const s of specDefs) {
    const sameUnit = units(s.key).size <= 1;
    rows.push({
      group: "Specifications",
      label: s.label,
      better: sameUnit ? s.better : undefined,
      cells: machines.map((m) => {
        const f = fact(m, s.key);
        return { text: f?.value ?? "—", num: f?.numeric ?? null };
      }),
    });
  }
  rows.push({ group: "Safety & reliability", label: "NHTSA overall", better: "higher", cells: machines.map((m) => ({ text: /^\d$/.test(m.base?.safety?.[0]?.overall ?? "") ? `${m.base!.safety![0].overall}★` : m.base?.safety?.[0] ? "Not rated" : "—", num: Number(m.base?.safety?.[0]?.overall) || null })) });
  rows.push({ group: "Safety & reliability", label: "NHTSA recalls (model year)", better: "lower", cells: machines.map((m) => ({ text: m.base?.recalls ? `${m.base.recalls.items.length} (${m.base.recalls.year})` : "—", num: m.base?.recalls?.items.length ?? null })) });

  const groups = Array.from(new Set(rows.map((r) => r.group)));
  const ready = machines.every((m) => !!m.ai);
  const cols = `minmax(150px,200px) repeat(${machines.length}, minmax(170px,1fr))`;

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold tracking-tight">Compare</h1>
          <p className="mt-1 text-muted">{machines.length} of 4 machines · gold dots mark the best value in each comparable row.</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <CompareAdd disabled={machines.length >= 4} />
          <form action={clearCompareAction}>
            <button className="btn-ghost btn-sm">Clear</button>
          </form>
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-line">
        <div className="min-w-fit">
          <div className="grid border-b border-line" style={{ gridTemplateColumns: cols }}>
            <div className="sticky left-0 z-10 bg-bg p-4" />
            {machines.map((m) => {
              const card = cards.find((c) => c.slug === m.identity.slug);
              return (
                <div key={m.identity.slug} className="relative p-4">
                  <form action={removeFromCompareAction.bind(null, m.identity.slug)} className="absolute right-3 top-3 z-10">
                    <button className="grid h-7 w-7 place-items-center rounded-full bg-bg/90 text-muted hover:text-ink" aria-label={`Remove ${names[m.identity.slug]}`}>
                      <X size={14} />
                    </button>
                  </form>
                  <Link href={`/m/${m.identity.slug}`} className="group block">
                    <MachinePhoto src={card?.image} alt={names[m.identity.slug]} category={m.identity.category} className="aspect-[4/3] w-full rounded-xl" />
                    <p className="mt-3 font-medium group-hover:underline">{names[m.identity.slug]}</p>
                    <p className="text-[12px] text-muted">{CATEGORY_MAP[m.identity.category].label}</p>
                  </Link>
                  <div className="mt-3">
                    {m.ai ? <RatingRing score={m.ai.rating.overall} size={64} /> : <Link href={`/m/${m.identity.slug}`} className="text-[12px] text-gold-ink underline">Open to research</Link>}
                  </div>
                </div>
              );
            })}
          </div>
          {groups.map((g) => (
            <div key={g}>
              <div className="sticky left-0 border-b border-line bg-surface px-4 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{g}</div>
              {rows
                .filter((r) => r.group === g)
                .map((r) => {
                  const best = bestIndex(r.cells, r.better);
                  return (
                    <div key={r.label} className="grid border-b border-line last:border-0" style={{ gridTemplateColumns: cols }}>
                      <div className="sticky left-0 z-10 bg-bg px-4 py-3 text-[13px] text-muted">{r.label}</div>
                      {r.cells.map((c, i) => (
                        <div key={i} className={`flex items-start gap-2 px-4 py-3 text-[13px] ${best === i ? "font-medium" : ""}`}>
                          {best === i && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-label="Best" />}
                          <span className={c.text === "—" ? "text-muted" : ""}>{c.text}</span>
                        </div>
                      ))}
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted">Every value comes from the machine&apos;s sourced profile; open a profile to see each source and date. “—” means not available.</p>

      <section className="mt-14">
        <SectionHeader eyebrow="MOTLY AI" title="Recommendation" />
        {machines.length >= 2 ? (
          <CompareVerdict slugs={machines.map((m) => m.identity.slug)} names={names} ready={ready} enabled={aiEnabled()} />
        ) : (
          <p className="text-[14px] text-muted">Add at least one more machine for a recommendation.</p>
        )}
      </section>
    </div>
  );
}
