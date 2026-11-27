import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hit } from "@/lib/auth/rate-limit";
import { aiEnabled, AiRefusalError } from "@/lib/ai/client";
import { researchMachine } from "@/lib/ai/research";
import { aiIsStale, claimAiBuild, ensureBase, getMachine, markAi, parseYear, saveAi } from "@/lib/machines";

export const maxDuration = 300;

/**
 * Builds a machine's MOTLY AI profile and streams progress as NDJSON:
 * {"step":"…","message":"…"} lines, ending with {"step":"done"} or {"step":"error"}.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { slug } = await params;
  const year = parseYear(req.nextUrl.searchParams.get("year"));
  const force = req.nextUrl.searchParams.get("refresh") === "1";
  const machine = await getMachine(slug, year);
  if (!machine) return NextResponse.json({ error: "Unknown machine" }, { status: 404 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (step: string, message = "") => {
        try {
          controller.enqueue(enc.encode(JSON.stringify({ step, message }) + "\n"));
        } catch {
          /* client went away; keep building so the result is saved */
        }
      };
      try {
        if (!aiEnabled()) {
          send("unavailable", "MOTLY AI is not configured on this server.");
          return;
        }
        if (machine.ai && !aiIsStale(machine) && !force) {
          send("done", "Profile is up to date.");
          return;
        }
        if (!(await hit(`ai-build:${user.id}`, 20, 3600))) {
          send("error", "You've reached the hourly limit for new AI profiles. Try again later.");
          return;
        }
        if (!(await claimAiBuild(machine.id))) {
          send("pending", "Another MOTLY session is already researching this machine…");
          return;
        }
        send("official", "Reading official and reference sources…");
        const withBase = await ensureBase(machine);
        try {
          const ai = await researchMachine(withBase.identity, withBase.base, (step, message) => send(step, message));
          await saveAi(machine.id, ai);
          send("done", "Profile ready.");
        } catch (e) {
          const msg =
            e instanceof AiRefusalError ? e.message : "MOTLY AI couldn't finish this profile. Official data is still shown; you can retry.";
          console.error("[motly] AI build failed:", (e as Error).message);
          await markAi(machine.id, "error", msg);
          send("error", msg);
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
