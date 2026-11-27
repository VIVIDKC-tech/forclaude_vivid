// Pipeline test for MOTLY AI research with a fake Claude client (no network, no key).
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/lib");

const calls: any[] = [];
let streamCall = 0;
const searchBlock = {
  type: "web_search_tool_result",
  tool_use_id: "srv_1",
  content: [
    { type: "web_search_result", url: "https://www.gulfstream.com/en/aircraft/gulfstream-g700/", title: "Gulfstream G700", page_age: "2025-01-10", encrypted_content: "x" },
    { type: "web_search_result", url: "https://www.ainonline.com/g700-price?utm_source=feed", title: "AIN: G700 price", page_age: "2024-06-01", encrypted_content: "x" },
  ],
};
const fake = {
  beta: {
    messages: {
      stream(params: any) {
        calls.push({ kind: "stream", params });
        streamCall++;
        const first = streamCall === 1;
        const msg = {
          model: "claude-opus-5-5",
          stop_reason: first ? "pause_turn" : "end_turn",
          content: first
            ? [{ type: "server_tool_use", id: "srv_1", name: "web_search", input: { query: "G700 range" } }, searchBlock]
            : [
                {
                  type: "text",
                  text: "The G700 has a range of 7,750 nmi.",
                  citations: [{ type: "web_search_result_location", url: "https://www.gulfstream.com/en/aircraft/gulfstream-g700/", title: "Gulfstream G700", cited_text: "7,750 nm range" }],
                },
                { type: "text", text: " List price reported at $78 million.", citations: [{ type: "web_search_result_location", url: "https://www.ainonline.com/g700-price", title: "AIN", cited_text: "$78 million" }] },
              ],
        };
        return { on() { return this; }, finalMessage: async () => msg };
      },
      async create(params: any) {
        calls.push({ kind: "create", params });
        const rating = Object.fromEntries(
          ["performance", "reliability", "safety", "efficiency", "technology", "comfort", "value", "maintenance"].map((k, i) => [
            k,
            i < 5 ? { score: 80 + i, rationale: `ok ${k}`, evidence_ids: ["S1"] } : { score: 70, rationale: "no evidence", evidence_ids: ["S42"] },
          ]),
        );
        const out = {
          exists: true,
          canonical_name: "Gulfstream G700",
          overview: "Ultra-long-range business jet.",
          basics: [
            { key: "manufacturer", value: "Gulfstream Aerospace", source_ids: ["S1"], as_of: null },
            { key: "country_of_origin", value: "United States", source_ids: ["S77"], as_of: null },
          ],
          variants: [],
          specs: [
            { key: "range", value: "7,750 nmi (14,353 km)", numeric_value: 14353, unit: "km", source_ids: ["S1"], as_of: "2025", note: null },
            { key: "max_speed", value: "Mach 0.935", numeric_value: null, unit: null, source_ids: [], as_of: null, note: null },
          ],
          prices: [
            { type: "starting_msrp", label: "List price", amount: 78000000, currency: "usd", year: 2024, variant: null, kind: "official", as_of: "2024-06", source_ids: ["S2"] },
            { type: "market_estimate", label: "Made up", amount: 1, currency: "USD", year: null, variant: null, kind: "market_estimate", as_of: null, source_ids: ["S9"] },
          ],
          costs: [],
          rating,
          verdict: { summary: "s", pros: ["p"], cons: ["c"], who_should_buy: "w", worth_the_price: "y", competitors: ["Bombardier Global 7500"], best_variant: "G700" },
          guide: { buying_tips: ["t"], common_issues: [{ text: "unsourced issue", source_ids: [] }], maintenance: ["m"] },
          official_site: { url: "https://www.gulfstream.com/en/aircraft/gulfstream-g700/", source_ids: ["S1"] },
        };
        return { model: "claude-opus-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(out) }] };
      },
    },
  },
};
(globalThis as any).__motlyAnthropic = fake;

const { researchMachine } = await import(`${ROOT}/ai/research.ts`);
const steps: string[] = [];
const p = await researchMachine(
  { slug: "gulfstream-g700", name: "Gulfstream G700", brand: "Gulfstream", model: "G700", year: null, category: "jets" },
  null,
  (s: string, m: string) => steps.push(`${s}: ${m}`),
);

// pause_turn was resumed with the paused content as the assistant turn
assert.equal(streamCall, 2, "research resumes after pause_turn");
assert.equal(calls[1].params.messages.length, 2);
assert.equal(calls[1].params.messages[1].role, "assistant");
// request shape
const sp = calls[0].params;
assert.equal(sp.model, "claude-opus-5-5");
assert.deepEqual(sp.betas, ["server-side-fallback-2026-07-01"]);
assert.equal(sp.fallbacks, "default");
assert.equal(sp.tools[0].type, "web_search_20260209");
assert.equal(calls[2].params.output_config.format.type, "json_schema");
// verification
assert.equal(p.basics.manufacturer.value, "Gulfstream Aerospace");
assert.equal(p.basics.country_of_origin, undefined, "unsupported source id dropped");
assert.equal(p.specs.range.sourceId, "S1");
assert.equal(p.specs.max_speed, undefined, "fact without source dropped");
assert.equal(p.prices.length, 1, "price with fake source dropped");
assert.equal(p.prices[0].currency, "USD", "currency normalised");
assert.equal(p.prices[0].sourceId, "S2", "utm-tagged URL matched to cited URL");
assert.equal(p.rating.scores.comfort.score, null, "score with unverifiable evidence nulled");
assert.equal(p.rating.scoredCount, 5);
assert.equal(p.rating.overall, Math.round((15 * 80 + 15 * 81 + 15 * 82 + 10 * 83 + 10 * 84) / 65));
assert.equal(p.guide.commonIssues.length, 0);
assert.equal(p.officialSite.url, "https://www.gulfstream.com/en/aircraft/gulfstream-g700/");
assert.equal(p.sources.find((s: any) => s.id === "S1").kind, "official", "brand domain classified official");
assert.equal(p.sources.find((s: any) => s.id === "S2").kind, "press");
console.log("discarded:", p.discarded, "| overall:", p.rating.overall, "| confidence:", p.rating.confidence);
console.log(steps.join("\n"));
console.log("AI pipeline test: ALL ASSERTIONS PASSED");
