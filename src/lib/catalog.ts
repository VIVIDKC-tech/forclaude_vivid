import type { CategoryId } from "./categories";
import { slugify } from "./ids";

/**
 * MOTLY's curated index of well-known machines. It holds *identity only*
 * (names, brand, category, the Wikipedia article to read) — never specs,
 * prices or ratings. Those are fetched from sources at request time.
 * Anything not in this list is still searchable via Wikipedia / MOTLY AI.
 */
export type CatalogEntry = {
  slug: string;
  name: string;
  brand: string;
  model: string;
  category: CategoryId;
  wiki?: string;
  aliases?: string[];
  featured?: boolean;
};

type Raw = [brand: string, model: string, category: CategoryId, wiki?: string, aliases?: string[], featured?: boolean];

const RAW: Raw[] = [
  // ── Cars
  ["Mercedes-Benz", "G-Class", "cars", "Mercedes-Benz G-Class", ["g wagon", "g-wagon", "gwagon", "g wagen", "g63", "amg g63", "g500", "g550", "g class"], true],
  ["BMW", "M4 Competition", "cars", "BMW M4", ["m4", "bmw m4", "m4 comp"], true],
  ["Toyota", "Land Cruiser 300", "cars", "Toyota Land Cruiser (J300)", ["land cruiser", "lc300", "landcruiser"], true],
  ["Porsche", "911", "cars", "Porsche 911", ["911 gt3", "911 turbo s", "carrera", "992"], true],
  ["Ferrari", "296 GTB", "cars", "Ferrari 296", ["296"]],
  ["Ferrari", "Purosangue", "cars", "Ferrari Purosangue"],
  ["Lamborghini", "Revuelto", "cars", "Lamborghini Revuelto"],
  ["Lamborghini", "Urus", "cars", "Lamborghini Urus", ["urus se", "urus performante"]],
  ["Rolls-Royce", "Cullinan", "cars", "Rolls-Royce Cullinan"],
  ["Bentley", "Continental GT", "cars", "Bentley Continental GT"],
  ["Aston Martin", "DB12", "cars", "Aston Martin DB12"],
  ["McLaren", "750S", "cars", "McLaren 750S"],
  ["Land Rover", "Range Rover", "cars", "Range Rover (L460)", ["range rover", "rr l460"]],
  ["Land Rover", "Defender", "cars", "Land Rover Defender (L663)", ["defender 110", "defender 90"]],
  ["Toyota", "Camry", "cars", "Toyota Camry"],
  ["Toyota", "RAV4", "cars", "Toyota RAV4", ["rav 4"]],
  ["Toyota", "GR Supra", "cars", "Toyota Supra", ["supra", "mk5 supra"]],
  ["Honda", "Civic", "cars", "Honda Civic", ["civic type r"]],
  ["Honda", "CR-V", "cars", "Honda CR-V", ["crv"]],
  ["Ford", "Mustang", "cars", "Ford Mustang", ["mustang gt", "dark horse"]],
  ["Chevrolet", "Corvette", "cars", "Chevrolet Corvette (C8)", ["c8", "corvette z06", "vette"]],
  ["Audi", "RS 6 Avant", "cars", "Audi RS 6", ["rs6", "rs 6"]],
  ["Mercedes-Benz", "S-Class", "cars", "Mercedes-Benz S-Class", ["s class", "s580", "maybach s"]],
  ["Nissan", "GT-R", "cars", "Nissan GT-R", ["gtr", "r35", "godzilla"]],
  ["Jeep", "Wrangler", "cars", "Jeep Wrangler"],
  ["Lexus", "LX", "cars", "Lexus LX", ["lx 600", "lx600"]],
  ["Mazda", "MX-5 Miata", "cars", "Mazda MX-5", ["miata", "mx5"]],
  ["Volkswagen", "Golf GTI", "cars", "Volkswagen Golf GTI", ["gti", "golf"]],
  ["Bugatti", "Tourbillon", "cars", "Bugatti Tourbillon"],
  ["Koenigsegg", "Jesko", "cars", "Koenigsegg Jesko"],
  ["Hyundai", "Tucson", "cars", "Hyundai Tucson"],
  ["Kia", "Sportage", "cars", "Kia Sportage"],

  // ── Electric
  ["Tesla", "Model S Plaid", "electric", "Tesla Model S", ["model s", "plaid"], true],
  ["Tesla", "Model 3", "electric", "Tesla Model 3"],
  ["Tesla", "Model Y", "electric", "Tesla Model Y"],
  ["Tesla", "Cybertruck", "electric", "Tesla Cybertruck"],
  ["Porsche", "Taycan", "electric", "Porsche Taycan", ["taycan turbo s"]],
  ["Lucid", "Air", "electric", "Lucid Air", ["lucid air sapphire"]],
  ["Rivian", "R1S", "electric", "Rivian R1S"],
  ["Rivian", "R1T", "electric", "Rivian R1T"],
  ["BMW", "iX", "electric", "BMW iX"],
  ["BMW", "i7", "electric", "BMW 7 Series (G70)", ["bmw i7"]],
  ["Mercedes-Benz", "EQS", "electric", "Mercedes-Benz EQS"],
  ["Hyundai", "Ioniq 5", "electric", "Hyundai Ioniq 5", ["ioniq 5 n"]],
  ["Kia", "EV9", "electric", "Kia EV9"],
  ["BYD", "Seal", "electric", "BYD Seal"],
  ["Rolls-Royce", "Spectre", "electric", "Rolls-Royce Spectre"],
  ["Polestar", "2", "electric", "Polestar 2"],
  ["Audi", "e-tron GT", "electric", "Audi e-tron GT", ["rs e-tron gt"]],
  ["Xiaomi", "SU7", "electric", "Xiaomi SU7"],
  ["Rimac", "Nevera", "electric", "Rimac Nevera"],
  ["Ford", "Mustang Mach-E", "electric", "Ford Mustang Mach-E", ["mach e"]],
  ["Volkswagen", "ID.4", "electric", "Volkswagen ID.4", ["id4"]],

  // ── Motorcycles
  ["Ducati", "Panigale V4", "motorcycles", "Ducati Panigale V4", ["panigale", "v4s", "panigale v4 s"], true],
  ["BMW", "S 1000 RR", "motorcycles", "BMW S1000RR", ["s1000rr", "s1000 rr"]],
  ["Kawasaki", "Ninja H2", "motorcycles", "Kawasaki Ninja H2", ["h2", "h2r"]],
  ["Yamaha", "YZF-R1", "motorcycles", "Yamaha YZF-R1", ["r1", "r1m"]],
  ["Honda", "CBR1000RR-R Fireblade", "motorcycles", "Honda CBR1000RR", ["fireblade", "cbr1000rr"]],
  ["Suzuki", "Hayabusa", "motorcycles", "Suzuki Hayabusa", ["busa", "gsx1300r"]],
  ["Triumph", "Speed Triple 1200 RS", "motorcycles", "Triumph Speed Triple", ["speed triple"]],
  ["KTM", "1390 Super Duke R", "motorcycles", undefined, ["super duke", "1290 super duke"]],
  ["Honda", "Africa Twin", "motorcycles", "Honda Africa Twin", ["crf1100l"]],
  ["BMW", "R 1300 GS", "motorcycles", undefined, ["r1300gs", "gs 1300", "r 1250 gs"]],
  ["Harley-Davidson", "Street Glide", "motorcycles", undefined, ["street glide", "harley"]],
  ["Royal Enfield", "Classic 350", "motorcycles", undefined, ["classic 350", "bullet"]],
  ["Yamaha", "MT-09", "motorcycles", "Yamaha MT-09", ["mt09", "fz-09"]],
  ["Kawasaki", "Z900", "motorcycles", "Kawasaki Z900"],
  ["Ducati", "Monster", "motorcycles", "Ducati Monster"],
  ["Zero", "SR/F", "motorcycles", undefined, ["zero srf", "zero sr f"]],
  ["LiveWire", "One", "motorcycles", "LiveWire One", ["livewire"]],

  // ── Trucks
  ["MAN", "TGX", "trucks", "MAN TGX", ["man tgx"], true],
  ["Volvo", "FH16", "trucks", "Volvo FH", ["fh", "volvo fh"]],
  ["Scania", "R-series", "trucks", "Scania R-series", ["scania r", "r 500", "r500"]],
  ["Mercedes-Benz", "Actros", "trucks", "Mercedes-Benz Actros"],
  ["DAF", "XF", "trucks", "DAF XF"],
  ["Kenworth", "W990", "trucks", undefined, ["w990"]],
  ["Peterbilt", "579", "trucks", "Peterbilt 579"],
  ["Freightliner", "Cascadia", "trucks", "Freightliner Cascadia"],
  ["Tesla", "Semi", "trucks", "Tesla Semi"],
  ["Iveco", "S-Way", "trucks", undefined, ["sway"]],
  ["Ford", "F-150", "trucks", "Ford F-Series", ["f150", "f 150", "raptor", "f-150 raptor"], true],
  ["Ram", "1500", "trucks", "Ram pickup", ["ram 1500", "dodge ram"]],
  ["Chevrolet", "Silverado", "trucks", "Chevrolet Silverado"],
  ["Toyota", "Hilux", "trucks", "Toyota Hilux"],
  ["Toyota", "Tundra", "trucks", "Toyota Tundra"],
  ["Isuzu", "D-Max", "trucks", "Isuzu D-Max", ["dmax"]],

  // ── Private jets
  ["Gulfstream", "G700", "jets", "Gulfstream G700", ["g700"], true],
  ["Gulfstream", "G650ER", "jets", "Gulfstream G650", ["g650", "g650er"]],
  ["Gulfstream", "G800", "jets", "Gulfstream G800", ["g800"]],
  ["Bombardier", "Global 7500", "jets", "Bombardier Global 7500", ["global 7500"], true],
  ["Bombardier", "Global 8000", "jets", "Bombardier Global 8000", ["global 8000"]],
  ["Bombardier", "Challenger 3500", "jets", "Bombardier Challenger 300", ["challenger 350", "challenger 3500"]],
  ["Dassault", "Falcon 8X", "jets", "Dassault Falcon 8X", ["falcon 8x"]],
  ["Dassault", "Falcon 10X", "jets", "Dassault Falcon 10X", ["falcon 10x"]],
  ["Embraer", "Phenom 300E", "jets", "Embraer Phenom 300", ["phenom 300"]],
  ["Embraer", "Praetor 600", "jets", "Embraer Praetor 600", ["praetor"]],
  ["Cessna", "Citation Longitude", "jets", "Cessna Citation Longitude", ["longitude"]],
  ["Honda Aircraft", "HondaJet Elite II", "jets", "Honda HA-420 HondaJet", ["hondajet", "ha-420"]],
  ["Pilatus", "PC-24", "jets", "Pilatus PC-24", ["pc24"]],
  ["Cirrus", "Vision Jet", "jets", "Cirrus Vision SF50", ["sf50", "vision jet"]],
  ["Boeing", "Business Jet", "jets", "Boeing Business Jet", ["bbj"]],

  // ── Boats & yachts
  ["Sunseeker", "Predator 65", "yachts", undefined, ["sunseeker predator", "predator"], true],
  ["Sunseeker", "Ocean 182", "yachts", undefined, ["ocean 182"]],
  ["Azimut", "Grande 27M", "yachts", undefined, ["azimut grande"]],
  ["Riva", "88' Folgore", "yachts", undefined, ["riva folgore", "folgore"]],
  ["Riva", "Aquarama", "yachts", "Riva Aquarama", ["aquarama"]],
  ["Princess", "Y85", "yachts", undefined, ["princess y85"]],
  ["Ferretti", "720", "yachts", undefined, ["ferretti 720"]],
  ["Pershing", "GTX116", "yachts", undefined, ["gtx116"]],
  ["Benetti", "Oasis 40M", "yachts", undefined, ["benetti oasis"]],
  ["Sanlorenzo", "SX88", "yachts", undefined, ["sx88"]],
  ["Sea Ray", "Sundancer 370", "yachts", undefined, ["sundancer"]],
  ["Boston Whaler", "420 Outrage", "yachts", undefined, ["outrage 420"]],
  ["Beneteau", "Oceanis 46.1", "yachts", undefined, ["oceanis"]],
  ["Lagoon", "46", "yachts", undefined, ["lagoon catamaran"]],
  ["Wally", "WallyWhy200", "yachts", undefined, ["wallywhy"]],
];

