import type { Metadata } from "next";
import Link from "next/link";
import { METRO_LINES } from "@/lib/metro";
import { LINE_PATTERNS, STATION_NAMES, STATIONS } from "@/lib/metroRouting";
import { SLUG_BY_STATION } from "@/lib/stationSlugs";

export const metadata: Metadata = {
  title: "Delhi Metro stations — lines, timings & nearby places | NETRA",
  description:
    "Every Delhi Metro station on one page: which lines serve it, first and last train timings, interchanges, and what's worth visiting nearby. Live from the DMRC network.",
  alternates: { canonical: "/metro" },
};

// Longest pattern of a line = its canonical end-to-end stop sequence.
function lineStations(key: string): string[] {
  const pats = LINE_PATTERNS[key] ?? [];
  return pats.reduce<string[]>((best, p) => (p.length > best.length ? p : best), []);
}

export default function MetroIndexPage() {
  const covered = new Set<string>();
  const sections = METRO_LINES.map((line) => {
    const stops = lineStations(line.key);
    stops.forEach((s) => covered.add(s));
    return { line, stops };
  }).filter((s) => s.stops.length > 0);
  // Branch stations (e.g. Blue line's Vaishali arm) missing from the longest pattern.
  const leftover = STATION_NAMES.filter((n) => !covered.has(n));

  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>Delhi Metro stations</h2>
        <p>
          All {STATION_NAMES.length} stations of the DMRC network, line by line. Open a station
          for its timings, interchanges and the best places nearby — or{" "}
          <Link href="/home">plan a full journey</Link>.
        </p>
      </div>
      {sections.map(({ line, stops }, i) => (
        <section
          className="panel col-full seo-line-block"
          key={line.key}
          style={{ "--i": i } as React.CSSProperties}
        >
          <h3 className="seo-line-h">
            <span className="seo-line-dot" style={{ background: line.color }} />
            {line.name} Line
            <span className="seo-line-sub">
              {line.from} ⇄ {line.to} · {stops.length} stations
            </span>
          </h3>
          <div className="seo-station-links">
            {stops.map((name) => (
              <Link key={name} href={`/metro/${SLUG_BY_STATION.get(name)}`} className="chip">
                {name}
                {(STATIONS[name]?.length ?? 0) > 1 && (
                  <span className="seo-ic-badge" title="Interchange">
                    ⇄
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      ))}
      {leftover.length > 0 && (
        <section
          className="panel col-full seo-line-block"
          style={{ "--i": sections.length } as React.CSSProperties}
        >
          <h3 className="seo-line-h">Branch stations</h3>
          <div className="seo-station-links">
            {leftover.map((name) => (
              <Link key={name} href={`/metro/${SLUG_BY_STATION.get(name)}`} className="chip">
                {name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
