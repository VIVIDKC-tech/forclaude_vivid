import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getMachine, parseYear } from "@/lib/machines";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { slug } = await params;
  const m = await getMachine(slug, parseYear(req.nextUrl.searchParams.get("year")));
  if (!m) return NextResponse.json({ error: "Unknown machine" }, { status: 404 });
  return NextResponse.json({ aiStatus: m.aiStatus, aiError: m.aiError, aiUpdatedAt: m.aiUpdatedAt });
}
