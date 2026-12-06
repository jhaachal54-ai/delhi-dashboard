import type { Metadata } from "next";
import Link from "next/link";
import { AqiMap } from "@/components/AqiMap";
import { RegionLeaderboard } from "@/components/RegionLeaderboard";
import { MONTHS, TYPICAL_AQI, aqiBand, aqiColor } from "@/lib/aqi";
import { REGION_SLUGS } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Delhi AQI by area — live air quality across the NCR | NETRA",
  description:
    "Live US AQI for 12 areas across Delhi-NCR — Connaught Place, Rohini, Dwarka, Noida, Gurugram and more — plus what's typical for each month and how to cope.",
  alternates: { canonical: "/aqi" },
};

export default function AqiIndexPage() {
  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>Delhi air quality, area by area</h2>
        <p>
          One AQI number for &ldquo;Delhi&rdquo; hides a spread of 100+ points between the
          cleanest and dirtiest corners of the NCR. Pick your area for its live reading,
          seasonal pattern and practical advice.
        </p>
      </div>

      <section className="panel col-full seo-block" style={{ "--i": 0 } as React.CSSProperties}>
        <h3>📍 Tracked areas</h3>
        <div className="seo-station-links">
          {REGION_SLUGS.map(({ slug, region }) => (
            <Link key={region.key} href={`/aqi/${slug}`} className="chip">
              {region.name}
            </Link>
          ))}
        </div>
      </section>

      <div className="col-full" style={{ "--i": 1 } as React.CSSProperties}>
        <AqiMap />
      </div>

      <div className="col-full" style={{ "--i": 1 } as React.CSSProperties}>
        <RegionLeaderboard />
      </div>

      <section className="panel col-full seo-block" style={{ "--i": 2 } as React.CSSProperties}>
        <h3>📅 A typical Delhi year</h3>
        <p className="seo-p">
          Monsoon rain scrubs the air clean around July–September; crop-burning smoke and cold,
          still air push winter into the hazardous zone. Typical monthly US AQI:
        </p>
        <div className="seo-months">
          {MONTHS.map((m, i) => (
            <div className="seo-month" key={m}>
              <span>{m.slice(0, 3)}</span>
              <b style={{ color: aqiColor(TYPICAL_AQI[i]) }}>{TYPICAL_AQI[i]}</b>
              <i>{aqiBand(TYPICAL_AQI[i])}</i>
            </div>
          ))}
        </div>
        <div className="note">
          Typical values are rough historical averages for context — see an area page for live
          data. Readings: Open-Meteo air quality model, US EPA scale.
        </div>
      </section>

      <section className="panel col-full seo-block seo-foot-links" style={{ "--i": 3 } as React.CSSProperties}>
        <Link href="/weather">Full weather &amp; air dashboard</Link>
        <Link href="/today">How&apos;s Delhi today?</Link>
        <Link href="/places">Places to visit</Link>
      </section>
    </div>
  );
}
