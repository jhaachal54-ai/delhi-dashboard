import { NextResponse } from "next/server";
import { HUB_BY_KEY } from "@/lib/busHubs";
import { busFrequency } from "@/lib/busFrequency";
import { busToMetroTrips, directMinutes, directRoutes, routesNear, WALK_KM } from "@/lib/busNetwork";
import { PLACE_BY_KEY } from "@/lib/places";
import type { BusConnectData } from "@/lib/types";

export const runtime = "nodejs";

// Direct bus routes from a hub to a tourist place, from the static OTD GTFS
// route/stop extract — no API key or live feed involved.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const hub = HUB_BY_KEY.get(searchParams.get("hub") ?? "");
  const place = PLACE_BY_KEY.get(searchParams.get("place") ?? "");
  if (!hub || !place) {
    return NextResponse.json({ error: "Unknown hub or place." }, { status: 400 });
  }

  const direct = directRoutes(hub.lat, hub.lng, place.lat, place.lng).map((m) => ({
    ...m,
    minutes: directMinutes(m),
    freq: busFrequency(m.route),
  }));
  const combo = busToMetroTrips(hub.lat, hub.lng, place.station).map((t) => ({
    ...t,
    freq: busFrequency(t.route),
  }));
  const data: BusConnectData = {
    hubName: hub.name,
    placeName: place.name,
    walkKm: WALK_KM,
    direct,
    combo,
    destStation: place.station,
    nearPlace: direct.length ? [] : routesNear(place.lat, place.lng, WALK_KM, 6),
  };
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" },
  });
}
