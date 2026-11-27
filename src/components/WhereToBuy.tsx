"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Globe, Loader2, LocateFixed, Mail, MapPin, Navigation, Phone, Search, Store } from "lucide-react";
import type { MapPoint } from "./DealerMap";

const DealerMap = dynamic(() => import("./DealerMap"), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });

type Geo = { lat: number; lon: number; label: string; countryCode: string | null };
type Seller = {
  id: string;
  name: string;
  kind: "brand_dealer" | "dealer" | "used_dealer" | "broker" | "marina";
  lat: number;
  lon: number;
  distanceKm: number;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  openingHours: string | null;
  osmUrl: string;
};
type Listing = {
  id: string;
  title: string;
  price: number | null;
  currency: string;
  miles: number | null;
  condition: "new" | "used" | "certified" | "unknown";
  url: string;
  photo: string | null;
  distanceMi: number | null;
  seller: { name: string; city: string | null; state: string | null; phone: string | null; website: string | null; lat: number | null; lon: number | null };
};
type Marketplace = { name: string; domain: string; type: string; local: boolean; searchUrl: string; homeUrl: string };
type Result = {
  sellers: Seller[] | null;
  sellersError: string | null;
  listings: Listing[] | null;
  listingsEnabled: boolean;
  marketplaces: Marketplace[];
  officialSite: string | null;
  retrievedAt: string;
};

const KIND: Record<Seller["kind"], string> = {
  brand_dealer: "Brand-listed dealer",
  dealer: "Dealer",
  used_dealer: "Used dealer",
  broker: "Broker",
  marina: "Marina",
};

const IMPERIAL = new Set(["us", "gb"]);

