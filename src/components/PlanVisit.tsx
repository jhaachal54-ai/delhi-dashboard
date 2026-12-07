"use client";

import { useEffect, useMemo, useState } from "react";
import { BUS_HUBS, HUB_BY_KEY } from "@/lib/busHubs";
import { useFeeds } from "@/lib/feeds";
import { haversineKm } from "@/lib/geo";
import { aqiAdvice, aqiBand, aqiColor } from "@/lib/aqi";
import { fmtFare, freqLabel } from "@/lib/busFrequency";
import { useLang } from "@/lib/i18n";
import { METRO_LINES } from "@/lib/metro";
import {
  journeyFareEstimate,
  nearestStation,
  planMetroRoute,
  routeStations,
  STATION_NAMES,
  totalJourneyMinutes,
} from "@/lib/metroRouting";
import { useMyDelhi } from "@/lib/myDelhi";
import { PLACES } from "@/lib/places";
import type { BusConnectData, EventItem, RouteMatch } from "@/lib/types";
import { Panel } from "./Panel";
import { RestaurantRow } from "./RestaurantRow";

const EVENT_RADIUS_KM = 7;

function lineDot(key: string) {
  const line = METRO_LINES.find((l) => l.key === key);
  return (
    <i
      key={key}
      className="line-dot"
      style={{ background: line?.color ?? "#888" }}
      title={line ? `${line.name} Line` : key}
    />
  );
}

function fmtKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

// Minutes spent outdoors (walking + waiting at a stop) vs. inside a vehicle.
// Metro: assume ~5 min walk at each end, platforms are enclosed.
const WALK_MIN_PER_KM = 12.5;
function exposure(kind: "metro" | "bus", opts: { metroMin?: number; bus?: RouteMatch }) {
  if (kind === "metro") return { outdoor: 10, inside: opts.metroMin ?? 0 };
  const b = opts.bus!;
  const walk = (b.board.walkKm + b.alight.walkKm) * WALK_MIN_PER_KM;
  const ride = (b.rideKm / 14) * 60;
  return { outdoor: Math.round(walk + 10), inside: Math.round(ride) };
}

function BusLine({ r }: { r: RouteMatch }) {
  const f = freqLabel(r.freq ?? null);
  return (
    <span className="bus-meta">
      Board at <b>{r.board.name}</b> ({fmtKm(r.board.walkKm)} walk) → get off at <b>{r.alight.name}</b> (
      {fmtKm(r.alight.walkKm)} walk) · {r.stops} stops · ~{r.rideKm} km
      {r.minutes ? ` · ≈${r.minutes} min door to door` : ""}
      {r.fare ? ` · ${fmtFare(r.fare)}` : ""}
      {f ? ` · ${f}` : ""}
      {r.freq?.operator ? ` · ${r.freq.operator}${r.freq.ac ? " AC" : ""}` : ""}
    </span>
  );
}

