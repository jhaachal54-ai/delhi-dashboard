"use client";

import { useEffect, useState } from "react";
import { istMinutesNow } from "@/lib/metro";

export interface TrainDirection {
  lineKey: string;
  lineName: string;
  color: string;
  towards: string;
  mins: number[]; // scheduled departures, minutes since midnight (may exceed 1440)
}

const fmt = (m: number) => {
  const d = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`;
};

// Next departures (minutes from now) for one direction. GTFS times run past
// 24:00 for after-midnight trains, so "now" is checked both as-is and +1 day.
function upcoming(mins: number[], now: number, n = 3): { at: number; inMin: number }[] {
  const out: { at: number; inMin: number }[] = [];
  for (const base of [now, now + 1440]) {
    for (const m of mins) {
      if (m >= base) out.push({ at: m, inMin: m - base });
    }
  }
  return out.sort((a, b) => a.inMin - b.inMin).slice(0, n);
}

// Live countdown to the next scheduled trains in every direction, computed in
// the browser from the static DMRC timetable — no API, no key.
export function NextTrains({
  station,
  directions,
  title,
  className = "panel col-full seo-block",
}: {
  station: string;
  directions: TrainDirection[];
  title?: string;
  className?: string;
}) {
  // Time-dependent output renders only after mount (server HTML has no clock).
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(istMinutesNow());
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, []);

  if (directions.length === 0) return null;

  return (
    <section className={`${className} next-trains`} style={{ "--i": 0 } as React.CSSProperties}>
      <h3>{title ?? `⏱️ Next trains from ${station}`}</h3>
      <div className="nt-grid">
        {directions.map((d) => {
          const next = now == null ? null : upcoming(d.mins, now);
          const last = d.mins[d.mins.length - 1];
          return (
            <div className="nt-card" key={`${d.lineKey}|${d.towards}`} style={{ "--line-color": d.color } as React.CSSProperties}>
              <div className="nt-head">
                <span className="seo-line-dot" style={{ background: d.color }} />
                <div>
                  <div className="nt-towards">towards {d.towards}</div>
                  <div className="seo-row-sub">{d.lineName} Line</div>
                </div>
              </div>
              {next == null ? (
                <div className="skeleton sk-line" style={{ width: "70%" }} />
              ) : next.length === 0 ? (
                <div className="nt-none">No more trains tonight · first at {fmt(d.mins[0])}</div>
              ) : (
                <ol className="nt-times">
                  {next.map((t, i) => (
                    <li key={t.at} className={i === 0 ? "nt-first" : undefined}>
                      <b>{t.inMin === 0 ? "now" : t.inMin < 90 ? `${t.inMin} min` : fmt(t.at)}</b>
                      <span>{t.inMin < 90 ? fmt(t.at) : `in ${Math.floor(t.inMin / 60)} h ${t.inMin % 60} m`}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="nt-last">Last train {fmt(last)}</div>
            </div>
          );
        })}
      </div>
      <div className="note">
        Scheduled weekday times from the official DMRC GTFS timetable, counted down live. Weekend
        and holiday trains can run less often, and real trains may be a few minutes off.
      </div>
    </section>
  );
}
