import { STATION_NAMES } from "./metroRouting";
import { slugify } from "./slug";

// Stable slug ↔ station-name maps for the per-station SEO pages. Collisions
// (two names normalising to the same slug) get a deterministic -2/-3 suffix.
const bySlug = new Map<string, string>();
const byName = new Map<string, string>();

for (const name of STATION_NAMES) {
  let slug = slugify(name);
  let n = 2;
  while (bySlug.has(slug)) slug = `${slugify(name)}-${n++}`;
  bySlug.set(slug, name);
  byName.set(name, slug);
}

export const STATION_BY_SLUG = bySlug;
export const SLUG_BY_STATION = byName;
export const ALL_STATION_SLUGS = [...bySlug.keys()];
