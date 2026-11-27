import "server-only";
import { CATALOG, CATALOG_BY_SLUG } from "./catalog";
import { isCategoryId, type CategoryId } from "./categories";
import { all } from "./db";
import { machineImages } from "./machines";

export type Card = { slug: string; name: string; category: CategoryId; image: string | null; score: number | null };

/** Resolve slugs to display cards using stored profiles first, then the catalog. */
export async function cardsFor(slugs: string[], opts: { images?: boolean } = { images: true }): Promise<Card[]> {
  if (!slugs.length) return [];
  const rows = await all<{ slug: string; name: string; category: string; image_url: string | null; ai_json: string | null }>(
    `SELECT slug, name, category, image_url, ai_json FROM machines WHERE slug IN (${slugs.map(() => "?").join(",")}) ORDER BY ai_updated_at DESC`,
    slugs,
  );
  const bySlug = new Map<string, Card>();
  for (const r of rows) {
    const prev = bySlug.get(r.slug);
    let score: number | null = null;
    if (r.ai_json) {
      try {
        score = (JSON.parse(r.ai_json) as { rating?: { overall?: number | null } }).rating?.overall ?? null;
      } catch {
        /* ignore */
      }
    }
    if (!prev || (!prev.image && r.image_url) || (prev.score === null && score !== null)) {
      bySlug.set(r.slug, {
        slug: r.slug,
        name: r.name,
        category: isCategoryId(r.category) ? r.category : "cars",
        image: r.image_url ?? prev?.image ?? null,
        score: score ?? prev?.score ?? null,
      });
    }
  }
  const cards: Card[] = [];
  for (const s of slugs) {
    const c = bySlug.get(s) ?? (CATALOG_BY_SLUG.get(s) ? { slug: s, name: CATALOG_BY_SLUG.get(s)!.name, category: CATALOG_BY_SLUG.get(s)!.category, image: null, score: null } : null);
    if (c) cards.push(c);
  }
  if (opts.images !== false) {
    const missing = cards.filter((c) => !c.image).map((c) => c.slug);
    if (missing.length) {
      const imgs = await machineImages(missing);
      for (const c of cards) if (!c.image) c.image = imgs[c.slug] ?? null;
    }
  }
  return cards;
}

/** "Recommended for you": catalog machines in the categories and brands a member engages with. */
export function recommend(seen: Set<string>, signals: { category: CategoryId; brand?: string }[], limit = 8): string[] {
  if (!signals.length) return [];
  const catWeight = new Map<CategoryId, number>();
  const brandWeight = new Map<string, number>();
  for (const s of signals) {
    catWeight.set(s.category, (catWeight.get(s.category) ?? 0) + 2);
    if (s.brand) brandWeight.set(s.brand, (brandWeight.get(s.brand) ?? 0) + 1);
  }
  return CATALOG.filter((c) => !seen.has(c.slug))
    .map((c) => ({ c, w: (catWeight.get(c.category) ?? 0) + (brandWeight.get(c.brand) ?? 0) + (c.featured ? 0.5 : 0) }))
    .filter((x) => x.w >= 2)
    .sort((a, b) => b.w - a.w)
    .slice(0, limit)
    .map((x) => x.c.slug);
}
