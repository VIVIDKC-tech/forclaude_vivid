import { NextResponse, type NextRequest } from "next/server";
import { all, now, run } from "@/lib/db";
import { aiEnabled } from "@/lib/ai/client";
import { researchMachine } from "@/lib/ai/research";
import { convert, money } from "@/lib/format";
import { aiIsStale, claimAiBuild, ensureBase, getMachine, markAi, saveAi } from "@/lib/machines";
import { getFxRates } from "@/lib/sources/fx";
import { newsFor } from "@/lib/sources/news";
import { vpicModelsForMake } from "@/lib/sources/nhtsa";
import { CATALOG } from "@/lib/catalog";
import { notify, type Alert } from "@/lib/user-data";

export const maxDuration = 300;

const MAX_REFRESHES = Number(process.env.ALERT_MAX_AI_REFRESHES ?? 5);

/** Daily job (Vercel Cron or any scheduler): checks price and new-model alerts. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const alerts = await all<Alert & { user_id: string }>("SELECT * FROM alerts WHERE active = 1 ORDER BY last_checked_at IS NOT NULL, last_checked_at");
  const fx = await getFxRates();
  let refreshes = 0;
  let notified = 0;

  for (const a of alerts) {
    try {
      const state = (a.state_json ? JSON.parse(a.state_json) : {}) as Record<string, unknown>;
      if (a.type === "price" && a.slug && a.target_price && a.currency) {
        let m = await getMachine(a.slug, null);
        if (!m) continue;
        if (aiEnabled() && aiIsStale({ ...m, aiUpdatedAt: m.aiUpdatedAt && now() - m.aiUpdatedAt < 7 * 86400 * 1000 ? m.aiUpdatedAt : null }) && refreshes < MAX_REFRESHES) {
          if (await claimAiBuild(m.id)) {
            refreshes++;
            try {
              const withBase = await ensureBase(m);
              await saveAi(m.id, await researchMachine(withBase.identity, withBase.base, () => {}));
            } catch (e) {
              await markAi(m.id, "error", "Scheduled refresh failed.");
              console.error("[motly] alert refresh failed:", (e as Error).message);
            }
            m = (await getMachine(a.slug, null)) ?? m;
          }
        }
        const prices = (m.ai?.prices ?? []).filter((p) => p.kind !== "outdated" && ["current_new", "used_low", "market_estimate", "starting_msrp", "by_variant"].includes(p.type));
        const converted = prices
          .map((p) => ({ p, v: convert(p.amount, p.currency, a.currency!, fx) }))
          .filter((x): x is { p: (typeof prices)[number]; v: number } => x.v !== null)
          .sort((x, y) => x.v - y.v);
        const best = converted[0];
        if (best && best.v <= a.target_price && state.notifiedAt !== m.aiUpdatedAt) {
          await notify(
            a.user_id,
            `Price alert: ${m.ai?.canonicalName ?? m.identity.name}`,
            `${best.p.label}: ${money(best.p.amount, best.p.currency)} (≈ ${money(best.v, a.currency)}) is at or below your target of ${money(a.target_price, a.currency)}. Source-dated ${best.p.asOf ?? "recently"}.`,
            `/m/${a.slug}#price`,
          );
          state.notifiedAt = m.aiUpdatedAt;
          notified++;
        }
      } else if (a.type === "new_model" && a.brand) {
        const first = !a.last_checked_at;
        // News-based detection works for every category.
        const news = await newsFor(`"${a.brand}" (unveils OR launches OR "new model" OR debut)`, 8);
        const seen = new Set((state.seenNews as string[] | undefined) ?? []);
        const fresh = news.filter((n) => !seen.has(n.url) && (!n.publishedAt || !a.last_checked_at || Date.parse(n.publishedAt) > a.last_checked_at));
        if (!first) {
          for (const n of fresh.slice(0, 3)) {
            await notify(a.user_id, `${a.brand}: new model news`, `${n.title}${n.publisher ? ` — ${n.publisher}` : ""}`, n.url);
            notified++;
          }
        }
        state.seenNews = Array.from(new Set([...news.map((n) => n.url), ...seen])).slice(0, 60);

        // US model-year catalogue (NHTSA vPIC) for road-vehicle brands.
        const road = CATALOG.some((c) => c.brand === a.brand && ["cars", "electric", "trucks", "motorcycles"].includes(c.category));
        if (road) {
          const y = new Date().getFullYear() + 1;
          const models = await vpicModelsForMake(a.brand, y);
          const known = new Set((state.vpicModels as string[] | undefined) ?? []);
          if (!first && known.size) {
            for (const mdl of models.filter((x) => !known.has(x)).slice(0, 3)) {
              await notify(a.user_id, `${a.brand}: new ${y} model listed`, `NHTSA's vehicle catalogue now lists the ${y} ${a.brand} ${mdl}.`, `/explore?q=${encodeURIComponent(`${a.brand} ${mdl} ${y}`)}`);
              notified++;
            }
          }
          if (models.length) state.vpicModels = models;
        }
      }
      await run("UPDATE alerts SET last_checked_at = ?, state_json = ? WHERE id = ?", [now(), JSON.stringify(state), a.id]);
    } catch (e) {
      console.error("[motly] alert check failed:", a.id, (e as Error).message);
    }
  }
  return NextResponse.json({ checked: alerts.length, refreshes, notified });
}
