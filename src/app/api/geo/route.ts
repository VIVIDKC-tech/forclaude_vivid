import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hit } from "@/lib/auth/rate-limit";
import { geocodePlace, geocodePostal, reverseGeocode } from "@/lib/sources/geo";

/** Location lookup: ?postal=…&country=GB | ?q=Munich | ?lat=…&lon=… */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hit(`geo:${user.id}`, 60, 3600))) return NextResponse.json({ error: "Too many lookups. Try again shortly." }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  try {
    if (sp.get("postal")) {
      const country = (sp.get("country") || "US").slice(0, 2);
      const p = await geocodePostal(sp.get("postal")!.slice(0, 16), country);
      return NextResponse.json({ results: p ? [p] : [] });
    }
    if (sp.get("q")) return NextResponse.json({ results: await geocodePlace(sp.get("q")!.slice(0, 120)) });
    const lat = Number(sp.get("lat"));
    const lon = Number(sp.get("lon"));
    if (Number.isFinite(lat) && Number.isFinite(lon)) return NextResponse.json({ results: [await reverseGeocode(lat, lon)] });
  } catch {
    return NextResponse.json({ error: "Location service unavailable. Try again shortly." }, { status: 502 });
  }
  return NextResponse.json({ error: "Provide a postal code, a place, or coordinates." }, { status: 400 });
}
