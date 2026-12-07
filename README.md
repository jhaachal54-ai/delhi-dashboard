# NETRA — NCR Events, Transit, Rain & Air

**NETRA** (नेत्र, Sanskrit for "the eye") is a real-time city guide for **Delhi**,
built with Next.js (App Router) + TypeScript.
It pulls **live public data** and is designed to handle the messiness of real feeds —
missing fields, outages, bogus coordinates, and sparse results — gracefully.

## Pages

| Page | What's on it |
|------|--------------|
| `/` Home | "Should I head out?" live score · **Plan Your Visit** (pick a tourist place + your nearest metro station & bus hub → metro line/interchange route, direct bus routes, events nearby, famous restaurants) · 14 curated tourist-place cards |
| `/weather` | Live weather, air-quality gauge, 7-day AQI & temperature trend |
| `/events` | All live local events + famous restaurants grouped by area |
| `/transport` | Bus route explorer (every DTC/DIMTS route & stop) + Delhi Metro network with operating status |
| `/plans` | Day-out itineraries (Old Delhi, Lutyens' Delhi, Sufi gardens…) with metro hops and local tips |

The metro journey planner covers the **full DMRC network — all 262 stations, 11 lines**
(generated from the official DMRC GTFS into `src/data/metroNetwork.json`), routing
station-by-station with transfer penalties, platform-signage directions ("towards X")
and stop counts, including branch lines and interchange walkways. The bus finder looks for **direct routes** with a stop within ~1.2 km
of both your hub and the destination, naming the boarding/alighting stops, stop count and
fare. It and the bus route explorer run on the official OTD static GTFS, extracted into
`src/data/busRoutePaths.json` and `src/data/busStops.json` — no API key or live feed.
Regenerate them with the scripts in `scripts/` if DTC renumbers routes.

The planner also offers **bus → metro trips** (a bus to the nearest useful metro
station, then the metro on), the **last train you can still catch** (worked
backwards through every interchange from the DMRC timetable), an **"air on your
trip"** comparison of minutes spent outdoors on each option at the current AQI,
and **saved trips & buses** in My Delhi with a heads-up when air or rain changes
the plan. Bus **frequency and first/last bus** appear once
`node scripts/gen-bus-frequency.mjs` has been run against the bus GTFS (it writes
`src/data/busFrequency.json`, empty by default). A service worker precaches the
planner, transport page and bus route index so they keep working offline. Tourist places & restaurants are curated reference data.

## Data feeds

| Panel | Source | Key needed |
|-------|--------|------------|
| 🚌 Bus routes & stops | [Delhi Open Transit Data](https://otd.delhi.gov.in) static GTFS, bundled in `src/data/` | None |
| 🎫 Local events | [Real-Time Events Search (RapidAPI)](https://rapidapi.com) — Google Events aggregate | Free key |
| 🌫️ Air quality | [Open‑Meteo Air Quality](https://open-meteo.com) | None |
| 🌡️ Weather | [Open‑Meteo Forecast](https://open-meteo.com) | None |
| 📰 City Pulse news | Delhi-section RSS of The Hindu, Hindustan Times, Indian Express (GNews as optional backup) | None |

**Air quality, weather and buses work with zero setup.** Panels that need a key show
clearly-labelled sample data until you add API keys, then switch to live automatically.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000

## Enable flights, trains & news (optional)

1. Copy the env template:
   ```bash
   cp .env.local.example .env.local
   ```
2. Get free keys:
   - **RAPIDAPI_KEY** — sign up at https://rapidapi.com, subscribe to "Real-Time Events Search" (Basic/free), copy the *X-RapidAPI-Key*
3. Paste them into `.env.local` and restart `npm run dev`.

`.env.local` is git-ignored — never commit real keys.

## How the "messy data" handling works

- Every API route returns a consistent envelope (`status: live | sample | error`)
  and upstream calls have hard timeouts, so one slow/broken feed never freezes the UI.
- Polling pauses when the browser tab is hidden.

## Project layout

```
src/
  app/
    api/*/route.ts                               server-side feed proxies + bus lookups
    page.tsx, layout.tsx, globals.css
  components/                                    dashboard + panels (client)
  lib/                                           config, types, http + polling helpers
```
