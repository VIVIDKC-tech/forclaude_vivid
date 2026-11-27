import { BRANDS, CATALOG, type CatalogEntry } from "./catalog";
import { CATEGORIES, type CategoryId } from "./categories";

/** Lightweight fuzzy search over MOTLY's curated catalog (no external calls). */

const norm = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function extractYear(q: string): { year: number | null; rest: string } {
  const max = new Date().getFullYear() + 2;
  const m = /\b(19[5-9]\d|20\d{2})\b/.exec(q);
  if (m) {
    const y = Number(m[1]);
    if (y <= max) return { year: y, rest: (q.slice(0, m.index) + q.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim() };
  }
  return { year: null, rest: q.trim() };
}

function lev(a: string, b: string) {
  if (a === b) return 0;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function tokenScore(qTokens: string[], target: string) {
  const tTokens = norm(target).split(" ");
  let score = 0;
  for (const q of qTokens) {
    let best = 0;
    for (const t of tTokens) {
      if (t === q) best = Math.max(best, 1);
      else if (t.startsWith(q) && q.length >= 2) best = Math.max(best, 0.85);
      else if (q.length >= 4 && t.length >= 4 && lev(q, t) <= 1) best = Math.max(best, 0.7);
    }
    score += best;
  }
  return score / Math.max(qTokens.length, 1);
}

export type CatalogHit = CatalogEntry & { score: number };

export function searchCatalog(query: string, opts: { category?: CategoryId | null; limit?: number } = {}): CatalogHit[] {
  const { rest } = extractYear(query);
  const q = norm(rest);
  if (!q) return [];
  const qTokens = q.split(" ");
  const qCompact = q.replace(/ /g, "");
  const hits: CatalogHit[] = [];
  for (const e of CATALOG) {
    if (opts.category && e.category !== opts.category) continue;
    const names = [e.name, e.model, `${e.brand} ${e.model}`, ...(e.aliases ?? []), ...(e.aliases ?? []).map((a) => `${e.brand} ${a}`)];
    let score = 0;
    for (const n of names) {
      const nn = norm(n);
      if (nn === q || nn.replace(/ /g, "") === qCompact) score = Math.max(score, 1.2);
      score = Math.max(score, tokenScore(qTokens, n));
    }
    if (score >= 0.5) hits.push({ ...e, score });
  }
  return hits.sort((a, b) => b.score - a.score || Number(!!b.featured) - Number(!!a.featured)).slice(0, opts.limit ?? 12);
}

export type Suggestion =
  | { type: "machine"; slug: string; label: string; sub: string; year: number | null }
  | { type: "brand"; slug: string; label: string; sub: string }
  | { type: "category"; slug: string; label: string; sub: string }
  | { type: "query"; label: string; sub: string };

export function suggest(query: string, limit = 8): Suggestion[] {
  const { year } = extractYear(query);
  const q = norm(query);
  if (!q) return [];
  const out: Suggestion[] = [];
  for (const c of CATEGORIES) {
    if (norm(c.label).startsWith(q) || c.keywords.some((k) => k.startsWith(q) && q.length >= 3)) {
      out.push({ type: "category", slug: c.id, label: c.label, sub: "Category" });
    }
  }
  for (const b of BRANDS) {
    if (norm(b).startsWith(q) || (q.length >= 3 && norm(b).includes(q))) {
      out.push({ type: "brand", slug: b, label: b, sub: "Manufacturer" });
    }
  }
  for (const h of searchCatalog(query, { limit })) {
    out.push({
      type: "machine",
      slug: h.slug,
      label: year ? `${h.name} ${year}` : h.name,
      sub: CATEGORIES.find((c) => c.id === h.category)?.label ?? "",
      year,
    });
  }
  return out.slice(0, limit);
}

/** Queries that read like descriptions ("fastest electric suv under 100k") go to MOTLY AI. */
export function looksNaturalLanguage(q: string) {
  const words = q.trim().split(/\s+/);
  return (
    words.length >= 4 ||
    /\b(best|fastest|cheapest|under|below|over|with|for|family|luxury|reliable|quiet|seats?|range|budget|vs|like|similar)\b/i.test(q)
  );
}
