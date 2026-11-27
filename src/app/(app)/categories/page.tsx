import { CATALOG } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/categories";
import { categoryCovers } from "@/lib/covers";
import { CategoryCard } from "@/components/CategoryCard";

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
            <CategoryCard key={c.id} category={c} image={covers[c.id]?.url} meta={`${n} curated models · ${brands} manufacturers`} />
          );
        })}
      </div>
      <p className="mt-6 text-[12px] text-muted">Cover photos: Wikimedia Commons. Search covers any model, not only the curated ones.</p>
    </div>
  );
}