export function PlanVisit() {
  const { events, air } = useFeeds();
  const { toggleTrip, hasTrip, ready: mdReady } = useMyDelhi();
  const [lastTrain, setLastTrain] = useState<{ last: string | null; from: string | null } | null>(null);
  const [placeKey, setPlaceKey] = useState("india-gate");
  const [station, setStation] = useState("");
  const [hubKey, setHubKey] = useState("");
  const [bus, setBus] = useState<BusConnectData | null>(null);
  const [busLoading, setBusLoading] = useState(false);
  const [locState, setLocState] = useState<"idle" | "locating" | "done" | "error">("idle");
  const [shared, setShared] = useState(false);
  const [returnTrip, setReturnTrip] = useState(false);
  const [nearStop, setNearStop] = useState<{ name: string; km: number } | null>(null);
  const [recents, setRecents] = useState<{ p: string; s: string; h: string }[]>([]);
  const { t } = useLang();

  useEffect(() => {
    try {
      setRecents(JSON.parse(localStorage.getItem("recentPlans") ?? "[]"));
    } catch {
      /* ignore */
    }
  }, []);

  const place = PLACES.find((p) => p.key === placeKey) ?? PLACES[0];

  // Prefill from ?station= / ?place= / ?hub= (shared links, metro map), and
  // listen for place-card clicks anywhere on the page.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const st = params.get("station");
    const pl = params.get("place");
    const hb = params.get("hub");
    if (st && STATION_NAMES.includes(st)) setStation(st);
    if (pl && PLACES.some((p) => p.key === pl)) setPlaceKey(pl);
    if (hb && HUB_BY_KEY.has(hb)) setHubKey(hb);

    const onPlace = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      if (PLACES.some((p) => p.key === key)) {
        setPlaceKey(key);
        document.getElementById("planner")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("plan-place", onPlace);
    return () => window.removeEventListener("plan-place", onPlace);
  }, []);

  // Keep the URL in sync with the current plan so it can be shared as-is.
  useEffect(() => {
    const params = new URLSearchParams();
    if (placeKey) params.set("place", placeKey);
    if (station) params.set("station", station);
    if (hubKey) params.set("hub", hubKey);
    const qs = params.toString();
    const path = window.location.pathname;
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
  }, [placeKey, station, hubKey]);

  const sharePlan = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    } catch {
      // Clipboard unavailable (e.g. http on another device) — show the URL.
      window.prompt("Copy this link:", window.location.href);
    }
  };

  // One tap: browser location -> nearest metro station + nearest bus hub.
  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocState("error");
      return;
    }
    setLocState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Share the fix so the "should I head out?" score can use the air
        // quality of the user's own region instead of the city default.
        try {
          localStorage.setItem("userLoc", JSON.stringify({ lat: latitude, lng: longitude }));
          window.dispatchEvent(
            new CustomEvent("netra-loc", { detail: { lat: latitude, lng: longitude } })
          );
        } catch {
          /* ignore */
        }
        const st = nearestStation(latitude, longitude);
        if (st) setStation(st.name);
        let bestHub = BUS_HUBS[0];
        let bestKm = Infinity;
        for (const h of BUS_HUBS) {
          const km = haversineKm(latitude, longitude, h.lat, h.lng);
          if (km < bestKm) {
            bestKm = km;
            bestHub = h;
          }
        }
        setHubKey(bestHub.key);
        setLocState("done");
        // Also look up the truly nearest bus stop (10.5k stops from the GTFS).
        fetch(`/api/nearest-stop?lat=${latitude}&lng=${longitude}`)
          .then((r) => r.json())
          .then((j) => setNearStop(j.stops?.[0] ?? null))
          .catch(() => setNearStop(null));
      },
      () => setLocState("error"),
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  // Metro plan is instant, client-side. Return trip swaps the endpoints.
  const segs = useMemo(
    () =>
      station
        ? returnTrip
          ? planMetroRoute(place.station, station)
          : planMetroRoute(station, place.station)
        : null,
    [station, place.station, returnTrip]
  );

  // Remember completed plans (for the "Recent" chips) and the outbound route's
  // station list (so the metro map on the Transport page can highlight it).
  useEffect(() => {
    if (!station || !placeKey) return;
    try {
      const entry = { p: placeKey, s: station, h: hubKey };
      const list = [entry, ...recents.filter((r) => !(r.p === entry.p && r.s === entry.s))].slice(0, 4);
      setRecents(list);
      localStorage.setItem("recentPlans", JSON.stringify(list));
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station, placeKey, hubKey]);

  useEffect(() => {
    if (!segs || segs.length === 0 || returnTrip) return;
    try {
      localStorage.setItem(
        "lastMetroRoute",
        JSON.stringify({
          stations: routeStations(segs),
          from: station,
          to: place.station,
          ts: Date.now(),
        })
      );
    } catch {
      /* ignore */
    }
  }, [segs, station, place.station, returnTrip]);

  // Bus matching runs server-side over the static DTC route/stop network.
  useEffect(() => {
    if (!hubKey) {
      setBus(null);
      return;
    }
    let cancelled = false;
    setBusLoading(true);
    fetch(`/api/bus-connect?hub=${hubKey}&place=${place.key}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        // Tolerate older cached responses that predate a field.
        setBus(
          j && Array.isArray(j.direct)
            ? { ...j, combo: j.combo ?? [], nearPlace: j.nearPlace ?? [], destStation: j.destStation ?? place.station }
            : null
        );
      })
      .catch(() => {
        if (!cancelled) setBus(null);
      })
      .finally(() => {
        if (!cancelled) setBusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hubKey, place.key]);

  // Last train you can still catch for this journey (scheduled timetable).
  useEffect(() => {
    if (!segs || segs.length === 0) {
      setLastTrain(null);
      return;
    }
    const legs = segs.map((s) => ({
      line: s.line.key,
      board: s.board,
      towards: s.towards,
      minutes: s.minutes,
    }));
    let cancelled = false;
    fetch(`/api/last-train?legs=${encodeURIComponent(JSON.stringify(legs))}`)
      .then((r) => r.json())
      .then((j) => !cancelled && setLastTrain(j?.last ? j : null))
      .catch(() => !cancelled && setLastTrain(null));
    return () => {
      cancelled = true;
    };
  }, [segs]);

  // Events near the chosen place (venue coords come from the live feed).
  const nearbyEvents = useMemo(() => {
    const all: EventItem[] = events.data?.data.events ?? [];
    const withDist = all
      .filter((e) => e.lat != null && e.lng != null)
      .map((e) => ({ e, km: haversineKm(e.lat!, e.lng!, place.lat, place.lng) }))
      .filter((x) => x.km <= EVENT_RADIUS_KM)
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);
    if (withDist.length > 0) return { items: withDist, citywide: false };
    return {
      items: all.slice(0, 3).map((e) => ({ e, km: null as number | null })),
      citywide: true,
    };
  }, [events.data, place]);

  return (
    <div id="planner">
    <Panel featured title={t("plan_title")} icon="🧭" source="Metro routing · DTC bus routes · events & food nearby">
      <div className="plan-toolbar">
        <button className="near-btn" onClick={locateMe} disabled={locState === "locating"}>
          📍 {locState === "locating" ? t("locating") : t("near_me")}
        </button>
        <button className="near-btn" onClick={sharePlan}>
          🔗 {shared ? t("copied") : t("share_plan")}
        </button>
        {mdReady && (station || hubKey) && (() => {
          const trip = { place: placeKey, station, hub: hubKey };
          const on = hasTrip(trip);
          return (
            <button className={`star-btn ${on ? "on" : ""}`} onClick={() => toggleTrip(trip)}>
              {on ? "★ Saved trip" : "☆ Save trip"}
            </button>
          );
        })()}
        {locState === "done" && (
          <span className="hint">
            Picked your nearest metro station &amp; bus hub ✓
            {nearStop &&
              ` · nearest bus stop: ${nearStop.name} (${nearStop.km < 1 ? `${Math.round(nearStop.km * 1000)} m` : `${nearStop.km} km`})`}
          </span>
        )}
        {locState === "error" && (
          <span className="hint">Location unavailable — pick manually below.</span>
        )}
      </div>
      {recents.length > 0 && (
        <div className="recent-plans">
          <span className="hint">{t("recent_label")}</span>
          {recents.map((r, i) => {
            const p = PLACES.find((x) => x.key === r.p);
            if (!p) return null;
            const usual = i === 0;
            return (
              <button
                key={`${r.p}-${r.s}`}
                className={`recent-chip ${usual ? "usual" : ""}`}
                title={usual ? t("usual_route") : undefined}
                onClick={() => {
                  setPlaceKey(r.p);
                  setStation(r.s);
                  if (r.h) setHubKey(r.h);
                }}
              >
                {usual ? "⭐ " : ""}
                {p.emoji} {p.name} · from {r.s}
              </button>
            );
          })}
        </div>
      )}

      <div className="plan-form">
        <label className="field">
          <span>{t("plan_where")}</span>
          <select value={placeKey} onChange={(e) => setPlaceKey(e.target.value)} id="plan-place">
            {PLACES.map((p) => (
              <option key={p.key} value={p.key}>
                {p.emoji} {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t("plan_station")}</span>
          <input
            id="plan-station"
            list="station-options"
            value={station}
            placeholder={t("plan_station_ph")}
            autoComplete="off"
            onChange={(e) => setStation(e.target.value)}
          />
          <datalist id="station-options">
            {STATION_NAMES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span>{t("plan_hub")}</span>
          <select value={hubKey} onChange={(e) => setHubKey(e.target.value)} id="plan-hub">
            <option value="">— choose a hub —</option>
            {BUS_HUBS.map((h) => (
              <option key={h.key} value={h.key}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* ── Metro route ── */}
      <div className="result-block">
        <div className="result-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ flex: 1 }}>
            🚇{" "}
            {returnTrip ? (
              <>Return: <b>{place.station}</b> → <b>{station || "…"}</b></>
            ) : (
              <>
                {t("by_metro_pre")}<b>{place.station}</b>{t("by_metro_post")}
              </>
            )}
          </span>
          {station && (
            <button
              className={`swap-btn ${returnTrip ? "on" : ""}`}
              onClick={() => setReturnTrip(!returnTrip)}
              title="Show the return journey"
            >
              ⇄ return trip
            </button>
          )}
        </div>
        {!station && <div className="hint">Pick your nearest metro station above to get the route.</div>}
        {station && segs === null && (
          <div className="hint">Couldn&apos;t find a route from that station.</div>
        )}
        {station && segs?.length === 0 && (
          <div className="hint">You&apos;re already at {place.station} — it&apos;s a walk away! 🚶</div>
        )}
        {station && segs && segs.length > 0 && (
          <div className="segs">
            {segs.map((s, i) => (
              <div className="seg" key={i}>
                <span className="seg-line" style={{ background: s.line.color, color: s.line.dark ? "#111" : "#fff" }}>
                  {s.line.name}
                </span>
                <span className="seg-txt">
                  {s.line.key === "walk" ? (
                    <>
                      Walk from <b>{s.board}</b> to <b>{s.alight}</b>
                    </>
                  ) : (
                    <>
                      {s.towards && s.towards !== s.alight && (
                        <>
                          towards <b>{s.towards}</b> ·{" "}
                        </>
                      )}
                      Board at <b>{s.board}</b> → alight at <b>{s.alight}</b>
                    </>
                  )}
                </span>
                <span className="seg-stops">
                  {s.line.key === "walk"
                    ? `walkway · ~${s.minutes} min`
                    : `${s.stops} stop${s.stops === 1 ? "" : "s"} · ~${s.minutes} min`}
                </span>
                {i < segs.length - 1 && <span className="seg-change">change</span>}
              </div>
            ))}
            {(() => {
              const est = journeyFareEstimate(segs);
              return (
                <div className="seg-total">
                  ⏱️ Door to door ≈ <b>{totalJourneyMinutes(segs)} min</b> · 🎫 ≈{" "}
                  <b>₹{est.fare}</b>
                  <span>
                    {" "}
                    · {est.km.toFixed(1)} km · scheduled run times + ~4 min per interchange ·
                    standard DMRC slab{est.airportPremium ? " (Airport Express premium extra)" : ""}
                  </span>
                </div>
              );
            })()}
            {lastTrain?.last && (
              <div className="seg-total">
                🌙 Last train you can catch: <b>{lastTrain.last}</b> from <b>{lastTrain.from}</b>
                <span> · still makes every change, per the DMRC timetable</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Bus route ── */}
      <div className="result-block">
        <div className="result-title">🚌 {t("by_bus")}</div>
        {!hubKey && <div className="hint">Pick your nearest bus hub above to find direct buses.</div>}
        {hubKey && busLoading && !bus && <div className="hint">Finding bus routes…</div>}
        {hubKey && !busLoading && !bus && <div className="hint">Could not load bus routes.</div>}
        {bus && (
          <>
            {bus.direct.length > 0 ? (
              <div className="bus-list">
                {bus.direct.slice(0, 4).map((r) => (
                  <div className="bus-row" key={r.route}>
                    <span className="bus-no" title="Official bus number">
                      {r.route}
                    </span>
                    <BusLine r={r} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="hint">
                No single bus runs from {bus.hubName} to {place.name}
                {bus.combo.length > 0 ? " — bus + metro below works best." : "."}
              </div>
            )}

            {bus.combo.length > 0 && (
              <>
                <div className="result-title" style={{ marginTop: 14 }}>
                  🚌 + 🚇 Bus to the metro, then ride to {bus.destStation}
                </div>
                <div className="trip-legs">
                  {bus.combo.map((c) => (
                    <div className="bus-row" key={`${c.route}-${c.station}`}>
                      <span className="bus-no" title="Official bus number">
                        {[c.route, ...(c.alsoRoutes ?? [])].slice(0, 3).join(" / ")}
                      </span>
                      <span className="bus-meta">
                        Board at <b>{c.board.name}</b> ({fmtKm(c.board.walkKm)} walk) → {c.stops} stops to{" "}
                        <b>{c.alight.name}</b> → walk {fmtKm(c.alight.walkKm)} to <b>{c.station}</b> metro
                        {c.metroMinutes > 0 ? ` → ~${c.metroMinutes} min to ${bus.destStation}` : ""} · ≈
                        <b>{c.totalMinutes} min</b> door to door
                        {c.fare ? ` · bus ${fmtFare(c.fare)} + metro` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {bus.direct.length === 0 && bus.combo.length === 0 && bus.nearPlace.length > 0 && (
              <>
                <div className="hint">Routes stopping near {place.name}:</div>
                <div className="bus-list">
                  {bus.nearPlace.slice(0, 5).map((r) => (
                    <div className="bus-row" key={r.route}>
                      <span className="bus-no" title="Official bus number">
                        {r.route}
                      </span>
                      <span className="bus-meta">
                        stops at <b>{r.stop}</b> ({fmtKm(r.walkKm)} from {place.name})
                        {r.fare ? ` · ${fmtFare(r.fare)}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="hint" style={{ marginTop: 10 }}>
              <span className="trip-tag pink">Free for women</span>
              Women and transgender passengers ride DTC &amp; cluster buses within Delhi free — ask
              for a pink ticket or tap a Pink Saheli card.
            </div>
            <div className="hint">
              Routes and stops from the official DTC/DIMTS timetable data (OTD static GTFS), with
              stops up to {`${bus.walkKm} km`} walk from either end. Times are rough estimates
              (~14 km/h in traffic plus waiting). Buses usually run ~05:30–23:00 IST; check the
              number on the bus before you board.
            </div>
          </>
        )}
      </div>

      {/* ── Air on your trip ── */}
      {(() => {
        const aqiNow = air.data?.data.usAqi ?? null;
        const opts: { label: string; outdoor: number; inside: number }[] = [];
        if (segs && segs.length > 0) {
          const m = exposure("metro", { metroMin: totalJourneyMinutes(segs) });
          opts.push({ label: "Metro", ...m });
        }
        const bestBus = bus?.direct[0];
        if (bestBus) opts.push({ label: `Bus ${bestBus.route}`, ...exposure("bus", { bus: bestBus }) });
        if (aqiNow == null || opts.length === 0) return null;
        const max = Math.max(...opts.map((o) => o.outdoor + o.inside));
        const cleaner = opts.length > 1 ? opts.reduce((x, y) => (y.outdoor < x.outdoor ? y : x)) : null;
        return (
          <div className="result-block">
            <div className="result-title">
              😷 Air on your trip — AQI <span style={{ color: aqiColor(aqiNow) }}>{aqiNow}</span>{" "}
              <span style={{ fontWeight: 500, fontSize: 14, color: "var(--text-dim)" }}>({aqiBand(aqiNow)})</span>
            </div>
            {opts.map((o) => (
              <div key={o.label} style={{ marginTop: 6 }}>
                <div style={{ fontSize: 14 }}>
                  <b>{o.label}</b> · ~{o.outdoor} min outdoors, ~{o.inside} min inside
                </div>
                <div className="exposure-bar" style={{ width: `${((o.outdoor + o.inside) / max) * 100}%` }}>
                  <span style={{ width: `${(o.outdoor / (o.outdoor + o.inside || 1)) * 100}%`, background: aqiColor(aqiNow) }} />
                  <span style={{ flex: 1, background: "color-mix(in srgb, var(--accent-2) 55%, transparent)" }} />
                </div>
              </div>
            ))}
            <div className="exposure-legend">
              <span><i style={{ background: aqiColor(aqiNow) }} />outdoors (walk + wait)</span>
              <span><i style={{ background: "color-mix(in srgb, var(--accent-2) 55%, transparent)" }} />inside a train or bus</span>
            </div>
            <div className="hint" style={{ marginTop: 8 }}>
              {aqiNow > 150 && cleaner ? `${cleaner.label} keeps you outdoors least. ` : ""}
              {aqiAdvice(aqiNow)}
            </div>
          </div>
        );
      })()}

      {/* ── Events near the place ── */}
      <div className="result-block">
        <div className="result-title">
          🎫{" "}
          {nearbyEvents.citywide
            ? t("events_citywide")
            : `${t("events_pre")}${place.name}${t("events_post")}`}
        </div>
        {nearbyEvents.items.length === 0 && <div className="hint">No live events found right now.</div>}
        <div className="mini-events">
          {nearbyEvents.items.map(({ e, km }) => (
            <a
              key={e.id}
              className="mini-event"
              href={e.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="mini-event-name">{e.name}</span>
              <span className="mini-event-meta">
                {e.dateLabel}
                {e.venue ? ` · ${e.venue}` : ""}
                {km != null ? ` · ${km.toFixed(1)} km away` : ""}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* ── Restaurants ── */}
      <div className="result-block">
        <div className="result-title">
          🍽️ {t("food_pre")}{place.name}{t("food_post")}
        </div>
        <div className="rest-list">
          {place.restaurants.map((r) => (
            <RestaurantRow key={r.name} r={r} area={place.name} />
          ))}
        </div>
        <div className="hint" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {place.lineKeys.map(lineDot)} Nearest metro: <b>{place.station}</b>
        </div>
      </div>
    </Panel>
    </div>
  );
}
