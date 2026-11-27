import "server-only";
import { cached, fetchJson } from "../http";
import type { Fact, MachineImage, SourceRef } from "../types";

const WIKI = "https://en.wikipedia.org";
const DAY = 86400;

export type WikiSummary = {
  title: string;
  description: string | null;
  extract: string;
  pageUrl: string;
  wikidataId: string | null;
  image: MachineImage | null;
  type: string;
};

type RawSummary = {
  type: string;
  title: string;
  description?: string;
  extract?: string;
  wikibase_item?: string;
  thumbnail?: { source: string; width?: number };
  originalimage?: { source: string; width?: number };
  content_urls?: { desktop?: { page?: string } };
};

/** Derive the Commons file page from an upload.wikimedia.org URL. */
export function commonsFilePage(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/");
    const i = parts.indexOf("thumb");
    const file = i >= 0 ? parts[i + 3] : parts[parts.length - 1];
    return `https://commons.wikimedia.org/wiki/File:${file}`;
  } catch {
    return url;
  }
}

/** Ask Wikimedia for a standard-width thumbnail instead of a multi-megabyte original. */
export function sizedThumb(thumb: string | undefined, originalWidth: number | undefined, width: number) {
  if (!thumb || !/\/\d+px-/.test(thumb)) return undefined;
  if (originalWidth && originalWidth <= width) return undefined;
  return thumb.replace(/\/\d+px-/, `/${width}px-`);
}

function isPhoto(url?: string) {
  return !!url && /\.(jpe?g|webp)$/i.test(url.split("?")[0]);
}

export async function wikiSummary(title: string): Promise<WikiSummary | null> {
  const key = `wiki:summary:v2:${title.toLowerCase()}`;
  return cached(
    key,
    7 * DAY,
    async () => {
      const url = `${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}?redirect=true`;
      let raw: RawSummary;
      try {
        raw = await fetchJson<RawSummary>(url, { timeoutMs: 8000 });
      } catch (e) {
        if ((e as { status?: number }).status === 404) return null;
        throw e;
      }
      const orig = raw.originalimage?.source;
      const thumb = raw.thumbnail?.source;
      const large = sizedThumb(thumb, raw.originalimage?.width, 1280);
      const card = sizedThumb(thumb, raw.originalimage?.width, 640);
      const imgUrl = isPhoto(orig) ? (large ?? orig) : isPhoto(thumb) ? thumb : undefined;
      return {
        title: raw.title,
        description: raw.description ?? null,
        extract: raw.extract ?? "",
        pageUrl: raw.content_urls?.desktop?.page ?? `${WIKI}/wiki/${encodeURIComponent(raw.title.replace(/ /g, "_"))}`,
        wikidataId: raw.wikibase_item ?? null,
        type: raw.type,
        image: imgUrl
          ? {
              url: imgUrl,
              thumb: card ?? (thumb && isPhoto(thumb) ? thumb : imgUrl),
              credit: "Wikimedia Commons",
              sourceUrl: commonsFilePage(orig ?? imgUrl),
            }
          : null,
      } satisfies WikiSummary;
    },
    600,
  );
}

export type WikiSearchHit = {
  title: string;
  description: string | null;
  thumb: string | null;
};

export async function wikiSearch(query: string, limit = 8): Promise<WikiSearchHit[]> {
  const res = await cached(`wiki:search:${query.toLowerCase()}:${limit}`, DAY, async () => {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: String(limit),
      prop: "description|pageimages",
      piprop: "thumbnail",
      pithumbsize: "480",
      format: "json",
      formatversion: "2",
    });
    const data = await fetchJson<{
      query?: { pages?: { title: string; index: number; description?: string; thumbnail?: { source: string } }[] };
    }>(`${WIKI}/w/api.php?${params}`, { timeoutMs: 8000 });
    const pages = data.query?.pages ?? [];
    return pages
      .sort((a, b) => a.index - b.index)
      .map((p) => ({ title: p.title, description: p.description ?? null, thumb: p.thumbnail?.source ?? null }));
  });
  return res ?? [];
}

/* ------------------------------- Wikidata ------------------------------- */

type Snak = {
  datavalue?: {
    type: string;
    value: unknown;
  };
};
type Claim = { mainsnak: Snak; rank?: string };
type Entity = { id: string; claims?: Record<string, Claim[]>; labels?: Record<string, { value: string }> };

