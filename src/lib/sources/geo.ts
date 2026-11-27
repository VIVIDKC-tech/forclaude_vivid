import "server-only";
import { cached, fetchJson } from "../http";

export type GeoPoint = {
  lat: number;
  lon: number;
  label: string;
  countryCode: string | null; // ISO-3166 alpha-2, lower case
  source: "zippopotam" | "nominatim" | "device";
};

const NOMINATIM = "https://nominatim.openstreetmap.org";
const MONTH = 30 * 86400;

type NomResult = {
  lat: string;
  lon: string;
  display_name: string;
  address?: { country_code?: string };
};

/** Postal / ZIP code lookup. Zippopotam covers ~60 countries; Nominatim is the fallback. */
export async function geocodePostal(code: string, country: string): Promise<GeoPoint | null> {
  const cc = country.toLowerCase();
  const clean = code.trim().toUpperCase();
  const zp = await cached(`geo:zip:${cc}:${clean}`, MONTH, async () => {
    try {
      const d = await fetchJson<{
        "post code": string;
        country: string;
        places: { "place name": string; latitude: string; longitude: string; state?: string }[];
      }>(`https://api.zippopotam.us/${cc}/${encodeURIComponent(clean)}`, { timeoutMs: 6000 });
      const p = d.places?.[0];
      if (!p) return null;
      return {
        lat: Number(p.latitude),
        lon: Number(p.longitude),
        label: `${d["post code"]} · ${p["place name"]}${p.state ? `, ${p.state}` : ""}, ${d.country}`,
        countryCode: cc,
        source: "zippopotam" as const,
      };
    } catch (e) {
      if ((e as { status?: number }).status === 404) return null;
      throw e;
    }
  });
  if (zp) return zp;
  const params = new URLSearchParams({ postalcode: clean, countrycodes: cc, format: "jsonv2", limit: "1", addressdetails: "1" });
  const nom = await cached(`geo:nom:postal:${cc}:${clean}`, MONTH, () =>
    fetchJson<NomResult[]>(`${NOMINATIM}/search?${params}`, { timeoutMs: 8000 }),
  );
  const r = nom?.[0];
  return r
    ? { lat: Number(r.lat), lon: Number(r.lon), label: r.display_name, countryCode: r.address?.country_code ?? cc, source: "nominatim" }
    : null;
}

/** Free-text place search (city, address, "Dubai Marina"…). */
export async function geocodePlace(query: string): Promise<GeoPoint[]> {
  const params = new URLSearchParams({ q: query.trim(), format: "jsonv2", limit: "5", addressdetails: "1" });
  const res = await cached(`geo:nom:q:${query.trim().toLowerCase()}`, MONTH, () =>
    fetchJson<NomResult[]>(`${NOMINATIM}/search?${params}`, { timeoutMs: 8000 }),
  );
  return (res ?? []).map((r) => ({
    lat: Number(r.lat),
    lon: Number(r.lon),
    label: r.display_name,
    countryCode: r.address?.country_code ?? null,
    source: "nominatim" as const,
  }));
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeoPoint> {
  const key = `geo:rev:${lat.toFixed(3)}:${lon.toFixed(3)}`;
  const r = await cached(key, MONTH, () =>
    fetchJson<NomResult>(`${NOMINATIM}/reverse?lat=${lat}&lon=${lon}&format=jsonv2&zoom=10&addressdetails=1`, { timeoutMs: 8000 }),
  );
  return {
    lat,
    lon,
    label: r?.display_name ?? `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    countryCode: r?.address?.country_code ?? null,
    source: "device",
  };
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Countries Zippopotam supports for postal codes (subset shown in the selector). */
export const POSTAL_COUNTRIES: { code: string; name: string }[] = [
  ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"], ["DE", "Germany"],
  ["FR", "France"], ["IT", "Italy"], ["ES", "Spain"], ["NL", "Netherlands"], ["BE", "Belgium"], ["CH", "Switzerland"],
  ["AT", "Austria"], ["SE", "Sweden"], ["NO", "Norway"], ["DK", "Denmark"], ["FI", "Finland"], ["PL", "Poland"],
  ["CZ", "Czechia"], ["PT", "Portugal"], ["IE", "Ireland"], ["NZ", "New Zealand"], ["JP", "Japan"], ["IN", "India"],
  ["MX", "Mexico"], ["BR", "Brazil"], ["ZA", "South Africa"], ["TR", "Türkiye"], ["MY", "Malaysia"], ["TH", "Thailand"],
  ["AE", "United Arab Emirates"], ["SG", "Singapore"], ["KR", "South Korea"], ["AR", "Argentina"],
].map(([code, name]) => ({ code, name }));
