import Link from "next/link";
import { Globe, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { hit } from "@/lib/auth/rate-limit";
import { aiEnabled } from "@/lib/ai/client";
import { interpretSearch } from "@/lib/ai/intent";
import { BRANDS, CATALOG } from "@/lib/catalog";
import { CATEGORIES, classifyText, isCategoryId, type CategoryId } from "@/lib/categories";
import { cardsFor } from "@/lib/cards";
import { withTimeout } from "@/lib/http";
import { identityFromName, upsertIdentity } from "@/lib/machines";
import { extractYear, looksNaturalLanguage, searchCatalog } from "@/lib/search";
import { wikiSearch } from "@/lib/sources/wikipedia";
import { recordSearch } from "@/lib/user-data";
import { SearchBox } from "@/components/SearchBar";
import { Empty, MachineCard, SectionHeader } from "@/components/ui";

export const metadata = { title: "Explore" };

function splitBrand(title: string): { brand: string; model: string } {
  const clean = title.replace(/\s*\(.*?\)\s*$/, "").trim();
  const brand = [...BRANDS].sort((a, b) => b.length - a.length).find((b) => clean.toLowerCase().startsWith(b.toLowerCase() + " "));
  if (brand) return { brand, model: clean.slice(brand.length).trim() };
  const [first, ...rest] = clean.split(" ");
  return { brand: first, model: rest.join(" ") || first };
}

type Result = { slug: string; name: string; category: CategoryId; year: number | null; reason?: string };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; brand?: string }> }) {
  const user = await requireUser("/explore");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 200);
  const cat = isCategoryId(sp.cat) ? sp.cat : null;
  const brand = sp.brand && BRANDS.includes(sp.brand) ? sp.brand : null;

  /* ---------------------------- browse (no query) ---------------------------- */
  if (!q) {
    const list = CATALOG.filter((c) => (!cat || c.category === cat) && (!brand || c.brand === brand));
    const cards = await cardsFor(list.map((c) => c.slug));
    const brands = Array.from(new Set(CATALOG.filter((c) => !cat || c.category === cat).map((c) => c.brand))).sort();
    return (
      <div className="container-x py-10">
        <h1 className="text-[32px] font-semibold tracking-tight">Explore</h1>
        <p className="mt-1 text-muted">Browse MOTLY&apos;s curated index, or search for anything with wheels, wings or a hull.</p>
        <div className="mt-6 max-w-2xl">
          <SearchBox size="md" />
        </div>
        <Filters cat={cat} brand={brand} brands={brands} />
        {cards.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {cards.map((c) => (
              <MachineCard key={c.slug} {...c} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <Empty title="Nothing here yet">Try another filter or search for a specific model.</Empty>
          </div>
        )}
      </div>
    );
  }

  /* --------------------------------- search --------------------------------- */
  await recordSearch(user.id, q);
  const { year, rest } = extractYear(q);
  const catalogHits = searchCatalog(q, { category: cat, limit: 12 });
  const strong = catalogHits.filter((h) => h.score >= 0.95);
  const natural = looksNaturalLanguage(rest) && !strong.length;

  let aiNote: string | null = null;
  let aiResults: Result[] = [];
  let webResults: Result[] = [];

  if (natural && aiEnabled() && (await hit(`ai-intent:${user.id}`, 60, 3600))) {
    const intent = await withTimeout(interpretSearch(q).catch(() => null), 25000, null);
    if (intent) {
      aiNote = intent.interpretation;
      for (const c of intent.candidates) {
        const identity = identityFromName(`${c.brand} ${c.model}`, c.brand, c.model, c.category, c.year ?? year);
        await upsertIdentity({ ...identity, year: null });
        aiResults.push({ slug: identity.slug, name: identity.name, category: identity.category, year: c.year ?? year, reason: c.reason });
      }
    }
  }

  if (!strong.length || catalogHits.length < 3) {
    const hits = await withTimeout(wikiSearch(rest || q, 8).catch(() => []), 6000, []);
    const known = new Set([...catalogHits.map((h) => h.slug), ...aiResults.map((r) => r.slug)]);
    for (const h of hits) {
      const category = classifyText(`${h.description ?? ""} ${h.title}`);
      if (!category || (cat && category !== cat)) continue;
      if (/^(list of|history of)/i.test(h.title)) continue;
      const { brand: b, model } = splitBrand(h.title);
      const identity = identityFromName(h.title.replace(/\s*\(.*?\)\s*$/, ""), b, model, category, null);
      if (known.has(identity.slug)) continue;
      known.add(identity.slug);
      await upsertIdentity({ ...identity, wikiTitle: identity.wikiTitle ?? h.title });
      webResults.push({ slug: identity.slug, name: identity.name, category, year, reason: h.description ?? undefined });
      if (webResults.length >= 8) break;
    }
  }
  aiResults = aiResults.filter((r) => !catalogHits.some((h) => h.slug === r.slug));

  const [catalogCards, aiCards, webCards] = await Promise.all([
    cardsFor(catalogHits.map((h) => h.slug)),
    cardsFor(aiResults.map((r) => r.slug)),
    cardsFor(webResults.map((r) => r.slug)),
  ]);
  const total = catalogCards.length + aiCards.length + webCards.length;

  return (
    <div className="container-x py-10">
      <div className="max-w-2xl">
        <SearchBox size="md" initial={q} />
      </div>
      <Filters cat={cat} brand={null} brands={[]} q={q} />

      <h1 className="mt-8 text-[26px] font-semibold tracking-tight">
        Results for “{q}”
        {year && <span className="ml-2 align-middle text-[14px] font-normal text-muted">model year {year}</span>}
      </h1>

      {aiNote && (
        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-[14px]">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-gold" />
          <span>
            <span className="font-medium">MOTLY AI understood:</span> {aiNote}{" "}
            <span className="text-muted">Suggestions are names only — every spec and price is researched and sourced when you open a profile.</span>
          </span>
        </p>
      )}
      {natural && !aiEnabled() && (
        <p className="mt-3 text-[14px] text-muted">Natural-language search uses MOTLY AI, which isn&apos;t configured on this server — showing keyword matches.</p>
      )}

      {catalogCards.length > 0 && (
        <section className="mt-10">
          <SectionHeader eyebrow="MOTLY index" title={strong.length ? "Best matches" : "Matches"} />
          <Grid cards={catalogCards} year={year} />
        </section>
      )}
      {aiCards.length > 0 && (
        <section className="mt-12">
          <SectionHeader eyebrow="MOTLY AI suggestions" title="Machines that fit your description" />
          <Grid cards={aiCards} year={null} reasons={Object.fromEntries(aiResults.map((r) => [r.slug, r.reason]))} />
        </section>
      )}
      {webCards.length > 0 && (
        <section className="mt-12">
          <SectionHeader eyebrow="From Wikipedia" title="More machines" action={<Globe size={16} className="text-muted" />} />
          <Grid cards={webCards} year={year} reasons={Object.fromEntries(webResults.map((r) => [r.slug, r.reason]))} />
        </section>
      )}
      {total === 0 && (
        <div className="mt-10">
          <Empty title="No machines found">
            Check the spelling, try the manufacturer and model (e.g. “Porsche Taycan”), or describe what you need — “long-range business jet for 12 passengers”.
          </Empty>
        </div>
      )}
    </div>
  );
}

function Grid({ cards, year, reasons = {} }: { cards: Awaited<ReturnType<typeof cardsFor>>; year: number | null; reasons?: Record<string, string | undefined> }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {cards.map((c) => (
        <MachineCard key={c.slug} {...c} year={year} sub={reasons[c.slug]} />
      ))}
    </div>
  );
}

function Filters({ cat, brand, brands, q }: { cat: CategoryId | null; brand: string | null; brands: string[]; q?: string }) {
  const href = (next: { cat?: string | null; brand?: string | null }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    const c = next.cat === undefined ? cat : next.cat;
    const b = next.brand === undefined ? brand : next.brand;
    if (c) p.set("cat", c);
    if (b) p.set("brand", b);
    const s = p.toString();
    return `/explore${s ? `?${s}` : ""}`;
  };
  return (
    <div className="mt-6 space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ cat: null, brand: null })} className={`chip shrink-0 ${!cat ? "border-ink bg-ink text-bg" : "hover:border-line-strong"}`}>
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={href({ cat: c.id, brand: null })} className={`chip shrink-0 ${cat === c.id ? "border-ink bg-ink text-bg" : "hover:border-line-strong"}`}>
            {c.label}
          </Link>
        ))}
      </div>
      {brands.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {brands.map((b) => (
            <Link key={b} href={href({ brand: brand === b ? null : b })} className={`chip shrink-0 text-[12px] ${brand === b ? "border-gold bg-gold-soft text-ink" : "hover:border-line-strong"}`}>
              {b}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
