// Everything the per-station SEO page needs, derived server-side from the
// GTFS network + curated places. No live data here — pages prerender at build.
import { haversineKm } from "./geo";
import { METRO_LINES, type MetroLine } from "./metro";
import {
  LINE_PATTERNS,
  SERVICE_HOURS,
  STATIONS,
  STATION_COORDS,
} from "./metroRouting";
import { PLACES, type Place } from "./places";
import { SLUG_BY_STATION } from "./stationSlugs";

export interface StationNeighbor {
  name: string;
  slug: string;
  line: MetroLine;
}

export interface NearbyPlace {
  place: Place;
  km: number;
}

export interface NearbyStation {
  name: string;
  slug: string;
  km: number;
  lines: MetroLine[];
}

export interface StationInfo {
  name: string;
  slug: string;
  lines: MetroLine[];
  isInterchange: boolean;
  service: { line: MetroLine; first: string; last: string }[];
  neighbors: StationNeighbor[];
  lat: number | null;
  lng: number | null;
  nearbyPlaces: NearbyPlace[];
  nearbyStations: NearbyStation[];
}

const LINE_BY_KEY = new Map(METRO_LINES.map((l) => [l.key, l]));

export function lineMeta(key: string): MetroLine {
  return (
    LINE_BY_KEY.get(key) ?? {
      key,
      name: key,
      color: "#8a8d8f",
      dark: false,
      from: "",
      to: "",
      stations: 0,
      open: 360,
      close: 1380,
    }
  );
}

export function stationInfo(name: string): StationInfo | null {
  const lineKeys = STATIONS[name];
  if (!lineKeys) return null;
  const lines = lineKeys.map(lineMeta);

  // Adjacent stations: previous/next stop of every pattern that includes it.
  const seen = new Set<string>();
  const neighbors: StationNeighbor[] = [];
  for (const key of lineKeys) {
    for (const pat of LINE_PATTERNS[key] ?? []) {
      for (let i = 0; i < pat.length; i++) {
        if (pat[i] !== name) continue;
        for (const adj of [pat[i - 1], pat[i + 1]]) {
          if (!adj || seen.has(`${key}:${adj}`)) continue;
          seen.add(`${key}:${adj}`);
          neighbors.push({ name: adj, slug: SLUG_BY_STATION.get(adj) ?? "", line: lineMeta(key) });
        }
      }
    }
  }

  const coords = STATION_COORDS.find((s) => s.name === name);
  const lat = coords?.lat ?? null;
  const lng = coords?.lng ?? null;

  let nearbyPlaces: NearbyPlace[] = [];
  let nearbyStations: NearbyStation[] = [];
  if (lat != null && lng != null) {
    nearbyPlaces = PLACES.map((place) => ({
      place,
      km: haversineKm(lat, lng, place.lat, place.lng),
    }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);
    nearbyStations = STATION_COORDS.filter((s) => s.name !== name)
      .map((s) => ({
        name: s.name,
        slug: SLUG_BY_STATION.get(s.name) ?? "",
        km: haversineKm(lat, lng, s.lat, s.lng),
        lines: s.lines.map(lineMeta),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 5);
  }

  return {
    name,
    slug: SLUG_BY_STATION.get(name) ?? "",
    lines,
    isInterchange: lines.length > 1,
    service: lineKeys
      .filter((k) => SERVICE_HOURS[k])
      .map((k) => ({ line: lineMeta(k), first: SERVICE_HOURS[k].first, last: SERVICE_HOURS[k].last })),
    neighbors,
    lat,
    lng,
    nearbyPlaces,
    nearbyStations,
  };
}
