import { NextResponse } from "next/server";
import { busFare } from "@/lib/busFares";
import { busFrequency } from "@/lib/busFrequency";
import { ROUTE_COUNT, routeIndex, routesNear, routeStops, STOP_COUNT } from "@/lib/busNetwork";

export const runtime = "nodejs";

const CACHE = { "Cache-Control": "public, max-age=300, s-maxage=86400" };

// Static bus network lookups (OTD GTFS extract):
//   ?route=534        -> ordered stops of that bus number
//   ?lat=..&lng=..    -> routes stopping near a point
//   ?summary=1        -> route and stop counts
//   (no params)       -> index of every route for search
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const route = searchParams.get("route");
  if (route != null) {
    const stops = routeStops(route);
    return NextResponse.json(
      { route, stops, path: stops?.map((s) => [s.lat, s.lng]) ?? null, fare: busFare(route), freq: busFrequency(route) },
      { headers: CACHE }
    );
  }
  if (searchParams.has("summary")) {
    return NextResponse.json({ routes: ROUTE_COUNT, stops: STOP_COUNT }, { headers: CACHE });
  }
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (searchParams.has("lat") && Number.isFinite(lat) && Number.isFinite(lng)) {
    return NextResponse.json({ routes: routesNear(lat, lng, 1, 12) });
  }
  return NextResponse.json({ routes: routeIndex(), stopCount: STOP_COUNT }, { headers: CACHE });
}
