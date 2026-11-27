import Link from "next/link";
import { ArrowUpRight, Newspaper, Sparkles, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { CATALOG, CATALOG_BY_SLUG } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/categories";
import { cardsFor, recommend } from "@/lib/cards";
import { all } from "@/lib/db";
import { withTimeout } from "@/lib/http";
import { newsFor } from "@/lib/sources/news";
import { favoriteSlugs, popularSearches, recentlyViewed, searchHistory, trendingSlugs } from "@/lib/user-data";
import { shortDate } from "@/lib/format";
import { SearchBox } from "@/components/SearchBar";
import { MachineCard, SectionHeader } from "@/components/ui";
import { CategoryGlyph } from "@/components/CategoryGlyph";
import { isCategoryId } from "@/lib/categories";

export const metadata = { title: "Home" };

function Rail({ children }: { children: React.ReactNode }) {
  return <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&>*]:w-[72%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-auto">{children}</div>;
}

export default async function HomePage() {
  const user = await requireUser("/home");
  const [history, viewed, favs, trending, popular] = await Promise.all([
    searchHistory(user.id, 8),
    recentlyViewed(user.id, 8),
    favoriteSlugs(user.id),
    trendingSlugs(8),
    popularSearches(10),
  ]);

  // Recommendation signals: categories/brands from what this member viewed and saved.
  const engaged = Array.from(new Set([...viewed, ...favs]));
  const engagedRows = engaged.length
    ? await all<{ slug: string; category: string; brand: string }>(
        `SELECT DISTINCT slug, category, brand FROM machines WHERE slug IN (${engaged.map(() => "?").join(",")})`,
        engaged,
      )
    : [];
  const signals = engagedRows.filter((r) => isCategoryId(r.category)).map((r) => ({ category: r.category as (typeof CATEGORIES)[number]["id"], brand: r.brand }));
  const recommendedSlugs = recommend(new Set(engaged), signals, 4);
  const featuredSlugs = CATALOG.filter((c) => c.featured).map((c) => c.slug).slice(0, 8);

  const [featured, trendingCards, recentCards, recommended, news] = await Promise.all([
    cardsFor(featuredSlugs),
    cardsFor(trending.map((t) => t.slug)),
    cardsFor(viewed),
    cardsFor(recommendedSlugs),
    withTimeout(newsFor('supercar OR "electric car" OR superbike OR "business jet" OR superyacht launch', 6).catch(() => []), 4000, []),
  ]);

  const first = user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const examples = Array.from(new Set(CATEGORIES.flatMap((c) => c.examples.slice(0, 1)).concat(["Toyota Land Cruiser 300", "BMW M4 Competition", "Sunseeker Predator 65"])));

  return (
    <div className="container-x py-10 sm:py-14">
      {/* Hero search */}
      <section className="mx-auto max-w-3xl text-center">
        <p className="eyebrow">
          {greet}
          {first ? `, ${first}` : ""}
        </p>
        <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-[-0.02em] sm:text-[44px]">What are you looking for?</h1>
        <div className="mt-8 text-left">
          <SearchBox recent={history.map((h) => h.query)} />
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {(popular.length >= 4 ? popular.map((p) => p.query) : examples).slice(0, 8).map((q) => (
            <Link key={q} href={`/explore?q=${encodeURIComponent(q)}`} className="chip hover:border-gold hover:text-ink">
              {q}
            </Link>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-muted">{popular.length >= 4 ? "Popular searches on MOTLY in the last 30 days" : "Example searches"}</p>
      </section>

      {/* Categories */}
      <section className="mt-16">
        <SectionHeader eyebrow="Browse" title="Categories" action={<Link href="/categories" className="text-[14px] text-muted hover:text-ink">All categories</Link>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/categories/${c.id}`} data-autoplay className="card group sweep lift flex flex-col gap-6 overflow-hidden p-4">
              <CategoryGlyph id={c.id} size={24} className="text-ink-2 transition-colors duration-300 group-hover:text-gold-ink" />
              <span className="text-[14px] font-medium">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {recentCards.length > 0 && (
        <section className="mt-16">
          <SectionHeader eyebrow="Pick up where you left off" title="Recently viewed" />
          <Rail>
            {recentCards.slice(0, 4).map((c) => (
              <MachineCard key={c.slug} {...c} />
            ))}
          </Rail>
        </section>
      )}

      <section className="mt-16">
        <SectionHeader eyebrow="Curated by MOTLY" title="Featured machines" action={<Link href="/explore" className="text-[14px] text-muted hover:text-ink">Explore all</Link>} />
        <Rail>
          {featured.map((c) => (
            <MachineCard key={c.slug} {...c} />
          ))}
        </Rail>
      </section>

      <section className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionHeader eyebrow="Most viewed this week" title="Trending on MOTLY" />
          {trendingCards.length ? (
            <ol className="divide-y divide-line rounded-2xl border border-line">
              {trendingCards.slice(0, 6).map((c, i) => (
                <li key={c.slug}>
                  <Link href={`/m/${c.slug}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface">
                    <span className="num w-5 text-[13px] text-gold-ink">{i + 1}</span>
                    <span className="flex-1 truncate text-[15px]">{c.name}</span>
                    <span className="hidden text-[13px] text-muted sm:inline">{CATEGORIES.find((x) => x.id === c.category)?.label}</span>
                    {typeof c.score === "number" && <span className="num text-[13px] font-semibold text-gold-ink">{c.score}</span>}
                    <TrendingUp size={15} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-2xl border border-dashed border-line-strong p-6 text-[14px] text-muted">
              Trending is based on real activity from MOTLY members over the last 7 days. It will appear as people explore.
            </p>
          )}
        </div>
        <div>
          <SectionHeader eyebrow="For you" title="Recommended" />
          {recommended.length ? (
            <div className="grid grid-cols-2 gap-4">
              {recommended.map((c) => (
                <MachineCard key={c.slug} {...c} sub={CATALOG_BY_SLUG.get(c.slug)?.brand} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong p-6 text-[14px] text-muted">
              <Sparkles size={18} className="mb-2 text-gold" />
              View or save a few machines and MOTLY will recommend similar ones from the categories and brands you engage with.
            </div>
          )}
        </div>
      </section>

      <section className="mt-16">
        <SectionHeader eyebrow="Headlines" title="Machine news" />
        {news.length ? (
          <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {news.map((n) => (
              <li key={n.url} className="bg-elevated">
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex h-full flex-col justify-between gap-4 p-5 hover:bg-surface">
                  <p className="text-[15px] leading-snug">{n.title}</p>
                  <p className="flex items-center justify-between text-[12px] text-muted">
                    <span>
                      {n.publisher ?? "News"} {n.publishedAt ? `· ${shortDate(n.publishedAt)}` : ""}
                    </span>
                    <ArrowUpRight size={14} className="group-hover:text-gold" />
                  </p>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-[14px] text-muted">
            <Newspaper size={16} /> News is temporarily unavailable.
          </p>
        )}
        <p className="mt-3 text-[12px] text-muted">Headlines via Google News; links open the original publisher.</p>
      </section>
    </div>
  );
}
