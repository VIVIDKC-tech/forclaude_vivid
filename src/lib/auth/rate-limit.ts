import "server-only";
import { headers } from "next/headers";
import { get, now, run } from "../db";

/** Sliding-window limiter stored in the database (works across serverless instances). */
export async function hit(bucket: string, limit: number, windowSec: number): Promise<boolean> {
  const since = now() - windowSec * 1000;
  const row = await get<{ n: number }>("SELECT COUNT(*) AS n FROM rate_events WHERE bucket = ? AND at > ?", [bucket, since]);
  if ((row?.n ?? 0) >= limit) return false;
  await run("INSERT INTO rate_events (bucket, at) VALUES (?, ?)", [bucket, now()]);
  if (Math.random() < 0.02) await run("DELETE FROM rate_events WHERE at < ?", [now() - 86400 * 1000]);
  return true;
}

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}
