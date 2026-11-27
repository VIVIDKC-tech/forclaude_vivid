import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowUpRight, Info, TriangleAlert } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { aiEnabled } from "@/lib/ai/client";
import { brandSlug } from "@/lib/catalog";
import { CATEGORY_MAP } from "@/lib/categories";
import { withTimeout } from "@/lib/http";
import { aiIsStale, ensureBase, getMachine, parseYear } from "@/lib/machines";
import { CURRENCIES, getFxRates } from "@/lib/sources/fx";
import { POSTAL_COUNTRIES } from "@/lib/sources/geo";
import { newsFor } from "@/lib/sources/news";
import { alerts, collections, isFavorite, recordView, reviewsFor } from "@/lib/user-data";
import { shortDate } from "@/lib/format";
import { BuildProgress } from "@/components/BuildProgress";
import { CollectionMenu, CompareButton, FavoriteButton, PriceAlertButton, ShareButton } from "@/components/MachineActions";
import { ReviewForm, Stars } from "@/components/Reviews";
import { WhereToBuy } from "@/components/WhereToBuy";
import { YearSelect } from "@/components/YearSelect";
import { CategoryIcon, MachinePhoto, Pill, RatingRing, SectionHeader, SourceChip } from "@/components/ui";
import { FactRows, GuideSection, NA, PriceSection, RatingSection, SafetySection, SourcesSection, SpecsSection, sourceMap } from "./sections";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ year?: string }> };

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const year = parseYear((await searchParams).year);
  const m = await getMachine(slug, year);
  return { title: m ? `${m.ai?.canonicalName ?? m.identity.name}${year ? ` ${year}` : ""}` : "Machine" };
}

const TABS = [
  ["overview", "Overview"],
  ["specs", "Specifications"],
  ["price", "Price"],
  ["rating", "AI rating"],
  ["buy", "Where to buy"],
  ["reviews", "Reviews"],
  ["news", "News"],
  ["guide", "Ownership guide"],
  ["sources", "Sources"],
] as const;

