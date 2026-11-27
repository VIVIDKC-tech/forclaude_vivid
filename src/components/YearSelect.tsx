"use client";

import { useRouter } from "next/navigation";

export function YearSelect({ slug, year }: { slug: string; year: number | null }) {
  const router = useRouter();
  const max = new Date().getFullYear() + 1;
  const years = Array.from({ length: 30 }, (_, i) => max - i);
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Model year</span>
      <select
        value={year ?? ""}
        onChange={(e) => router.push(`/m/${slug}${e.target.value ? `?year=${e.target.value}` : ""}`)}
        className="h-8 cursor-pointer appearance-none rounded-full border border-line bg-transparent pl-3 pr-7 text-[13px] outline-none hover:border-line-strong focus:border-gold"
      >
        <option value="">Latest model year</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y} model year
          </option>
        ))}
      </select>
      <svg className="pointer-events-none absolute right-2.5 text-muted" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M1 3l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" />
      </svg>
    </label>
  );
}
