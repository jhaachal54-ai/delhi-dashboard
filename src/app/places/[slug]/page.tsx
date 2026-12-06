import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import images from "@/data/placeImages.json";
import { Comments } from "@/components/Comments";
import { PlaceActions } from "@/components/PlaceActions";
import { PlaceLive } from "@/components/PlaceLive";
import { bookingSearch } from "@/lib/affiliates";
import { haversineKm } from "@/lib/geo";
import { PLACES, PLACE_BY_KEY } from "@/lib/places";
import { bestTimeFor } from "@/lib/placeTime";
import { SLUG_BY_STATION } from "@/lib/stationSlugs";
import { lineMeta } from "@/lib/stationInfo";
import { gradientFor } from "@/lib/thumbs";

const IMAGES = images as Record<string, string>;

export const dynamicParams = false;

export function generateStaticParams() {
  return PLACES.map((p) => ({ slug: p.key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = PLACE_BY_KEY.get(slug);
  if (!p) return {};
  return {
    title: `${p.name} — nearest metro, best time to visit & food nearby | NETRA`,
    description: `${p.blurb} Nearest metro: ${p.station}. Best time: ${bestTimeFor(p)}. Famous food nearby, live air quality and a journey planner.`,
    alternates: { canonical: `/places/${slug}` },
  };
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PLACE_BY_KEY.get(slug);
  if (!p) notFound();

  const stationSlug = SLUG_BY_STATION.get(p.station);
  const nearby = PLACES.filter((o) => o.key !== p.key)
    .map((o) => ({ place: o, km: haversineKm(p.lat, p.lng, o.lat, o.lng) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
  const planHref = `/home?place=${encodeURIComponent(p.key)}`;

  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>
          {p.emoji} {p.name}
        </h2>
        <p>{p.blurb}</p>
      </div>

      <section className="panel col-half seo-block" style={{ "--i": 0 } as React.CSSProperties}>
        {IMAGES[p.key] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="place-photo seo-place-photo" src={IMAGES[p.key]} alt={p.name} />
        ) : (
          <div
            className="place-photo place-photo-ph seo-place-photo"
            style={{ background: gradientFor(p.key) }}
            aria-hidden="true"
          >
            <span>{p.emoji}</span>
          </div>
        )}
        <div className="seo-fact">
          <span>🕘 Best time</span>
          <b>{bestTimeFor(p)}</b>
        </div>
        <div className="seo-fact">
          <span>🚇 Nearest metro</span>
          <b>
            {stationSlug ? <Link href={`/metro/${stationSlug}`}>{p.station}</Link> : p.station}
            <span className="line-dots">
              {p.lineKeys.map((k) => {
                const line = lineMeta(k);
                return (
                  <i
                    key={k}
                    className="line-dot"
                    style={{ background: line.color }}
                    title={`${line.name} Line`}
                  />
                );
              })}
            </span>
          </b>
        </div>
        <PlaceActions placeKey={p.key} placeName={p.name} />
        <PlaceLive planHref={planHref} />
      </section>

      <section className="panel col-half seo-block" style={{ "--i": 1 } as React.CSSProperties}>
        <h3>🍽️ Famous food nearby</h3>
        {p.restaurants.map((r) => (
          <div className="seo-row" key={r.name}>
            <div>
              <b>{r.name}</b>
              <div className="seo-row-sub">{r.knownFor}</div>
            </div>
          </div>
        ))}
        <h4 className="seo-sub-h">Staying near {p.name}?</h4>
        <p className="seo-p">
          <a href={bookingSearch(p.name)} target="_blank" rel="noopener noreferrer nofollow sponsored">
            Compare hotels around {p.name} →
          </a>
        </p>
        <div className="note">
          Outbound booking links may earn NETRA a small commission at no extra cost to you —
          it keeps this site free.
        </div>
      </section>

      {nearby.length > 0 && (
        <section className="panel col-full seo-block" style={{ "--i": 2 } as React.CSSProperties}>
          <h3>📍 More places nearby</h3>
          <div className="seo-place-grid">
            {nearby.map(({ place, km }) => (
              <Link href={`/places/${place.key}`} className="seo-place-card" key={place.key}>
                <span className="seo-place-emoji">{place.emoji}</span>
                <b>{place.name}</b>
                <p>{place.blurb}</p>
                <div className="seo-row-sub">{km.toFixed(1)} km away</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Comments term={`place:${p.key}`} title={p.name} />

      <section className="panel col-full seo-block seo-foot-links" style={{ "--i": 3 } as React.CSSProperties}>
        <Link href="/places">← All places to visit in Delhi</Link>
        <Link href="/events">What&apos;s on in Delhi</Link>
        <Link href="/today">How&apos;s Delhi today?</Link>
      </section>
    </div>
  );
}
