export function money(amount: number, currency: string, opts: { compact?: boolean } = {}) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount >= 1000 ? 0 : 2,
      notation: opts.compact && amount >= 1_000_000 ? "compact" : "standard",
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-US")} ${currency}`;
  }
}

export type Rates = { date: string; rates: Record<string, number> } | null;

/** Convert using USD-based ECB rates. Returns null if either currency is unknown. */
export function convert(amount: number, from: string, to: string, fx: Rates): number | null {
  if (from === to) return amount;
  if (!fx) return null;
  const f = fx.rates[from];
  const t = fx.rates[to];
  if (!f || !t) return null;
  return (amount / f) * t;
}

export function shortDate(input: string | number | null | undefined) {
  if (!input) return "";
  const d = typeof input === "number" ? new Date(input) : new Date(input);
  if (Number.isNaN(d.getTime())) return String(input);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function monthYear(input: string | null | undefined) {
  if (!input) return "";
  if (/^\d{4}$/.test(input)) return input;
  const d = new Date(input.length === 7 ? `${input}-01` : input);
  if (Number.isNaN(d.getTime())) return input;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short" });
}

export function timeAgo(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d ago`;
  return shortDate(ms);
}

export function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A price is treated as outdated if older than ~2 years. */
export function isOutdated(asOf: string | null | undefined) {
  if (!asOf) return false;
  const y = Number(asOf.slice(0, 4));
  return Number.isFinite(y) && new Date().getFullYear() - y >= 2;
}

export function initials(name: string, email: string) {
  const src = name.trim() || email;
  const parts = src.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "M";
}
