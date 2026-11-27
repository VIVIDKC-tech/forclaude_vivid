"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, GitCompareArrows, Heart, House, LayoutGrid, UserRound } from "lucide-react";

export const NAV = [
  { href: "/home", label: "Home", icon: House },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/categories", label: "Categories", icon: LayoutGrid },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/profile", label: "Profile", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/explore") return pathname === "/explore" || pathname.startsWith("/m/") || pathname.startsWith("/brand/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNavLinks({ compareCount }: { compareCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
      {NAV.filter((n) => n.href !== "/profile").map((n) => {
        const active = isActive(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            className={`relative inline-flex items-center rounded-full px-3.5 py-2 text-[14px] transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
            aria-current={active ? "page" : undefined}
          >
            {n.label}
            {n.href === "/compare" && compareCount > 0 && (
              <span className="ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-semibold text-[#0b0b0c]">
                {compareCount}
              </span>
            )}
            {active && <span className="absolute inset-x-3.5 -bottom-[13px] h-[2px] rounded-full bg-gold" />}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ compareCount }: { compareCount: number }) {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Main"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-6">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] ${active ? "text-ink" : "text-muted"}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={21} strokeWidth={active ? 2 : 1.6} />
                {label}
                {href === "/compare" && compareCount > 0 && (
                  <span className="absolute right-[22%] top-1.5 h-2 w-2 rounded-full bg-gold" aria-label={`${compareCount} in compare`} />
                )}
                {active && <span className="absolute top-0 h-[2px] w-6 rounded-full bg-gold" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