async function wikidataEntity(id: string): Promise<Entity | null> {
  return cached(`wd:entity:${id}`, 7 * DAY, async () => {
    const data = await fetchJson<{ entities: Record<string, Entity> }>(
      `https://www.wikidata.org/wiki/Special:EntityData/${id}.json`,
      { timeoutMs: 8000 },
    );
    const e = data.entities[id] ?? Object.values(data.entities)[0];
    // Keep only the properties MOTLY reads, to keep the cache small.
    const keep = new Set<string>([...Object.values(PROPS).flat(), "P18", "P154", "P856", "P571", "P159", "P17", "P112", "P749", "P452"]);
    const claims: Record<string, Claim[]> = {};
    for (const [p, list] of Object.entries(e?.claims ?? {})) if (keep.has(p)) claims[p] = list;
    return { id: e.id, claims };
  });
}

async function wikidataLabels(ids: string[]): Promise<Record<string, string>> {
  const uniq = Array.from(new Set(ids)).slice(0, 50);
  if (!uniq.length) return {};
  const res = await cached(`wd:labels:${uniq.sort().join("|")}`, 30 * DAY, async () => {
    const params = new URLSearchParams({
      action: "wbgetentities",
      ids: uniq.join("|"),
      props: "labels",
      languages: "en",
      format: "json",
    });
    const data = await fetchJson<{ entities: Record<string, Entity> }>(`https://www.wikidata.org/w/api.php?${params}`, {
      timeoutMs: 8000,
    });
    const out: Record<string, string> = {};
    for (const [id, e] of Object.entries(data.entities ?? {})) if (e.labels?.en?.value) out[id] = e.labels.en.value;
    return out;
  });
  return res ?? {};
}

const PROPS = {
  manufacturer: ["P176"],
  brand: ["P1716"],
  country_of_origin: ["P495"],
  production_location: ["P1071"],
  introduced: ["P571", "P729", "P606"],
  units_produced: ["P1092"],
  length: ["P2043"],
  width: ["P2049"],
  height: ["P2048"],
  weight: ["P2067"],
  top_speed: ["P2052"],
  range: ["P2073"],
} as const;

/** Units MOTLY can display with confidence. Unknown units are skipped, never guessed. */
const UNITS: Record<string, string> = {
  Q11573: "m",
  Q174728: "cm",
  Q174789: "mm",
  Q11570: "kg",
  Q191118: "t",
  Q180154: "km/h",
  Q211256: "mph",
  Q128822: "kn",
  Q828224: "km",
  Q93318: "nmi",
  Q253276: "mi",
  Q3710: "ft",
  Q100995: "lb",
};

function entityIds(claims: Claim[] = []) {
  return claims
    .filter((c) => c.rank !== "deprecated" && c.mainsnak.datavalue?.type === "wikibase-entityid")
    .map((c) => (c.mainsnak.datavalue!.value as { id: string }).id);
}

function firstQuantity(claims: Claim[] = []) {
  for (const c of claims) {
    const dv = c.mainsnak.datavalue;
    if (dv?.type !== "quantity") continue;
    const v = dv.value as { amount: string; unit: string };
    const unitId = v.unit.split("/").pop() ?? "";
    const unit = UNITS[unitId];
    if (!unit) continue;
    const n = Number(v.amount);
    if (!Number.isFinite(n)) continue;
    return { n, unit };
  }
  return null;
}

function firstTime(claims: Claim[] = []) {
  for (const c of claims) {
    const dv = c.mainsnak.datavalue;
    if (dv?.type !== "time") continue;
    const v = dv.value as { time: string; precision: number };
    const m = /^[+-](\d{4})-(\d{2})-(\d{2})/.exec(v.time);
    if (!m) continue;
    return v.precision >= 11 ? `${m[1]}-${m[2]}-${m[3]}` : v.precision === 10 ? `${m[1]}-${m[2]}` : m[1];
  }
  return null;
}

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export type WikidataFacts = {
  facts: Record<string, Fact>;
  specs: Record<string, Fact>;
  source: SourceRef;
};

