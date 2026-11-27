import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hit } from "@/lib/auth/rate-limit";
import { aiEnabled } from "@/lib/ai/client";
import { compareMachines } from "@/lib/ai/compare";
import { cacheGet, cacheSet } from "@/lib/http";
import { getMachinesBySlugs } from "@/lib/machines";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: "MOTLY AI is not configured on this server." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { slugs?: string[] };
  const slugs = Array.from(new Set((body.slugs ?? []).filter((s) => typeof s === "string" && /^[a-z0-9-]{1,80}$/.test(s)))).slice(0, 4);
  if (slugs.length < 2) return NextResponse.json({ error: "Add at least two machines." }, { status: 400 });

  const map = await getMachinesBySlugs(slugs);
  const machines = slugs.map((s) => map.get(s)).filter((m) => !!m);
  if (machines.length < 2) return NextResponse.json({ error: "Some machines could not be found." }, { status: 404 });
  if (machines.some((m) => !m.ai)) return NextResponse.json({ error: "Open each machine's profile first so MOTLY AI can research it." }, { status: 409 });

  const key = `compare:${machines.map((m) => `${m.identity.slug}:${m.aiUpdatedAt}`).sort().join("|")}`;
  const cached = await cacheGet(key);
  if (cached) return NextResponse.json(cached);
  if (!(await hit(`ai-compare:${user.id}`, 30, 3600))) return NextResponse.json({ error: "Hourly comparison limit reached." }, { status: 429 });
  try {
    const verdict = await compareMachines(machines);
    await cacheSet(key, verdict, 14 * 86400);
    return NextResponse.json(verdict);
  } catch (e) {
    console.error("[motly] compare failed:", (e as Error).message);
    return NextResponse.json({ error: "MOTLY AI couldn't complete this comparison. Please retry." }, { status: 502 });
  }
}
