import type { CategoryId } from "./categories";

export type SourceKind =
  | "official" // manufacturer, regulator or government data (EPA, NHTSA)
  | "reference" // Wikipedia / Wikidata
  | "press" // reputable publications, reviews
  | "dealer" // dealer / broker pages
  | "marketplace" // listing aggregators
  | "other";

export type SourceRef = {
  id: string; // stable id within the profile, e.g. "S3", "epa", "wikidata"
  name: string;
  url: string;
  kind: SourceKind;
  retrievedAt: string; // ISO
  publishedAt?: string | null;
};

export type Fact = {
  value: string; // display value, e.g. "503 hp"
  numeric?: number | null;
  unit?: string | null;
  sourceId: string;
  asOf?: string | null;
  note?: string | null;
};

export type Identity = {
  slug: string;
  name: string;
  brand: string;
  model: string;
  year: number | null;
  category: CategoryId;
  wikiTitle?: string | null;
};

export type MachineImage = {
  url: string;
  thumb?: string;
  credit: string;
  sourceUrl: string;
};

export type SafetyRating = {
  description: string;
  overall: string;
  frontal: string;
  side: string;
  rollover: string;
  features: Record<string, string>;
  complaints?: number;
  recallsCount?: number;
  sourceId: string;
};

export type Recall = {
  campaign: string;
  date: string;
  component: string;
  summary: string;
};

export type EpaVariant = {
  id: string;
  label: string;
  year: number;
  facts: Record<string, Fact>;
};

export type SourceStatus = {
  name: string;
  status: "ok" | "not_found" | "error" | "not_applicable" | "not_configured";
  detail?: string;
};

/** Facts from official / reference APIs. Always shown, no AI involved. */
export type BaseProfile = {
  identity: Identity;
  summary?: { text: string; sourceId: string } | null;
  description?: string | null;
  images: MachineImage[];
  facts: Record<string, Fact>; // manufacturer, country_of_origin, production_location, introduced, units_produced…
  specs: Record<string, Fact>; // spec key → fact (Wikidata / EPA)
  epa?: EpaVariant[];
  safety?: SafetyRating[];
  recalls?: { year: number; items: Recall[]; sourceId: string } | null;
  sources: SourceRef[];
  sourceStatus: SourceStatus[];
  fetchedAt: string;
};

export type PriceType =
  | "starting_msrp"
  | "current_new"
  | "used_low"
  | "used_high"
  | "market_estimate"
  | "by_year"
  | "by_variant"
  | "historical";

export type PriceKind = "official" | "dealer" | "market_estimate" | "auction" | "outdated";

export type PricePoint = {
  type: PriceType;
  label: string;
  amount: number;
  currency: string;
  year?: number | null;
  variant?: string | null;
  kind: PriceKind;
  asOf?: string | null;
  sourceId: string;
};

export type CostItem = {
  label: string;
  amount: number;
  currency: string;
  period: string;
  basis: string;
  sourceId: string;
};

export type RatingKey =
  | "performance"
  | "reliability"
  | "safety"
  | "efficiency"
  | "technology"
  | "comfort"
  | "value"
  | "maintenance";

export type SubScore = {
  score: number | null;
  rationale: string;
  evidence: string[]; // source ids
};

export type AiProfile = {
  generatedAt: string;
  model: string;
  exists: boolean;
  canonicalName: string;
  overview?: string | null;
  basics: Record<string, Fact>; // manufacturer, country_of_origin, production_countries, availability, launch_year, body_style …
  variants: { name: string; note?: string | null; sourceId: string }[];
  specs: Record<string, Fact>;
  prices: PricePoint[];
  costs: CostItem[];
  rating: {
    scores: Record<RatingKey, SubScore>;
    overall: number | null;
    scoredCount: number;
    confidence: "high" | "medium" | "low";
  };
  verdict: {
    summary: string;
    pros: string[];
    cons: string[];
    whoShouldBuy: string;
    worthThePrice: string;
    competitors: string[];
    bestVariant: string;
  } | null;
  guide: {
    buyingTips: string[];
    commonIssues: { text: string; sourceId: string }[];
    maintenance: string[];
  } | null;
  officialSite?: { url: string; sourceId: string } | null;
  sources: SourceRef[];
  discarded: number;
};

export type MachineRecord = {
  id: string;
  identity: Identity;
  base: BaseProfile | null;
  ai: AiProfile | null;
  aiStatus: "none" | "pending" | "ready" | "error" | "unavailable";
  aiError: string | null;
  aiUpdatedAt: number | null;
  baseUpdatedAt: number | null;
  imageUrl: string | null;
};

export const RATING_KEYS: { key: RatingKey; label: string; weight: number }[] = [
  { key: "performance", label: "Performance", weight: 15 },
  { key: "reliability", label: "Reliability", weight: 15 },
  { key: "safety", label: "Safety", weight: 15 },
  { key: "efficiency", label: "Efficiency", weight: 10 },
  { key: "technology", label: "Technology", weight: 10 },
  { key: "comfort", label: "Comfort", weight: 10 },
  { key: "value", label: "Value for money", weight: 15 },
  { key: "maintenance", label: "Maintenance costs", weight: 10 },
];
