import "server-only";
import { CATALOG, CATALOG_BY_SLUG } from "./catalog";
import { isCategoryId, type CategoryId } from "./categories";
import { all, get, now, run } from "./db";
import { slugify } from "./ids";
import { withTimeout } from "./http";
import { epaLookup } from "./sources/epa";
import { nhtsaRecalls, nhtsaSafety } from "./sources/nhtsa";
import { wikiSearch, wikiSummary, wikidataMachineFacts } from "./sources/wikipedia";
import type { AiProfile, BaseProfile, Identity, MachineRecord, SourceRef, SourceStatus } from "./types";

const BASE_TTL = 14 * 86400 * 1000;
export const AI_TTL = 30 * 86400 * 1000;

export function machineId(slug: string, year: number | null) {
  return `${slug}@${year ?? "latest"}`;
}

export function parseYear(v: unknown): number | null {
  const n = Number(v);
  const max = new Date().getFullYear() + 2;
  return Number.isInteger(n) && n >= 1900 && n <= max ? n : null;
}

type Row = {
  id: string;
  slug: string;
  year: number | null;
  name: string;
  brand: string;
  model: string;
  category: string;
  wiki_title: string | null;
  base_json: string | null;
  base_updated_at: number | null;
  ai_json: string | null;
  ai_status: MachineRecord["aiStatus"];
  ai_error: string | null;
  ai_started_at: number | null;
  ai_updated_at: number | null;
  image_url: string | null;
};

function toRecord(r: Row): MachineRecord {
  return {
    id: r.id,
    identity: {
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      model: r.model,
      year: r.year,
      category: (isCategoryId(r.category) ? r.category : "cars") as CategoryId,
      wikiTitle: r.wiki_title,
    },
    base: r.base_json ? (JSON.parse(r.base_json) as BaseProfile) : null,
    ai: r.ai_json ? (JSON.parse(r.ai_json) as AiProfile) : null,
    aiStatus: r.ai_status,
    aiError: r.ai_error,
    aiUpdatedAt: r.ai_updated_at,
    baseUpdatedAt: r.base_updated_at,
    imageUrl: r.image_url,
  };
}

