import { NextResponse } from "next/server";
import { STATIONS } from "@/lib/metroRouting";
import { directionsFor } from "@/lib/timetable";

// One station's scheduled departures, for client widgets (e.g. "My Delhi").
// Static data, so browsers and CDNs may cache it for a day.
export async function GET(req: Request) {
  const station = new URL(req.url).searchParams.get("station") ?? "";
  if (!STATIONS[station]) {
    return NextResponse.json({ error: "Unknown station." }, { status: 404 });
  }
  return NextResponse.json(
    { station, directions: directionsFor(station) },
    { headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
