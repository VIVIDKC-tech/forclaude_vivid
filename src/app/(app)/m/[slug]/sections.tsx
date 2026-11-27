import Link from "next/link";
import { ArrowUpRight, CircleAlert, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { CATEGORY_MAP, specLabel } from "@/lib/categories";
import { convert, isOutdated, money, monthYear, shortDate, type Rates } from "@/lib/format";
import type { AiProfile, BaseProfile, Fact, MachineRecord, PricePoint, SourceRef } from "@/lib/types";
import { RATING_KEYS } from "@/lib/types";
import { PriceChart, type ChartPoint } from "@/components/PriceChart";
import { Pill, RatingRing, ScoreBar, SourceChip } from "@/components/ui";

export type Sources = Map<string, SourceRef>;

export function sourceMap(m: MachineRecord): Sources {
  const map: Sources = new Map();
  for (const s of m.base?.sources ?? []) map.set(s.id, s);
  for (const s of m.ai?.sources ?? []) map.set(s.id, s);
  return map;
}

export function NA({ children = "Not available" }: { children?: React.ReactNode }) {
  return <span className="text-[14px] text-muted">{children}</span>;
}

function FactValue({ fact, sources }: { fact: Fact | undefined; sources: Sources }) {
  if (!fact) return <NA />;
  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <span className="text-[15px] sm:text-right">{fact.value}</span>
      {fact.note && <span className="text-[12px] text-muted sm:text-right">{fact.note}</span>}
      <SourceChip source={sources.get(fact.sourceId)} asOf={fact.asOf} />
    </div>
  );
}

