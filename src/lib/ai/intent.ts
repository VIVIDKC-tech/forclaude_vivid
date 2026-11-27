import "server-only";
import { CATEGORIES, type CategoryId } from "../categories";
import { cached } from "../http";
import { AI_MODEL, FALLBACK_BETA, S, anthropic, parseJson, textOf } from "./client";

export type SearchIntent = {
  interpretation: string;
  category: CategoryId | null;
  candidates: { brand: string; model: string; year: number | null; category: CategoryId; reason: string }[];
};

const CATS = CATEGORIES.map((c) => c.id);

const SCHEMA = S.obj({
  interpretation: S.str("One sentence restating what the user is looking for"),
  category: S.nullable(S.enm(CATS)),
  candidates: S.arr(
    S.obj({
      brand: S.str(),
      model: S.str("Model name only, without the brand"),
      year: S.nullable(S.int()),
      category: S.enm(CATS),
      reason: S.str("Why it matches, in under 20 words. No specs or prices."),
    }),
  ),
});

/**
 * Turn a natural-language query ("quiet electric SUV with 7 seats") into
 * candidate machines. Candidates are only *names*; every fact shown later is
 * researched and source-verified on the machine's profile page.
 */
export async function interpretSearch(query: string): Promise<SearchIntent | null> {
  return cached(
    `intent:${query.trim().toLowerCase()}`,
    7 * 86400,
    async () => {
      const msg = await anthropic().beta.messages.create({
        model: AI_MODEL,
        max_tokens: 4000,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
        system:
          "You are MOTLY's search interpreter for cars, electric cars, motorcycles, trucks, private jets and boats/yachts. Return up to 8 real, production machines (current or recent) that match the query. Only name machines you are confident exist; never invent models. Do not state specs or prices. If the query names one specific machine, return it first. If the query is not about machines, return no candidates.",
        messages: [{ role: "user", content: query.slice(0, 300) }],
      });
      if (msg.stop_reason === "refusal") return { interpretation: "", category: null, candidates: [] };
      const out = parseJson<SearchIntent>(textOf(msg.content));
      return { ...out, candidates: (out.candidates ?? []).slice(0, 8) };
    },
    60,
  );
}
