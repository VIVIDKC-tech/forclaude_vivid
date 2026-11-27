import type { CategoryId } from "../categories";

/**
 * Real marketplaces and brokers by category. MOTLY links out with a
 * site-scoped web search, so users land on live listings without MOTLY
 * scraping or inventing inventory.
 */
export type Marketplace = {
  name: string;
  domain: string;
  regions: string[]; // ISO-2 lower case, or "global"
  type: "marketplace" | "broker" | "auction";
};

const M = (name: string, domain: string, regions: string[], type: Marketplace["type"] = "marketplace"): Marketplace => ({
  name,
  domain,
  regions,
  type,
});

const BY_CATEGORY: Record<CategoryId, Marketplace[]> = {
  cars: [
    M("Autotrader", "autotrader.com", ["us"]),
    M("Cars.com", "cars.com", ["us"]),
    M("CarGurus", "cargurus.com", ["us", "ca"]),
    M("Auto Trader UK", "autotrader.co.uk", ["gb"]),
    M("mobile.de", "mobile.de", ["de", "at", "nl", "be", "pl", "cz"]),
    M("AutoScout24", "autoscout24.com", ["de", "it", "fr", "es", "nl", "be", "at", "ch"]),
    M("Carsales", "carsales.com.au", ["au"]),
    M("AutoTrader Canada", "autotrader.ca", ["ca"]),
    M("Dubizzle Motors", "dubizzle.com", ["ae"]),
    M("CarWale", "carwale.com", ["in"]),
    M("Trade Me Motors", "trademe.co.nz", ["nz"]),
    M("Bring a Trailer", "bringatrailer.com", ["global"], "auction"),
    M("Collecting Cars", "collectingcars.com", ["global"], "auction"),
  ],
  electric: [],
  motorcycles: [
    M("Cycle Trader", "cycletrader.com", ["us"]),
    M("Auto Trader UK Bikes", "autotrader.co.uk", ["gb"]),
    M("mobile.de", "mobile.de", ["de", "at", "nl", "be"]),
    M("Bikesales", "bikesales.com.au", ["au"]),
    M("AutoScout24 Moto", "autoscout24.com", ["it", "fr", "es", "ch"]),
  ],
  trucks: [
    M("TruckPaper", "truckpaper.com", ["us", "ca"]),
    M("Commercial Truck Trader", "commercialtrucktrader.com", ["us"]),
    M("Truck1", "truck1.eu", ["global"]),
    M("TrucksNL", "trucks.nl", ["nl", "de", "be", "pl"]),
    M("mobile.de Trucks", "mobile.de", ["de", "at"]),
    M("Autotrader", "autotrader.com", ["us"]),
  ],
  jets: [
    M("Controller", "controller.com", ["global"]),
    M("AvBuyer", "avbuyer.com", ["global"]),
    M("GlobalAir", "globalair.com", ["global"]),
    M("Aircraft Exchange", "aircraftexchange.com", ["global"]),
  ],
  yachts: [
    M("YachtWorld", "yachtworld.com", ["global"]),
    M("Boat Trader", "boattrader.com", ["us"]),
    M("boats.com", "boats.com", ["global"]),
    M("Boatshop24", "boatshop24.com", ["global"]),
    M("Fraser", "fraseryachts.com", ["global"], "broker"),
    M("Burgess", "burgessyachts.com", ["global"], "broker"),
    M("Edmiston", "edmiston.com", ["global"], "broker"),
  ],
};
BY_CATEGORY.electric = BY_CATEGORY.cars;

export function marketplacesFor(category: CategoryId, countryCode: string | null): (Marketplace & { homeUrl: string; local: boolean })[] {
  const cc = countryCode?.toLowerCase() ?? null;
  const seen = new Set<string>();
  return BY_CATEGORY[category]
    .filter((m) => {
      const k = m.name;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((m) => ({ ...m, local: !!cc && m.regions.includes(cc), homeUrl: `https://www.${m.domain}` }))
    .sort((a, b) => Number(b.local) - Number(a.local) || Number(b.regions.includes("global")) - Number(a.regions.includes("global")));
}

export function marketplaceSearchUrl(domain: string, machineName: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(`${machineName} for sale site:${domain}`)}`;
}
