// URL slugs for programmatic SEO pages (/metro/rajiv-chowk, /places/india-gate).
// Station names come straight from the DMRC GTFS and contain spaces, dots,
// hyphens with stray spacing ("Noida Sec -18") — normalise all of that away.
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’.()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
