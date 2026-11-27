import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CATALOG } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/categories";
import { categoryCovers } from "@/lib/covers";
import { CategoryIcon, MachinePhoto } from "@/components/ui";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const covers = await categoryCovers();
  return (
    <div className="container-x py-10">
      <p className="eyebrow">Browse</p>
      <h1 className="mt-2 text-[32px] font-semibold tracking-tight">Categories</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const n = CATALOG.filter((x) => x.category === c.id).length;
          const brands = new Set(CATALOG.filter((x) => x.category === c.id).map((x) => x.brand)).size;
          return (
            <Link key={c.id} href={`/categories/${c.id}`} className="group card overflow-hidden transition-colors hover:border-gold">
              <MachinePhoto src={covers[c.id]?.url} alt={c.label} category={c.id} className="aspect-[16/9] w-full transition-transform duration-700 group-hover:scale-[1.03]" />
              <div className="flex items-start justify-between gap-3 p-5">
                <div>
                  <p className="flex items-center gap-2 text-[17px] font-medium">
                    <CategoryIcon id={c.id} size={18} className="text-gold" /> {c.label}
                  </p>
                  <p className="mt-1 text-[14px] text-muted">{c.tagline}</p>
                  <p className="mt-3 text-[12px] text-muted">
                    {n} curated models · {brands} manufacturers · search for any other
                  </p>
                </div>
                <ArrowUpRight size={18} className="mt-1 text-muted group-hover:text-gold" />
              </div>
            </Link>
          );
        })}
      </div>
      <p className="mt-6 text-[12px] text-muted">Cover photos: Wikimedia Commons.</p>
    </div>
  );
}
