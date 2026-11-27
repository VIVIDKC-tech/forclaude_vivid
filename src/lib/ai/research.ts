import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { ALL_SPEC_KEYS, CATEGORY_MAP } from "../categories";
import type {
  AiProfile,
  BaseProfile,
  CostItem,
  Fact,
  Identity,
  PriceKind,
  PricePoint,
  PriceType,
  RatingKey,
  SourceKind,
  SourceRef,
  SubScore,
} from "../types";
import { RATING_KEYS } from "../types";
import { AI_MODEL, AiRefusalError, FALLBACK_BETA, S, anthropic, parseJson, textOf } from "./client";

type Block = Anthropic.Beta.BetaContentBlock;
type MsgParam = Anthropic.Beta.BetaMessageParam;

export type Progress = (step: string, message: string) => void;

/* ------------------------------ source registry ------------------------------ */

function normUrl(u: string) {
  try {
    const x = new URL(u);
    x.hash = "";
    for (const p of [...x.searchParams.keys()]) if (/^utm_|^fbclid$|^gclid$/.test(p)) x.searchParams.delete(p);
    return `${x.host.replace(/^www\./, "").toLowerCase()}${x.pathname.replace(/\/+$/, "")}${x.search}`;
  } catch {
    return u;
  }
}

const PRESS = [
  "caranddriver.com", "motortrend.com", "topgear.com", "autocar.co.uk", "evo.co.uk", "roadandtrack.com", "edmunds.com",
  "kbb.com", "whatcar.com", "autoexpress.co.uk", "carwow.co.uk", "autoblog.com", "electrek.co", "insideevs.com",
  "motorcyclenews.com", "cycleworld.com", "rideapart.com", "ainonline.com", "flyingmag.com", "bjtonline.com",
  "robbreport.com", "boatinternational.com", "yachtingworld.com", "superyachttimes.com", "jdpower.com",
  "consumerreports.org", "euroncap.com", "iihs.org", "reuters.com", "bloomberg.com", "theverge.com", "wired.com",
  "transportengineer.org.uk", "truckinginfo.com", "fleetowner.com", "aviationweek.com", "flightglobal.com",
  "motorboatandyachting.co.uk", "yachtingmagazine.com", "boats.com",
];
const MARKETS = [
  "autotrader", "cars.com", "cargurus", "mobile.de", "autoscout24", "carsales", "bringatrailer", "controller.com",
  "avbuyer", "globalair", "yachtworld", "boattrader", "truckpaper", "cycletrader", "truck1", "dubizzle", "carwale",
];

function kindFor(host: string, brand: string): SourceKind {
  const h = host.toLowerCase();
  const b = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (h.includes("wikipedia.org") || h.includes("wikidata.org")) return "reference";
  if (h.endsWith(".gov") || h.includes(".gov.") || h.includes("europa.eu") || h.includes("euroncap") || h.includes("iihs.org")) return "official";
  if (b.length >= 3 && h.replace(/[^a-z0-9.]/g, "").split(".").some((part) => part === b || part.startsWith(b))) return "official";
  if (MARKETS.some((m) => h.includes(m))) return "marketplace";
  if (PRESS.some((p) => h.endsWith(p))) return "press";
  if (/dealer|motors|yachts|aviation|jets|broker/.test(h)) return "dealer";
  return "other";
}

class Registry {
  private byUrl = new Map<string, SourceRef>();
  private n = 0;
  snippets = new Map<string, string[]>();
  constructor(private brand: string) {}

