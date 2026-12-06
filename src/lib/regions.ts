import { slugify } from "./slug";

// The NCR observation points used by /api/regions and the per-area AQI pages.
// One Open-Meteo request covers all of them (comma-separated coordinates), so
// region-wise weather still costs a single upstream call.
export interface RegionDef {
  key: string;
  name: string;
  lat: number;
  lng: number;
}

export const REGIONS: RegionDef[] = [
  { key: "safdarjung", name: "Safdarjung (Central-South)", lat: 28.586, lng: 77.206 },
  { key: "cp", name: "Connaught Place (Central)", lat: 28.631, lng: 77.217 },
  { key: "najafgarh", name: "Najafgarh (South-West)", lat: 28.609, lng: 76.986 },
  { key: "dwarka", name: "Dwarka", lat: 28.582, lng: 77.05 },
  { key: "palam", name: "Palam (Airport)", lat: 28.589, lng: 77.088 },
  { key: "rohini", name: "Rohini (North-West)", lat: 28.715, lng: 77.113 },
  { key: "narela", name: "Narela (North)", lat: 28.856, lng: 77.092 },
  { key: "east", name: "Mayur Vihar (East)", lat: 28.61, lng: 77.295 },
  { key: "south", name: "Saket (South)", lat: 28.522, lng: 77.212 },
  { key: "noida", name: "Noida", lat: 28.57, lng: 77.325 },
  { key: "gurugram", name: "Gurugram", lat: 28.46, lng: 77.026 },
  { key: "ghaziabad", name: "Ghaziabad", lat: 28.665, lng: 77.431 },
];

// Slug for the /aqi/<area> page (keys are already URL-safe, but derive from the
// human name so URLs read like searches: "connaught-place-central").
export const REGION_SLUGS: { slug: string; region: RegionDef }[] = REGIONS.map((r) => ({
  slug: slugify(r.name),
  region: r,
}));

export const REGION_BY_SLUG = new Map(REGION_SLUGS.map((r) => [r.slug, r.region]));
