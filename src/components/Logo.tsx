import Link from "next/link";

/** MOTLY mark: a continuous "M" stroke — two peaks, like a horizon of machines — with a gold base line. */
export function LogoMark({ size = 28, className = "", animated = false }: { size?: number; className?: string; animated?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`${animated ? "intro-mark" : ""} ${className}`}
    >
      <rect x="0.5" y="0.5" width="39" height="39" rx="11" className="fill-ink" />
      <path
        d="M9 27.5V13.2c0-.9 1.1-1.3 1.7-.6l7.6 8.9c.9 1.1 2.5 1.1 3.4 0l7.6-8.9c.6-.7 1.7-.3 1.7.6v14.3"
        stroke="var(--bg)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13 31.5h14" stroke="var(--gold)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`sheen font-semibold tracking-[0.32em] ${className}`}>MOTLY</span>;
}

export function Logo({ href = "/home", size = 28 }: { href?: string; size?: number }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="MOTLY home">
      <LogoMark size={size} />
      <Wordmark className="text-[15px]" />
    </Link>
  );
}
