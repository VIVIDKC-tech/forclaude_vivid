import Link from "next/link";
import { notFound } from "next/navigation";
import { brandSlug, CATALOG } from "@/lib/catalog";
import { CATEGORY_MAP, isCategoryId } from "@/lib/categories";
import { cardsFor } from "@/lib/cards";
import { categoryCovers } from "@/lib/covers";
import { MachineCard, MachinePhoto, SectionHeader } from "@/components/ui";
import { CategoryGlyph } from "@/components/CategoryGlyph";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return { title: isCategoryId(category) ? CATEGORY_MAP[category].label : "Category" };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!isCategoryId(category)) notFound();
  const c = CATEGORY_MAP[category];
  const list = CATALOG.filter((x) => x.category === category);
  const [cards, covers] = await Promise.all([cardsFor(list.map((x) => x.slug)), categoryCovers()]);
  const brands = Array.from(new Set(list.map((x) => x.brand))).sort();
  const cover = covers[category];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <MachinePhoto src={cover?.url} alt={c.label} category={category} eager tone="dark" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/10" />
        <div className="container-x relative py-20 text-[#f3eadb] sm:py-28">
          <div className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 lg:block">
            <CategoryGlyph id={category} size={64} loop badge className="!text-[#d2ae6c]" />
            <span className="intro-line mx-auto mt-6 block h-px w-40 bg-gradient-to-r from-transparent via-[#d2ae6c] to-transparent" />
          </div>
          <span className="intro-line mb-4 block h-[2px] w-10 bg-[#d2ae6c]" />
          <h1 className="text-[38px] font-semibold tracking-tight sm:text-[52px]">{c.label}</h1>
          <p className="mt-2 max-w-lg text-white/75">{c.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {c.examples.map((e) => (
              <Link key={e} href={`/explore?q=${encodeURIComponent(e)}&cat=${category}`} className="rounded-full border border-white/30 px-3 py-1 text-[12px] text-white/85 hover:border-[#d2ae6c]">
                {e}
              </Link>
            ))}
          </div>
          {cover && (
            <a href={cover.sourceUrl} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-4 text-[10px] text-white/50 hover:text-white">
              Photo: {cover.credit}
            </a>
          )}
        </div>
      </section>

      <div className="container-x py-12">
        <SectionHeader eyebrow={`${list.length} curated models`} title={`Popular ${c.label.toLowerCase()}`} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((m) => (
            <MachineCard key={m.slug} {...m} sub={list.find((x) => x.slug === m.slug)?.brand} />
          ))}
        </div>

        <section className="mt-16">
          <SectionHeader eyebrow="Manufacturers" title="Brands in this category" />
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <Link key={b} href={`/brand/${brandSlug(b)}`} className="chip hover:border-gold hover:text-ink">
                {b}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-2xl border border-line bg-surface p-6">
          <p className="eyebrow">What MOTLY covers for {c.label.toLowerCase()}</p>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{c.specs.map((s) => s.label).join(" · ")}</p>
        </section>
      </div>
    </div>
  );
}
