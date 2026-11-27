# MOTLY — every machine, understood

MOTLY is a premium, AI-powered discovery platform for **cars, electric cars, motorcycles, trucks, private jets and boats & yachts**. Search anything — by name, year or a plain-English description — and get a sourced profile: specifications, production countries, prices, an evidence-based **MOTLY AI rating**, and where to buy near any ZIP code, postal code or city.

Cream, black and gold — a cream light theme and a black dark theme, with a circular gold-ring reveal when you switch between them, a gold sheen on the wordmark, and a signature motion for every category (the car drives off, the EV charges, the bike wheelies, the truck rumbles, the jet takes off, the yacht rides a wave). Mobile, tablet and desktop; all motion respects “reduce motion”.

---

## The rule MOTLY is built on: never invent data

Every fact on a profile carries its **source and date**. If MOTLY can't verify something, it shows **“Not available”** instead of guessing.

- **Official & reference data** is fetched directly from public APIs (EPA, NHTSA, Wikipedia/Wikidata, ECB, OpenStreetMap).
- **MOTLY AI research** (Claude with web search) runs in two steps: it researches the web, then extracts structured facts where **every fact must cite one of the pages it actually retrieved**. MOTLY then verifies those citations in code and **discards any fact, price, cost or rating evidence that doesn't point to a retrieved page**. The profile shows how many candidate facts were discarded.
- Prices are labelled **Official / Dealer / Market estimate / Auction / Outdated** (older than two years), always in the original currency with an ECB-rate conversion beside it.
- MOTLY AI ratings are clearly marked as independent AI assessments, not manufacturer ratings. A dimension with no verifiable evidence is left unscored, and the overall score is shown as *provisional* when fewer than four dimensions can be scored.
- Sellers come from OpenStreetMap. MOTLY never claims a dealer is “authorized”; it says the business *lists* the brand and points you to the manufacturer to confirm.
- Trending and popular searches are computed from real member activity only.

## Features

| Area | What's included |
|---|---|
| Welcome | Animated logo intro (once per session, respects reduced motion), category cards with Wikimedia photos |
| Auth | Email + password (scrypt), Google sign-in (OAuth + PKCE), forgot/reset password by email, DB-backed sessions, rate limiting, sign out everywhere, delete account |
| Home | AI search bar with autocomplete, categories, featured, trending (7-day views), popular searches (30 days), recently viewed, recommendations, machine news |
| Search | Catalog fuzzy search, year detection (“G-Wagon 2025”), Wikipedia discovery for anything not in the catalog, natural-language search via MOTLY AI (“quiet electric SUV with 7 seats”) |
| Machine profile | Basic info, category-specific specs (cars / EVs / motorcycles / trucks / jets / yachts), EPA data, NHTSA safety ratings & recalls, prices (starting, market, new/used ranges, by trim, by year, history chart, ownership costs), MOTLY AI rating + verdict, where to buy, member reviews, news, ownership guide, sources & freshness |
| Where to buy | ZIP / postal code (30+ countries in the selector, any country via city search), city or current location; nearby dealers, brokers & boat/aircraft sellers on a map with distance, contact, hours and directions; filters for distance, seller type, condition and price; optional live listings with prices and photos (MarketCheck); local + global marketplaces |
| Compare | Up to four machines side by side, best-in-row highlighting, AI recommendation (best overall, value, performance, comfort, specific needs) |
| Personal | Favorites, collections, search history, price alerts, new-model alerts, notifications |
| Preferences | Currency selector (28 currencies, ECB rates), light / dark / system theme |
| Sharing | Public share card `/s/<machine>` with Open Graph preview; full profile behind sign-in |
| Brands | Manufacturer profiles: Wikipedia summary, Wikidata facts (founded, HQ, founders, parent), MOTLY models, NHTSA model catalogue, news |

## Data sources

