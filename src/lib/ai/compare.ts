import "server-only";
import { CATEGORY_MAP, specLabel } from "../categories";
import type { MachineRecord } from "../types";
import { RATING_KEYS } from "../types";
import { AI_MODEL, AiRefusalError, FALLBACK_BETA, S, anthropic, parseJson, textOf } from "./client";

export type CompareVerdict = {
  summary: string;
  picks: { label: string; slug: string | null; reason: string }[];
  needs: { need: string; slug: string | null; reason: string }[];
  generatedAt: string;
};

function digest(m: MachineRecord) {
  const id = m.identity;
  const lines = [`[${id.slug}] ${m.ai?.canonicalName ?? id.name}${id.year ? ` (${id.year})` : ""} — ${CATEGORY_MAP[id.category].label}`];
  const specs = { ...(m.base?.specs ?? {}), ...(m.ai?.specs ?? {}) };
  for (const [k, f] of Object.entries(specs)) lines.push(`  ${specLabel(id.category, k)}: ${f.value}`);
  for (const p of m.ai?.prices ?? []) lines.push(`  Price — ${p.label}: ${p.amount} ${p.currency} (${p.kind}${p.asOf ? `, ${p.asOf}` : ""})`);
  for (const c of m.ai?.costs ?? []) lines.push(`  Cost — ${c.label}: ${c.amount} ${c.currency} ${c.period}`);
  if (m.ai?.rating) {
    for (const r of RATING_KEYS) {
      const s = m.ai.rating.scores[r.key];
      lines.push(`  MOTLY ${r.label}: ${s.score ?? "not scored"}${s.rationale ? ` — ${s.rationale}` : ""}`);
    }
    lines.push(`  MOTLY overall: ${m.ai.rating.overall ?? "provisional"}`);
  }
  for (const s of m.base?.safety ?? []) lines.push(`  NHTSA overall: ${s.overall}★ (${s.description})`);
  if (m.base?.recalls) lines.push(`  NHTSA recalls (${m.base.recalls.year}): ${m.base.recalls.items.length}`);
  return lines.join("\n");
}

export async function compareMachines(machines: MachineRecord[]): Promise<CompareVerdict> {
  const slugs = machines.map((m) => m.identity.slug);
  const slugOrNull = S.nullable(S.enm(slugs));
  const schema = S.obj({
    summary: S.str("3–4 sentence comparison summary"),
    best_overall: S.obj({ slug: slugOrNull, reason: S.str() }),
    best_value: S.obj({ slug: slugOrNull, reason: S.str() }),
    best_performance: S.obj({ slug: slugOrNull, reason: S.str() }),
    best_comfort: S.obj({ slug: slugOrNull, reason: S.str() }),
    specific_needs: S.arr(S.obj({ need: S.str("e.g. 'Long-distance touring', 'Lowest running costs', 'Family of five'"), slug: slugOrNull, reason: S.str() })),
  });

  const msg = await anthropic().beta.messages.create({
    model: AI_MODEL,
    max_tokens: 8000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    system:
      "You are MOTLY AI. Compare machines using ONLY the data provided (sourced specs, prices, and MOTLY AI scores). Never add specs or prices from memory. If the data is too thin to pick a winner for a dimension, use slug null and say why. Be decisive but fair; give 2–4 specific-need picks.",
    messages: [{ role: "user", content: machines.map(digest).join("\n\n") }],
  });
  if (msg.stop_reason === "refusal") throw new AiRefusalError("MOTLY AI declined this comparison.");
  type Pick = { slug: string | null; reason: string };
  const raw = parseJson<{
    summary: string;
    best_overall: Pick;
    best_value: Pick;
    best_performance: Pick;
    best_comfort: Pick;
    specific_needs: { need: string; slug: string | null; reason: string }[];
  }>(textOf(msg.content));
  const ok = (s: string | null) => (s && slugs.includes(s) ? s : null);
  return {
    summary: raw.summary,
    picks: [
      { label: "Best overall", ...raw.best_overall },
      { label: "Best value", ...raw.best_value },
      { label: "Best performance", ...raw.best_performance },
      { label: "Best for comfort", ...raw.best_comfort },
    ].map((p) => ({ ...p, slug: ok(p.slug) })),
    needs: (raw.specific_needs ?? []).map((n) => ({ ...n, slug: ok(n.slug) })),
    generatedAt: new Date().toISOString(),
  };
}
