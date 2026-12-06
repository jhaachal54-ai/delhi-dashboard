"use client";

import { aqiAdvice, aqiBand, aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";

// Live AQI hero for an area page: current reading for this region plus its
// rank among all tracked NCR points, from the shared regions feed.
export function RegionLive({ regionKey }: { regionKey: string }) {
  const { data, loading } = useFeeds().regions;
  const regions = data?.data.regions ?? [];
  const me = regions.find((r) => r.key === regionKey) ?? null;

  if (!me) {
    return loading ? (
      <>
        <div className="skeleton sk-block" />
        <div className="skeleton sk-line" style={{ width: "55%" }} />
      </>
    ) : (
      <div className="note">Live reading unavailable right now — try again in a minute.</div>
    );
  }

  const ranked = regions
    .filter((r) => r.usAqi != null)
    .sort((a, b) => (a.usAqi ?? 0) - (b.usAqi ?? 0));
  const rank = ranked.findIndex((r) => r.key === regionKey);
  const color = aqiColor(me.usAqi);

  return (
    <div>
      <div className="seo-aqi-hero">
        <div className="seo-aqi-num" style={{ color }}>
          {me.usAqi ?? "—"}
        </div>
        <div>
          <div className="seo-aqi-band" style={{ color }}>
            {aqiBand(me.usAqi)}
          </div>
          <div className="seo-row-sub">
            US AQI · live{me.pm2_5 != null ? ` · PM2.5 ${Math.round(me.pm2_5)} µg/m³` : ""}
          </div>
          <div className="seo-row-sub">
            {me.emoji} {me.description}
            {me.temperature != null ? ` · ${Math.round(me.temperature)}°` : ""}
          </div>
        </div>
      </div>
      {rank >= 0 && ranked.length > 1 && (
        <div className="hint">
          📊 Rank right now: <b>#{rank + 1}</b> cleanest of {ranked.length} tracked NCR areas.
        </div>
      )}
      {me.usAqi != null && <div className="hint">💡 {aqiAdvice(me.usAqi)}</div>}
    </div>
  );
}
