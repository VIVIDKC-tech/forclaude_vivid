import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hit } from "@/lib/auth/rate-limit";
import { getMachine, parseYear } from "@/lib/machines";
import { findSellers } from "@/lib/sources/dealers";
import { listingsEnabled, searchListings } from "@/lib/sources/listings";
import { marketplaceSearchUrl, marketplacesFor } from "@/lib/sources/marketplaces";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hit(`sellers:${user.id}`, 60, 3600))) return NextResponse.json({ error: "Too many searches. Try again shortly." }, { status: 429 });

  const { slug } = await params;
  const sp = req.nextUrl.searchParams;
  const m = await getMachine(slug, parseYear(sp.get("year")));
  if (!m) return NextResponse.json({ error: "Unknown machine" }, { status: 404 });

  const lat = Number(sp.get("lat"));
  const lon = Number(sp.get("lon"));
  const radiusKm = Math.min(Math.max(Number(sp.get("radius")) || 50, 5), 150);
  const cc = (sp.get("cc") || "").toLowerCase().slice(0, 2) || null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "A valid location is required." }, { status: 400 });
  }

  const id = m.identity;
  const [sellers, listings] = await Promise.all([
    findSellers({ category: id.category, brand: id.brand, lat, lon, radiusKm }).catch(() => null),
    ["cars", "electric", "trucks"].includes(id.category) && listingsEnabled()
      ? searchListings({ make: id.brand, model: id.model, year: id.year, lat, lon, radiusMi: radiusKm / 1.609, countryCode: cc }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const name = m.ai?.canonicalName ?? id.name;
  return NextResponse.json({
    sellers,
    sellersError: sellers === null ? "OpenStreetMap's dealer search is temporarily unavailable. Marketplaces below still work." : null,
    listings,
    listingsEnabled: listingsEnabled() && ["cars", "electric", "trucks"].includes(id.category),
    marketplaces: marketplacesFor(id.category, cc).map((mk) => ({ ...mk, searchUrl: marketplaceSearchUrl(mk.domain, name) })),
    officialSite: m.ai?.officialSite?.url ?? null,
    retrievedAt: new Date().toISOString(),
  });
}
