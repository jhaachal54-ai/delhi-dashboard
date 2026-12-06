"use client";

import Link from "next/link";
import { aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";
import { computeHeadOut } from "@/lib/score";

// Live "conditions right now" strip for a place/area SEO page — the page shell
// is static for crawlers, this hydrates with the shared feeds.
export function PlaceLive({ planHref }: { planHref: string }) {
  const feeds = useFeeds();
  const air = feeds.air.data?.data ?? null;
  const wx = feeds.weather.data?.data ?? null;
  const events = feeds.events.data?.data ?? null;
  const score = computeHeadOut(air, wx, events);

  return (
    <div className="seo-live">
      <div className="seo-live-item">
        <span className="seo-live-k">Right now</span>
        <b style={{ color: score.ready ? score.color : "var(--text-dim)" }}>
          {score.ready ? `${score.score}/100 · ${score.verdict}` : "checking…"}
        </b>
      </div>
      <div className="seo-live-item">
        <span className="seo-live-k">Air</span>
        <b style={{ color: aqiColor(air?.usAqi ?? null) }}>
          {air?.usAqi != null ? `AQI ${air.usAqi} · ${air.category}` : "—"}
        </b>
      </div>
      <div className="seo-live-item">
        <span className="seo-live-k">Weather</span>
        <b>
          {wx ? `${wx.emoji} ${wx.temperature != null ? Math.round(wx.temperature) + "°" : ""} ${wx.description}` : "—"}
        </b>
      </div>
      <Link href={planHref} className="about-cta seo-cta">
        Plan the visit live →
      </Link>
    </div>
  );
}
