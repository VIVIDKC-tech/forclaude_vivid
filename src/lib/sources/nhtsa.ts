import "server-only";
import { cached, fetchJson } from "../http";
import type { Recall, SafetyRating, SourceRef } from "../types";

/** U.S. NHTSA: official NCAP 5-star safety ratings, recalls, and vPIC catalogue. */
const API = "https://api.nhtsa.gov";
const VPIC = "https://vpic.nhtsa.dot.gov/api/vehicles";
const DAY = 86400;

type RatingsList = { Results?: { VehicleDescription: string; VehicleId: number }[] };
type RatingDetail = { Results?: Record<string, string | number | null>[] };

export async function nhtsaSafety(make: string, models: string[], year: number): Promise<{ ratings: SafetyRating[]; source: SourceRef } | null> {
  for (const model of models) {
    const list = await cached(`nhtsa:ratings:${year}:${make}:${model}`.toLowerCase(), 7 * DAY, () =>
      fetchJson<RatingsList>(
        `${API}/SafetyRatings/modelyear/${year}/make/${encodeURIComponent(make)}/model/${encodeURIComponent(model)}`,
        { timeoutMs: 8000 },
      ),
    );
    const vehicles = list?.Results ?? [];
    if (!vehicles.length) continue;
    const ratings: SafetyRating[] = [];
    for (const v of vehicles.slice(0, 3)) {
      const d = await cached(`nhtsa:vehicle:${v.VehicleId}`, 30 * DAY, () =>
        fetchJson<RatingDetail>(`${API}/SafetyRatings/VehicleId/${v.VehicleId}`, { timeoutMs: 8000 }),
      );
      const r = d?.Results?.[0];
      if (!r) continue;
      const str = (k: string) => (r[k] === null || r[k] === undefined || r[k] === "" ? "Not rated" : String(r[k]));
      const features: Record<string, string> = {};
      for (const [k, label] of [
        ["NHTSAElectronicStabilityControl", "Electronic stability control"],
        ["NHTSAForwardCollisionWarning", "Forward collision warning"],
        ["NHTSALaneDepartureWarning", "Lane departure warning"],
      ] as const) {
        if (r[k]) features[label] = String(r[k]);
      }
      ratings.push({
        description: String(r.VehicleDescription ?? v.VehicleDescription),
        overall: str("OverallRating"),
        frontal: str("OverallFrontCrashRating"),
        side: str("OverallSideCrashRating"),
        rollover: str("RolloverRating"),
        features,
        complaints: typeof r.ComplaintsCount === "number" ? r.ComplaintsCount : undefined,
        recallsCount: typeof r.RecallsCount === "number" ? r.RecallsCount : undefined,
        sourceId: "nhtsa",
      });
    }
    if (ratings.length)
      return {
        ratings,
        source: {
          id: "nhtsa",
          name: "U.S. NHTSA 5-Star Safety Ratings",
          url: `https://www.nhtsa.gov/vehicle/${year}/${encodeURIComponent(make.toUpperCase())}/${encodeURIComponent(model.toUpperCase())}`,
          kind: "official",
          retrievedAt: new Date().toISOString(),
        },
      };
  }
  return null;
}

type RecallsResp = {
  results?: { NHTSACampaignNumber: string; ReportReceivedDate: string; Component: string; Summary: string }[];
};

function ddmmyyyy(s: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : s;
}

export async function nhtsaRecalls(make: string, models: string[], year: number): Promise<{ items: Recall[]; source: SourceRef } | null> {
  for (const model of models) {
    const res = await cached(`nhtsa:recalls:${year}:${make}:${model}`.toLowerCase(), DAY, () =>
      fetchJson<RecallsResp>(
        `${API}/recalls/recallsByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${year}`,
        { timeoutMs: 8000 },
      ),
    );
    if (!res) continue;
    const items = (res.results ?? []).map((r) => ({
      campaign: r.NHTSACampaignNumber,
      date: ddmmyyyy(r.ReportReceivedDate),
      component: r.Component,
      summary: r.Summary,
    }));
    // An empty result for a model name NHTSA doesn't know looks the same as
    // "no recalls", so only accept a model name that NHTSA has data for.
    if (!items.length && models.length > 1) continue;
    return {
      items,
      source: {
        id: "nhtsa-recalls",
        name: "U.S. NHTSA recalls database",
        url: `${API}/recalls/recallsByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${year}`,
        kind: "official",
        retrievedAt: new Date().toISOString(),
      },
    };
  }
  return null;
}

export async function vpicModelsForMake(make: string, year?: number): Promise<string[]> {
  const url = year
    ? `${VPIC}/getmodelsformakeyear/make/${encodeURIComponent(make)}/modelyear/${year}?format=json`
    : `${VPIC}/getmodelsformake/${encodeURIComponent(make)}?format=json`;
  const res = await cached(`vpic:models:${make}:${year ?? "all"}`.toLowerCase(), 7 * DAY, () =>
    fetchJson<{ Results?: { Model_Name: string }[] }>(url, { timeoutMs: 10000 }),
  );
  return Array.from(new Set((res?.Results ?? []).map((r) => r.Model_Name.trim()).filter(Boolean))).sort();
}
