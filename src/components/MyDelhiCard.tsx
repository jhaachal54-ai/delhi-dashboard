"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HUB_BY_KEY } from "@/lib/busHubs";
import { useFeeds } from "@/lib/feeds";
import { STATION_NAMES } from "@/lib/metroRouting";
import { useMyDelhi } from "@/lib/myDelhi";
import { BADGES, badgeProgress } from "@/lib/passport";
import { PLACE_BY_KEY, PLACES } from "@/lib/places";
import { NextTrains, type TrainDirection } from "./NextTrains";

// Personal corner on the home page: home station countdown, saved places and
// passport progress — all from this device's localStorage.
export function MyDelhiCard() {
  const { state, ready, setHomeStation, toggleSaved, toggleTrip, toggleBus } = useMyDelhi();
  const { air, weather } = useFeeds();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [trains, setTrains] = useState<TrainDirection[] | null>(null);

  const home = state.homeStation;
  useEffect(() => {
    if (!home) return setTrains(null);
    let live = true;
    fetch(`/api/next-trains?station=${encodeURIComponent(home)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setTrains(j?.directions ?? []))
      .catch(() => live && setTrains([]));
    return () => {
      live = false;
    };
  }, [home]);

  if (!ready) return null;

  const valid = STATION_NAMES.includes(draft.trim());
  const save = () => {
    if (!valid) return;
    setHomeStation(draft.trim());
    setEditing(false);
    setDraft("");
  };
  const saved = state.saved.map((k) => PLACE_BY_KEY.get(k)).filter((p) => !!p);
  const stamps = PLACES.filter((p) => state.visited[p.key]).length;
  const badges = BADGES.filter((b) => {
    const p = badgeProgress(b, state.visited);
    return p.have >= p.need;
  }).length;

  // Heads-up for saved trips when today's conditions would change the plan.
  const aqi = air.data?.data.usAqi ?? null;
  const wx = weather.data?.data;
  const raining = (wx?.precipitation ?? 0) > 0 || (wx?.code != null && wx.code >= 51);
  const alert =
    aqi != null && aqi > 200
      ? `😷 AQI ${aqi} right now — take the metro over buses and wear an N95.`
      : raining
        ? "🌧️ It's raining — allow extra time; roads and bus stops get slow."
        : aqi != null && aqi > 150
          ? `😷 AQI ${aqi} — keep walking short and carry a mask.`
          : null;

  return (
    <section className="panel seo-block my-delhi">
      <div className="md-head">
        <h3>⭐ My Delhi</h3>
        <span className="seo-row-sub">Saved on this device only</span>
      </div>

      {!home || editing ? (
        <div className="md-pick">
          <label htmlFor="md-station" className="seo-row-sub">
            Your home metro station — get a live countdown to your next train every time you open NETRA
          </label>
          <div className="md-pick-row">
            <input
              id="md-station"
              className="md-input"
              list="md-stations"
              placeholder="e.g. Rajiv Chowk"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              autoComplete="off"
            />
            <datalist id="md-stations">
              {STATION_NAMES.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <button className="near-btn" onClick={save} disabled={!valid}>
              Save
            </button>
            {editing && (
              <button className="near-btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
            )}
          </div>
        </div>
      ) : trains == null ? (
        <div className="skeleton sk-block" />
      ) : (
        <>
          <NextTrains
            station={home}
            directions={trains}
            title={`🏠 Next trains from ${home}`}
            className="md-trains"
          />
          <button className="pa-link md-change" onClick={() => setEditing(true)}>
            Change home station
          </button>
        </>
      )}

      <h4 className="seo-sub-h">♥ Saved places</h4>
      {saved.length === 0 ? (
        <p className="seo-p">
          Tap <b>♡ Save</b> on any <Link href="/places">place page</Link> to keep it here with a one-tap planner link.
        </p>
      ) : (
        <div className="md-saved">
          {saved.map((p) => (
            <div className="md-place" key={p!.key}>
              <Link href={`/places/${p!.key}`}>
                {p!.emoji} {p!.name}
              </Link>
              <Link href={`/home?place=${encodeURIComponent(p!.key)}`} className="md-plan">
                Plan →
              </Link>
              <button className="md-x" onClick={() => toggleSaved(p!.key)} aria-label={`Remove ${p!.name}`}>
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {(state.trips.length > 0 || state.buses.length > 0) && (
        <>
          <h4 className="seo-sub-h">★ Saved trips &amp; buses</h4>
          {alert && <div className="fav-alert">{alert}</div>}
          <div className="md-saved">
            {state.trips.map((tr) => {
              const p = PLACE_BY_KEY.get(tr.place);
              if (!p) return null;
              const from = tr.station || HUB_BY_KEY.get(tr.hub)?.name || "";
              const qs = new URLSearchParams({ place: tr.place, ...(tr.station ? { station: tr.station } : {}), ...(tr.hub ? { hub: tr.hub } : {}) });
              return (
                <div className="md-place" key={`${tr.place}|${tr.station}|${tr.hub}`}>
                  <Link href={`/home?${qs.toString()}`}>
                    {p.emoji} {from ? `${from} → ` : ""}{p.name}
                  </Link>
                  <Link href={`/home?${qs.toString()}`} className="md-plan">
                    Go →
                  </Link>
                  <button className="md-x" onClick={() => toggleTrip(tr)} aria-label={`Remove trip to ${p.name}`}>
                    ×
                  </button>
                </div>
              );
            })}
            {state.buses.map((b) => (
              <div className="md-place" key={`bus-${b}`}>
                <Link href={`/transport?bus=${encodeURIComponent(b)}`}>
                  <span className="bus-no" style={{ padding: "1px 7px" }}>{b}</span> bus route
                </Link>
                <Link href={`/transport?bus=${encodeURIComponent(b)}`} className="md-plan">
                  Map →
                </Link>
                <button className="md-x" onClick={() => toggleBus(b)} aria-label={`Remove bus ${b}`}>
                  ×
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <Link href="/passport" className="md-passport">
        🎟️ Passport: <b>{stamps}</b>/{PLACES.length} stamped · <b>{badges}</b> badge{badges === 1 ? "" : "s"} →
      </Link>
    </section>
  );
}
