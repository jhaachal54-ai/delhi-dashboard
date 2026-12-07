import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NextTrains } from "@/components/NextTrains";
import { bestTimeFor } from "@/lib/placeTime";
import { stationInfo } from "@/lib/stationInfo";
import { directionsFor } from "@/lib/timetable";
import { ALL_STATION_SLUGS, STATION_BY_SLUG } from "@/lib/stationSlugs";

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_STATION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const name = STATION_BY_SLUG.get(slug);
  if (!name) return {};
  const info = stationInfo(name)!;
  const lineNames = info.lines.map((l) => `${l.name} Line`).join(" & ");
  return {
    title: `${name} Metro Station — ${lineNames}, timings & nearby places | NETRA`,
    description: `${name} Delhi Metro station: served by the ${lineNames}${
      info.isInterchange ? " (interchange)" : ""
    }, first & last train timings, adjacent stations, and the best places to visit nearby.`,
    alternates: { canonical: `/metro/${slug}` },
  };
}

export default async function StationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const name = STATION_BY_SLUG.get(slug);
  if (!name) notFound();
  const info = stationInfo(name)!;

  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>
          {info.name} <span className="seo-h-dim">Metro Station</span>
        </h2>
        <p>
          {info.isInterchange ? "Interchange station on the " : "On the "}
          {info.lines.map((l, i) => (
            <span key={l.key}>
              {i > 0 && (i === info.lines.length - 1 ? " and " : ", ")}
              <b style={{ color: l.color }}>{l.name} Line</b>
            </span>
          ))}
          {" · Delhi Metro (DMRC)"}
        </p>
      </div>

      <NextTrains station={info.name} directions={directionsFor(info.name)} />

      <section className="panel col-half seo-block" style={{ "--i": 0 } as React.CSSProperties}>
        <h3>🚇 Lines &amp; timings</h3>
        {info.lines.map((l) => (
          <div className="seo-row" key={l.key}>
            <span className="seo-line-dot" style={{ background: l.color }} />
            <div>
              <b>{l.name} Line</b>
              <div className="seo-row-sub">
                {l.from} ⇄ {l.to}
              </div>
            </div>
          </div>
        ))}
        {info.service.length > 0 && (
          <div className="seo-service">
            {info.service.map((s) => (
              <div className="seo-service-row" key={s.line.key}>
                <span>{s.line.name} Line</span>
                <span>
                  First train <b>{s.first}</b> · Last train <b>{s.last}</b>
                </span>
              </div>
            ))}
            <div className="note">
              Timings are averages from the official DMRC GTFS schedule and can shift on
              Sundays and holidays.
            </div>
          </div>
        )}
        <Link className="about-cta seo-cta" href={`/home?station=${encodeURIComponent(info.name)}`}>
          Plan a journey from {info.name} →
        </Link>
      </section>

      <section className="panel col-half seo-block" style={{ "--i": 1 } as React.CSSProperties}>
        <h3>⇄ Adjacent stations</h3>
        {info.neighbors.map((n) => (
          <Link href={`/metro/${n.slug}`} className="seo-row seo-row-link" key={`${n.line.key}:${n.name}`}>
            <span className="seo-line-dot" style={{ background: n.line.color }} />
            <div>
              <b>{n.name}</b>
              <div className="seo-row-sub">next stop · {n.line.name} Line</div>
            </div>
          </Link>
        ))}
        {info.nearbyStations.length > 0 && (
          <>
            <h4 className="seo-sub-h">Other stations nearby</h4>
            <div className="seo-station-links">
              {info.nearbyStations.map((s) => (
                <Link key={s.name} href={`/metro/${s.slug}`} className="chip">
                  {s.name} · {s.km.toFixed(1)} km
                </Link>
              ))}
            </div>
          </>
        )}
      </section>

      {info.nearbyPlaces.length > 0 && (
        <section className="panel col-full seo-block" style={{ "--i": 2 } as React.CSSProperties}>
          <h3>📍 Places to visit near {info.name}</h3>
          <div className="seo-place-grid">
            {info.nearbyPlaces.map(({ place, km }) => (
              <Link href={`/places/${place.key}`} className="seo-place-card" key={place.key}>
                <span className="seo-place-emoji">{place.emoji}</span>
                <b>{place.name}</b>
                <p>{place.blurb}</p>
                <div className="seo-row-sub">
                  {km.toFixed(1)} km away · best: {bestTimeFor(place)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="panel col-full seo-block seo-foot-links" style={{ "--i": 3 } as React.CSSProperties}>
        <Link href="/metro">← All Delhi Metro stations</Link>
        <Link href="/transport">Bus routes &amp; metro map</Link>
        <Link href="/today">How&apos;s Delhi today?</Link>
      </section>
    </div>
  );
}
