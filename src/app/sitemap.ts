import type { MetadataRoute } from "next";
import { PLACES } from "@/lib/places";
import { REGION_SLUGS } from "@/lib/regions";
import { ALL_STATION_SLUGS } from "@/lib/stationSlugs";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const live = ["", "/home", "/weather", "/events", "/transport", "/today"].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "hourly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const indexes = ["/metro", "/places", "/plans", "/aqi", "/passport"].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const stations = ALL_STATION_SLUGS.map((slug) => ({
    url: `${BASE}/metro/${slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  const places = PLACES.map((p) => ({
    url: `${BASE}/places/${p.key}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  const regions = REGION_SLUGS.map(({ slug }) => ({
    url: `${BASE}/aqi/${slug}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.6,
  }));
  return [...live, ...indexes, ...stations, ...places, ...regions];
}