  add(url: string, title: string | null | undefined, publishedAt?: string | null): SourceRef | null {
    if (!/^https?:\/\//.test(url)) return null;
    const k = normUrl(url);
    const existing = this.byUrl.get(k);
    if (existing) return existing;
    let host = "";
    try {
      host = new URL(url).host.replace(/^www\./, "");
    } catch {
      return null;
    }
    const ref: SourceRef = {
      id: `S${++this.n}`,
      name: (title?.trim() || host).slice(0, 140),
      url,
      kind: kindFor(host, this.brand),
      retrievedAt: new Date().toISOString(),
      publishedAt: publishedAt ?? null,
    };
    this.byUrl.set(k, ref);
    return ref;
  }

  addSnippet(id: string, text: string) {
    const list = this.snippets.get(id) ?? [];
    if (list.length < 4 && text.trim()) list.push(text.trim().slice(0, 320));
    this.snippets.set(id, list);
  }

  get all() {
    return Array.from(this.byUrl.values());
  }
}

/* ---------------------------------- phase 1 ---------------------------------- */

const RESEARCH_SYSTEM = `You are MOTLY's research analyst. MOTLY is a premium machine-discovery platform covering cars, electric cars, motorcycles, trucks, private jets and boats/yachts.

Your job in this step is to RESEARCH, not to write marketing copy. Use the web_search and web_fetch tools to find authoritative, current information, then write a factual research dossier.

Source priorities: 1) the manufacturer's official website and press releases; 2) regulators and test bodies (EPA, NHTSA, Euro NCAP, IIHS, FAA/EASA type certificates); 3) reputable specialist press; 4) dealers, brokers and marketplaces (for prices and availability only).

Rules:
- Every number or claim in the dossier must come from a page you actually retrieved in this session. Do not fill gaps from memory. If something cannot be found, write "NOT FOUND" for it.
- Note the date or model year that each price or spec applies to, and say whether a price is an official MSRP/list price, a dealer asking price, an auction result, or a market estimate.
- Prefer the most recent data. Flag anything older than two years as possibly outdated.
- Prefer metric units, but keep the source's original units when converting would lose precision.
- If the machine does not appear to exist under this name, say so clearly.`;

function researchPrompt(identity: Identity, base: BaseProfile | null) {
  const cat = CATEGORY_MAP[identity.category];
  const specList = cat.specs.map((s) => `${s.label}`).join(", ");
  const known = base?.summary?.text ? `\nWikipedia summary (for disambiguation only): ${base.summary.text.slice(0, 600)}` : "";
  return `Research this machine for a MOTLY profile:

Machine: ${identity.name}${identity.year ? ` — model year ${identity.year}` : " — current or most recent model year"}
Category: ${cat.label}${known}

Find and report, with the source for each item:
1. Identity: manufacturer, brand, country of origin, countries/plants where it is produced or assembled, launch year, current availability (on sale / pre-order / discontinued / limited run), main variants or trims.
2. Specifications: ${specList}.
3. Prices: official starting price (MSRP/list) with currency and date; prices by trim/variant; new and used market price ranges; prices by model year if relevant; any historical price changes.
4. Ownership: published maintenance, servicing, insurance or operating costs (e.g. cost per flight hour for aircraft) — only if a source states them.
5. Evidence for reliability (recalls, owner surveys, known issues), safety (crash-test ratings, safety systems), technology and comfort.
6. Main competitors and the official website URL.

Search at least 4 different queries. Finish with the dossier.`;
}

type Research = { dossier: string; registry: Registry; model: string };

async function runResearch(identity: Identity, base: BaseProfile | null, progress: Progress): Promise<Research> {
  const client = anthropic();
  const registry = new Registry(identity.brand);
  const tools = [
    { type: "web_search_20260209", name: "web_search", max_uses: 8 },
    { type: "web_fetch_20260209", name: "web_fetch", max_uses: 5 },
  ] as unknown as Anthropic.Beta.BetaToolUnion[];

  const user: MsgParam = { role: "user", content: researchPrompt(identity, base) };
  const content: Block[] = [];
  let servedBy = AI_MODEL;

  for (let turn = 0; turn < 5; turn++) {
    const messages: MsgParam[] = turn === 0 ? [user] : [user, { role: "assistant", content: content as unknown as Anthropic.Beta.BetaContentBlockParam[] }];
    const stream = client.beta.messages.stream({
      model: AI_MODEL,
      max_tokens: 32000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [{ type: "text", text: RESEARCH_SYSTEM, cache_control: { type: "ephemeral" } }],
      tools,
      output_config: { effort: "medium" },
      messages,
    });
    stream.on("streamEvent", (ev) => {
      if (ev.type === "content_block_start" && ev.content_block.type === "server_tool_use") {
        progress("ai-research", ev.content_block.name === "web_fetch" ? "Reading a source page…" : "Searching the web…");
      }
    });
    const msg = await stream.finalMessage();
    servedBy = msg.model;
    content.push(...msg.content);
    if (msg.stop_reason === "refusal") throw new AiRefusalError("MOTLY AI declined to research this request.");
    if (msg.stop_reason !== "pause_turn") break;
  }

  // Register every page the model actually retrieved, plus cited snippets.
  const parts: string[] = [];
  for (const b of content) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content) if (r.type === "web_search_result") registry.add(r.url, r.title, r.page_age);
    } else if (b.type === "web_fetch_tool_result" && b.content.type === "web_fetch_result") {
      const doc = b.content.content as { title?: string | null };
      registry.add(b.content.url, doc?.title ?? null);
    } else if (b.type === "text") {
      const ids: string[] = [];
      for (const c of b.citations ?? []) {
        const cc = c as { type: string; url?: string; title?: string | null; cited_text?: string };
        if (cc.url) {
          const ref = registry.add(cc.url, cc.title);
          if (ref) {
            ids.push(ref.id);
            if (cc.cited_text) registry.addSnippet(ref.id, cc.cited_text);
          }
        }
      }
      const uniq = Array.from(new Set(ids));
      parts.push(b.text + (uniq.length ? ` [${uniq.join(", ")}]` : ""));
    }
  }
  return { dossier: parts.join(""), registry, model: servedBy };
}