export async function upsertIdentity(identity: Identity): Promise<string> {
  const id = machineId(identity.slug, identity.year);
  await run(
    `INSERT INTO machines (id, slug, year, name, brand, model, category, wiki_title, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
    [id, identity.slug, identity.year, identity.name, identity.brand, identity.model, identity.category, identity.wikiTitle ?? null, now()],
  );
  return id;
}

/** Load (or create from catalog / the 'latest' record) a machine record. */
export async function getMachine(slug: string, year: number | null): Promise<MachineRecord | null> {
  const id = machineId(slug, year);
  let row = await get<Row>("SELECT * FROM machines WHERE id = ?", [id]);
  if (!row) {
    const cat = CATALOG_BY_SLUG.get(slug);
    let identity: Identity | null = cat
      ? { slug, name: cat.name, brand: cat.brand, model: cat.model, year, category: cat.category, wikiTitle: cat.wiki ?? null }
      : null;
    if (!identity) {
      const any = await get<Row>("SELECT * FROM machines WHERE slug = ? ORDER BY year IS NULL DESC LIMIT 1", [slug]);
      if (any) identity = { ...toRecord(any).identity, year };
    }
    if (!identity) return null;
    await upsertIdentity(identity);
    row = await get<Row>("SELECT * FROM machines WHERE id = ?", [id]);
  }
  return row ? toRecord(row) : null;
}

export async function getMachinesBySlugs(slugs: string[]): Promise<Map<string, MachineRecord>> {
  const out = new Map<string, MachineRecord>();
  if (!slugs.length) return out;
  const rows = await all<Row>(
    `SELECT * FROM machines WHERE slug IN (${slugs.map(() => "?").join(",")}) ORDER BY year IS NULL DESC, ai_updated_at DESC`,
    slugs,
  );
  for (const r of rows) if (!out.has(r.slug)) out.set(r.slug, toRecord(r));
  for (const s of slugs) {
    if (out.has(s)) continue;
    const m = await getMachine(s, null);
    if (m) out.set(s, m);
  }
  return out;
}

/* ------------------------------ base profile ------------------------------ */

function modelNames(identity: Identity): string[] {
  const cat = CATALOG_BY_SLUG.get(identity.slug);
  const names = [identity.model, ...(cat?.aliases ?? [])];
  // "Model S Plaid" → also try "Model S"; "Land Cruiser 300" → "Land Cruiser"
  const words = identity.model.split(/\s+/);
  if (words.length > 1) names.push(words.slice(0, -1).join(" "));
  return Array.from(new Set(names.filter(Boolean)));
}

export async function buildBaseProfile(identity: Identity): Promise<BaseProfile> {
  const sources: SourceRef[] = [];
  const status: SourceStatus[] = [];
  const base: BaseProfile = {
    identity,
    summary: null,
    description: null,
    images: [],
    facts: {},
    specs: {},
    sources,
    sourceStatus: status,
    fetchedAt: new Date().toISOString(),
  };

  // Wikipedia + Wikidata
  const wikiTask = (async () => {
    let s = identity.wikiTitle ? await wikiSummary(identity.wikiTitle) : null;
    if (!s || s.type === "disambiguation") {
      const hits = await wikiSearch(`${identity.name}`, 3);
      if (hits[0]) s = await wikiSummary(hits[0].title);
    }
    if (!s || s.type === "disambiguation") {
      status.push({ name: "Wikipedia", status: "not_found" });
      return;
    }
    sources.push({ id: "wikipedia", name: `Wikipedia — ${s.title}`, url: s.pageUrl, kind: "reference", retrievedAt: new Date().toISOString() });
    base.summary = { text: s.extract, sourceId: "wikipedia" };
    base.description = s.description;
    if (s.image) base.images.push(s.image);
    status.push({ name: "Wikipedia", status: "ok", detail: s.title });
    if (s.wikidataId) {
      const wd = await wikidataMachineFacts(s.wikidataId);
      if (wd) {
        sources.push(wd.source);
        Object.assign(base.facts, wd.facts);
        Object.assign(base.specs, wd.specs);
        status.push({ name: "Wikidata", status: "ok", detail: s.wikidataId });
      } else status.push({ name: "Wikidata", status: "error" });
    }
  })().catch((e) => status.push({ name: "Wikipedia", status: "error", detail: (e as Error).message }));

  // EPA + NHTSA (US-market cars, EVs and pickups; NHTSA recalls also cover motorcycles)
  const usTask = (async () => {
    const roadVehicle = ["cars", "electric", "trucks"].includes(identity.category);
    let year = identity.year;
    if (roadVehicle) {
      const epa = await epaLookup(identity.brand, modelNames(identity), identity.year);
      if (epa) {
        base.epa = epa.variants;
        sources.push(epa.source);
        year = year ?? epa.year;
        // Promote the first variant's facts as headline specs.
        const v0 = epa.variants[0];
        for (const [k, f] of Object.entries(v0.facts)) if (!base.specs[k]) base.specs[k] = { ...f, note: `US-market EPA figure for ${v0.label}` };
        status.push({ name: "U.S. EPA fuel economy", status: "ok", detail: `${epa.year} ${epa.epaModel}` });
      } else status.push({ name: "U.S. EPA fuel economy", status: "not_found", detail: "No US-market match" });
    } else status.push({ name: "U.S. EPA fuel economy", status: "not_applicable" });

    if (roadVehicle || identity.category === "motorcycles") {
      const y = year ?? new Date().getFullYear() - 1;
      const names = modelNames(identity);
      const [safety, recalls] = await Promise.all([
        roadVehicle ? nhtsaSafety(identity.brand, names, y) : Promise.resolve(null),
        nhtsaRecalls(identity.brand, names, y),
      ]);
      if (safety) {
        base.safety = safety.ratings;
        sources.push(safety.source);
        status.push({ name: "NHTSA safety ratings", status: "ok", detail: String(y) });
      } else if (roadVehicle) status.push({ name: "NHTSA safety ratings", status: "not_found", detail: `No ${y} rating` });
      if (recalls) {
        base.recalls = { year: y, items: recalls.items, sourceId: "nhtsa-recalls" };
        sources.push(recalls.source);
        status.push({ name: "NHTSA recalls", status: "ok", detail: `${recalls.items.length} for ${y}` });
      } else status.push({ name: "NHTSA recalls", status: "not_found" });
    } else {
      status.push({ name: "NHTSA", status: "not_applicable" });
    }
  })().catch((e) => status.push({ name: "U.S. EPA / NHTSA", status: "error", detail: (e as Error).message }));

  await withTimeout(Promise.all([wikiTask, usTask]), 25000, undefined);
  return base;
}

/** Return a record whose base profile is fresh, building it if needed. */
export async function ensureBase(m: MachineRecord): Promise<MachineRecord> {
  if (m.base && m.baseUpdatedAt && now() - m.baseUpdatedAt < BASE_TTL) return m;
  const base = await buildBaseProfile(m.identity);
  const image = base.images[0]?.thumb ?? base.images[0]?.url ?? m.imageUrl;
  await run("UPDATE machines SET base_json = ?, base_updated_at = ?, image_url = ? WHERE id = ?", [JSON.stringify(base), now(), image, m.id]);
  return { ...m, base, baseUpdatedAt: now(), imageUrl: image };
}

export async function saveAi(id: string, ai: AiProfile) {
  await run("UPDATE machines SET ai_json = ?, ai_status = 'ready', ai_error = NULL, ai_updated_at = ? WHERE id = ?", [JSON.stringify(ai), now(), id]);
}

export async function markAi(id: string, status: MachineRecord["aiStatus"], error: string | null = null) {
  await run("UPDATE machines SET ai_status = ?, ai_error = ?, ai_started_at = CASE WHEN ? = 'pending' THEN ? ELSE ai_started_at END WHERE id = ?", [
    status,
    error,
    status,
    now(),
    id,
  ]);
}

/** Atomically claim the AI build so concurrent viewers don't pay twice. */
export async function claimAiBuild(id: string): Promise<boolean> {
  const stale = now() - 6 * 60 * 1000;
  const n = await run(
    "UPDATE machines SET ai_status = 'pending', ai_error = NULL, ai_started_at = ? WHERE id = ? AND (ai_status != 'pending' OR ai_started_at IS NULL OR ai_started_at < ?)",
    [now(), id, stale],
  );
  return n > 0;
}

export function aiIsStale(m: MachineRecord) {
  return !m.aiUpdatedAt || now() - m.aiUpdatedAt > AI_TTL;
}

/* -------------------------------- resolution -------------------------------- */

export function identityFromName(name: string, brand: string, model: string, category: CategoryId, year: number | null): Identity {
  const cat = CATALOG.find((c) => c.brand.toLowerCase() === brand.toLowerCase() && c.model.toLowerCase() === model.toLowerCase());
  if (cat) return { slug: cat.slug, name: cat.name, brand: cat.brand, model: cat.model, category: cat.category, year, wikiTitle: cat.wiki ?? null };
  return { slug: slugify(name), name, brand, model, category, year, wikiTitle: null };
}

export async function machineImage(slug: string): Promise<string | null> {
  const row = await get<{ image_url: string | null }>("SELECT image_url FROM machines WHERE slug = ? AND image_url IS NOT NULL LIMIT 1", [slug]);
  if (row?.image_url) return row.image_url;
  const cat = CATALOG_BY_SLUG.get(slug);
  if (!cat) return null;
  const s = cat.wiki ? await wikiSummary(cat.wiki) : null;
  return s?.image?.thumb ?? s?.image?.url ?? null;
}

/** Image lookup for many catalog cards at once, bounded so pages stay fast. */
export async function machineImages(slugs: string[], timeoutMs = 3500): Promise<Record<string, string | null>> {
  const entries = await Promise.all(
    slugs.map(async (s) => [s, await withTimeout(machineImage(s).catch(() => null), timeoutMs, null)] as const),
  );
  return Object.fromEntries(entries);
}
