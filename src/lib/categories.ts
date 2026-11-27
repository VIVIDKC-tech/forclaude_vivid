export type CategoryId = "cars" | "electric" | "motorcycles" | "trucks" | "jets" | "yachts";

export type SpecDef = {
  key: string;
  label: string;
  /** For comparison highlighting: which direction is "better". */
  better?: "higher" | "lower";
};

export type Category = {
  id: CategoryId;
  label: string;
  singular: string;
  tagline: string;
  /** Wikipedia articles tried in order for the category cover photo. */
  coverArticles: string[];
  specs: SpecDef[];
  examples: string[];
  /** Words that suggest this category when classifying free text. */
  keywords: string[];
};

const s = (key: string, label: string, better?: "higher" | "lower"): SpecDef => ({ key, label, better });

export const CATEGORIES: Category[] = [
  {
    id: "cars",
    label: "Cars",
    singular: "Car",
    tagline: "Luxury, sports, family and off-road",
    coverArticles: ["Porsche 911", "Porsche 911 (992)", "Sports car"],
    specs: [
      s("engine", "Engine"),
      s("horsepower", "Horsepower", "higher"),
      s("torque", "Torque", "higher"),
      s("acceleration_0_100", "0–100 km/h", "lower"),
      s("top_speed", "Top speed", "higher"),
      s("transmission", "Transmission"),
      s("fuel_type", "Fuel type"),
      s("fuel_economy", "Fuel economy"),
      s("drivetrain", "Drivetrain"),
      s("dimensions", "Dimensions (L × W × H)"),
      s("weight", "Weight", "lower"),
      s("seating", "Seating", "higher"),
      s("safety_features", "Safety features"),
    ],
    examples: ["Mercedes-Benz G-Wagon 2025", "BMW M4 Competition", "Toyota Land Cruiser 300", "Porsche 911 GT3"],
    keywords: ["car", "automobile", "suv", "sedan", "saloon", "coupé", "coupe", "hatchback", "roadster", "convertible", "crossover", "supercar", "hypercar", "sports car", "grand tourer", "station wagon", "estate"],
  },
  {
    id: "electric",
    label: "Electric Cars",
    singular: "Electric car",
    tagline: "Battery-electric range, charging and performance",
    coverArticles: ["Tesla Model S", "Porsche Taycan", "Electric car"],
    specs: [
      s("battery_capacity", "Battery capacity", "higher"),
      s("driving_range", "Driving range", "higher"),
      s("charging_speed", "Peak charging speed", "higher"),
      s("charging_time", "Charging time", "lower"),
      s("motor_power", "Motor power", "higher"),
      s("battery_type", "Battery type"),
      s("charging_standards", "Charging standards"),
      s("horsepower", "Horsepower", "higher"),
      s("torque", "Torque", "higher"),
      s("acceleration_0_100", "0–100 km/h", "lower"),
      s("top_speed", "Top speed", "higher"),
      s("efficiency", "Energy efficiency"),
      s("drivetrain", "Drivetrain"),
      s("weight", "Weight", "lower"),
      s("seating", "Seating", "higher"),
    ],
    examples: ["Tesla Model S Plaid", "Porsche Taycan Turbo S", "Lucid Air Sapphire", "Rivian R1S"],
    keywords: ["electric car", "battery electric", "electric vehicle", "ev", "electric suv", "electric sedan", "bev"],
  },
  {
    id: "motorcycles",
    label: "Motorcycles & Bikes",
    singular: "Motorcycle",
    tagline: "Superbikes, tourers, adventure and electric",
    coverArticles: ["Ducati Panigale V4", "Motorcycle", "Sport bike"],
    specs: [
      s("engine", "Engine"),
      s("engine_displacement", "Displacement"),
      s("horsepower", "Horsepower", "higher"),
      s("torque", "Torque", "higher"),
      s("transmission", "Transmission"),
      s("top_speed", "Top speed", "higher"),
      s("weight", "Weight", "lower"),
      s("fuel_capacity", "Fuel capacity", "higher"),
      s("seat_height", "Seat height"),
    ],
    examples: ["Ducati Panigale V4", "BMW S 1000 RR", "Kawasaki Ninja H2", "Honda Africa Twin"],
    keywords: ["motorcycle", "motorbike", "superbike", "sport bike", "sportbike", "scooter", "dirt bike", "cruiser motorcycle", "adventure bike", "naked bike", "bike"],
  },
  {
    id: "trucks",
    label: "Trucks",
    singular: "Truck",
    tagline: "Heavy haulers, tractor units and pickups",
    coverArticles: ["MAN TGX", "Volvo FH", "Semi-trailer truck"],
    specs: [
      s("engine", "Engine"),
      s("horsepower", "Horsepower", "higher"),
      s("torque", "Torque", "higher"),
      s("payload", "Payload", "higher"),
      s("towing_capacity", "Towing capacity / GCW", "higher"),
      s("axle_configuration", "Axle configuration"),
      s("cargo_capacity", "Cargo capacity", "higher"),
      s("transmission", "Transmission"),
      s("fuel_type", "Fuel type"),
      s("gross_weight", "Gross vehicle weight"),
    ],
    examples: ["MAN TGX", "Volvo FH16", "Ford F-150 Raptor", "Tesla Semi"],
    keywords: ["truck", "lorry", "pickup", "pick-up", "tractor unit", "semi-trailer", "semi truck", "heavy-duty", "commercial vehicle", "hauler"],
  },
  {
    id: "jets",
    label: "Private Jets",
    singular: "Private jet",
    tagline: "Business jets and private aircraft",
    coverArticles: ["Gulfstream G700", "Bombardier Global 7500", "Business jet"],
    specs: [
      s("aircraft_type", "Aircraft type"),
      s("manufacturer", "Manufacturer"),
      s("range", "Range", "higher"),
      s("cruising_speed", "Cruising speed", "higher"),
      s("max_speed", "Maximum speed", "higher"),
      s("passenger_capacity", "Passenger capacity", "higher"),
      s("engine_configuration", "Engines"),
      s("max_altitude", "Maximum altitude", "higher"),
      s("cabin_specs", "Cabin dimensions"),
      s("operating_costs", "Operating costs", "lower"),
      s("crew", "Crew"),
      s("takeoff_distance", "Take-off distance", "lower"),
    ],
    examples: ["Gulfstream G700", "Bombardier Global 7500", "Dassault Falcon 8X", "Embraer Phenom 300E"],
    keywords: ["business jet", "private jet", "aircraft", "airplane", "aeroplane", "jet", "airliner", "turbofan", "very light jet", "bizjet"],
  },
  {
    id: "yachts",
    label: "Boats & Yachts",
    singular: "Yacht",
    tagline: "Motor yachts, superyachts, sailing and sport boats",
    coverArticles: ["Motor yacht", "Superyacht", "Yacht"],
    specs: [
      s("length", "Length overall"),
      s("beam", "Beam"),
      s("draft", "Draft"),
      s("engine_configuration", "Engines"),
      s("cruising_speed", "Cruising speed", "higher"),
      s("max_speed", "Maximum speed", "higher"),
      s("range", "Range", "higher"),
      s("passenger_capacity", "Guests", "higher"),
      s("fuel_capacity", "Fuel capacity", "higher"),
      s("cabin_layout", "Cabin layout"),
      s("amenities", "Amenities"),
      s("builder", "Builder / shipyard"),
      s("hull_material", "Hull material"),
    ],
    examples: ["Sunseeker Predator 65", "Azimut Grande 27M", "Riva 88 Folgore", "Princess Y85"],
    keywords: ["yacht", "superyacht", "boat", "motorboat", "motor yacht", "sailboat", "sailing yacht", "catamaran", "cruiser", "vessel", "ship", "megayacht", "speedboat"],
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

export function isCategoryId(v: unknown): v is CategoryId {
  return typeof v === "string" && v in CATEGORY_MAP;
}

export function categoryLabel(id: string) {
  return isCategoryId(id) ? CATEGORY_MAP[id].label : id;
}

/** All spec keys across categories (used by the AI schema enum). */
export const ALL_SPEC_KEYS = Array.from(new Set(CATEGORIES.flatMap((c) => c.specs.map((x) => x.key))));

const EXTRA_LABELS: Record<string, string> = {
  length: "Length",
  fuel_economy_l100: "Fuel economy (metric)",
  vehicle_class: "EPA vehicle class",
  ghg_score: "EPA greenhouse gas score",
  powertrain: "Powertrain",
  efficiency: "Energy efficiency",
};

export function specLabel(category: CategoryId, key: string) {
  if (!CATEGORY_MAP[category].specs.some((x) => x.key === key) && EXTRA_LABELS[key]) return EXTRA_LABELS[key];
  return (
    CATEGORY_MAP[category].specs.find((x) => x.key === key)?.label ??
    CATEGORIES.flatMap((c) => c.specs).find((x) => x.key === key)?.label ??
    key.replace(/_/g, " ")
  );
}

/** Guess a category from free text (Wikipedia description, etc.). Longest keyword wins. */
export function classifyText(text: string): CategoryId | null {
  const t = ` ${text.toLowerCase()} `;
  let best: { id: CategoryId; len: number } | null = null;
  // Order matters for overlapping words: electric before cars, trucks before cars.
  const order: CategoryId[] = ["electric", "jets", "yachts", "motorcycles", "trucks", "cars"];
  for (const id of order) {
    for (const kw of CATEGORY_MAP[id].keywords) {
      const re = new RegExp(`[^a-z]${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^a-z]`);
      if (re.test(t) && (!best || kw.length > best.len)) best = { id, len: kw.length };
    }
  }
  return best?.id ?? null;
}
