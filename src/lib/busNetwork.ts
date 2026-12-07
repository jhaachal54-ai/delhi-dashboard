// Server-side helpers over the static OTD bus GTFS extract (no API key, no
// network): ordered stop paths per painted bus number + every stop's name.
// Powers the bus finder (Plan Your Visit) and the bus route explorer.

import paths from "@/data/busRoutePaths.json";
import stops from "@/data/busStops.json";
import { busFare } from "./busFares";
import { haversineKm } from "./geo";
import type { RouteMatch, RouteStop } from "./types";

const PATHS = paths as unknown as Record<string, [number, number][]>;
const STOPS = stops as unknown as [string, number, number][];

// Path coordinates are the exact stop coordinates from the same GTFS, so a
// coordinate key recovers each stop's name.
const NAME_BY_COORD = new Map(STOPS.map(([name, lat, lng]) => [`${lat},${lng}`, name]));

export function stopName(lat: number, lng: number): string {
  return NAME_BY_COORD.get(`${lat},${lng}`) ?? "Unnamed stop";
}

// Max straight-line walk from a point to a stop on the route.
export const WALK_KM = 1.2;

export const ROUTE_COUNT = Object.keys(PATHS).length;
export const STOP_COUNT = STOPS.length;

export function routePath(route: string): [number, number][] | null {
  return PATHS[route] ?? null;
}

export function routeStops(route: string): RouteStop[] | null {
  const p = PATHS[route];
  if (!p) return null;
  return p.map(([lat, lng]) => ({ name: stopName(lat, lng), lat, lng }));
}

function pathKm(p: [number, number][], from: number, to: number): number {
  const [a, b] = from < to ? [from, to] : [to, from];
  let km = 0;
  for (let i = a; i < b; i++) km += haversineKm(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
  return km;
}

// Index + distance of the route's stop closest to a point.
function nearestOnPath(p: [number, number][], lat: number, lng: number) {
  let idx = -1;
  let km = Infinity;
  for (let i = 0; i < p.length; i++) {
    const d = haversineKm(lat, lng, p[i][0], p[i][1]);
    if (d < km) {
      km = d;
      idx = i;
    }
  }
  return { idx, km };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

// Direct routes with a stop within WALK_KM of both points. DTC routes run in
// both directions, so the stop order along the extracted trip doesn't matter.
export function directRoutes(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): RouteMatch[] {
  const out: (RouteMatch & { score: number })[] = [];
  for (const [route, p] of Object.entries(PATHS)) {
    const a = nearestOnPath(p, fromLat, fromLng);
    if (a.km > WALK_KM) continue;
    const b = nearestOnPath(p, toLat, toLng);
    if (b.km > WALK_KM || a.idx === b.idx) continue;
    const rideKm = pathKm(p, a.idx, b.idx);
    out.push({
      route,
      board: { name: stopName(p[a.idx][0], p[a.idx][1]), walkKm: r2(a.km) },
      alight: { name: stopName(p[b.idx][0], p[b.idx][1]), walkKm: r2(b.km) },
      stops: Math.abs(b.idx - a.idx),
      rideKm: Math.round(rideKm * 10) / 10,
      fare: busFare(route),
      // Walking is the costly part: weight it ~4x a km on the bus.
      score: (a.km + b.km) * 4 + rideKm,
    });
  }
  return out
    .sort((x, y) => x.score - y.score)
    .slice(0, 8)
    .map(({ score: _score, ...m }) => m);
}

// Routes stopping within `radiusKm` of a point, nearest first.
export function routesNear(lat: number, lng: number, radiusKm = WALK_KM, limit = 12) {
  const out: { route: string; stop: string; walkKm: number; fare: [number, number] | null }[] = [];
  for (const [route, p] of Object.entries(PATHS)) {
    const n = nearestOnPath(p, lat, lng);
    if (n.km > radiusKm) continue;
    out.push({
      route,
      stop: stopName(p[n.idx][0], p[n.idx][1]),
      walkKm: r2(n.km),
      fare: busFare(route),
    });
  }
  return out.sort((a, b) => a.walkKm - b.walkKm).slice(0, limit);
}

// Lightweight index for the explorer's search box.
export function routeIndex() {
  return Object.entries(PATHS).map(([route, p]) => ({
    route,
    from: stopName(p[0][0], p[0][1]),
    to: stopName(p[p.length - 1][0], p[p.length - 1][1]),
    stops: p.length,
  }));
}