export const CATALOG: CatalogEntry[] = RAW.map(([brand, model, category, wiki, aliases, featured]) => {
  const name = `${brand} ${model}`;
  return { slug: slugify(name), name, brand, model, category, wiki, aliases, featured };
});

export const CATALOG_BY_SLUG = new Map(CATALOG.map((e) => [e.slug, e]));

/** Brands with a Wikipedia article for manufacturer profiles. */
export const BRAND_WIKI: Record<string, string> = {
  "Mercedes-Benz": "Mercedes-Benz",
  BMW: "BMW",
  Toyota: "Toyota",
  Porsche: "Porsche",
  Ferrari: "Ferrari",
  Lamborghini: "Lamborghini",
  "Rolls-Royce": "Rolls-Royce Motor Cars",
  Bentley: "Bentley",
  "Aston Martin": "Aston Martin",
  McLaren: "McLaren Automotive",
  "Land Rover": "Land Rover",
  Honda: "Honda",
  Ford: "Ford Motor Company",
  Chevrolet: "Chevrolet",
  Audi: "Audi",
  Nissan: "Nissan",
  Jeep: "Jeep",
  Lexus: "Lexus",
  Mazda: "Mazda",
  Volkswagen: "Volkswagen",
  Bugatti: "Bugatti Automobiles",
  Koenigsegg: "Koenigsegg",
  Hyundai: "Hyundai Motor Company",
  Kia: "Kia",
  Tesla: "Tesla, Inc.",
  Lucid: "Lucid Motors",
  Rivian: "Rivian",
  BYD: "BYD Auto",
  Polestar: "Polestar",
  Xiaomi: "Xiaomi",
  Rimac: "Rimac Automobili",
  Ducati: "Ducati",
  Kawasaki: "Kawasaki Motors",
  Yamaha: "Yamaha Motor Company",
  Suzuki: "Suzuki",
  Triumph: "Triumph Motorcycles",
  KTM: "KTM",
  "Harley-Davidson": "Harley-Davidson",
  "Royal Enfield": "Royal Enfield",
  Zero: "Zero Motorcycles",
  LiveWire: "LiveWire Group",
  MAN: "MAN Truck & Bus",
  Volvo: "Volvo Trucks",
  Scania: "Scania AB",
  DAF: "DAF Trucks",
  Kenworth: "Kenworth",
  Peterbilt: "Peterbilt",
  Freightliner: "Freightliner Trucks",
  Iveco: "Iveco",
  Ram: "Ram Trucks",
  Isuzu: "Isuzu Motors",
  Gulfstream: "Gulfstream Aerospace",
  Bombardier: "Bombardier Aviation",
  Dassault: "Dassault Aviation",
  Embraer: "Embraer",
  Cessna: "Cessna",
  "Honda Aircraft": "Honda Aircraft Company",
  Pilatus: "Pilatus Aircraft",
  Cirrus: "Cirrus Aircraft",
  Boeing: "Boeing",
  Sunseeker: "Sunseeker",
  Azimut: "Azimut Yachts",
  Riva: "Riva (boat builder)",
  Princess: "Princess Yachts",
  Ferretti: "Ferretti Group",
  Pershing: "Pershing (yachts)",
  Benetti: "Benetti",
  Sanlorenzo: "Sanlorenzo",
  "Sea Ray": "Sea Ray",
  "Boston Whaler": "Boston Whaler",
  Beneteau: "Beneteau",
  Lagoon: "Lagoon Catamaran",
  Wally: "Wally Yachts",
};

export const BRANDS = Array.from(new Set(CATALOG.map((e) => e.brand))).sort();

export function brandSlug(brand: string) {
  return slugify(brand);
}

export function brandFromSlug(slug: string): string | null {
  return BRANDS.find((b) => slugify(b) === slug) ?? null;
}
