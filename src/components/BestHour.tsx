"use client";

import { aqiBand, aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";

interface Hour {
  t: string; // "2026-12-06T14:00" IST
  hour: number;
  aqi: number | null;
  apparent: number | null;
  rainProb: number | null;
  emoji: string;
  score: number;
}

// Comfort score for one hour: clean air matters most, then feels-like
// temperature near ~24°, then staying dry.
function scoreHour(aqi: number | null, apparent: number | null, rain: number | null): number {
  let s = 100;
  if (aqi != null) s -= Math.min(70, aqi / 4);
  if (apparent != null) s -= Math.min(30, Math.abs(apparent - 24) * 1.6);
  if (rain != null) s -= rain * 0.35;
  return s;
}

const label = (h: number) => {
  const hh = ((h % 24) + 24) % 24;
  const ampm = hh < 12 ? "am" : "pm";
  return `${hh % 12 === 0 ? 12 : hh % 12} ${ampm}`;
};

// "When's the best time to step out today?" — joins the hourly AQI forecast
// with the hourly weather forecast we already poll. No extra API calls.
export function BestHour({ className = "col-full" }: { className?: string }) {
  const feeds = useFeeds();
  const airF = feeds.air.data?.data.forecast ?? [];
  const wxH = feeds.weather.data?.data.hourly ?? [];

  const aqiAt = new Map(airF.map((p) => [p.t, p.aqi]));
  const hours: Hour[] = wxH
    .map((w) => {
      const aqi = aqiAt.get(w.t) ?? null;
      const hour = Number(w.t.slice(11, 13));
      return {
        t: w.t,
        hour,
        aqi,
        apparent: w.apparent,
        rainProb: w.rainProb,
        emoji: w.emoji,
        score: scoreHour(aqi, w.apparent, w.rainProb),
      };
    })
    // Waking hours only; nobody needs "go out at 3 am" advice.
    .filter((h) => h.hour >= 6 && h.hour <= 22)
    .slice(0, 17);

  if (hours.length < 2) {
    return (
      <section className={`panel seo-block best-hour ${className}`}>
        <h3>🕰️ Best time to head out</h3>
        <div className="skeleton sk-block" />
      </section>
    );
  }

  // Best consecutive two-hour window.
  let best = 0;
  for (let i = 1; i < hours.length - 1; i++) {
    if (hours[i].score + hours[i + 1].score > hours[best].score + hours[best + 1].score) best = i;
  }
  const a = hours[best];
  const b = hours[best + 1];
  const windowAqi =
    a.aqi != null && b.aqi != null ? Math.round((a.aqi + b.aqi) / 2) : a.aqi ?? b.aqi;
  const windowTemp =
    a.apparent != null && b.apparent != null ? Math.round((a.apparent + b.apparent) / 2) : null;
  const rainy = Math.max(a.rainProb ?? 0, b.rainProb ?? 0) >= 40;
  const allBad = hours.every((h) => (h.aqi ?? 0) > 200);
  const sameDay = a.t.slice(0, 10) === hours[0].t.slice(0, 10);

  return (
    <section className={`panel seo-block best-hour ${className}`}>
      <h3>🕰️ Best time to head out</h3>
      <div className="bh-verdict">
        <div className="bh-window">
          {label(a.hour)} – {label(b.hour + 1)}
          {!sameDay && <span className="bh-tomorrow"> tomorrow</span>}
        </div>
        <div className="seo-row-sub">
          {allBad ? "Least-bad window in the next hours" : "Cleanest, most comfortable window ahead"}
          {windowAqi != null && (
            <>
              {" · "}
              <b style={{ color: aqiColor(windowAqi) }}>
                AQI ~{windowAqi} ({aqiBand(windowAqi)})
              </b>
            </>
          )}
          {windowTemp != null && ` · feels ${windowTemp}°`}
          {rainy ? " · carry an umbrella" : " · dry"}
        </div>
      </div>

      <div className="bh-strip" role="list" aria-label="Hourly outlook">
        {hours.map((h, i) => {
          const pick = i === best || i === best + 1;
          const newDay = i > 0 && h.t.slice(0, 10) !== hours[i - 1].t.slice(0, 10);
          const height = Math.max(14, Math.min(100, h.score));
          return (
            <div
              role="listitem"
              key={h.t}
              className={`bh-col${pick ? " bh-pick" : ""}${newDay ? " bh-newday" : ""}`}
              title={`${label(h.hour)} · AQI ${h.aqi ?? "—"} · feels ${
                h.apparent != null ? Math.round(h.apparent) + "°" : "—"
              } · rain ${h.rainProb ?? 0}%`}
            >
              <div className="bh-bar-wrap">
                <div className="bh-bar" style={{ height: `${height}%`, background: aqiColor(h.aqi) }} />
              </div>
              <span className="bh-emoji">{h.emoji}</span>
              <span className="bh-hour">{pick || i % 2 === 0 ? label(h.hour).replace(" ", "").slice(0, -1) : "·"}</span>
            </div>
          );
        })}
      </div>
      <div className="note">
        Taller bars = better hours (air quality, feels-like temperature and rain, from the
        Open-Meteo forecast). Bar colour is the forecast AQI band.
      </div>
    </section>
  );
}
