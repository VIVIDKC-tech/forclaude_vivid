import { Heart } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { cardsFor } from "@/lib/cards";
import { collections, favoriteSlugs } from "@/lib/user-data";
import { CollectionHeader, NewCollection } from "@/components/CollectionControls";
import { Empty, MachineCard, SectionHeader } from "@/components/ui";

export const metadata = { title: "Favorites" };

export default async function FavoritesPage() {
  const user = await requireUser("/favorites");
  const [favs, cols] = await Promise.all([favoriteSlugs(user.id), collections(user.id)]);
  const all = Array.from(new Set([...favs, ...cols.flatMap((c) => c.slugs)]));
  const cards = await cardsFor(all);
  const byslug = new Map(cards.map((c) => [c.slug, c]));

  return (
    <div className="container-x py-10">
      <h1 className="text-[32px] font-semibold tracking-tight">Favorites</h1>
      <p className="mt-1 text-muted">Saved machines and your collections.</p>

      <section className="mt-10">
        <SectionHeader eyebrow={`${favs.length} saved`} title="Saved machines" />
        {favs.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {favs.map((s) => byslug.get(s)).filter((c) => !!c).map((c) => (
              <MachineCard key={c.slug} {...c} />
            ))}
          </div>
        ) : (
          <Empty title="No saved machines yet" icon={<Heart size={18} />}>
            Tap <span className="font-medium text-ink">Save</span> on any machine profile to keep it here.
          </Empty>
        )}
      </section>

      <section className="mt-16">
        <SectionHeader eyebrow={`${cols.length} collections`} title="Collections" action={<div className="hidden sm:block"><NewCollection /></div>} />
        <div className="mb-6 sm:hidden">
          <NewCollection />
        </div>
        {cols.length ? (
          <div className="space-y-10">
            {cols.map((c) => (
              <div key={c.id} className="rounded-2xl border border-line p-5">
                <CollectionHeader id={c.id} name={c.name} count={c.slugs.length} />
                {c.slugs.length ? (
                  <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-5">
                    {c.slugs.map((s) => byslug.get(s)).filter((x) => !!x).map((x) => (
                      <MachineCard key={x.slug} {...x} />
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[14px] text-muted">Empty — use “Collect” on a machine profile to add to it.</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty title="No collections yet">Group machines into collections like “Dream garage”, “Fleet shortlist” or “Charter options”.</Empty>
        )}
      </section>
    </div>
  );
}