/* ---------------------------------- phase 2 ---------------------------------- */

const PRICE_TYPES = ["starting_msrp", "current_new", "used_low", "used_high", "market_estimate", "by_year", "by_variant", "historical"] as const;
const PRICE_KINDS = ["official", "dealer", "market_estimate", "auction", "outdated"] as const;
const BASIC_KEYS = [
  "manufacturer",
  "brand",
  "country_of_origin",
  "production_countries",
  "availability",
  "launch_year",
  "body_style",
  "generation",
  "designer",
] as const;

const ids = S.arr(S.str("A source id from the provided list, e.g. S3 or epa"));

const SCHEMA = S.obj({
  exists: S.bool("True only if the sources confirm this machine exists under this name (or a close variant)."),
  canonical_name: S.str("The machine's proper name as used by the manufacturer."),
  overview: S.str("2–3 neutral sentences describing the machine, using only sourced facts. Empty string if unknown."),
  basics: S.arr(
    S.obj({
      key: S.enm(BASIC_KEYS),
      value: S.str(),
      source_ids: ids,
      as_of: S.nullable(S.str("Date or model year the fact applies to")),
    }),
  ),
  variants: S.arr(S.obj({ name: S.str(), note: S.nullable(S.str()), source_ids: ids })),
  specs: S.arr(
    S.obj({
      key: S.enm(ALL_SPEC_KEYS),
      value: S.str("Display value with units, e.g. '503 hp (375 kW)'"),
      numeric_value: S.nullable(S.num("Main number in the value, in metric units where possible")),
      unit: S.nullable(S.str()),
      source_ids: ids,
      as_of: S.nullable(S.str()),
      note: S.nullable(S.str("e.g. which variant this applies to")),
    }),
  ),
  prices: S.arr(
    S.obj({
      type: S.enm(PRICE_TYPES),
      label: S.str("Short label, e.g. 'Starting MSRP (US)' or 'Competition xDrive coupé'"),
      amount: S.num(),
      currency: S.str("ISO 4217 code"),
      year: S.nullable(S.int()),
      variant: S.nullable(S.str()),
      kind: S.enm(PRICE_KINDS),
      as_of: S.nullable(S.str("Date the price was published or observed (YYYY-MM or YYYY-MM-DD)")),
      source_ids: ids,
    }),
  ),
  costs: S.arr(
    S.obj({
      label: S.str("e.g. 'Scheduled maintenance', 'Hourly operating cost', 'Insurance'"),
      amount: S.num(),
      currency: S.str(),
      period: S.str("e.g. 'per year', 'per flight hour', 'per 10,000 km'"),
      basis: S.str("What the figure covers, per the source"),
      source_ids: ids,
    }),
  ),
  rating: S.obj(
    Object.fromEntries(
      RATING_KEYS.map((r) => [
        r.key,
        S.obj({
          score: S.nullable(S.int("0–100, or null if the evidence is insufficient")),
          rationale: S.str("One or two sentences citing the evidence"),
          evidence_ids: ids,
        }),
      ]),
    ),
  ),
  verdict: S.nullable(
    S.obj({
      summary: S.str("Overall quality in 2–3 sentences"),
      pros: S.arr(S.str()),
      cons: S.arr(S.str()),
      who_should_buy: S.str(),
      worth_the_price: S.str(),
      competitors: S.arr(S.str()),
      best_variant: S.str(),
    }),
  ),
  guide: S.obj({
    buying_tips: S.arr(S.str()),
    common_issues: S.arr(S.obj({ text: S.str(), source_ids: ids })),
    maintenance: S.arr(S.str()),
  }),
  official_site: S.nullable(S.obj({ url: S.str(), source_ids: ids })),
});

