// Scheduled frequency per painted bus number (scripts/gen-bus-frequency.mjs).
// Empty until the generator has been run against the bus GTFS — callers must
// treat a missing entry as "unknown" and simply not show it.
import data from "@/data/busFrequency.json";
import type { BusFrequency } from "./types";

const MAP = data as unknown as Record<string, BusFrequency>;

export function busFrequency(route: string): BusFrequency | null {
  return MAP[route] ?? null;
}

export function freqLabel(f: BusFrequency | null): string | null {
  if (!f) return null;
  const parts: string[] = [];
  if (f.peak) parts.push(`every ~${f.peak} min at peak`);
  if (f.offPeak) parts.push(`~${f.offPeak} min off-peak`);
  if (f.first && f.last) parts.push(`${f.first}–${f.last}`);
  return parts.length ? parts.join(" · ") : null;
}

export function fmtFare(f: [number, number]): string {
  return f[0] === f[1] ? `₹${f[0]}` : `₹${f[0]}–${f[1]}`;
}
