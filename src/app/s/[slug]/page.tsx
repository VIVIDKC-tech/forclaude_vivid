import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { CATEGORY_MAP } from "@/lib/categories";
import { ensureBase, getMachine } from "@/lib/machines";
import { LogoMark, Wordmark } from "@/components/Logo";
import { MachinePhoto, RatingRing } from "@/components/ui";

/**
 * Public share card for a machine. Shows a preview (photo, a few sourced facts,
 * MOTLY AI score) — the full profile requires signing in.
 */
type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const m = await getMachine(slug, null);
  if (!m) return null;
  return m.base ? m : ensureBase(m);
}

export async function generateMetadata({ params }: Props) {
  const m = await load((await params).slug);
  if (!m) return { title: "MOTLY" };
  const name = m.ai?.canonicalName ?? m.identity.name;
  const score = m.ai?.rating.overall;
  const description = `${name} on MOTLY — specifications, prices, production countries and where to buy, with sources.${score ? ` MOTLY AI rating: ${score}/100.` : ""}`;
  const image = m.base?.images[0]?.url;
  return {
    title: name,
    description,
    openGraph: { title: `${name} · MOTLY`, description, images: image ? [image] : undefined, type: "article" },
    twitter: { card: image ? "summary_large_image" : "summary", title: `${name} · MOTLY`, description, images: image ? [image] : undefined },
  };
}

export default async function SharePage({ params }: Props) {
  const { slug } = await params;
  const m = await load(slug);
  if (!m) notFound();
  const user = await getCurrentUser();
  const name = m.ai?.canonicalName ?? m.identity.name;
  const cat = CATEGORY_MAP[m.identity.category];
  const specs = { ...(m.base?.specs ?? {}), ...(m.ai?.specs ?? {}) };
  const keyFacts = cat.specs
    .map((s) => ({ label: s.label, f: specs[s.key] }))
    .filter((x) => x.f)
    .slice(0, 4);
  const origin = m.ai?.basics.country_of_origin ?? m.base?.facts.country_of_origin;
  const next = `/m/${slug}`;

  return (
    <div className="min-h-dvh bg-surface">
      <header className="container-x flex h-[72px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="MOTLY">
          <LogoMark size={30} />
          <Wordmark className="text-[15px]" />
        </Link>
        <Link href={user ? next : `/login?next=${encodeURIComponent(next)}`} className="btn-primary btn-sm">
          {user ? "Open full profile" : "Sign in"}
        </Link>
      </header>
      <main className="container-x pb-16 pt-6">
        <article className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-line bg-elevated shadow-soft">
          <MachinePhoto src={m.base?.images[0]?.url} alt={name} category={m.identity.category} eager className="aspect-[16/9] w-full" />
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="eyebrow">
                  {cat.singular} · {m.identity.brand}
                </p>
                <h1 className="mt-2 text-[32px] font-semibold leading-tight tracking-tight">{name}</h1>
                {origin && <p className="mt-1 text-[14px] text-muted">Country of origin: {origin.value}</p>}
              </div>
              <RatingRing score={m.ai?.rating.overall ?? null} size={88} />
            </div>
            {keyFacts.length > 0 && (
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                {keyFacts.map((k) => (
                  <div key={k.label} className="bg-elevated p-4">
                    <dt className="text-[12px] text-muted">{k.label}</dt>
                    <dd className="mt-1 text-[15px]">{k.f!.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-8 flex flex-col items-start gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[14px] text-muted">Full specifications, sourced prices, MOTLY AI verdict and where to buy near you.</p>
              <Link href={user ? next : `/signup?next=${encodeURIComponent(next)}`} className="btn-gold shrink-0">
                {user ? "View on MOTLY" : "Join MOTLY to view"} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </article>
        <p className="mx-auto mt-4 max-w-3xl text-center text-[12px] text-muted">MOTLY AI ratings are independent assessments, not manufacturer ratings.</p>
      </main>
    </div>
  );
}