export function WhereToBuy({
  slug,
  year,
  brand,
  countries,
  fx,
  currency,
}: {
  slug: string;
  year: number | null;
  brand: string;
  countries: { code: string; name: string }[];
  fx: { rates: Record<string, number> } | null;
  currency: string;
}) {
  const [mode, setMode] = useState<"postal" | "city" | "device">("postal");
  const [country, setCountry] = useState("US");
  const [postal, setPostal] = useState("");
  const [city, setCity] = useState("");
  const [radius, setRadius] = useState(50);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [choices, setChoices] = useState<Geo[]>([]);
  const [busy, setBusy] = useState<"geo" | "search" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [type, setType] = useState<"all" | Seller["kind"]>("all");
  const [condition, setCondition] = useState<"all" | "new" | "used" | "certified">("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    try {
      const saved = JSON.parse(localStorage.getItem("motly-location") ?? "null") as Geo | null;
      if (saved?.lat) setGeo(saved);
      const c = localStorage.getItem("motly-country");
      if (c) setCountry(c);
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    if (!geo) return;
    try {
      localStorage.setItem("motly-location", JSON.stringify(geo));
    } catch {
      /* ignore */
    }
    void search(geo, radius);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, radius]);

  async function lookup(params: URLSearchParams) {
    setBusy("geo");
    setError(null);
    setChoices([]);
    try {
      const r = await fetch(`/api/geo?${params}`);
      const j = (await r.json()) as { results?: Geo[]; error?: string };
      if (!r.ok) throw new Error(j.error ?? "Location lookup failed");
      if (!j.results?.length) throw new Error("We couldn't find that location. Check the code or try a city name.");
      if (j.results.length > 1 && params.has("q")) setChoices(j.results);
      setGeo(j.results[0]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function search(g: Geo, r: number) {
    setBusy("search");
    setError(null);
    try {
      const p = new URLSearchParams({ lat: String(g.lat), lon: String(g.lon), radius: String(r), cc: g.countryCode ?? "" });
      if (year) p.set("year", String(year));
      const res = await fetch(`/api/machines/${slug}/sellers?${p}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Search failed");
      setResult(j as Result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const useDevice = () => {
    setMode("device");
    if (!navigator.geolocation) return setError("Your browser doesn't support location access.");
    setBusy("geo");
    navigator.geolocation.getCurrentPosition(
      (pos) => void lookup(new URLSearchParams({ lat: pos.coords.latitude.toFixed(5), lon: pos.coords.longitude.toFixed(5) })),
      () => {
        setBusy(null);
        setError("Location permission was denied. Enter a postal code or city instead.");
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  const imperial = IMPERIAL.has(geo?.countryCode ?? "");
  const dist = (km: number) => (imperial ? `${(km / 1.609).toFixed(km < 16 ? 1 : 0)} mi` : `${km.toFixed(km < 10 ? 1 : 0)} km`);

  const sellers = useMemo(() => (result?.sellers ?? []).filter((s) => type === "all" || s.kind === type), [result, type]);
  const listings = useMemo(() => {
    const max = Number(maxPrice);
    return (result?.listings ?? []).filter((l) => {
      if (condition !== "all" && l.condition !== condition) return false;
      if (max > 0 && l.price !== null) {
        const v = convert(l.price, l.currency);
        if (v !== null && v > max) return false;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, condition, maxPrice]);

  function convert(amount: number, from: string) {
    if (from === currency) return amount;
    const f = fx?.rates[from];
    const t = fx?.rates[currency];
    return f && t ? (amount / f) * t : null;
  }
  const fmt = (n: number, c: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

  const points: MapPoint[] = [
    ...sellers.map((s) => ({ id: s.id, lat: s.lat, lon: s.lon, title: s.name, sub: `${KIND[s.kind]} · ${dist(s.distanceKm)}`, highlight: s.kind === "brand_dealer" })),
    ...listings
      .filter((l) => l.seller.lat !== null && l.seller.lon !== null)
      .map((l) => ({ id: `l-${l.id}`, lat: l.seller.lat!, lon: l.seller.lon!, title: l.seller.name, sub: l.title })),
  ];

  return (
    <div>
      {/* Location input */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Location input">
          {[
            { k: "postal", label: "ZIP / postal code", icon: MapPin },
            { k: "city", label: "City or address", icon: Search },
          ].map(({ k, label, icon: I }) => (
            <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k as "postal" | "city")} className={`chip ${mode === k ? "border-ink bg-ink text-bg" : ""}`}>
              <I size={13} /> {label}
            </button>
          ))}
          <button type="button" onClick={useDevice} className={`chip ${mode === "device" ? "border-ink bg-ink text-bg" : ""}`}>
            <LocateFixed size={13} /> Use my location
          </button>
        </div>

        {mode === "postal" && (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                localStorage.setItem("motly-country", country);
              } catch {
                /* ignore */
              }
              void lookup(new URLSearchParams({ postal, country }));
            }}
          >
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="input sm:w-56" aria-label="Country">
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <input value={postal} onChange={(e) => setPostal(e.target.value)} placeholder="e.g. 90210, SW1A 1AA, 10115" className="input flex-1" aria-label="ZIP or postal code" required />
            <button className="btn-primary h-12" disabled={!!busy}>
              {busy === "geo" ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Find
            </button>
          </form>
        )}
        {mode === "city" && (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void lookup(new URLSearchParams({ q: city }));
            }}
          >
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Dubai, Munich, Monaco, Austin TX" className="input flex-1" aria-label="City or address" required />
            <button className="btn-primary h-12" disabled={!!busy}>
              {busy === "geo" ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Find
            </button>
          </form>
        )}

        {choices.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
            <span className="text-muted">Did you mean:</span>
            {choices.map((c) => (
              <button key={`${c.lat},${c.lon}`} type="button" onClick={() => setGeo(c)} className={`chip max-w-full truncate ${geo?.lat === c.lat ? "border-gold" : ""}`}>
                {c.label.split(",").slice(0, 3).join(",")}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4 text-[13px]">
          <label className="flex items-center gap-2">
            <span className="text-muted">Distance</span>
            <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="rounded-full border border-line bg-transparent px-3 py-1.5">
              {[10, 25, 50, 100, 150].map((r) => (
                <option key={r} value={r}>
                  {imperial ? `${Math.round(r / 1.609)} mi` : `${r} km`}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-muted">Seller type</span>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-full border border-line bg-transparent px-3 py-1.5">
              <option value="all">All</option>
              <option value="brand_dealer">{brand} dealers</option>
              <option value="dealer">Other dealers</option>
              <option value="used_dealer">Used dealers</option>
              <option value="broker">Brokers</option>
            </select>
          </label>
          {result?.listingsEnabled && (
            <>
              <label className="flex items-center gap-2">
                <span className="text-muted">Condition</span>
                <select value={condition} onChange={(e) => setCondition(e.target.value as typeof condition)} className="rounded-full border border-line bg-transparent px-3 py-1.5">
                  <option value="all">All</option>
                  <option value="new">New</option>
                  <option value="used">Used</option>
                  <option value="certified">Certified</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-muted">Max price</span>
                <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/[^0-9]/g, ""))} placeholder={currency} className="w-28 rounded-full border border-line bg-transparent px-3 py-1.5" inputMode="numeric" />
              </label>
            </>
          )}
          {geo && (
            <span className="ml-auto flex min-w-0 items-center gap-1.5 text-muted">
              <MapPin size={13} className="shrink-0 text-gold" /> <span className="truncate">{geo.label}</span>
            </span>
          )}
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[14px] text-danger">{error}</p>}

      {!geo && !busy && <p className="mt-6 text-[14px] text-muted">Enter a ZIP code, postal code or city — anywhere in the world — to see nearby sellers.</p>}
      {busy === "search" && (
        <div className="mt-6 flex items-center gap-2 text-[14px] text-muted">
          <Loader2 size={16} className="animate-spin text-gold" /> Searching mapped dealers{result?.listingsEnabled ? " and live listings" : ""}…
        </div>
      )}

      {result && geo && busy !== "search" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="order-2 space-y-6 lg:order-1">
            {listings.length > 0 && (
              <div>
                <p className="eyebrow mb-3">Live listings · MarketCheck</p>
                <ul className="space-y-3">
                  {listings.map((l) => {
                    const conv = l.price !== null ? convert(l.price, l.currency) : null;
                    return (
                      <li key={l.id} className="card flex gap-3 overflow-hidden p-3">
                        {l.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.photo} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" loading="lazy" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-20 w-28 shrink-0 rounded-lg bg-surface" />
                        )}
                        <div className="min-w-0 flex-1 text-[13px]">
                          <a href={l.url} target="_blank" rel="noopener noreferrer" className="line-clamp-1 text-[14px] font-medium hover:underline">
                            {l.title}
                          </a>
                          <p className="num mt-0.5 font-semibold">
                            {l.price !== null ? fmt(l.price, l.currency) : "Price on request"}
                            {conv !== null && l.currency !== currency && <span className="ml-1 font-normal text-muted">≈ {fmt(conv, currency)}</span>}
                          </p>
                          <p className="text-muted">
                            <span className="capitalize">{l.condition}</span>
                            {l.miles !== null && ` · ${l.miles.toLocaleString()} mi`}
                            {l.distanceMi !== null && ` · ${l.distanceMi.toFixed(0)} mi away`}
                          </p>
                          <p className="truncate text-muted">
                            {l.seller.name}
                            {l.seller.city && ` · ${l.seller.city}${l.seller.state ? `, ${l.seller.state}` : ""}`}
                            {l.seller.phone && (
                              <a href={`tel:${l.seller.phone}`} className="ml-2 text-ink hover:underline">
                                {l.seller.phone}
                              </a>
                            )}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div>
              <p className="eyebrow mb-3">Nearby sellers · OpenStreetMap</p>
              {result.sellersError && <p className="text-[14px] text-muted">{result.sellersError}</p>}
              {result.sellers && !sellers.length && (
                <p className="text-[14px] text-muted">No mapped sellers of this type within {dist(radius)}. Try a larger distance or the marketplaces below.</p>
              )}
              <ul className="space-y-3">
                {sellers.slice(0, 40).map((s) => (
                  <li
                    key={s.id}
                    className={`card p-4 text-[13px] transition-colors ${selected === s.id ? "border-gold" : ""}`}
                    onMouseEnter={() => setSelected(s.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium">{s.name}</p>
                        <p className={s.kind === "brand_dealer" ? "text-gold-ink" : "text-muted"}>{KIND[s.kind]}</p>
                      </div>
                      <span className="num shrink-0 font-medium">{dist(s.distanceKm)}</span>
                    </div>
                    {s.address && <p className="mt-2 text-muted">{s.address}</p>}
                    {s.openingHours && <p className="mt-1 text-muted">Hours: {s.openingHours}</p>}
                    <p className="mt-1 text-muted">Pricing & availability: contact seller</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a className="chip hover:border-gold" href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`} target="_blank" rel="noopener noreferrer">
                        <Navigation size={12} /> Directions
                      </a>
                      {s.phone && (
                        <a className="chip hover:border-gold" href={`tel:${s.phone.split(";")[0]}`}>
                          <Phone size={12} /> {s.phone.split(";")[0]}
                        </a>
                      )}
                      {s.website && (
                        <a className="chip hover:border-gold" href={s.website.startsWith("http") ? s.website : `https://${s.website}`} target="_blank" rel="noopener noreferrer">
                          <Globe size={12} /> Website
                        </a>
                      )}
                      {s.email && (
                        <a className="chip hover:border-gold" href={`mailto:${s.email}`}>
                          <Mail size={12} /> Email
                        </a>
                      )}
                      <a className="chip hover:border-gold" href={s.osmUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={12} /> Map record
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-muted">
                Seller details are maintained by OpenStreetMap contributors. “Brand-listed” means the business lists {brand} on OpenStreetMap — confirm authorized
                status with {brand}
                {result.officialSite ? (
                  <>
                    {" "}
                    (
                    <a href={result.officialSite} target="_blank" rel="noopener noreferrer" className="underline">
                      official site
                    </a>
                    )
                  </>
                ) : null}
                .
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div className="sticky top-24 h-[340px] overflow-hidden rounded-2xl border border-line lg:h-[520px]">
              <DealerMap center={[geo.lat, geo.lon]} points={points} dark={dark} selected={selected} onSelect={setSelected} />
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-10">
          <p className="eyebrow mb-3 flex items-center gap-2">
            <Store size={13} /> Marketplaces & brokers
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.marketplaces.map((m) => (
              <li key={m.name} className="card flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{m.name}</p>
                  <p className="text-[12px] text-muted">
                    {m.type === "broker" ? "Broker" : m.type === "auction" ? "Auction" : "Marketplace"} · {m.domain}
                    {m.local && <span className="ml-1 text-gold-ink">· serves your area</span>}
                  </p>
                </div>
                <a href={m.searchUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm shrink-0">
                  Search <ExternalLink size={13} />
                </a>
              </li>
            ))}
          </ul>
          {!result.listingsEnabled && (
            <p className="mt-3 text-[12px] text-muted">Marketplace links open a web search scoped to that site, so you see their current listings and prices directly.</p>
          )}
        </div>
      )}
    </div>
  );
}
