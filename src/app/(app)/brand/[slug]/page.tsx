import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { BRAND_WIKI, CATALOG, brandFromSlug } from "@/lib/catalog";
import { CATEGORY_MAP } from "@/lib/categories";
import { cardsFor } from "@/lib/cards";
import { all } from "@/lib/db";
import { withTimeout } from "@/lib/http";
import { newsFor } from "@/lib/sources/news";
import { vpicModelsForMake } from "@/lib/sources/nhtsa";
import { wikiSearch, wikiSummary, wikidataBrandFacts } from "@/lib/sources/wikipedia";
import { shortDate } from "@/lib/format";
import { MachineCard, SectionHeader } from "@/components/ui";

async function resolveBrand(slug: string): Promise<string | null> {
  const known = brandFromSlug(slug);
  if (known) return known;
  const row = await all<{ brand: string }>("SELECT DISTINCT brand FROM machines");
  return row.map((r) => r.brand).find((b) => b.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === slug) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const brand = await resolveBrand((await params).slug);
  return { title: brand ?? "Manufacturer" };
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireUser(`/brand/${slug}`);
  const brand = await resolveBrand(slug);
  if (!brand) notFound();

  const models = CATALOG.filter((c) => c.brand === brand);
  const roadBrand = models.some((m) => ["cars", "electric", "trucks", "motorcycles"].includes(m.category));
  const summary = await withTimeout(
    (async () => {
      const t = BRAND_WIKI[brand];
      let s = t ? await wikiSummary(t) : null;
      if (!s) {
        const hits = await wikiSearch(`${brand} manufacturer`, 1);
        if (hits[0]) s = await wikiSummary(hits[0].title);
      }
      return s;
    })().catch(() => null),
    6000,
    null,
  );
  const [facts, cards, vpic, news, others] = await Promise.all([
    summary?.wikidataId ? withTimeout(wikidataBrandFacts(summary.wikidataId).catch(() => null), 6000, null) : Promise.resolve(null),
    cardsFor(models.map((m) => m.slug)),
    roadBrand ? withTimeout(vpicModelsForMake(brand).catch(() => []), 6000, []) : Promise.resolve([] as string[]),
    withTimeout(newsFor(`"${brand}"`, 6).catch(() => []), 4000, []),
    all<{ slug: string }>("SELECT DISTINCT slug FROM machines WHERE brand = ? LIMIT 24", [brand]),
  ]);
  const extra = await cardsFor(others.map((o) => o.slug).filter((s) => !models.some((m) => m.slug === s)));

  return (
    <div className="container-x py-10">
      <p className="eyebrow">Manufacturer</p>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        {facts?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={facts.logo} alt={`${brand} logo`} className="h-14 w-auto max-w-[140px] rounded-lg bg-white object-contain p-2" referrerPolicy="no-referrer" />
        )}
        <h1 className="text-[36px] font-semibold tracking-tight">{brand}</h1>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {summary ? (
            <>
              <p className="text-[16px] leading-relaxed text-ink-2">{summary.extract}</p>
              <a href={summary.pageUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
                Wikipedia — {summary.title} <ArrowUpRight size={13} />
              </a>
            </>
          ) : (
            <p className="text-[14px] text-muted">No reference summary is available for this manufacturer right now.</p>
          )}
        </div>
        <dl className="card divide-y divide-line px-5 text-[14px]">
          {[
            ["Founded", facts?.founded],
            ["Headquarters", facts?.headquarters],
            ["Country", facts?.country],
            ["Founders", facts?.founders],
            ["Parent company", facts?.parent],
            ["Industry", facts?.industry],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right">{v ?? <span className="text-muted">Not available</span>}</dd>
            </div>
          ))}
          {facts?.website && (
            <div className="py-3">
              <a href={facts.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                Official website <ArrowUpRight size={13} />
              </a>
            </div>
          )}
          {facts && (
            <p className="py-3 text-[12px] text-muted">
              Source:{" "}
              <a href={facts.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
                Wikidata
              </a>
            </p>
          )}
        </dl>
      </div>

      {(cards.length > 0 || extra.length > 0) && (
        <section className="mt-14">
          <SectionHeader eyebrow={Array.from(new Set(models.map((m) => CATEGORY_MAP[m.category].label))).join(" · ") || "Models"} title={`${brand} on MOTLY`} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {[...cards, ...extra].map((c) => (
              <MachineCard key={c.slug} {...c} />
            ))}
          </div>
        </section>
      )}

      {vpic.length > 0 && (
        <section className="mt-14">
          <SectionHeader eyebrow="U.S. NHTSA vehicle catalogue" title={`All ${brand} models on record`} />
          <div className="flex flex-wrap gap-2">
            {vpic.slice(0, 80).map((m) => (
              <Link key={m} href={`/explore?q=${encodeURIComponent(`${brand} ${m}`)}`} className="chip hover:border-gold hover:text-ink">
                {m}
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-muted">From NHTSA&apos;s Product Information Catalog (vPIC) — US-market model names, including historic models.</p>
        </section>
      )}

      <section className="mt-14">
        <SectionHeader eyebrow="Headlines" title={`${brand} news`} />
        {news.length ? (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {news.map((n) => (
              <li key={n.url}>
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-surface">
                  <span className="text-[15px]">{n.title}</span>
                  <span className="shrink-0 text-right text-[12px] text-muted">
                    {n.publisher}
                    <br />
                    {n.publishedAt ? shortDate(n.publishedAt) : ""}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">No recent headlines found.</p>
        )}
      </section>
    </div>
  );
}
