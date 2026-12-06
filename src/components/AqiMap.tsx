"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import { aqiBand, aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";
import { REGION_SLUGS } from "@/lib/regions";
import { Panel } from "./Panel";

// Free vector basemaps from OpenFreeMap — no key, no account, no usage fees.
const STYLE = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
const SLUG_BY_KEY = new Map(REGION_SLUGS.map((r) => [r.region.key, r.slug]));

const theme = (): "light" | "dark" =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

// Live US AQI for the 12 NCR observation points, on a real pannable map.
export function AqiMap() {
  const regions = useFeeds().regions;
  const list = regions.data?.data.regions ?? [];
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const libRef = useRef<typeof import("maplibre-gl") | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Create the map once (MapLibre is browser-only, so it's loaded lazily).
  useEffect(() => {
    let cancelled = false;
    let observer: MutationObserver | null = null;
    import("maplibre-gl")
      .then((lib) => {
        if (cancelled || !boxRef.current) return;
        libRef.current = lib;
        // Served from /public (see scripts/copy-maplibre-worker.mjs).
        lib.setWorkerUrl("/maplibre-gl-worker.mjs");
        const map = new lib.Map({
          container: boxRef.current,
          style: STYLE[theme()],
          center: [77.17, 28.63],
          zoom: 9.2,
          minZoom: 8,
          maxZoom: 14,
          attributionControl: { compact: true },
          cooperativeGestures: true, // page still scrolls; ctrl/two-finger to zoom the map
        });
        map.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
        map.on("load", () => setReady(true));
        // Area names collide when zoomed out; show them on hover until zoomed in.
        const syncZoom = () => boxRef.current?.classList.toggle("aqi-far", map.getZoom() < 10);
        map.on("zoom", syncZoom);
        syncZoom();
        map.on("error", (e) => {
          // A failed tile is fine; a failed style means no basemap at all.
          if (!map.isStyleLoaded() && String(e?.error?.message ?? "").includes("style")) setFailed(true);
        });
        mapRef.current = map;
        // Follow the site's day/night theme.
        observer = new MutationObserver(() => map.setStyle(STYLE[theme()]));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // (Re)draw the AQI bubbles whenever fresh readings arrive.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib || !ready) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = list
      .filter((r) => r.usAqi != null)
      .map((r) => {
        const aqi = Math.round(r.usAqi!);
        const el = document.createElement("a");
        const slug = SLUG_BY_KEY.get(r.key);
        if (slug) el.href = `/aqi/${slug}`;
        el.className = "aqi-pin";
        el.style.setProperty("--pin", aqiColor(aqi));
        el.title = `${r.name}: AQI ${aqi} (${aqiBand(aqi)})`;
        el.setAttribute("aria-label", el.title);
        const num = document.createElement("b");
        num.textContent = String(aqi);
        const name = document.createElement("span");
        name.textContent = r.name.replace(/\s*\(.*\)$/, "");
        el.append(num, name);
        return new lib.Marker({ element: el }).setLngLat([r.lng, r.lat]).addTo(map);
      });
  }, [list, ready]);

  const valid = list.filter((r) => r.usAqi != null);
  const worst = valid.reduce<(typeof valid)[number] | null>((w, r) => (!w || r.usAqi! > w.usAqi! ? r : w), null);
  const best = valid.reduce<(typeof valid)[number] | null>((w, r) => (!w || r.usAqi! < w.usAqi! ? r : w), null);

  return (
    <Panel
      title="Air quality map"
      icon="🗺️"
      source="Open-Meteo air quality · basemap © OpenFreeMap, OpenStreetMap contributors"
      status={regions.data?.status ?? null}
      updated={regions.lastUpdated}
    >
      {best && worst && best.key !== worst.key && (
        <div className="aqi-map-sum">
          Cleanest: <b style={{ color: aqiColor(best.usAqi) }}>{best.name} ({Math.round(best.usAqi!)})</b>
          {" · "}
          Worst: <b style={{ color: aqiColor(worst.usAqi) }}>{worst.name} ({Math.round(worst.usAqi!)})</b>
        </div>
      )}
      <div className="aqi-map" ref={boxRef}>
        {failed && (
          <div className="aqi-map-fail">
            Map tiles couldn&apos;t load. <Link href="/aqi">See every area as a list →</Link>
          </div>
        )}
      </div>
      <div className="note">Tap a bubble for that area&apos;s live reading, seasonal pattern and advice.</div>
    </Panel>
  );
}
