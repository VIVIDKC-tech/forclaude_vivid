import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { suggest } from "@/lib/search";

export async function GET(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 120);
  return NextResponse.json({ items: suggest(q, 8) }, { headers: { "Cache-Control": "private, max-age=60" } });
}
