import { NextResponse } from "next/server";
import { fetchWithTimeout } from "@/lib/http";
import { readFresh, readStale, write } from "@/lib/serverCache";
import type { ApiEnvelope, TrainItem, TrainsData } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cache the board for an hour so the IRCTC free tier isn't exhausted.
const CACHE_TTL_MS = 60 * 60_000;

// IRCTC data on RapidAPI (irctc1.p.rapidapi.com) — same RAPIDAPI_KEY as events,
// needs its own subscription. Until subscribed we serve a sample board for
// New Delhi (NDLS).
const RAPID_HOST = "irctc1.p.rapidapi.com";

// Widest window the endpoint supports; more window = more trains on the board.
const WINDOW_HOURS = 8;
const MAX_PER_LIST = 24;

export async function GET() {
  const cached = readFresh<TrainsData>("trains", CACHE_TTL_MS);
  if (cached) return NextResponse.json(migrate(cached));
  const envelope = await build();
  write("trains", envelope);
  return NextResponse.json(envelope);
}

// "HH:MM" or null — the feed emits junk like "37:20" and placeholder "00:00"
// on legs that don't apply (e.g. the "departure" of a terminating train).
function validTime(s: unknown): string | null {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : null;
}

// Strip service-type words so "Darbhanga Clone Humsafar Special" → "Darbhanga".
function cleanPlace(s: string): string {
  return s
    .replace(
      /\b(Clone|Humsafar|Tejas|Rajdhani|Shatabdi|Duronto|Vande Bharat|Superfast|SF|Express|Special|Local|Spl|IRCTC|Jn\.?)\b/gi,
      ""
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

function prettyType(t: unknown): string {
  const type = String(t ?? "").toUpperCase();
  if (type === "SUBURBAN") return "Local";
  return type ? type.charAt(0) + type.slice(1).toLowerCase() : "Scheduled";
}

async function build(): Promise<ApiEnvelope<TrainsData>> {
  const key = process.env.RAPIDAPI_KEY;
  if (key) {
    try {
      const url = `https://${RAPID_HOST}/api/v3/getLiveStation?fromStationCode=NDLS&hours=${WINDOW_HOURS}`;
      const res = await fetchWithTimeout(url, {
        timeoutMs: 9000,
        headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": RAPID_HOST },
      });
      if (!res.ok) throw new Error(`IRCTC responded ${res.status}`);
      const j = await res.json();
      const list: any[] = Array.isArray(j?.data) ? j.data : [];

      // The endpoint is a timetable of every train calling at NDLS in the
      // window (no live delay or platform). Names read "ORIGIN - DESTINATION
      // <type>", so direction comes from which side New Delhi is on:
      //   "New Delhi - X"  → originates here (departure only)
      //   "X - New Delhi"  → terminates here (arrival only)
      //   anything else    → passes through (on both boards, like real ones)
      const arrivals: TrainItem[] = [];
      const departures: TrainItem[] = [];
      for (const t of list) {
        const name: string = t?.trainName ?? "—";
        const number = String(t?.trainNumber ?? "—");
        const status = prettyType(t?.trainType);
        const arr = validTime(t?.arrivalTime);
        const dep = validTime(t?.departureTime);
        const parts = name.split(" - ");
        const originatesHere = /^new delhi\b/i.test(name);
        const terminatesHere = /-\s*new delhi\b/i.test(name);
        const origin = parts.length > 1 ? cleanPlace(parts[0]) : "";
        const dest = parts.length > 1 ? cleanPlace(parts[1]) : "";

        if (arr && !originatesHere) {
          arrivals.push({ number, name, place: origin, time: arr, platform: null, status });
        }
        if (dep && !terminatesHere) {
          departures.push({ number, name, place: dest, time: dep, platform: null, status });
        }
      }

      if (arrivals.length + departures.length === 0) throw new Error("no trains");
      return {
        status: "live",
        source: `IRCTC · New Delhi (NDLS) · next ${WINDOW_HOURS}h`,
        fetchedAt: new Date().toISOString(),
        data: {
          station: "New Delhi (NDLS)",
          arrivals: arrivals.slice(0, MAX_PER_LIST),
          departures: departures.slice(0, MAX_PER_LIST),
        },
      };
    } catch {
      /* fall through to last-good or sample */
    }
  }
  const stale = readStale<TrainsData>("trains");
  if (stale && stale.status === "live") {
    return {
      ...migrate(stale),
      note: "Showing the last live board — upstream is unavailable right now.",
    };
  }
  return {
    status: "sample",
    source: "IRCTC · New Delhi (NDLS)",
    fetchedAt: new Date().toISOString(),
    note: key
      ? "Subscribe your RapidAPI key to an IRCTC API to see the live board — showing a sample."
      : "Add a RapidAPI key subscribed to an IRCTC API to see the live board — showing a sample.",
    data: sampleTrains(),
  };
}

// Envelopes cached before the arrivals/departures split have a flat `trains`
// list — reshape them so the last-good fallback keeps working.
function migrate(env: ApiEnvelope<TrainsData>): ApiEnvelope<TrainsData> {
  const legacy = (env.data as unknown as { trains?: (TrainItem & { departs?: string; to?: string })[] })
    .trains;
  if (!legacy) return env;
  const departures: TrainItem[] = legacy
    // Terminating trains ("X - New Delhi") were mislabelled as departures with
    // placeholder times in the old shape — drop them rather than show junk.
    .filter((t) => !/-\s*new delhi\b/i.test(t.name))
    .map((t) => ({
      number: t.number,
      name: t.name,
      place: cleanPlace(t.place ?? t.to ?? ""),
      time: t.time ?? t.departs ?? "—",
      platform: t.platform,
      status: t.status,
    }));
  return { ...env, data: { station: env.data.station, arrivals: [], departures } };
}

function sampleTrains(): TrainsData {
  return {
    station: "New Delhi (NDLS)",
    arrivals: [
      { number: "12952", name: "Mumbai Rajdhani", place: "Mumbai Central", time: "10:55", platform: "3", status: "On time" },
      { number: "12310", name: "Rajendra Nagar Tejas Rajdhani", place: "Patna", time: "11:30", platform: "7", status: "On time" },
      { number: "12030", name: "Amritsar Shatabdi", place: "Amritsar", time: "13:45", platform: "1", status: "Delayed 10m" },
      { number: "12004", name: "Lucknow Shatabdi", place: "Lucknow", time: "14:20", platform: "4", status: "On time" },
      { number: "12426", name: "Jammu Rajdhani", place: "Jammu Tawi", time: "15:05", platform: "6", status: "On time" },
    ],
    departures: [
      { number: "12951", name: "Mumbai Rajdhani", place: "Mumbai Central", time: "16:25", platform: "5", status: "On time" },
      { number: "12002", name: "Bhopal Shatabdi", place: "Bhopal (Rani Kamlapati)", time: "16:00", platform: "1", status: "On time" },
      { number: "12259", name: "Sealdah Duronto", place: "Sealdah", time: "16:40", platform: "9", status: "Delayed 15m" },
      { number: "12015", name: "Ajmer Shatabdi", place: "Ajmer", time: "16:50", platform: "3", status: "On time" },
      { number: "12417", name: "Prayagraj Express", place: "Prayagraj Jn", time: "17:10", platform: "12", status: "On time" },
      { number: "12303", name: "Poorva Express", place: "Howrah", time: "17:35", platform: "8", status: "On time" },
    ],
  };
}
