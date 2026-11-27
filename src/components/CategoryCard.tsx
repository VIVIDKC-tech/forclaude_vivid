import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/lib/categories";
import { CategoryGlyph } from "./CategoryGlyph";
import { MachinePhoto } from "./MachinePhoto";

/**
 * Photo card for a category: gold light sweep, lift, slow photo zoom and the
 * category's own animated emblem on hover (or once in view on touch screens).
 */
export function CategoryCard({
  category: c,
  image,
  eager = false,
  meta,
  className = "",
  style,
}: {
  category: Category;
  image: string | null | undefined;
  eager?: boolean;
  meta?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Link
      href={`/categories/${c.id}`}
      data-autoplay
      className={`group sweep lift relative block overflow-hidden rounded-3xl border border-line bg-[#0b0b0c] ${className}`}
      style={style}
    >
      <MachinePhoto
        src={image}
        alt={c.label}
        category={c.id}
        tone="dark"
        eager={eager}
        className="aspect-[16/11] w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.06]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 z-[3] flex items-end justify-between gap-4 p-5 text-[#f3eadb]">
        <div className="flex min-w-0 items-center gap-3.5">
          <CategoryGlyph id={c.id} size={20} badge />
          <div className="min-w-0">
            <span className="mb-1.5 block h-[2px] w-6 bg-[#d2ae6c] transition-all duration-500 group-hover:w-14" />
            <p className="text-[19px] font-medium leading-tight">{c.label}</p>
            <p className="mt-0.5 truncate text-[13px] text-[#f3eadb]/70">{meta ?? c.tagline}</p>
          </div>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#f3eadb]/30 transition-all duration-300 group-hover:rotate-45 group-hover:border-[#d2ae6c] group-hover:bg-[#d2ae6c] group-hover:text-[#0b0b0c]">
          <ArrowUpRight size={16} />
        </span>
      </div>
    </Link>
  );
}
