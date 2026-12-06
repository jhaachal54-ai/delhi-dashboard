import type { Metadata } from "next";
import Link from "next/link";
import images from "@/data/placeImages.json";
import { PLACES } from "@/lib/places";
import { bestTimeFor } from "@/lib/placeTime";
import { gradientFor } from "@/lib/thumbs";

const IMAGES = images as Record<string, string>;

export const metadata: Metadata = {
  title: `${PLACES.length} best places to visit in Delhi — guide with metro routes | NETRA`,
  description:
    "Delhi's best tourist places with the nearest metro station, best time to visit, and famous food nearby — India Gate, Red Fort, Qutub Minar, Chandni Chowk and more.",
  alternates: { canonical: "/places" },
};

export default function PlacesIndexPage() {
  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>Places to visit in Delhi</h2>
        <p>
          {PLACES.length} places every visitor (and most locals) should know — each with its
          nearest metro station, the best time to go, and the legendary food around it. Check{" "}
          <Link href="/today">how Delhi looks today</Link> before you head out.
        </p>
      </div>
      <section className="col-full">
        <div className="seo-place-grid seo-place-grid-lg">
          {PLACES.map((p) => (
            <Link href={`/places/${p.key}`} className="seo-place-card" key={p.key}>
              {IMAGES[p.key] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="place-photo" src={IMAGES[p.key]} alt={p.name} loading="lazy" />
              ) : (
                <div
                  className="place-photo place-photo-ph"
                  style={{ background: gradientFor(p.key) }}
                  aria-hidden="true"
                >
                  <span>{p.emoji}</span>
                </div>
              )}
              <b>
                {p.emoji} {p.name}
              </b>
              <p>{p.blurb}</p>
              <div className="seo-row-sub">
                🚇 {p.station} · 🕘 {bestTimeFor(p)}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