| Source | Used for | Key needed |
|---|---|---|
| Anthropic Claude (web search + web fetch) | Specs, prices, variants, production countries, availability, AI rating, verdict, guide, NL search, comparisons | `ANTHROPIC_API_KEY` |
| U.S. EPA / DOE — fueleconomy.gov | Engine, transmission, drivetrain, fuel economy, EV range & charging (US market) | No |
| U.S. NHTSA — Safety Ratings, Recalls, vPIC | 5-star crash ratings, recalls, model catalogues, new-model detection | No |
| Wikipedia + Wikidata | Summaries, photos (Wikimedia Commons), manufacturer, country of origin, production location, dimensions, brand facts | No |
| European Central Bank (via Frankfurter) | Currency conversion | No |
| Zippopotam.us + OpenStreetMap Nominatim | ZIP/postal code and city geocoding | No |
| OpenStreetMap Overpass API | Nearby dealers, brokers, boat and aircraft sellers | No |
| Google News RSS | Machine and brand headlines (links to publishers) | No |
| MarketCheck (optional) | Live car listings with price, mileage, photos, dealer | `MARKETCHECK_API_KEY` |

## Quick start

```bash
npm install
cp .env.example .env.local     # add ANTHROPIC_API_KEY (and Google/SMTP if you want them)
npm run dev                     # http://localhost:3000
```

The SQLite database is created automatically at `data/motly.db`. In development, password-reset emails are printed to the server log when SMTP isn't configured.

## Deploy (Vercel + Turso)

1. Create a database on [Turso](https://turso.tech) (free tier is fine) and copy its URL and token.
2. Import the repo into Vercel and set the environment variables from `.env.example` — at minimum `APP_URL`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `ANTHROPIC_API_KEY`, `CRON_SECRET`.
3. Add `<APP_URL>/api/auth/google/callback` as an authorized redirect URI in your Google OAuth client.
4. `vercel.json` schedules the alerts job daily. The AI build route sets `maxDuration = 300` seconds.
5. For production traffic, set `NEXT_PUBLIC_MAP_TILE_URL` to a tile provider you have an account with (OpenStreetMap's own tile servers are for light use only).

The app is a standard Next.js server, so any Node 20+ host works (`npm run build && npm start`). A local `file:` database only persists on hosts with a persistent disk.

## Architecture

- **Next.js 16** (App Router, React 19, Turbopack) + **TypeScript** + **Tailwind CSS v4**, Geist type.
- **libSQL / SQLite** via `@libsql/client` — schema in `src/lib/db.ts`, created on first run.
- `src/lib/sources/*` — one adapter per public data source, all cached in the database (`kv_cache`) with sensible TTLs and short negative caching so a slow upstream never stalls pages.
- `src/lib/ai/*` — Claude integration: `research.ts` (web research → structured JSON → citation verification → weighted scoring), `intent.ts` (natural-language search), `compare.ts` (recommendations). Uses `claude-opus-5-5` by default (`MOTLY_AI_MODEL` to change) with server-side refusal fallbacks enabled.
- `src/app/api/machines/[slug]/build` streams build progress (NDJSON) so the profile page shows live steps; profiles are cached for 30 days and shared by all members, so each machine is researched once.
- `src/proxy.ts` gates the app (Next 16's renamed middleware); every page and API route re-checks the session in the database.
- Rate limits: sign-in, sign-up, password reset, AI builds (20/hour/member), NL search, geocoding and dealer search.

## Costs

Each **new** machine profile costs one Claude research run: up to 8 web searches (billed per 1,000 searches) plus model tokens for the research and extraction calls — expect tens of cents per profile on Opus 5.5, then it's cached for every member for 30 days. Measure real numbers in the Anthropic Console before launch. Natural-language searches and comparisons are cached too. Watch usage in the Anthropic Console and adjust `MOTLY_AI_MODEL` or the per-member hourly limit in `src/app/api/machines/[slug]/build/route.ts` if needed.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # TypeScript check
```

## Tests

```bash
npm run test:ai       # MOTLY AI pipeline with a mocked Claude client (no key, no network)
npm run test:e2e      # full browser walk-through; needs the app running and Playwright installed
npm run test:visual   # screenshots of theme + category animations mid-motion
```

Browser tests use Playwright (`npm i -D playwright && npx playwright install chromium` on your machine). For the password-reset step, start the server with `MAIL_LOG=1`, write its output to a file, and pass it as `MOTLY_SERVER_LOG=<file>`.
