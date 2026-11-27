import "server-only";
import { cached, fetchJson } from "../http";
import type { EpaVariant, Fact, SourceRef } from "../types";

/**
 * U.S. EPA / DOE fuel economy data (fueleconomy.gov). Official figures for
 * US-market cars, SUVs, pickups and EVs.
 */
const BASE = "https://www.fueleconomy.gov/ws/rest";
const DAY = 86400;

type MenuItem = { text: string; value: string };
type Menu = { menuItem?: MenuItem | MenuItem[] } | null;

const asArray = (m: Menu): MenuItem[] => (!m?.menuItem ? [] : Array.isArray(m.menuItem) ? m.menuItem : [m.menuItem]);

async function menu(path: string): Promise<MenuItem[]> {
  const res = await cached(`epa:menu:${path}`, 7 * DAY, () => fetchJson<Menu>(`${BASE}/vehicle/menu/${path}`, { timeoutMs: 8000 }));
  return asArray(res);
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const compact = (s: string) => norm(s).replace(/ /g, "");

/** Score how well an EPA model name matches MOTLY's model name / aliases. */
export function modelMatchScore(epaModel: string, candidates: string[]): number {
  const e = norm(epaModel);
  const eTokens = new Set(e.split(" "));
  const ec = compact(epaModel);
  let best = 0;
  for (const cand of candidates) {
    const c = norm(cand);
    if (!c) continue;
    const cc = compact(cand);
    if (ec === cc) return 1;
    const cTokens = c.split(" ").filter((t) => !["the", "new"].includes(t));
    const hit = cTokens.filter((t) => eTokens.has(t)).length;
    let score = hit / Math.max(cTokens.length, 1);
    if (ec.includes(cc) && cc.length >= 3) score = Math.max(score, 0.85);
    // Penalise long EPA names that only share one generic token
    if (hit === 1 && cTokens.length === 1 && eTokens.size > 3) score *= 0.8;
    best = Math.max(best, score);
  }
  return best;
}

type RawVehicle = Record<string, string | undefined>;

function n(v?: string) {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? x : null;
}

function toFacts(v: RawVehicle, sourceId: string): Record<string, Fact> {
  const f: Record<string, Fact> = {};
  const put = (k: string, value: string | null, extra: Partial<Fact> = {}) => {
    if (value) f[k] = { value, sourceId, asOf: v.modifiedOn?.slice(0, 10) ?? null, ...extra };
  };
  const isEV = v.atvType === "EV";
  const displ = n(v.displ);
  const cyl = n(v.cylinders);
  if (!isEV && displ) put("engine", [`${displ} L`, cyl ? `${cyl}-cylinder` : null, v.eng_dscr || null].filter(Boolean).join(" · "));
  put("transmission", v.trany || null);
  put("drivetrain", v.drive || null);
  put("fuel_type", v.fuelType1 && v.fuelType2 ? `${v.fuelType1} / ${v.fuelType2}` : v.fuelType1 || v.fuelType || null);
  const city = n(v.city08), hwy = n(v.highway08), comb = n(v.comb08);
  if (comb) {
    const unit = isEV ? "MPGe" : "mpg";
    put("fuel_economy", `${comb} ${unit} combined (${city ?? "–"} city / ${hwy ?? "–"} hwy, EPA)`, { numeric: comb, unit });
    if (!isEV) put("fuel_economy_l100", `${(235.215 / comb).toFixed(1)} L/100 km combined (converted from EPA mpg)`);
  }
  if (isEV) {
    const range = n(v.range);
    if (range) put("driving_range", `${range} mi (${Math.round(range * 1.60934)} km) EPA`, { numeric: Math.round(range * 1.60934), unit: "km" });
    const c240 = n(v.charge240);
    if (c240) put("charging_time", `${c240} h on 240 V Level 2 (EPA)`, { numeric: c240, unit: "h" });
    put("motor_power", v.evMotor || null);
    const kwh = n(v.combE);
    if (kwh) put("efficiency", `${kwh.toFixed(1)} kWh/100 mi combined (EPA)`, { numeric: Math.round(kwh * 10) / 10, unit: "kWh/100 mi" });
  }
  if (v.atvType === "Plug-in Hybrid" || v.atvType === "Hybrid") put("powertrain", v.atvType);
  put("vehicle_class", v.VClass || null);
  const ghg = n(v.ghgScore);
  if (ghg) put("ghg_score", `${ghg}/10 EPA greenhouse gas score`);
  return f;
}

export type EpaResult = {
  year: number;
  epaModel: string;
  variants: EpaVariant[];
  source: SourceRef;
};

export async function epaLookup(make: string, modelNames: string[], year: number | null): Promise<EpaResult | null> {
  const thisYear = new Date().getFullYear();
  const years = year ? [year] : [thisYear + 1, thisYear, thisYear - 1, thisYear - 2];
  for (const y of years) {
    const makes = await menu(`make?year=${y}`);
    const mk = makes.find((m) => norm(m.value) === norm(make)) ?? makes.find((m) => compact(m.value) === compact(make));
    if (!mk) continue;
    const models = await menu(`model?year=${y}&make=${encodeURIComponent(mk.value)}`);
    const scored = models
      .map((m) => ({ m, s: modelMatchScore(m.value, modelNames), p: modelMatchScore(m.value, modelNames.slice(0, 1)) }))
      .filter((x) => x.s >= 0.67)
      // Prefer the exact model asked for ("Model S Plaid") over a shorter alias match ("Model S").
      .sort((a, b) => b.s + b.p - (a.s + a.p) || a.m.value.length - b.m.value.length)
      .slice(0, 3);
    if (!scored.length) continue;

    const variants: EpaVariant[] = [];
    for (const { m } of scored) {
      const opts = await menu(`options?year=${y}&make=${encodeURIComponent(mk.value)}&model=${encodeURIComponent(m.value)}`);
      for (const o of opts.slice(0, 3)) {
        const v = await cached(`epa:vehicle:${o.value}`, 30 * DAY, () =>
          fetchJson<RawVehicle>(`${BASE}/vehicle/${o.value}`, { timeoutMs: 8000 }),
        );
        if (!v) continue;
        variants.push({
          id: o.value,
          label: `${y} ${mk.value} ${m.value} — ${o.text}`,
          year: y,
          facts: toFacts(v, "epa"),
        });
        if (variants.length >= 6) break;
      }
      if (variants.length >= 6) break;
    }
    if (!variants.length) continue;
    return {
      year: y,
      epaModel: scored[0].m.value,
      variants,
      source: {
        id: "epa",
        name: "U.S. EPA / DOE fueleconomy.gov",
        url: `https://www.fueleconomy.gov/feg/PowerSearch.do?action=noform&path=1&year1=${y}&year2=${y}&make=${encodeURIComponent(mk.value)}&baseModel=${encodeURIComponent(scored[0].m.value)}`,
        kind: "official",
        retrievedAt: new Date().toISOString(),
      },
    };
  }
  return null;
}
