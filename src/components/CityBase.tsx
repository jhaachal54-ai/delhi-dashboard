"use client";

import { AREAS, YAMUNA } from "@/lib/delhiGeo";

type Project = (lat: number, lng: number) => { x: number; y: number };

const toD = (pts: { x: number; y: number }[]) =>
  pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

// Shared map backdrop: the Yamuna and area names, drawn under routes/lines.
export function CityBase({ project, labels = true }: { project: Project; labels?: boolean }) {
  const river = toD(YAMUNA.map(([lat, lng]) => project(lat, lng)));
  return (
    <g className="city-base" aria-hidden="true">
      <path d={river} className="yamuna-glow" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={river} className="yamuna" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {labels &&
        AREAS.map((a) => {
          const p = project(a.lat, a.lng);
          return (
            <text key={a.name} x={p.x} y={p.y} textAnchor="middle" className="city-label">
              {a.name}
            </text>
          );
        })}
      {(() => {
        const p = project(28.735, 77.226);
        return (
          <text x={p.x + 10} y={p.y} className="river-label">
            Yamuna
          </text>
        );
      })()}
    </g>
  );
}
