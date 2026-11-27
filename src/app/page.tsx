import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { CATEGORIES } from "@/lib/categories";
import { categoryCovers } from "@/lib/covers";
import { LogoMark, Wordmark } from "@/components/Logo";
import { CategoryCard } from "@/components/CategoryCard";
import { AutoPlay } from "@/components/AutoPlay";

export default async function Welcome() {
  const [user, covers] = await Promise.all([getCurrentUser(), categoryCovers()]);

  return (
    <div className="min-h-dvh">
      {/* Animated introduction — plays once per browser session */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem('motly-intro')){document.documentElement.classList.add('no-intro')}else{sessionStorage.setItem('motly-intro','1')}}catch(e){}`,
        }}
      />
      <div className="intro-overlay fixed inset-0 z-[100] grid place-items-center bg-bg" aria-hidden="true">
        <div className="flex flex-col items-center">
          <LogoMark size={72} animated />
          <span className="intro-word mt-6 text-[22px] font-semibold tracking-[0.32em]">MOTLY</span>
          <span className="intro-line mt-4 block h-px w-28 bg-gold" />
        </div>
      </div>

      <header className="container-x flex h-[72px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="MOTLY">
          <LogoMark size={30} />
          <Wordmark className="text-[15px]" />
        </Link>
        <nav className="flex items-center gap-2">
          {user ? (
            <Link href="/home" className="btn-primary btn-sm">
              Open MOTLY <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/signup" className="btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="container-x pb-14 pt-14 sm:pt-20">
          <div className="rise max-w-3xl" style={{ animationDelay: "2.0s" }}>
            <p className="eyebrow flex items-center gap-2">
              <Sparkles size={13} className="text-gold" /> AI-powered machine discovery
            </p>
            <h1 className="mt-5 text-[42px] font-semibold leading-[1.04] tracking-[-0.03em] sm:text-[64px]">
              Every machine.
              <br />
              <span className="sheen sheen-muted">Understood.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
              Search any car, motorcycle, truck, private jet or yacht. MOTLY assembles specifications, production countries, prices and where to buy — with the
              source and date for every fact — and gives it an independent MOTLY AI rating.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={user ? "/home" : "/signup"} className="btn-primary h-12 px-7">
                {user ? "Continue to MOTLY" : "Create free account"} <ArrowRight size={16} />
              </Link>
              {!user && (
                <Link href="/login" className="btn-ghost h-12 px-7">
                  I have an account
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="container-x pb-20" aria-labelledby="cats">
          <div className="rise mb-6 flex items-end justify-between" style={{ animationDelay: "2.15s" }}>
            <h2 id="cats" className="eyebrow">
              Explore by category
            </h2>
            <span className="hidden text-[13px] text-muted sm:block">Photos: Wikimedia Commons</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((c, i) => (
              <CategoryCard
                key={c.id}
                category={c}
                image={covers[c.id]?.url}
                eager={i < 3}
                className="rise"
                style={{ animationDelay: `${2.2 + i * 0.06}s` }}
              />
            ))}
          </div>
        </section>

        <section className="border-t border-line bg-surface">
          <div className="container-x grid gap-10 py-16 sm:grid-cols-3">
            {[
              { icon: BadgeCheck, t: "Sourced, never invented", d: "Every spec and price links to its source and date. If MOTLY can't verify something, it says so." },
              { icon: Sparkles, t: "MOTLY AI rating", d: "An evidence-based score out of 100 across performance, reliability, safety, value and more." },
              { icon: MapPin, t: "Where to buy, worldwide", d: "Find mapped dealers, brokers and marketplaces near any ZIP code, postal code or city." },
            ].map(({ icon: I, t, d }) => (
              <div key={t}>
                <I size={22} strokeWidth={1.5} className="text-gold" />
                <p className="mt-4 font-medium">{t}</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <AutoPlay />
      <footer className="container-x flex flex-col items-start justify-between gap-2 py-8 text-[12px] text-muted sm:flex-row">
        <span>© {new Date().getFullYear()} MOTLY</span>
        <span>MOTLY AI ratings are independent assessments, not manufacturer ratings.</span>
      </footer>
    </div>
  );
}