export function FactRows({ rows, sources }: { rows: { label: string; fact?: Fact; node?: React.ReactNode }[]; sources: Sources }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map((r) => (
        <div key={r.label} className="grid gap-1.5 py-3.5 sm:grid-cols-[200px_1fr] sm:gap-6">
          <dt className="text-[14px] text-muted">{r.label}</dt>
          <dd className="sm:text-right">{r.node ?? <FactValue fact={r.fact} sources={sources} />}</dd>
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------- specs --------------------------------- */

export function SpecsSection({ m, sources }: { m: MachineRecord; sources: Sources }) {
  const cat = CATEGORY_MAP[m.identity.category];
  const ai = m.ai?.specs ?? {};
  const base = m.base?.specs ?? {};
  const rows = cat.specs.map((s) => {
    const primary = ai[s.key] ?? base[s.key];
    const secondary = ai[s.key] && base[s.key] && base[s.key].value !== ai[s.key].value ? base[s.key] : undefined;
    return { key: s.key, label: s.label, primary, secondary };
  });
  const extraKeys = Array.from(new Set([...Object.keys(ai), ...Object.keys(base)])).filter((k) => !cat.specs.some((s) => s.key === k));
  const found = rows.filter((r) => r.primary).length;

  return (
    <div>
      <p className="mb-4 text-[13px] text-muted">
        {found} of {cat.specs.length} {cat.label.toLowerCase()} specifications verified with a source. Missing items show “Not available” — MOTLY never fills gaps with
        guesses.
      </p>
      <dl className="divide-y divide-line rounded-2xl border border-line px-5">
        {rows.map((r) => (
          <div key={r.key} className="grid gap-1.5 py-3.5 sm:grid-cols-[220px_1fr] sm:gap-6">
            <dt className="text-[14px] text-muted">{r.label}</dt>
            <dd className="space-y-2 sm:text-right">
              <FactValue fact={r.primary} sources={sources} />
              {r.secondary && (
                <div className="flex flex-col items-start gap-1 sm:items-end">
                  <span className="text-[13px] text-ink-2">US EPA: {r.secondary.value}</span>
                  <SourceChip source={sources.get(r.secondary.sourceId)} asOf={r.secondary.asOf} />
                </div>
              )}
            </dd>
          </div>
        ))}
        {extraKeys.map((k) => (
          <div key={k} className="grid gap-1.5 py-3.5 sm:grid-cols-[220px_1fr] sm:gap-6">
            <dt className="text-[14px] text-muted">{specLabel(m.identity.category, k).replace(/^\w/, (c) => c.toUpperCase())}</dt>
            <dd className="sm:text-right">
              <FactValue fact={ai[k] ?? base[k]} sources={sources} />
            </dd>
          </div>
        ))}
      </dl>

      {m.base?.epa && m.base.epa.length > 1 && (
        <details className="mt-6 rounded-2xl border border-line">
          <summary className="cursor-pointer px-5 py-4 text-[14px] font-medium">U.S. EPA data for {m.base.epa.length} configurations</summary>
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-muted">
                <tr>
                  <th className="px-5 py-3 font-normal">Configuration</th>
                  <th className="px-3 py-3 font-normal">Engine / motor</th>
                  <th className="px-3 py-3 font-normal">Transmission</th>
                  <th className="px-3 py-3 font-normal">Economy</th>
                  <th className="px-3 py-3 font-normal">Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {m.base.epa.map((v) => (
                  <tr key={v.id}>
                    <td className="px-5 py-3">{v.label}</td>
                    <td className="px-3 py-3">{v.facts.engine?.value ?? v.facts.motor_power?.value ?? "—"}</td>
                    <td className="px-3 py-3">{v.facts.transmission?.value ?? "—"}</td>
                    <td className="px-3 py-3">{v.facts.fuel_economy?.value ?? "—"}</td>
                    <td className="px-3 py-3">{v.facts.driving_range?.value ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-5 py-3">
            <SourceChip source={sources.get("epa")} />
          </div>
        </details>
      )}
    </div>
  );
}

export function SafetySection({ base, sources }: { base: BaseProfile | null; sources: Sources }) {
  if (!base?.safety?.length && !base?.recalls) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {base?.safety?.length ? (
        <div className="card p-5">
          <p className="flex items-center gap-2 font-medium">
            <ShieldCheck size={17} className="text-gold" /> NHTSA 5-Star Safety Ratings
          </p>
          <div className="mt-4 space-y-5">
            {base.safety.map((s) => (
              <div key={s.description}>
                <p className="text-[13px] text-muted">{s.description}</p>
                <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                  {[
                    ["Overall", s.overall],
                    ["Frontal", s.frontal],
                    ["Side", s.side],
                    ["Rollover", s.rollover],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-surface px-2 py-3">
                      <div className="num text-[17px] font-semibold">{/^\d$/.test(v) ? `${v}★` : "—"}</div>
                      <div className="text-[11px] text-muted">{k}</div>
                    </div>
                  ))}
                </div>
                {Object.keys(s.features).length > 0 && (
                  <p className="mt-2 text-[12px] text-muted">
                    {Object.entries(s.features)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4">
            <SourceChip source={sources.get("nhtsa")} />
          </div>
        </div>
      ) : null}
      {base?.recalls && (
        <div className="card p-5">
          <p className="flex items-center gap-2 font-medium">
            <CircleAlert size={17} className="text-gold" /> NHTSA recalls · {base.recalls.year} model year
          </p>
          {base.recalls.items.length ? (
            <ul className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
              {base.recalls.items.map((r) => (
                <li key={r.campaign} className="rounded-xl bg-surface p-3 text-[13px]">
                  <p className="font-medium">{r.component}</p>
                  <p className="mt-1 line-clamp-3 text-muted">{r.summary}</p>
                  <p className="mt-1 text-[12px] text-muted">
                    Campaign {r.campaign} · {shortDate(r.date)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-muted">No recalls on file for this model year.</p>
          )}
          <div className="mt-4">
            <SourceChip source={sources.get("nhtsa-recalls")} />
          </div>
        </div>
      )}
    </div>
  );
}

/* --------------------------------- prices --------------------------------- */

const KIND_TONE: Record<PricePoint["kind"], { label: string; tone: "gold" | "neutral" | "warn" }> = {
  official: { label: "Official price", tone: "gold" },
  dealer: { label: "Dealer price", tone: "neutral" },
  market_estimate: { label: "Market estimate", tone: "neutral" },
  auction: { label: "Auction result", tone: "neutral" },
  outdated: { label: "Outdated", tone: "warn" },
};

function PriceAmount({ p, currency, fx }: { p: { amount: number; currency: string }; currency: string; fx: Rates }) {
  const conv = convert(p.amount, p.currency, currency, fx);
  return (
    <span className="num">
      <span className="font-semibold">{money(p.amount, p.currency)}</span>
      {p.currency !== currency && conv !== null && <span className="ml-1.5 text-[13px] text-muted">≈ {money(conv, currency)}</span>}
    </span>
  );
}

function KindPill({ p }: { p: PricePoint }) {
  const outdated = p.kind === "outdated" || isOutdated(p.asOf);
  const k = outdated ? KIND_TONE.outdated : KIND_TONE[p.kind];
  return <Pill tone={k.tone}>{k.label}</Pill>;
}

export function PriceSection({ ai, sources, currency, fx }: { ai: AiProfile | null; sources: Sources; currency: string; fx: Rates }) {
  const prices = ai?.prices ?? [];
  if (!prices.length)
    return (
      <p className="rounded-2xl border border-dashed border-line-strong p-6 text-[14px] text-muted">
        {ai
          ? "No verifiable prices were found in published sources. MOTLY doesn't estimate prices without a source — check the marketplaces in “Where to buy”."
          : "Prices appear once MOTLY AI has researched this machine."}
      </p>
    );

  const pick = (types: PricePoint["type"][]) => prices.filter((p) => types.includes(p.type));
  const lowest = (list: PricePoint[]) =>
    [...list].sort((a, b) => (convert(a.amount, a.currency, "USD", fx) ?? a.amount) - (convert(b.amount, b.currency, "USD", fx) ?? b.amount))[0];
  const starting = lowest(pick(["starting_msrp"]));
  const market = pick(["market_estimate"])[0] ?? lowest(pick(["current_new"]));
  const newList = pick(["current_new", "starting_msrp", "by_variant"]);
  const used = pick(["used_low", "used_high"]);

  const range = (list: PricePoint[]) => {
    if (!list.length) return null;
    const conv = list.map((p) => ({ p, v: convert(p.amount, p.currency, currency, fx) }));
    if (conv.some((c) => c.v === null)) return null;
    const sorted = conv.sort((a, b) => a.v! - b.v!);
    return { lo: sorted[0], hi: sorted[sorted.length - 1] };
  };
  const newRange = range(newList);
  const usedRange = range(used);

  const byVariant = pick(["by_variant"]);
  const byYear = pick(["by_year"]).sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
  const history = prices.filter((p) => p.type === "historical" || p.type === "by_year" || p.type === "starting_msrp");
  // Chart only one currency, the most common one, and only dated points.
  const cur = Object.entries(history.reduce<Record<string, number>>((acc, p) => ((acc[p.currency] = (acc[p.currency] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1])[0]?.[0];
  const chartPoints: ChartPoint[] = history
    .filter((p) => p.currency === cur)
    .map((p) => {
      const t = p.asOf ? Date.parse(p.asOf.length === 4 ? `${p.asOf}-07-01` : p.asOf.length === 7 ? `${p.asOf}-01` : p.asOf) : p.year ? Date.parse(`${p.year}-07-01`) : NaN;
      return { t, label: p.year ? `${p.year} · ${p.label}` : p.label, amount: p.amount, display: money(p.amount, p.currency), note: `${KIND_TONE[p.kind].label}${p.asOf ? ` · ${monthYear(p.asOf)}` : ""}` };
    })
    .filter((p) => Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);

  const Card = ({ title, children, p }: { title: string; children: React.ReactNode; p?: PricePoint }) => (
    <div className="card flex flex-col justify-between gap-3 p-5">
      <div>
        <p className="text-[13px] text-muted">{title}</p>
        <div className="mt-2 text-[22px] tracking-tight">{children}</div>
      </div>
      {p && (
        <div className="flex flex-wrap items-center gap-2">
          <KindPill p={p} />
          <SourceChip source={sources.get(p.sourceId)} asOf={p.asOf} />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Starting price" p={starting}>
          {starting ? <PriceAmount p={starting} currency={currency} fx={fx} /> : <NA />}
        </Card>
        <Card title="Current market price" p={market}>
          {market ? <PriceAmount p={market} currency={currency} fx={fx} /> : <NA />}
        </Card>
        <Card title="New price range">
          {newRange ? (
            newRange.lo.p === newRange.hi.p ? (
              <span className="num font-semibold">{money(newRange.lo.v!, currency)}</span>
            ) : (
              <span className="num font-semibold">
                {money(newRange.lo.v!, currency, { compact: true })} – {money(newRange.hi.v!, currency, { compact: true })}
              </span>
            )
          ) : (
            <NA />
          )}
        </Card>
        <Card title="Used price range">
          {usedRange ? (
            <span className="num font-semibold">
              {money(usedRange.lo.v!, currency, { compact: true })} – {money(usedRange.hi.v!, currency, { compact: true })}
            </span>
          ) : (
            <NA />
          )}
        </Card>
      </div>

      {chartPoints.length >= 2 && (
        <div className="card p-5">
          <PriceChart points={chartPoints} currency={cur!} title={`Price history (${cur}, sourced points)`} />
        </div>
      )}

      {(byVariant.length > 0 || byYear.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {[
            { title: "Price by trim / variant", list: byVariant, key: (p: PricePoint) => p.variant ?? p.label },
            { title: "Price by model year", list: byYear, key: (p: PricePoint) => `${p.year ?? ""} ${p.variant ?? ""}`.trim() || p.label },
          ]
            .filter((t) => t.list.length)
            .map((t) => (
              <div key={t.title} className="card overflow-hidden">
                <p className="border-b border-line px-5 py-4 text-[14px] font-medium">{t.title}</p>
                <ul className="divide-y divide-line">
                  {t.list.map((p, i) => (
                    <li key={i} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[14px]">{t.key(p)}</span>
                      <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <PriceAmount p={p} currency={currency} fx={fx} />
                        <KindPill p={p} />
                        <SourceChip source={sources.get(p.sourceId)} asOf={p.asOf} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      )}

      <div className="card overflow-hidden">
        <p className="border-b border-line px-5 py-4 text-[14px] font-medium">Estimated ownership & maintenance costs</p>
        {ai?.costs.length ? (
          <ul className="divide-y divide-line">
            {ai.costs.map((c, i) => (
              <li key={i} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="text-[14px]">{c.label}</span>
                  <span className="block text-[12px] text-muted">{c.basis}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <PriceAmount p={c} currency={currency} fx={fx} /> <span className="text-[13px] text-muted">{c.period}</span>
                  <SourceChip source={sources.get(c.sourceId)} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-4 text-[14px] text-muted">No published maintenance or operating cost figures were found for this machine.</p>
        )}
      </div>

      <details className="rounded-2xl border border-line">
        <summary className="cursor-pointer px-5 py-4 text-[14px] font-medium">All {prices.length} sourced price points</summary>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="text-muted">
              <tr>
                <th className="px-5 py-3 font-normal">Price</th>
                <th className="px-3 py-3 font-normal">Amount</th>
                <th className="px-3 py-3 font-normal">Type</th>
                <th className="px-3 py-3 font-normal">As of</th>
                <th className="px-3 py-3 font-normal">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {prices.map((p, i) => (
                <tr key={i}>
                  <td className="px-5 py-3">{p.label}</td>
                  <td className="px-3 py-3">
                    <PriceAmount p={p} currency={currency} fx={fx} />
                  </td>
                  <td className="px-3 py-3">
                    <KindPill p={p} />
                  </td>
                  <td className="px-3 py-3">{p.asOf ? monthYear(p.asOf) : "—"}</td>
                  <td className="px-3 py-3">
                    <SourceChip source={sources.get(p.sourceId)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="text-[12px] text-muted">
        Original currency shown first; ≈ conversions to {currency} use European Central Bank reference rates{fx ? ` of ${shortDate(fx.date)}` : " (unavailable right now)"}. Official =
        manufacturer list price · Dealer = asking price · Market estimate = third-party valuation · Outdated = older than two years.
      </p>
    </div>
  );
}

/* --------------------------------- rating --------------------------------- */

export function RatingSection({ ai, sources }: { ai: AiProfile; sources: Sources }) {
  const r = ai.rating;
  return (
    <div className="space-y-8">
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <RatingRing score={r.overall} size={132} />
        <div className="flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[17px] font-medium">
            MOTLY AI rating {r.overall === null && <Pill>Provisional — too little evidence</Pill>}
            <Pill tone="gold">{r.confidence} confidence</Pill>
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            An independent MOTLY AI assessment, not an official manufacturer rating. Each dimension is scored 0–100 against its class using only the cited evidence;
            the overall score is a weighted average of the dimensions that could be scored ({r.scoredCount} of {RATING_KEYS.length}). Weights:{" "}
            {RATING_KEYS.map((k) => `${k.label} ${k.weight}%`).join(", ")}.
          </p>
        </div>
      </div>

      <div className="grid gap-x-10 gap-y-7 md:grid-cols-2">
        {RATING_KEYS.map((k) => {
          const s = r.scores[k.key];
          return (
            <div key={k.key}>
              <ScoreBar label={k.label} score={s.score} note={s.rationale} />
              {s.evidence.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {s.evidence.slice(0, 3).map((id) => (
                    <SourceChip key={id} source={sources.get(id)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {ai.verdict && (
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <p className="eyebrow text-gold-ink">MOTLY AI verdict</p>
          <p className="mt-3 text-[17px] leading-relaxed">{ai.verdict.summary}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 text-[14px] font-medium">
                <ThumbsUp size={15} className="text-gold" /> Advantages
              </p>
              <ul className="mt-2 space-y-1.5 text-[14px] text-ink-2">
                {ai.verdict.pros.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="flex items-center gap-2 text-[14px] font-medium">
                <ThumbsDown size={15} className="text-muted" /> Disadvantages
              </p>
              <ul className="mt-2 space-y-1.5 text-[14px] text-ink-2">
                {ai.verdict.cons.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <dl className="mt-6 grid gap-5 border-t border-line pt-6 md:grid-cols-3">
            <div>
              <dt className="text-[13px] text-muted">Who should buy it</dt>
              <dd className="mt-1 text-[14px]">{ai.verdict.whoShouldBuy}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Worth the price?</dt>
              <dd className="mt-1 text-[14px]">{ai.verdict.worthThePrice}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Best variant to consider</dt>
              <dd className="mt-1 text-[14px]">{ai.verdict.bestVariant}</dd>
            </div>
          </dl>
          {ai.verdict.competitors.length > 0 && (
            <div className="mt-6">
              <p className="text-[13px] text-muted">Competitors</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ai.verdict.competitors.map((c) => (
                  <Link key={c} href={`/explore?q=${encodeURIComponent(c)}`} className="chip hover:border-gold hover:text-ink">
                    {c} <ArrowUpRight size={12} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function GuideSection({ ai, sources }: { ai: AiProfile | null; sources: Sources }) {
  const g = ai?.guide;
  if (!g || (!g.buyingTips.length && !g.commonIssues.length && !g.maintenance.length))
    return <p className="text-[14px] text-muted">{ai ? "Not enough sourced material for an ownership guide yet." : "The ownership guide appears once MOTLY AI has researched this machine."}</p>;
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card p-5">
        <p className="font-medium">Buying tips</p>
        <ul className="mt-3 space-y-2 text-[14px] text-ink-2">
          {g.buyingTips.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="card p-5">
        <p className="font-medium">Known issues (sourced)</p>
        {g.commonIssues.length ? (
          <ul className="mt-3 space-y-3 text-[14px] text-ink-2">
            {g.commonIssues.map((t) => (
              <li key={t.text}>
                {t.text}
                <div className="mt-1">
                  <SourceChip source={sources.get(t.sourceId)} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[14px] text-muted">No documented common issues found.</p>
        )}
      </div>
      <div className="card p-5">
        <p className="font-medium">Maintenance notes</p>
        <ul className="mt-3 space-y-2 text-[14px] text-ink-2">
          {g.maintenance.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[12px] text-muted lg:col-span-3">Guide written by MOTLY AI from the sources listed below. Always confirm service schedules with the manufacturer.</p>
    </div>
  );
}

export function SourcesSection({ m, sources }: { m: MachineRecord; sources: Sources }) {
  const list = Array.from(sources.values());
  const groups: [string, SourceRef[]][] = [
    ["Official & regulators", list.filter((s) => s.kind === "official")],
    ["Reference", list.filter((s) => s.kind === "reference")],
    ["Press & reviews", list.filter((s) => s.kind === "press")],
    ["Dealers & marketplaces", list.filter((s) => s.kind === "dealer" || s.kind === "marketplace")],
    ["Other web sources", list.filter((s) => s.kind === "other")],
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        {groups
          .filter(([, l]) => l.length)
          .map(([title, l]) => (
            <div key={title}>
              <p className="eyebrow mb-2">{title}</p>
              <ul className="space-y-1.5">
                {l.map((s) => (
                  <li key={s.id} className="flex items-baseline gap-2 text-[13px]">
                    <span className="num w-8 shrink-0 text-muted">{s.id.startsWith("S") ? s.id : "•"}</span>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:underline">
                      {s.name}
                    </a>
                    <span className="shrink-0 text-muted">· retrieved {shortDate(s.retrievedAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        {!list.length && <p className="text-[14px] text-muted">No sources yet.</p>}
      </div>
      <div className="card h-fit p-5 text-[13px]">
        <p className="font-medium">Data status</p>
        <ul className="mt-3 space-y-2">
          {(m.base?.sourceStatus ?? []).map((s, i) => (
            <li key={i} className="flex items-start justify-between gap-3">
              <span>{s.name}</span>
              <span className={s.status === "ok" ? "text-ok" : "text-muted"}>
                {s.status === "ok" ? "✓ " : ""}
                {s.status.replace(/_/g, " ")}
                {s.detail ? ` · ${s.detail}` : ""}
              </span>
            </li>
          ))}
          <li className="flex items-start justify-between gap-3">
            <span>MOTLY AI research</span>
            <span className={m.ai ? "text-ok" : "text-muted"}>{m.ai ? `✓ ${shortDate(m.ai.generatedAt)}` : m.aiStatus}</span>
          </li>
        </ul>
        {m.ai && (
          <p className="mt-4 border-t border-line pt-3 text-muted">
            Researched by MOTLY AI ({m.ai.model}) on {shortDate(m.ai.generatedAt)} from {m.ai.sources.filter((s) => s.id.startsWith("S")).length} retrieved pages.
            {m.ai.discarded > 0 && ` ${m.ai.discarded} candidate facts were discarded because no retrieved source supported them.`}
          </p>
        )}
        {m.base && <p className="mt-2 text-muted">Official data refreshed {shortDate(m.base.fetchedAt)}.</p>}
      </div>
    </div>
  );
}