export default async function MachinePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const year = parseYear((await searchParams).year);
  const user = await requireUser(`/m/${slug}${year ? `?year=${year}` : ""}`);
  let m = await getMachine(slug, year);
  if (!m) notFound();
  m = await ensureBase(m);

  const jar = await cookies();
  const currency = jar.get("motly_currency")?.value ?? user.currency;
  const compareList = (jar.get("motly_compare")?.value ?? "").split(",");
  const id = m.identity;
  const ai = m.ai;
  const name = ai?.canonicalName ?? id.name;
  const cat = CATEGORY_MAP[id.category];

  const [, fav, cols, myAlerts, reviews, news, fx] = await Promise.all([
    recordView(user.id, slug),
    isFavorite(user.id, slug),
    collections(user.id),
    alerts(user.id),
    reviewsFor(slug),
    withTimeout(newsFor(`"${name}"`, 6).catch(() => []), 4000, []),
    getFxRates(),
  ]);
  const sources = sourceMap(m);
  const priceAlert = myAlerts.find((a) => a.type === "price" && a.slug === slug);
  const myReview = reviews.find((r) => r.user_id === user.id) ?? null;
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : null;
  const image = m.base?.images[0] ?? null;
  const enabled = aiEnabled();
  const needsBuild = enabled && (!ai || aiIsStale(m)) && m.aiStatus !== "error";

  const basics = ai?.basics ?? {};
  const facts = m.base?.facts ?? {};

  return (
    <div>
      {/* ------------------------------- hero ------------------------------- */}
      <section className="container-x pt-6 sm:pt-10">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link href="/categories" className="hover:text-ink">
            Categories
          </Link>
          <span>/</span>
          <Link href={`/categories/${id.category}`} className="hover:text-ink">
            {cat.label}
          </Link>
          <span>/</span>
          <Link href={`/brand/${brandSlug(id.brand)}`} className="hover:text-ink">
            {id.brand}
          </Link>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
          <div>
            <div className="overflow-hidden rounded-3xl border border-line">
              <MachinePhoto src={image?.url} alt={name} category={id.category} eager className="aspect-[16/10] w-full" />
            </div>
            {image && (
              <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[11px] text-muted hover:text-ink">
                Photo: {image.credit} (license on file page)
              </a>
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <Pill>
                <CategoryIcon id={id.category} size={13} /> {cat.singular}
              </Pill>
              {basics.availability && <Pill tone="gold">{basics.availability.value}</Pill>}
              <YearSelect slug={slug} year={year} />
            </div>
            <h1 className="mt-4 text-[34px] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-[44px]">
              {name}
              {year && <span className="text-muted"> {year}</span>}
            </h1>
            {(ai?.overview || m.base?.description) && <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{ai?.overview || m.base?.description}</p>}

            <div className="mt-6 flex items-center gap-5 rounded-2xl border border-line p-4">
              <RatingRing score={ai?.rating.overall ?? null} size={92} />
              <div className="min-w-0 text-[13px]">
                <p className="text-[15px] font-medium">MOTLY AI rating</p>
                {ai ? (
                  <p className="mt-1 text-muted">
                    {ai.rating.overall === null ? "Provisional — limited evidence. " : `Out of 100 · ${ai.rating.confidence} confidence. `}
                    <a href="#rating" className="text-ink underline-offset-4 hover:underline">
                      See breakdown
                    </a>
                  </p>
                ) : (
                  <p className="mt-1 text-muted">{enabled ? "Calculated after MOTLY AI researches this machine." : "MOTLY AI is not configured on this server."}</p>
                )}
                <p className="mt-1 text-[11px] text-muted">Independent AI assessment — not a manufacturer rating.</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <FavoriteButton slug={slug} initial={fav} />
              <CollectionMenu slug={slug} collections={cols.map((c) => ({ id: c.id, name: c.name, has: c.slugs.includes(slug) }))} />
              <CompareButton slug={slug} inList={compareList.includes(slug)} />
              <ShareButton slug={slug} name={name} />
              <PriceAlertButton slug={slug} currency={priceAlert?.currency ?? currency} existing={priceAlert?.target_price ?? null} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-[13px]">
              {[
                ["Manufacturer", basics.manufacturer ?? facts.manufacturer],
                ["Country of origin", basics.country_of_origin ?? facts.country_of_origin],
                ["Produced in", basics.production_countries ?? facts.production_location],
                ["Introduced", basics.launch_year ?? facts.introduced],
              ].map(([label, f]) => {
                const fact = f as (typeof facts)[string] | undefined;
                return (
                  <div key={label as string} className="bg-elevated p-3.5">
                    <p className="text-muted">{label as string}</p>
                    <p className="mt-0.5 line-clamp-2 text-[14px]">{fact ? fact.value : <span className="text-muted">Not available</span>}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------- tabs ------------------------------- */}
      <div className="sticky top-[64px] z-30 mt-10 border-y border-line bg-bg/90 backdrop-blur-xl">
        <nav className="container-x flex gap-1 overflow-x-auto py-2" aria-label="Sections">
          {TABS.map(([idx, label]) => (
            <a key={idx} href={`#${idx}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
      </div>

      <div className="container-x space-y-20 py-12">
        {(needsBuild || m.aiStatus === "pending" || m.aiStatus === "error") && (
          <BuildProgress slug={slug} year={year} auto={needsBuild} status={m.aiStatus} error={m.aiError} />
        )}
        {!enabled && (
          <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[14px] text-ink-2">
            <Info size={16} className="mt-0.5 shrink-0 text-gold" />
            MOTLY AI research isn&apos;t configured on this server (ANTHROPIC_API_KEY). Showing official and reference data only — prices, full specifications and AI
            ratings need MOTLY AI.
          </p>
        )}
        {ai && !ai.exists && (
          <p className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-[14px]">
            <TriangleAlert size={16} className="mt-0.5 shrink-0 text-danger" />
            MOTLY AI couldn&apos;t confirm that a machine called “{id.name}” exists in published sources. Check the spelling or search for the official model name.
          </p>
        )}

        <section id="overview">
          <SectionHeader eyebrow="Overview" title="Basic information" />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-line px-5">
              <FactRows
                sources={sources}
                rows={[
                  { label: "Machine", node: <span className="text-[15px]">{name}</span> },
                  {
                    label: "Brand",
                    node: (
                      <Link href={`/brand/${brandSlug(id.brand)}`} className="inline-flex items-center gap-1 text-[15px] hover:underline">
                        {id.brand} <ArrowUpRight size={13} />
                      </Link>
                    ),
                  },
                  { label: "Model", node: <span className="text-[15px]">{id.model}</span> },
                  { label: "Model year", node: year ? <span className="text-[15px]">{year}</span> : basics.launch_year ? undefined : <NA>Latest (choose a year above)</NA>, fact: year ? undefined : basics.launch_year },
                  { label: "Category", node: <span className="text-[15px]">{cat.label}</span> },
                  { label: "Manufacturer", fact: basics.manufacturer ?? facts.manufacturer },
                  { label: "Country of origin", fact: basics.country_of_origin ?? facts.country_of_origin },
                  { label: "Production / assembly", fact: basics.production_countries ?? facts.production_location },
                  { label: "Availability", fact: basics.availability },
                  { label: "Body / type", fact: basics.body_style ?? m.base?.specs.vehicle_class },
                  { label: "Generation", fact: basics.generation },
                  ...(facts.units_produced ? [{ label: "Units produced", fact: facts.units_produced }] : []),
                ]}
              />
            </div>
            <div className="space-y-6">
              <div className="card p-5">
                <p className="font-medium">Model variants</p>
                {ai?.variants.length ? (
                  <ul className="mt-3 divide-y divide-line">
                    {ai.variants.map((v) => (
                      <li key={v.name} className="flex flex-col gap-1 py-2.5">
                        <span className="text-[14px]">{v.name}</span>
                        {v.note && <span className="text-[12px] text-muted">{v.note}</span>}
                        <SourceChip source={sources.get(v.sourceId)} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[14px] text-muted">{ai ? "No variants documented in the sources found." : "Variants appear after MOTLY AI research."}</p>
                )}
              </div>
              {m.base?.summary && (
                <div className="card p-5">
                  <p className="font-medium">From Wikipedia</p>
                  <p className="mt-2 line-clamp-[8] text-[14px] leading-relaxed text-ink-2">{m.base.summary.text}</p>
                  <div className="mt-3">
                    <SourceChip source={sources.get("wikipedia")} />
                  </div>
                </div>
              )}
              {ai?.officialSite && (
                <a href={ai.officialSite.url} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">
                  Official {id.brand} website <ArrowUpRight size={15} />
                </a>
              )}
            </div>
          </div>
        </section>

        <section id="specs">
          <SectionHeader eyebrow="Specifications" title={`${cat.singular} specifications`} />
          <SpecsSection m={m} sources={sources} />
          <div className="mt-8">
            <SafetySection base={m.base} sources={sources} />
          </div>
        </section>

        <section id="price">
          <SectionHeader eyebrow={`Prices in ${currency}`} title="Price information" />
          <PriceSection ai={ai} sources={sources} currency={currency} fx={fx ? { date: fx.date, rates: fx.rates } : null} />
        </section>

        <section id="rating">
          <SectionHeader eyebrow="Evidence-based" title="MOTLY AI rating" />
          {ai ? <RatingSection ai={ai} sources={sources} /> : <p className="text-[14px] text-muted">{enabled ? "The rating is calculated after MOTLY AI research completes." : "MOTLY AI is not configured on this server."}</p>}
        </section>

        <section id="buy">
          <SectionHeader eyebrow="Worldwide" title="Find where to buy" />
          <WhereToBuy slug={slug} year={year} brand={id.brand} countries={POSTAL_COUNTRIES} fx={fx ? { rates: fx.rates } : null} currency={currency} />
        </section>

        <section id="reviews">
          <SectionHeader
            eyebrow="MOTLY members"
            title="Reviews"
            action={avg !== null ? <span className="flex items-center gap-2 text-[14px]"><Stars value={avg} /> {avg.toFixed(1)} · {reviews.length}</span> : undefined}
          />
          <ReviewForm slug={slug} existing={myReview ? { rating: myReview.rating, title: myReview.title, body: myReview.body, ownership: myReview.ownership } : null} />
          {reviews.length ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {reviews.map((r) => (
                <li key={r.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} />
                    <span className="text-[12px] text-muted">{shortDate(r.created_at)}</span>
                  </div>
                  <p className="mt-3 font-medium">{r.title}</p>
                  <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{r.body}</p>
                  <p className="mt-3 text-[12px] text-muted">
                    {r.author}
                    {r.ownership === "owner" ? " · Owner" : r.ownership === "driven" ? " · Has experienced it" : r.ownership === "researching" ? " · Researching" : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-muted">No member reviews yet. Owners and drivers — share what it&apos;s really like.</p>
          )}
        </section>

        <section id="news">
          <SectionHeader eyebrow="Headlines" title={`${name} in the news`} />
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
          <p className="mt-2 text-[12px] text-muted">Via Google News · links open the original publisher.</p>
        </section>

        <section id="guide">
          <SectionHeader eyebrow="Ownership" title="Ownership guide" />
          <GuideSection ai={ai} sources={sources} />
        </section>

        <section id="sources">
          <SectionHeader
            eyebrow="Transparency"
            title="Sources & freshness"
            action={ai && enabled && !needsBuild ? <BuildProgress slug={slug} year={year} auto={false} status="ready" refresh /> : undefined}
          />
          <SourcesSection m={m} sources={sources} />
        </section>
      </div>
    </div>
  );
}
