import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RegionLive } from "@/components/RegionLive";
import { MONTHS, TYPICAL_AQI, aqiBand, aqiColor } from "@/lib/aqi";
import { amazonSearch } from "@/lib/affiliates";
import { haversineKm } from "@/lib/geo";
import { REGION_BY_SLUG, REGION_SLUGS } from "@/lib/regions";
import { nearestStation } from "@/lib/metroRouting";
import { SLUG_BY_STATION } from "@/lib/stationSlugs";

export const dynamicParams = false;

export function generateStaticParams() {
  return REGION_SLUGS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const region = REGION_BY_SLUG.get(slug);
  if (!region) return {};
  return {
    title: `${region.name} AQI today — live air quality | NETRA`,
    description: `Live US AQI in ${region.name}, Delhi-NCR: current reading, how it ranks against 11 other areas, what's typical for the season, and what to do about it.`,
    alternates: { canonical: `/aqi/${slug}` },
  };
}

export default async function AqiAreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const region = REGION_BY_SLUG.get(slug);
  if (!region) notFound();

  const others = REGION_SLUGS.filter((r) => r.region.key !== region.key)
    .map((r) => ({
      ...r,
      km: haversineKm(region.lat, region.lng, r.region.lat, r.region.lng),
    }))
    .sort((a, b) => a.km - b.km);
  const metro = nearestStation(region.lat, region.lng);

  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>
          {region.name} <span className="seo-h-dim">air quality</span>
        </h2>
        <p>
          Live US-EPA AQI for {region.name}, measured at the nearest Open-Meteo model point —
          refreshed every few minutes.
        </p>
      </div>

      <section className="panel col-half seo-block" style={{ "--i": 0 } as React.CSSProperties}>
        <h3>🌫️ Right now</h3>
        <RegionLive regionKey={region.key} />
        <div className="seo-mask-cta">
          On bad-air days: an{" "}
          <a href={amazonSearch("N95 mask")} target="_blank" rel="noopener noreferrer nofollow sponsored">
            N95 mask
          </a>{" "}
          for the commute and an{" "}
          <a
            href={amazonSearch("air purifier for home")}
            target="_blank"
            rel="noopener noreferrer nofollow sponsored"
          >
            air purifier
          </a>{" "}
          indoors make a real difference.
          <div className="note">
            Product links may earn NETRA a small commission at no extra cost to you.
          </div>
        </div>
      </section>

      <section className="panel col-half seo-block" style={{ "--i": 1 } as React.CSSProperties}>
        <h3>📅 Typical year here</h3>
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
          City-wide typical values; your area can run cleaner or dirtier — the live reading
          above is the truth.
        </div>
        {metro && (
          <div className="seo-fact">
            <span>🚇 Nearest metro</span>
            <b>
              <Link href={`/metro/${SLUG_BY_STATION.get(metro.name)}`}>{metro.name}</Link> ·{" "}
              {metro.km.toFixed(1)} km
            </b>
          </div>
        )}
      </section>

      <section className="panel col-full seo-block" style={{ "--i": 2 } as React.CSSProperties}>
        <h3>📍 Other NCR areas</h3>
        <div className="seo-station-links">
          {others.map((o) => (
            <Link key={o.region.key} href={`/aqi/${o.slug}`} className="chip">
              {o.region.name} · {o.km.toFixed(0)} km
            </Link>
          ))}
        </div>
      </section>

      <section className="panel col-full seo-block seo-foot-links" style={{ "--i": 3 } as React.CSSProperties}>
        <Link href="/aqi">← AQI by area</Link>
        <Link href="/weather">Weather &amp; air dashboard</Link>
        <Link href="/today">How&apos;s Delhi today?</Link>
      </section>
    </div>
  );
}