const STRUCTURE_SYSTEM = `You convert a research dossier into MOTLY's structured machine profile.

Hard rules — MOTLY's credibility depends on them:
- Only use information present in the dossier or the official data block. Never add facts from memory.
- Every basic fact, spec, variant, price, cost and common issue must list the source ids that support it (ids like S4 from the dossier markers or source list, or official ids like epa, nhtsa, wikidata, wikipedia). If no source supports it, leave it out.
- Prices: never estimate or average prices yourself. Copy published figures only. Mark kind correctly: "official" = manufacturer MSRP/list price, "dealer" = dealer/broker asking price, "market_estimate" = a third-party valuation or price guide, "auction" = an auction result, "outdated" = a price older than ~2 years or for a superseded model.
- Costs: only include maintenance/operating costs that a source explicitly states.
- MOTLY AI rating: score each dimension 0–100 for this machine relative to its class, based only on the evidence. Use null when the evidence is too thin to judge fairly. Typical scale: 90+ class-leading, 80–89 excellent, 70–79 good, 60–69 average, below 60 weak. Value for money must consider the sourced prices against competitors' capability.
- The verdict and guide are MOTLY AI analysis: keep them grounded in the sourced facts, be balanced, and name concrete competitors only if the dossier mentions them.
- If the sources do not confirm the machine exists, set exists=false and leave the arrays empty.`;

function officialBlock(base: BaseProfile | null) {
  if (!base) return "(none)";
  const lines: string[] = [];
  for (const [k, f] of Object.entries(base.facts)) lines.push(`${k}: ${f.value} [${f.sourceId}]`);
  for (const [k, f] of Object.entries(base.specs)) lines.push(`${k}: ${f.value} [${f.sourceId}]`);
  for (const v of base.epa ?? []) {
    lines.push(`EPA variant ${v.label}: ` + Object.entries(v.facts).map(([k, f]) => `${k}=${f.value}`).join("; ") + " [epa]");
  }
  for (const s of base.safety ?? [])
    lines.push(`NHTSA ${s.description}: overall ${s.overall}★, frontal ${s.frontal}, side ${s.side}, rollover ${s.rollover}, complaints ${s.complaints ?? "n/a"} [nhtsa]`);
  if (base.recalls) lines.push(`NHTSA recalls for model year ${base.recalls.year}: ${base.recalls.items.length} [nhtsa-recalls]`);
  if (base.summary) lines.push(`Wikipedia: ${base.summary.text.slice(0, 800)} [wikipedia]`);
  return lines.join("\n") || "(none)";
}

type RawOut = {
  exists: boolean;
  canonical_name: string;
  overview: string;
  basics: { key: string; value: string; source_ids: string[]; as_of: string | null }[];
  variants: { name: string; note: string | null; source_ids: string[] }[];
  specs: { key: string; value: string; numeric_value: number | null; unit: string | null; source_ids: string[]; as_of: string | null; note: string | null }[];
  prices: { type: PriceType; label: string; amount: number; currency: string; year: number | null; variant: string | null; kind: PriceKind; as_of: string | null; source_ids: string[] }[];
  costs: { label: string; amount: number; currency: string; period: string; basis: string; source_ids: string[] }[];
  rating: Record<RatingKey, { score: number | null; rationale: string; evidence_ids: string[] }>;
  verdict: { summary: string; pros: string[]; cons: string[]; who_should_buy: string; worth_the_price: string; competitors: string[]; best_variant: string } | null;
  guide: { buying_tips: string[]; common_issues: { text: string; source_ids: string[] }[]; maintenance: string[] };
  official_site: { url: string; source_ids: string[] } | null;
};

