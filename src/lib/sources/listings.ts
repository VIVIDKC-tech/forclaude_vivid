import "server-only";
import { cached, fetchJson } from "../http";

/**
 * Live vehicle listings (price, mileage, photos, dealer) from MarketCheck.
 * Optional: only active when MARKETCHECK_API_KEY is set. Covers US/Canada cars.
 */
export type Listing = {
  id: string;
  title: string;
  price: number | null;
  currency: string;
  miles: number | null;
  condition: "new" | "used" | "certified" | "unknown";
  url: string;
  photo: string | null;
  distanceMi: number | null;
  seller: {
    name: string;
    city: string | null;
    state: string | null;
    phone: string | null;
    website: string | null;
    lat: number | null;
    lon: number | null;
  };
  source: "MarketCheck";
};

export function listingsEnabled() {
  return !!process.env.MARKETCHECK_API_KEY;
}

type McListing = {
  id: string;
  heading?: string;
  price?: number;
  miles?: number;
  vdp_url?: string;
  dist?: number;
  inventory_type?: string;
  is_certified?: number | boolean;
  media?: { photo_links?: string[] };
  build?: { year?: number; make?: string; model?: string; trim?: string };
  dealer?: {
    name?: string;
    city?: string;
    state?: string;
    phone?: string;
    website?: string;
    latitude?: string | number;
    longitude?: string | number;
  };
};

export async function searchListings(opts: {
  make: string;
  model: string;
  year: number | null;
  lat: number;
  lon: number;
  radiusMi: number;
  countryCode: string | null;
}): Promise<Listing[] | null> {
  const key = process.env.MARKETCHECK_API_KEY;
  if (!key) return null;
  if (opts.countryCode && !["us", "ca"].includes(opts.countryCode)) return [];
  const params = new URLSearchParams({
    api_key: key,
    make: opts.make.toLowerCase(),
    model: opts.model.toLowerCase(),
    latitude: opts.lat.toFixed(4),
    longitude: opts.lon.toFixed(4),
    radius: String(Math.min(Math.round(opts.radiusMi), 500)),
    rows: "24",
    sort_by: "dist",
    sort_order: "asc",
  });
  if (opts.year) params.set("year", String(opts.year));
  const cacheKey = `mc:${opts.make}:${opts.model}:${opts.year}:${opts.lat.toFixed(2)}:${opts.lon.toFixed(2)}:${opts.radiusMi}`.toLowerCase();
  const data = await cached(cacheKey, 6 * 3600, () =>
    fetchJson<{ listings?: McListing[] }>(`https://mc-api.marketcheck.com/v2/search/car/active?${params}`, { timeoutMs: 12000 }),
  );
  if (!data) return null;
  return (data.listings ?? []).map((l) => {
    const d = l.dealer ?? {};
    const inv = (l.inventory_type ?? "").toLowerCase();
    return {
      id: l.id,
      title: l.heading || [l.build?.year, l.build?.make, l.build?.model, l.build?.trim].filter(Boolean).join(" "),
      price: typeof l.price === "number" && l.price > 0 ? l.price : null,
      currency: opts.countryCode === "ca" ? "CAD" : "USD",
      miles: typeof l.miles === "number" ? l.miles : null,
      condition: l.is_certified ? "certified" : inv === "new" ? "new" : inv === "used" ? "used" : "unknown",
      url: l.vdp_url ?? "",
      photo: l.media?.photo_links?.[0] ?? null,
      distanceMi: typeof l.dist === "number" ? l.dist : null,
      seller: {
        name: d.name ?? "Dealer",
        city: d.city ?? null,
        state: d.state ?? null,
        phone: d.phone ?? null,
        website: d.website ? (d.website.startsWith("http") ? d.website : `https://${d.website}`) : null,
        lat: d.latitude !== undefined ? Number(d.latitude) : null,
        lon: d.longitude !== undefined ? Number(d.longitude) : null,
      },
      source: "MarketCheck" as const,
    };
  });
}
