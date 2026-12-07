import type { Metadata } from "next";
import Link from "next/link";
import images from "@/data/placeImages.json";
import { haversineKm } from "@/lib/geo";
import { ITINERARIES } from "@/lib/itineraries";
import { planMetroRoute, totalJourneyMinutes } from "@/lib/metroRouting";
import { PLACE_BY_KEY, type Place } from "@/lib/places";

const IMAGES = images as Record<string, string>;

export const metadata: Metadata = {
  title: "Delhi day plans — itineraries with metro routes | NETRA",
  description:
    "Ready-made Delhi day outs: Old Delhi in 4 hours, Lutyens' Delhi, Sufi shrines and Mughal gardens, Qutub to Hauz Khas — with metro hops and food tips.",
  alternates: { canonical: "/plans" },
};

// How to get from one stop to the next: a walk if close, else the metro.
function move(a: Place, b: Place): string {
  const km = haversineKm(a.lat, a.lng, b.lat, b.lng);
  if (km < 1.4 || a.station === b.station) return `🚶 ~${Math.max(5, Math.round(km * 14))} min walk`;
  const segs = planMetroRoute(a.station, b.station);
  if (!segs || segs.length === 0) return `🛺 ~${Math.round(km * 4 + 5)} min by auto (${km.toFixed(1)} km)`;
  const lines = [...new Set(segs.filter((s) => s.line.key !== "walk").map((s) => s.line.name))];
  return `🚇 ${a.station} → ${b.station} · ${lines.join(" → ")} line${lines.length > 1 ? "s" : ""} · ~${totalJourneyMinutes(segs)} min`;
}

export default function PlansPage() {
  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>🗺️ Day plans</h2>
        <p>
          Ready-made day outs with how long to spend where, the metro hop to the next stop, and a
          local tip at each. Open any stop in the <Link href="/home">planner</Link> to route there
          from your own station.
        </p>
      </div>
      <section className="col-full">
        <div className="itin-grid">
          {ITINERARIES.map((it) => {
            const places = it.steps.map((s) => PLACE_BY_KEY.get(s.place)).filter((p): p is Place => !!p);
            const cover = IMAGES[places[0]?.key]?.replace("/330px-", "/960px-");
            return (
              <article className="itin-card" key={it.key} id={it.key}>
                <div
                  className="itin-cover"
                  style={{ "--cover": cover ? `url("${cover}")` : "none" } as React.CSSProperties}
                >
                  <span className="itin-time">⏱ {it.duration}</span>
                  <h3>{it.title}</h3>
                </div>
                <div className="itin-body">
                  <div className="hint">{it.mood}</div>
                  <div className="hint">🕘 {it.bestTime}</div>
                  <ol className="itin-steps">
                    {it.steps.map((s, i) => {
                      const p = PLACE_BY_KEY.get(s.place);
                      if (!p) return null;
                      const next = places[i + 1];
                      return (
                        <li className="itin-step" key={s.place}>
                          <b>
                            <Link href={`/places/${p.key}`}>
                              {p.emoji} {p.name}
                            </Link>{" "}
                            <span>· {s.spend}</span>
                          </b>
                          <span>{s.tip}</span>
                          {next && <span className="itin-move">{move(p, next)}</span>}
                        </li>
                      );
                    })}
                  </ol>
                  <Link className="about-cta" href={`/home?place=${it.steps[0].place}#planner`} style={{ alignSelf: "flex-start" }}>
                    Plan the first stop →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