async function runStructure(identity: Identity, base: BaseProfile | null, research: Research): Promise<RawOut> {
  const client = anthropic();
  const sourceList = research.registry.all
    .map((s) => {
      const sn = research.registry.snippets.get(s.id);
      return `${s.id}: ${s.name} — ${s.url}${s.publishedAt ? ` (published ${s.publishedAt})` : ""}${sn?.length ? `\n   quotes: ${sn.map((q) => `"${q}"`).join(" | ")}` : ""}`;
    })
    .join("\n");
  const officialIds = (base?.sources ?? []).map((s) => `${s.id}: ${s.name} — ${s.url}`).join("\n");

  const msg = await client.beta.messages.create({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: [{ type: "text", text: STRUCTURE_SYSTEM, cache_control: { type: "ephemeral" } }],
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    messages: [
      {
        role: "user",
        content: `Machine: ${identity.name}${identity.year ? ` (model year ${identity.year})` : ""}
Category: ${CATEGORY_MAP[identity.category].label}
Relevant spec keys for this category: ${CATEGORY_MAP[identity.category].specs.map((s) => s.key).join(", ")}
Today's date: ${new Date().toISOString().slice(0, 10)}

<official_data>
${officialBlock(base)}
</official_data>

<official_source_ids>
${officialIds || "(none)"}
</official_source_ids>

<web_sources>
${sourceList || "(none retrieved)"}
</web_sources>

<dossier>
${research.dossier || "(empty)"}
</dossier>`,
      },
    ],
  });
  if (msg.stop_reason === "refusal") throw new AiRefusalError("MOTLY AI declined to structure this profile.");
  if (msg.stop_reason === "max_tokens") throw new Error("MOTLY AI output was cut off; please retry.");
  return parseJson<RawOut>(textOf(msg.content));
}

/* --------------------------- verification & scoring --------------------------- */

