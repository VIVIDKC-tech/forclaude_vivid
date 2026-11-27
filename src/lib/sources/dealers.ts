import "server-only";
import { cached, fetchText } from "../http";
import type { CategoryId } from "../categories";
import { haversineKm } from "./geo";

/**
 * Real, mapped businesses from OpenStreetMap (via the Overpass API).
 * MOTLY never invents sellers: if OSM has nothing nearby, the UI says so.
 */
export type Seller = {
  id: string;
  name: string;
  kind: "brand_dealer" | "dealer" | "used_dealer" | "broker" | "marina";
  lat: number;
  lon: number;
  distanceKm: number;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  openingHours: string | null;
  brands: string[];
  osmUrl: string;
};

const ENDPOINTS = (process.env.OVERPASS_URLS || "https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function selectors(category: CategoryId): string[] {
  switch (category) {
    case "cars":
    case "electric":
      return ['nwr["shop"="car"]'];
    case "motorcycles":
      return ['nwr["shop"="motorcycle"]'];
    case "trucks":
      return ['nwr["shop"="truck"]', 'nwr["shop"="car"]["brand"]'];
    case "jets":
      return ['nwr["shop"="aircraft"]', 'nwr["office"="aircraft_broker"]', 'nwr["craft"="aircraft"]'];
    case "yachts":
      return ['nwr["shop"="boat"]', 'nwr["office"="yacht_broker"]', 'nwr["craft"="boatbuilder"]'];
  }
}

type OsmEl = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

async function overpass(query: string): Promise<OsmEl[]> {
  let lastErr: unknown;
  for (const ep of ENDPOINTS) {
    try {
      const text = await fetchText(ep, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeoutMs: 25000,
      });
      return (JSON.parse(text) as { elements?: OsmEl[] }).elements ?? [];
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error("Overpass unavailable");
}

export async function findSellers(opts: {
  category: CategoryId;
  brand: string;
  lat: number;
  lon: number;
  radiusKm: number;
}): Promise<Seller[] | null> {
  const r = Math.min(Math.max(opts.radiusKm, 1), 150) * 1000;
  const lat = Number(opts.lat.toFixed(3));
  const lon = Number(opts.lon.toFixed(3));
  const q = `[out:json][timeout:25];(${selectors(opts.category)
    .map((s) => `${s}(around:${r},${lat},${lon});`)
    .join("")});out center tags 250;`;
  const els = await cached(`osm:sellers:${opts.category}:${lat}:${lon}:${r}`, 3 * 86400, () => overpass(q), 120);
  if (!els) return null;

  const brandLc = opts.brand.toLowerCase();
  const seen = new Set<string>();
  const out: Seller[] = [];
  for (const el of els) {
    const t = el.tags ?? {};
    const plat = el.lat ?? el.center?.lat;
    const plon = el.lon ?? el.center?.lon;
    if (plat === undefined || plon === undefined) continue;
    const name = t.name || t.brand || t.operator;
    if (!name) continue;
    const key = `${name.toLowerCase()}:${plat.toFixed(3)}:${plon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const brands = (t.brand || "")
      .split(/;|,/)
      .map((b) => b.trim())
      .filter(Boolean);
    const brandHit = brands.some((b) => b.toLowerCase().includes(brandLc)) || name.toLowerCase().includes(brandLc);
    let kind: Seller["kind"] = "dealer";
    if (t.office === "aircraft_broker" || t.office === "yacht_broker") kind = "broker";
    else if (brandHit) kind = "brand_dealer";
    else if (t.second_hand === "only") kind = "used_dealer";
    const addr = [
      [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "),
      [t["addr:postcode"], t["addr:city"]].filter(Boolean).join(" "),
      t["addr:country"],
    ]
      .filter(Boolean)
      .join(", ");
    out.push({
      id: `${el.type}/${el.id}`,
      name,
      kind,
      lat: plat,
      lon: plon,
      distanceKm: Math.round(haversineKm({ lat: opts.lat, lon: opts.lon }, { lat: plat, lon: plon }) * 10) / 10,
      address: addr || null,
      phone: t.phone || t["contact:phone"] || null,
      email: t.email || t["contact:email"] || null,
      website: t.website || t["contact:website"] || t.url || null,
      openingHours: t.opening_hours || null,
      brands,
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  return out.sort((a, b) => (a.kind === "brand_dealer" ? 0 : 1) - (b.kind === "brand_dealer" ? 0 : 1) || a.distanceKm - b.distanceKm);
}
