import Link from "next/link";
import { cookies } from "next/headers";
import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { CURRENCIES } from "@/lib/sources/fx";
import { unreadCount } from "@/lib/user-data";
import { initials } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { BottomNav, TopNavLinks } from "@/components/Nav";
import { CurrencySelect, ThemeToggle } from "@/components/Preferences";
import { HeaderSearch } from "@/components/SearchBar";
import { AutoPlay } from "@/components/AutoPlay";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const jar = await cookies();
  const compareCount = (jar.get("motly_compare")?.value ?? "").split(",").filter(Boolean).length;
  const theme = (jar.get("motly_theme")?.value as "light" | "dark" | "system" | undefined) ?? user.theme ?? "system";
  const currency = jar.get("motly_currency")?.value ?? user.currency;
  const unread = await unreadCount(user.id);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="container-x flex h-[64px] items-center gap-4">
          <Logo />
          <div className="ml-4 flex-1">
            <TopNavLinks compareCount={compareCount} />
          </div>
          <HeaderSearch />
          <div className="hidden sm:block">
            <CurrencySelect value={currency} codes={CURRENCIES} compact />
          </div>
          <ThemeToggle initial={theme} compact />
          <Link href="/profile#notifications" className="relative grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}>
            <Bell size={18} strokeWidth={1.7} />
            {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold" />}
          </Link>
          <Link
            href="/profile"
            className="hidden h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface text-[12px] font-semibold lg:grid"
            aria-label="Profile"
          >
            {user.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              initials(user.name, user.email)
            )}
          </Link>
        </div>
      </header>
      <main className="flex-1 pb-24 lg:pb-0">{children}</main>
      <footer className="hidden border-t border-line py-10 lg:block">
        <div className="container-x flex items-start justify-between gap-10 text-[13px] text-muted">
          <div className="max-w-md space-y-2">
            <Logo />
            <p>
              Facts on MOTLY come from manufacturers, regulators (EPA, NHTSA), Wikipedia/Wikidata, OpenStreetMap and pages retrieved by MOTLY AI — each shown with
              its source and date. MOTLY AI ratings are independent assessments, not manufacturer ratings.
            </p>
          </div>
          <p className="text-right">
            Exchange rates: European Central Bank.
            <br />
            Maps © OpenStreetMap contributors.
            <br />© {new Date().getFullYear()} MOTLY
          </p>
        </div>
      </footer>
      <BottomNav compareCount={compareCount} />
      <AutoPlay />
    </div>
  );
}
