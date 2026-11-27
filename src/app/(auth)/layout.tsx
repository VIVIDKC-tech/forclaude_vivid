import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Link href="/" className="flex items-center gap-2.5" aria-label="MOTLY">
          <LogoMark size={30} />
          <Wordmark className="text-[15px]" />
        </Link>
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</main>
        <p className="text-center text-[12px] text-muted">
          MOTLY shows sources and dates for every fact. AI ratings are MOTLY assessments, not manufacturer ratings.
        </p>
      </div>
      <aside className="relative hidden overflow-hidden bg-[#0b0b0c] text-[#f3eadb] lg:block">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "28px 28px" }} />
        <div className="relative flex h-full flex-col justify-end p-14">
          <div className="mb-8 h-px w-24 bg-[#b08a4a]" />
          <p className="max-w-md text-[34px] font-medium leading-[1.15] tracking-tight">
            Every machine.
            <br />
            <span className="text-white/55">Understood.</span>
          </p>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/60">
            Cars, electric cars, motorcycles, trucks, private jets and yachts — specifications, production countries, prices and where to buy, verified against
            sources and rated by MOTLY AI.
          </p>
          <div className="mt-12 flex gap-8 text-[12px] uppercase tracking-[0.22em] text-white/40">
            <span>Sourced</span>
            <span>Dated</span>
            <span className="text-[#d2ae6c]">AI-rated</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
