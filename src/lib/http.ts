import "server-only";
import { unstable_rethrow } from "next/navigation";
import { get, run } from "./db";

export const USER_AGENT = `MOTLY/1.0 (${process.env.APP_URL || "https://motly.app"}; machine discovery platform)`;

export class HttpError extends Error {
  constructor(
    public status: number,
    public url: string,
    message?: string,
  ) {
    super(message ?? `HTTP ${status} for ${url}`);
  }
}

type FetchOpts = {
  timeoutMs?: number;
  headers?: Record<string, string>;
  method?: string;
  body?: string | URLSearchParams;
};

export async function fetchText(url: string, opts: FetchOpts = {}): Promise<string> {
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    body: opts.body,
    headers: { "User-Agent": USER_AGENT, ...(opts.headers ?? {}) },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 12000),
    cache: "no-store",
  });
  if (!res.ok) throw new HttpError(res.status, url);
  return res.text();
}

export async function fetchJson<T = unknown>(url: string, opts: FetchOpts = {}): Promise<T> {
  const text = await fetchText(url, {
    ...opts,
    headers: { Accept: "application/json", ...(opts.headers ?? {}) },
  });
  return JSON.parse(text) as T;
}

/* ---------- persistent cache (kv_cache table) + per-process memory ---------- */

type MemEntry = { value: unknown; expires: number };
const g = globalThis as unknown as { __motlyMem?: Map<string, MemEntry> };
const mem = (g.__motlyMem ??= new Map());

export async function cacheGet<T>(key: string): Promise<T | undefined> {
  const m = mem.get(key);
  if (m && m.expires > Date.now()) return m.value as T;
  const row = await get<{ value: string; expires_at: number }>(
    "SELECT value, expires_at FROM kv_cache WHERE key = ?",
    [key],
  );
  if (!row || row.expires_at < Date.now()) return undefined;
  const value = JSON.parse(row.value) as T;
  mem.set(key, { value, expires: row.expires_at });
  return value;
}

export async function cacheSet(key: string, value: unknown, ttlSec: number) {
  const expires = Date.now() + ttlSec * 1000;
  mem.set(key, { value, expires });
  if (mem.size > 2000) {
    const first = mem.keys().next().value;
    if (first) mem.delete(first);
  }
  await run(
    "INSERT INTO kv_cache (key, value, expires_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at",
    [key, JSON.stringify(value), expires],
  );
}

/**
 * Cache the result of `fn` for `ttlSec`. Failures are cached briefly
 * (negativeTtlSec) as `null` so a dead upstream doesn't slow every page.
 */
export async function cached<T>(
  key: string,
  ttlSec: number,
  fn: () => Promise<T>,
  negativeTtlSec = 300,
): Promise<T | null> {
  const hit = await cacheGet<{ v: T | null }>(key);
  if (hit) return hit.v;
  try {
    const v = await fn();
    await cacheSet(key, { v }, ttlSec);
    return v;
  } catch (e) {
    unstable_rethrow(e); // never swallow Next.js control-flow errors (dynamic rendering, redirects)
    console.warn(`[motly] upstream failed for ${key}:`, (e as Error).message);
    await cacheSet(key, { v: null }, negativeTtlSec);
    return null;
  }
}

export async function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    t = setTimeout(() => resolve(fallback), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    if (t) clearTimeout(t);
  }
}