export async function wikidataMachineFacts(wikidataId: string): Promise<WikidataFacts | null> {
  const e = await wikidataEntity(wikidataId);
  if (!e?.claims) return null;
  const c = e.claims;
  const sourceId = "wikidata";
  const source: SourceRef = {
    id: sourceId,
    name: "Wikidata",
    url: `https://www.wikidata.org/wiki/${wikidataId}`,
    kind: "reference",
    retrievedAt: new Date().toISOString(),
  };

  const refIds = [
    ...PROPS.manufacturer,
    ...PROPS.brand,
    ...PROPS.country_of_origin,
    ...PROPS.production_location,
  ].flatMap((p) => entityIds(c[p]));
  const labels = await wikidataLabels(refIds);
  const names = (props: readonly string[]) =>
    props
      .flatMap((p) => entityIds(c[p]))
      .map((id) => labels[id])
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i);

  const facts: Record<string, Fact> = {};
  const specs: Record<string, Fact> = {};
  const put = (bag: Record<string, Fact>, key: string, value: string | null | undefined, extra: Partial<Fact> = {}) => {
    if (value) bag[key] = { value, sourceId, ...extra };
  };

  put(facts, "manufacturer", names(PROPS.manufacturer).join(", "));
  put(facts, "brand", names(PROPS.brand).join(", "));
  put(facts, "country_of_origin", names(PROPS.country_of_origin).join(", "));
  put(facts, "production_location", names(PROPS.production_location).join(", "));
  for (const p of PROPS.introduced) {
    const t = firstTime(c[p]);
    if (t) {
      put(facts, "introduced", t);
      break;
    }
  }
  const produced = firstQuantityUnitless(c[PROPS.units_produced[0]]);
  if (produced) put(facts, "units_produced", fmt(produced), { numeric: produced });

  const dims = ["length", "width", "height"].map((k) => firstQuantity(c[PROPS[k as "length"][0]]));
  if (dims.every(Boolean)) {
    put(specs, "dimensions", dims.map((d) => `${fmt(d!.n)} ${d!.unit}`).join(" × "));
  }
  const len = dims[0];
  if (len) put(specs, "length", `${fmt(len.n)} ${len.unit}`, { numeric: len.n, unit: len.unit });
  const w = firstQuantity(c[PROPS.weight[0]]);
  if (w) put(specs, "weight", `${fmt(w.n)} ${w.unit}`, { numeric: w.n, unit: w.unit });
  const sp = firstQuantity(c[PROPS.top_speed[0]]);
  if (sp) put(specs, "top_speed", `${fmt(sp.n)} ${sp.unit}`, { numeric: sp.n, unit: sp.unit });
  const rg = firstQuantity(c[PROPS.range[0]]);
  if (rg) put(specs, "range", `${fmt(rg.n)} ${rg.unit}`, { numeric: rg.n, unit: rg.unit });

  return { facts, specs, source };
}

function firstQuantityUnitless(claims: Claim[] = []) {
  for (const cl of claims) {
    const dv = cl.mainsnak.datavalue;
    if (dv?.type !== "quantity") continue;
    const v = dv.value as { amount: string; unit: string };
    if (v.unit !== "1") continue;
    const n = Number(v.amount);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export type BrandFacts = {
  founded?: string | null;
  headquarters?: string | null;
  country?: string | null;
  founders?: string | null;
  parent?: string | null;
  industry?: string | null;
  website?: string | null;
  logo?: string | null;
  sourceUrl: string;
};

export async function wikidataBrandFacts(wikidataId: string): Promise<BrandFacts | null> {
  const e = await wikidataEntity(wikidataId);
  if (!e?.claims) return null;
  const c = e.claims;
  const refs = ["P159", "P17", "P112", "P749", "P452"].flatMap((p) => entityIds(c[p]));
  const labels = await wikidataLabels(refs);
  const names = (p: string) =>
    entityIds(c[p])
      .map((id) => labels[id])
      .filter(Boolean)
      .slice(0, 4)
      .join(", ") || null;
  const website = c.P856?.[0]?.mainsnak.datavalue?.value as string | undefined;
  const logoFile = c.P154?.[0]?.mainsnak.datavalue?.value as string | undefined;
  return {
    founded: firstTime(c.P571),
    headquarters: names("P159"),
    country: names("P17"),
    founders: names("P112"),
    parent: names("P749"),
    industry: names("P452"),
    website: website ?? null,
    logo: logoFile ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(logoFile)}?width=240` : null,
    sourceUrl: `https://www.wikidata.org/wiki/${wikidataId}`,
  };
}