function verify(identity: Identity, base: BaseProfile | null, research: Research, raw: RawOut): AiProfile {
  const sources = new Map<string, SourceRef>();
  for (const s of research.registry.all) sources.set(s.id, s);
  for (const s of base?.sources ?? []) sources.set(s.id, s);
  const used = new Set<string>();
  let discarded = 0;

  const pick = (ids: string[] | undefined): string | null => {
    const ok = (ids ?? []).map((x) => x.trim()).filter((x) => sources.has(x));
    if (!ok.length) return null;
    ok.forEach((x) => used.add(x));
    return ok[0];
  };

  const basics: Record<string, Fact> = {};
  for (const b of raw.basics ?? []) {
    const sid = pick(b.source_ids);
    if (!sid || !b.value?.trim()) {
      discarded++;
      continue;
    }
    if (!basics[b.key]) basics[b.key] = { value: b.value.trim(), sourceId: sid, asOf: b.as_of };
  }

  const specs: Record<string, Fact> = {};
  for (const s of raw.specs ?? []) {
    const sid = pick(s.source_ids);
    if (!sid || !s.value?.trim()) {
      discarded++;
      continue;
    }
    if (!specs[s.key])
      specs[s.key] = { value: s.value.trim(), numeric: s.numeric_value, unit: s.unit, sourceId: sid, asOf: s.as_of, note: s.note };
  }

  const variants = (raw.variants ?? []).flatMap((v) => {
    const sid = pick(v.source_ids);
    if (!sid) {
      discarded++;
      return [];
    }
    return [{ name: v.name, note: v.note, sourceId: sid }];
  });

  const prices: PricePoint[] = (raw.prices ?? []).flatMap((p) => {
    const sid = pick(p.source_ids);
    const currency = (p.currency || "").toUpperCase().trim();
    if (!sid || !(p.amount > 0) || !/^[A-Z]{3}$/.test(currency)) {
      discarded++;
      return [];
    }
    return [{ type: p.type, label: p.label, amount: p.amount, currency, year: p.year, variant: p.variant, kind: p.kind, asOf: p.as_of, sourceId: sid }];
  });

  const costs: CostItem[] = (raw.costs ?? []).flatMap((c) => {
    const sid = pick(c.source_ids);
    const currency = (c.currency || "").toUpperCase().trim();
    if (!sid || !(c.amount > 0) || !/^[A-Z]{3}$/.test(currency)) {
      discarded++;
      return [];
    }
    return [{ label: c.label, amount: c.amount, currency, period: c.period, basis: c.basis, sourceId: sid }];
  });

  const scores = {} as Record<RatingKey, SubScore>;
  for (const { key } of RATING_KEYS) {
    const r = raw.rating?.[key];
    const evidence = Array.from(new Set((r?.evidence_ids ?? []).filter((x) => sources.has(x))));
    evidence.forEach((x) => used.add(x));
    const valid = r && typeof r.score === "number" && evidence.length > 0;
    scores[key] = {
      score: valid ? Math.max(0, Math.min(100, Math.round(r!.score!))) : null,
      rationale: valid ? r!.rationale : r?.score != null && !evidence.length ? "Not scored: no verifiable evidence was found." : (r?.rationale || "Insufficient evidence to score."),
      evidence,
    };
  }
  const scored = RATING_KEYS.filter((r) => scores[r.key].score !== null);
  const weight = scored.reduce((a, r) => a + r.weight, 0);
  const overall = scored.length >= 4 ? Math.round(scored.reduce((a, r) => a + r.weight * scores[r.key].score!, 0) / weight) : null;
  const confidence: AiProfile["rating"]["confidence"] =
    scored.length >= 7 && used.size >= 8 ? "high" : scored.length >= 5 && used.size >= 4 ? "medium" : "low";

  const commonIssues = (raw.guide?.common_issues ?? []).flatMap((i) => {
    const sid = pick(i.source_ids);
    if (!sid) {
      discarded++;
      return [];
    }
    return [{ text: i.text, sourceId: sid }];
  });

  let officialSite: AiProfile["officialSite"] = null;
  if (raw.official_site?.url) {
    const sid = pick(raw.official_site.source_ids);
    const host = (() => {
      try {
        return new URL(raw.official_site!.url).host.replace(/^www\./, "");
      } catch {
        return null;
      }
    })();
    // The official URL must be one of the pages actually retrieved (same host).
    const retrievedHost = research.registry.all.some((s) => {
      try {
        return new URL(s.url).host.replace(/^www\./, "") === host;
      } catch {
        return false;
      }
    });
    if (sid && host && retrievedHost) officialSite = { url: raw.official_site.url, sourceId: sid };
  }

  return {
    generatedAt: new Date().toISOString(),
    model: research.model,
    exists: !!raw.exists,
    canonicalName: raw.canonical_name || identity.name,
    overview: raw.overview || null,
    basics,
    variants,
    specs,
    prices,
    costs,
    rating: { scores, overall, scoredCount: scored.length, confidence },
    verdict: raw.verdict
      ? {
          summary: raw.verdict.summary,
          pros: raw.verdict.pros ?? [],
          cons: raw.verdict.cons ?? [],
          whoShouldBuy: raw.verdict.who_should_buy,
          worthThePrice: raw.verdict.worth_the_price,
          competitors: raw.verdict.competitors ?? [],
          bestVariant: raw.verdict.best_variant,
        }
      : null,
    guide: raw.guide
      ? { buyingTips: raw.guide.buying_tips ?? [], commonIssues, maintenance: raw.guide.maintenance ?? [] }
      : null,
    officialSite,
    sources: Array.from(sources.values()).filter((s) => used.has(s.id) || s.id.startsWith("S")),
    discarded,
  };
}

/** Full pipeline: web research → structured extraction → source verification → scoring. */
export async function researchMachine(identity: Identity, base: BaseProfile | null, progress: Progress): Promise<AiProfile> {
  progress("ai-research", "MOTLY AI is researching official and trusted sources…");
  const research = await runResearch(identity, base, progress);
  progress("ai-structure", `Verifying facts against ${research.registry.all.length} retrieved sources…`);
  const raw = await runStructure(identity, base, research);
  const profile = verify(identity, base, research, raw);
  progress("ai-done", `Kept ${countFacts(profile)} sourced facts${profile.discarded ? `, discarded ${profile.discarded} without a verifiable source` : ""}.`);
  return profile;
}

function countFacts(p: AiProfile) {
  return Object.keys(p.basics).length + Object.keys(p.specs).length + p.prices.length + p.costs.length + p.variants.length;
}

