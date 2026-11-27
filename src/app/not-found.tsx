import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <LogoMark size={44} className="mx-auto" />
        <h1 className="mt-6 text-[28px] font-semibold tracking-tight">Not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">We couldn&apos;t find that page or machine. Try searching for it instead.</p>
        <div className="mt-8 flex justify-center gap-2">
          <Link href="/explore" className="btn-primary">Search MOTLY</Link>
          <Link href="/" className="btn-ghost">Home</Link>
        </div>
      </div>
    </div>
  );
}
