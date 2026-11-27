import Link from "next/link";
import { cookies } from "next/headers";
import { Bell, Clock, LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { BRANDS } from "@/lib/catalog";
import { cardsFor } from "@/lib/cards";
import { money, shortDate, timeAgo, initials } from "@/lib/format";
import { CURRENCIES } from "@/lib/sources/fx";
import { alerts, favoriteSlugs, notifications, recentlyViewed, searchHistory } from "@/lib/user-data";
import { CurrencySelect, ThemeToggle } from "@/components/Preferences";
import { ClearHistory, DeleteAccount, DeleteAlert, HistoryRow, MarkRead, NewModelAlert, PasswordForm, ProfileForm } from "@/components/ProfileForms";
import { MachineCard, SectionHeader } from "@/components/ui";
import { signOutEverywhereAction } from "../actions";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const jar = await cookies();
  const theme = (jar.get("motly_theme")?.value as "light" | "dark" | "system" | undefined) ?? user.theme;
  const currency = jar.get("motly_currency")?.value ?? user.currency;
  const [history, viewed, myAlerts, notes, favs] = await Promise.all([
    searchHistory(user.id, 30),
    recentlyViewed(user.id, 8),
    alerts(user.id),
    notifications(user.id, 20),
    favoriteSlugs(user.id),
  ]);
  const [viewedCards, alertCards] = await Promise.all([
    cardsFor(viewed),
    cardsFor(myAlerts.filter((a) => a.slug).map((a) => a.slug!), { images: false }),
  ]);
  const nameOf = (slug: string) => alertCards.find((c) => c.slug === slug)?.name ?? slug;

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center gap-5">
        <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-full border border-line bg-surface text-[18px] font-semibold">
          {user.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatar_url} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            initials(user.name, user.email)
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-[28px] font-semibold tracking-tight">{user.name || "Your profile"}</h1>
          <p className="text-[14px] text-muted">
            {user.email} · member since {shortDate(user.created_at)} · {favs.length} saved
          </p>
        </div>
        <form action="/api/auth/logout" method="post">
          <button className="btn-ghost btn-sm">
            <LogOut size={15} /> Sign out
          </button>
        </form>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-14">
          <section id="notifications">
            <SectionHeader eyebrow="Inbox" title="Notifications" action={notes.some((n) => !n.read_at) ? <MarkRead /> : undefined} />
            {notes.length ? (
              <ul className="divide-y divide-line rounded-2xl border border-line">
                {notes.map((n) => (
                  <li key={n.id} className="flex gap-3 px-5 py-4">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-line-strong" : "bg-gold"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium">{n.title}</p>
                      <p className="mt-0.5 text-[13px] text-muted">{n.body}</p>
                      <p className="mt-1 text-[12px] text-muted">
                        {timeAgo(n.created_at)}
                        {n.link && (
                          <>
                            {" · "}
                            <a href={n.link} className="text-ink underline-offset-4 hover:underline" {...(n.link.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                              Open
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong p-6 text-[14px] text-muted">
                <Bell size={16} className="mb-2 text-gold" />
                Price drops and new-model news from your alerts will appear here.
              </p>
            )}
          </section>

          <section id="alerts">
            <SectionHeader eyebrow="Daily checks" title="Price & new-model alerts" />
            <ul className="divide-y divide-line rounded-2xl border border-line">
              {myAlerts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3.5 text-[14px]">
                  <div className="min-w-0 flex-1">
                    {a.type === "price" ? (
                      <>
                        <Link href={`/m/${a.slug}`} className="font-medium hover:underline">
                          {nameOf(a.slug!)}
                        </Link>
                        <span className="text-muted"> · price at or below {money(a.target_price ?? 0, a.currency ?? "USD")}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{a.brand}</span>
                        <span className="text-muted"> · new models & launches</span>
                      </>
                    )}
                    <p className="text-[12px] text-muted">{a.last_checked_at ? `Last checked ${timeAgo(a.last_checked_at)}` : "Waiting for first check"}</p>
                  </div>
                  <DeleteAlert id={a.id} />
                </li>
              ))}
              {!myAlerts.length && <li className="px-5 py-4 text-[14px] text-muted">No alerts yet. Set a price alert from any machine profile.</li>}
            </ul>
            <div className="mt-4">
              <NewModelAlert brands={BRANDS} />
            </div>
          </section>

          <section id="history">
            <SectionHeader eyebrow="Your searches" title="Search history" action={history.length ? <ClearHistory /> : undefined} />
            {history.length ? (
              <ul className="divide-y divide-line rounded-2xl border border-line">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 px-5 py-2.5">
                    <Clock size={14} className="shrink-0 text-muted" />
                    <Link href={`/explore?q=${encodeURIComponent(h.query)}`} className="min-w-0 flex-1 truncate text-[14px] hover:underline">
                      {h.query}
                    </Link>
                    <span className="hidden text-[12px] text-muted sm:inline">{timeAgo(h.created_at)}</span>
                    <HistoryRow id={h.id} query={h.query} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-muted">Your searches will appear here. Only you can see them.</p>
            )}
          </section>

          {viewedCards.length > 0 && (
            <section>
              <SectionHeader eyebrow="History" title="Recently viewed" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {viewedCards.map((c) => (
                  <MachineCard key={c.slug} {...c} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-10">
          <section className="card p-6">
            <p className="font-medium">Preferences</p>
            <div className="mt-5 space-y-5">
              <div>
                <p className="label">Currency</p>
                <CurrencySelect value={currency} codes={CURRENCIES} />
              </div>
              <div>
                <p className="label">Appearance</p>
                <ThemeToggle initial={theme} />
              </div>
            </div>
          </section>
          <section className="card p-6">
            <p className="mb-5 font-medium">Account</p>
            <ProfileForm name={user.name} homeLocation={user.home_location} />
          </section>
          <section className="card p-6">
            <p className="mb-1 font-medium">Security</p>
            <p className="mb-5 text-[13px] text-muted">
              {user.google_linked ? "Google sign-in is linked. " : ""}
              {user.has_password ? "Password sign-in is enabled." : "No password set — you sign in with Google."}
            </p>
            <PasswordForm hasPassword={!!user.has_password} />
            <form action={signOutEverywhereAction} className="mt-6 border-t border-line pt-5">
              <button className="btn-ghost btn-sm">Sign out of all devices</button>
            </form>
          </section>
          <section className="card p-6">
            <p className="mb-3 font-medium">Danger zone</p>
            <DeleteAccount email={user.email} />
          </section>
        </aside>
      </div>
    </div>
  );
}
