"use client";

import { useEffect, useMemo, useState } from "react";
import boundary from "@/data/delhiBoundary.json";
import { CITY } from "@/lib/config";
import { haversineKm } from "@/lib/geo";
import { fmtFare, freqLabel } from "@/lib/busFrequency";
import { METRO_LINES } from "@/lib/metro";
import { LINE_PATTERNS, nearestStation, STATION_COORDS } from "@/lib/metroRouting";
import { useMyDelhi } from "@/lib/myDelhi";
import type { BusFrequency, NearRoute, RouteStop } from "@/lib/types";
import { AnimatedNumber } from "./AnimatedNumber";
import { CityBase } from "./CityBase";
import { Panel } from "./Panel";

const W = 700;
const H = 500;

function project(lat: number, lng: number): { x: number; y: number } {
  const b = CITY.bbox;
  return {
    x: ((lng - b.minLng) / (b.maxLng - b.minLng)) * W,
    // latitude increases upward, but SVG y increases downward
    y: (1 - (lat - b.minLat) / (b.maxLat - b.minLat)) * H,
  };
}

function unproject(x: number, y: number): { lat: number; lng: number } {
  const b = CITY.bbox;
  return {
    lng: b.minLng + (x / W) * (b.maxLng - b.minLng),
    lat: b.maxLat - (y / H) * (b.maxLat - b.minLat),
  };
}

const toD = (pts: { x: number; y: number }[]) =>
  pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

const LINE_COLOR = new Map(METRO_LINES.map((l) => [l.key, l.color]));
const POPULAR = ["534", "764", "419", "970", "185", "522", "620", "781"];

interface IndexEntry {
  route: string;
  from: string;
  to: string;
  stops: number;
}

interface RouteDetail {
  route: string;
  stops: RouteStop[] | null;
  fare: [number, number] | null;
  freq?: BusFrequency | null;
}

function fmtKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function BusRouteExplorer() {
  const { state: md, ready: mdReady, toggleBus } = useMyDelhi();
  const [index, setIndex] = useState<IndexEntry[] | null>(null);
  const [stopCount, setStopCount] = useState<number | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [detail, setDetail] = useState<RouteDetail | null>(null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [pinRoutes, setPinRoutes] = useState<NearRoute[] | null>(null);

  useEffect(() => {
    fetch("/api/bus-route")
      .then((r) => r.json())
      .then((j) => {
        setIndex(j.routes ?? []);
        setStopCount(j.stopCount ?? null);
      })
      .catch(() => setIndexError(true));
  }, []);

  const byRoute = useMemo(() => new Map((index ?? []).map((r) => [r.route, r])), [index]);

  // Deep link: /transport?bus=534 opens that route.
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get("bus");
    if (b) {
      setSel(b);
      setQuery(b);
    }
  }, []);

  // Typing an exact bus number selects it.
  useEffect(() => {
    const q = query.trim().toUpperCase();
    if (q && byRoute.has(q)) setSel(q);
  }, [query, byRoute]);

  useEffect(() => {
    if (!sel) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/bus-route?route=${encodeURIComponent(sel)}`)
      .then((r) => r.json())
      .then((j) => !cancelled && setDetail(j))
      .catch(() => !cancelled && setDetail(null));
    return () => {
      cancelled = true;
    };
  }, [sel]);

  useEffect(() => {
    if (!pin) {
      setPinRoutes(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/bus-route?lat=${pin.lat.toFixed(5)}&lng=${pin.lng.toFixed(5)}`)
      .then((r) => r.json())
      .then((j) => !cancelled && setPinRoutes(j.routes ?? []))
      .catch(() => !cancelled && setPinRoutes([]));
    return () => {
      cancelled = true;
    };
  }, [pin]);

  const pinNearest = pin ? nearestStation(pin.lat, pin.lng) : null;
  const pinStation = pinNearest
    ? STATION_COORDS.find((s) => s.name === pinNearest.name) ?? null
    : null;

  const boundaryPath = useMemo(() => {
    const pts = (boundary as [number, number][]).map(([lng, lat]) => project(lat, lng));
    return toD(pts) + " Z";
  }, []);

  const metroPaths = useMemo(() => {
    const coord = new Map(STATION_COORDS.map((s) => [s.name, s]));
    const out: { key: string; d: string; color: string }[] = [];
    for (const [line, patterns] of Object.entries(LINE_PATTERNS)) {
      patterns.forEach((pat, pi) => {
        const pts = pat
          .map((n) => coord.get(n))
          .filter((s): s is NonNullable<typeof s> => !!s)
          .map((s) => project(s.lat, s.lng));
        if (pts.length < 2) return;
        out.push({ key: `${line}-${pi}`, d: toD(pts), color: LINE_COLOR.get(line) ?? "#888" });
      });
    }
    return out;
  }, []);

  const stops = detail?.route === sel ? detail?.stops ?? null : null;
  const routeKm = useMemo(() => {
    if (!stops) return null;
    let km = 0;
    for (let i = 1; i < stops.length; i++)
      km += haversineKm(stops[i - 1].lat, stops[i - 1].lng, stops[i].lat, stops[i].lng);
    return km;
  }, [stops]);

  const choose = (route: string) => {
    setSel(route);
    setQuery(route);
  };
  const clear = () => {
    setSel(null);
    setQuery("");
  };

  return (
    <Panel title="Bus Routes" icon="🚌" source="DTC / DIMTS routes & stops · OTD static GTFS">
      {indexError && <div className="note">Could not load the bus route list.</div>}

      <div className="plan-form" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <label className="field">
          <span>Find a bus number</span>
          <input
            list="bus-route-options"
            value={query}
            placeholder={index ? `e.g. 534 — ${index.length.toLocaleString("en-IN")} routes` : "Loading routes…"}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
          />
          <datalist id="bus-route-options">
            {(index ?? []).map((r) => (
              <option key={r.route} value={r.route}>
                {r.from} → {r.to}
              </option>
            ))}
          </datalist>
        </label>
      </div>
      <div className="genre-chips" style={{ margin: "10px 0 12px" }}>
        {POPULAR.filter((r) => !index || byRoute.has(r)).map((r) => (
          <button key={r} className={`gchip ${sel === r ? "on" : ""}`} onClick={() => choose(r)}>
            {r}
          </button>
        ))}
      </div>

      <div className="map">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={sel ? `Map of bus route ${sel}` : "Map of Delhi — click to find bus routes nearby"}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * W;
            const y = ((e.clientY - rect.top) / rect.height) * H;
            setPin(unproject(x, y));
          }}
        >
          <path
            d={boundaryPath}
            style={{ fill: "var(--mk-boundary-fill)", stroke: "var(--mk-boundary)" }}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <CityBase project={project} labels={!sel} />
          {metroPaths.map((p) => (
            <path
              key={p.key}
              className="metro-underlay"
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeWidth={1.3}
              strokeLinecap="round"
            />
          ))}

          {stops && stops.length > 1 && (() => {
            const pts = stops.map((s) => project(s.lat, s.lng));
            const d = toD(pts);
            const a = pts[0];
            const z = pts[pts.length - 1];
            return (
              <g className="route-path" key={sel}>
                <path d={d} fill="none" style={{ stroke: "var(--mk-halo)" }} strokeWidth={4} opacity={0.3} strokeLinecap="round" strokeLinejoin="round" />
                <path d={d} fill="none" style={{ stroke: "var(--mk-route)" }} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="route-path-line" />
                {pts.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={2.4}
                    className="route-stop-dot"
                    style={{ fill: "var(--mk-route)", "--d": i } as React.CSSProperties}
                  >
                    <title>{stops[i].name}</title>
                  </circle>
                ))}
                <circle cx={a.x} cy={a.y} r={5.5} style={{ fill: "var(--mk-sel)", stroke: "var(--mk-route)" }} strokeWidth={2} />
                <circle cx={z.x} cy={z.y} r={5.5} style={{ fill: "var(--mk-route)" }} />
                <text x={a.x} y={a.y - 10} textAnchor="middle" className="map-pin-label">{stops[0].name}</text>
                <text x={z.x} y={z.y - 10} textAnchor="middle" className="map-pin-label">{stops[stops.length - 1].name}</text>
              </g>
            );
          })()}

          {pin && pinNearest && pinStation && (() => {
            const p = project(pin.lat, pin.lng);
            const s = project(pinStation.lat, pinStation.lng);
            const km = haversineKm(pin.lat, pin.lng, pinStation.lat, pinStation.lng);
            return (
              <g className="map-pin" onClick={(e) => { e.stopPropagation(); setPin(null); }}>
                <line x1={p.x} y1={p.y} x2={s.x} y2={s.y} style={{ stroke: "var(--mk-pin)" }} strokeWidth={1.8} strokeDasharray="5 4" />
                <circle cx={s.x} cy={s.y} r={6} fill="none" style={{ stroke: "var(--mk-pin)" }} strokeWidth={2} />
                <circle cx={p.x} cy={p.y} r={5} style={{ fill: "var(--mk-pin)" }} />
                <text x={(p.x + s.x) / 2} y={(p.y + s.y) / 2 - 8} textAnchor="middle" className="map-pin-label">
                  {pinNearest.name} · {km.toFixed(1)} km
                </text>
              </g>
            );
          })()}
        </svg>
      </div>

      {sel && (
        <div className="bus-info">
          <div className="bus-info-head">
            <span className="bus-no">{sel}</span>
            <span className="bus-info-title">
              {byRoute.get(sel) ? `${byRoute.get(sel)!.from} → ${byRoute.get(sel)!.to}` : "Route details"}
            </span>
            {mdReady && (
              <button
                className={`star-btn ${md.buses.includes(sel) ? "on" : ""}`}
                onClick={() => toggleBus(sel)}
                title="Keep this bus in My Delhi on the home page"
              >
                {md.buses.includes(sel) ? "★ Saved" : "☆ Save"}
              </button>
            )}
            <button className="bus-info-close" onClick={clear}>
              ✕ clear
            </button>
          </div>
          <div className="bus-info-grid">
            <div>
              <b>{stops ? stops.length : "—"}</b> stops
            </div>
            <div>
              <b>{routeKm != null ? `~${routeKm.toFixed(1)} km` : "—"}</b> end to end
            </div>
            <div>
              <b>{detail?.fare ? fmtFare(detail.fare) : "n/a"}</b> fare (distance slab)
            </div>
            <div>
              <b>
                {detail?.freq?.first && detail.freq.last
                  ? `${detail.freq.first}–${detail.freq.last}`
                  : "~05:30–23:00"}
              </b>{" "}
              {detail?.freq?.first ? "first–last bus" : "typical DTC hours"}
            </div>
            {freqLabel(detail?.freq ?? null) && (
              <div>
                <b>{detail?.freq?.peak ? `~${detail.freq.peak} min` : "—"}</b> between buses at peak
              </div>
            )}
          </div>
          <div className="hint" style={{ marginTop: 8 }}>
            <span className="trip-tag pink">Free for women</span>
            Women and transgender passengers ride free within Delhi (pink ticket / Pink Saheli card).
          </div>
          {stops && (
            <details style={{ marginTop: 10 }}>
              <summary className="hint" style={{ cursor: "pointer" }}>
                Show all {stops.length} stops
              </summary>
              <ol className="hint" style={{ margin: "8px 0 0", paddingLeft: 22, columns: "2 220px" }}>
                {stops.map((s, i) => (
                  <li key={i}>{s.name}</li>
                ))}
              </ol>
            </details>
          )}
        </div>
      )}

      {pin && (
        <div className="bus-info">
          <div className="bus-info-head">
            <span className="bus-info-title">Buses stopping near your pin</span>
            <button className="bus-info-close" onClick={() => setPin(null)}>
              ✕ clear
            </button>
          </div>
          {!pinRoutes && <div className="hint">Looking up stops…</div>}
          {pinRoutes && pinRoutes.length === 0 && (
            <div className="hint">No bus stop within 1 km — try another spot.</div>
          )}
          {pinRoutes && pinRoutes.length > 0 && (
            <div className="bus-list">
              {pinRoutes.map((r) => (
                <div className="bus-row" key={r.route}>
                  <button className="bus-no" style={{ cursor: "pointer", border: 0, font: "inherit" }} onClick={() => choose(r.route)} title="Show this route">
                    {r.route}
                  </button>
                  <span className="bus-meta">
                    {r.stop} · {fmtKm(r.walkKm)} away
                    {r.fare ? ` · ${fmtFare(r.fare)}` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="legend">
        <span style={{ color: "var(--text-faint)" }}>
          pick a bus number to draw its route · click the map for buses stopping nearby and your
          nearest metro
        </span>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="v">{index ? <AnimatedNumber value={index.length} /> : "—"}</div>
          <div className="l">bus routes</div>
        </div>
        <div className="stat">
          <div className="v">{stopCount != null ? <AnimatedNumber value={stopCount} /> : "—"}</div>
          <div className="l">bus stops</div>
        </div>
      </div>
      <div className="hint">
        Scheduled routes from the official DTC/DIMTS timetable data — not live bus positions.
      </div>
    </Panel>
  );
}
