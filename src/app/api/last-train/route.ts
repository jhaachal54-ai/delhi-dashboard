import { NextResponse } from "next/server";
import timetable from "@/data/metroTimetable.json";

export const runtime = "nodejs";

const TT = timetable as Record<string, Record<string, number[]>>;
const TRANSFER_MIN = 4;

interface Leg {
  line: string; // line key, or "walk"
  board: string;
  towards: string | null;
  minutes: number;
}

const fmt = (m: number) => {
  const d = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`;
};

// Latest departure from the first station that still makes every
// interchange, worked backwards from the last train of the final leg.
// GET /api/last-train?legs=[{line,board,towards,minutes},...]
export async function GET(req: Request) {
  let legs: Leg[];
  try {
    legs = JSON.parse(new URL(req.url).searchParams.get("legs") ?? "[]");
    if (!Array.isArray(legs) || legs.length === 0) throw new Error();
  } catch {
    return NextResponse.json({ error: "legs required" }, { status: 400 });
  }

  let arriveBy = Infinity;
  let firstDep: number | null = null;
  for (let i = legs.length - 1; i >= 0; i--) {
    const leg = legs[i];
    if (leg.line === "walk") {
      if (Number.isFinite(arriveBy)) arriveBy -= leg.minutes;
      continue;
    }
    const deps = TT[leg.board]?.[`${leg.line}|${leg.towards}`];
    if (!deps || deps.length === 0) {
      return NextResponse.json({ last: null, reason: "no timetable for this leg" });
    }
    let best: number | null = null;
    for (const d of deps) {
      if (d + leg.minutes <= arriveBy && (best == null || d > best)) best = d;
    }
    if (best == null) return NextResponse.json({ last: null, reason: "connection not possible" });
    firstDep = best;
    arriveBy = best - TRANSFER_MIN;
  }

  return NextResponse.json(
    { last: firstDep != null ? fmt(firstDep) : null, minutes: firstDep, from: legs.find((l) => l.line !== "walk")?.board ?? null },
    { headers: { "Cache-Control": "public, max-age=3600" } }
  );
}
