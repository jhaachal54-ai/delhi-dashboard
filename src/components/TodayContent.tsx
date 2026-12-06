"use client";

import Link from "next/link";
import { aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";
import { computeHeadOut } from "@/lib/score";
import { ShareScore } from "./ShareScore";

// The shareable one-page "Delhi today" summary: score, air, weather, events.
// Everything comes from the shared feeds — no extra API calls.
export function TodayContent() {
  const feeds = useFeeds();
  const air = feeds.air.data?.data ?? null;
  const wx = feeds.weather.data?.data ?? null;
  const eventsEnv = feeds.events.data ?? null;
  const events = eventsEnv?.data ?? null;
  const score = computeHeadOut(air, wx, events);

  const today = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <>
      <section className="panel col-full seo-block today-hero" style={{ "--i": 0 } as React.CSSProperties}>
        <div className="seo-row-sub">{today} · Delhi NCR</div>
        {score.ready ? (
          <>
            <div className="today-score" style={{ color: score.color }}>
              {score.score}
              <span className="today-score-max">/100</span>
            </div>
            <h3 className="today-verdict" style={{ color: score.color }}>
              {score.verdict}
            </h3>
            <div className="today-reasons">
              {score.reasons.map((r) => (
                <span key={r.text} className={`chip tone-${r.tone}`}>
                  {r.icon} {r.text}
                </span>
              ))}
            </div>
            {score.outlook && <div className="hint">🔭 {score.outlook}</div>}
            <div className="today-actions">
              <ShareScore score={score} />
              <Link href="/home" className="about-cta seo-cta">
                Plan something →
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="skeleton sk-block" />
            <div className="skeleton sk-line" style={{ width: "50%" }} />
          </>
        )}
      </section>

      <section className="panel col-half seo-block" style={{ "--i": 1 } as React.CSSProperties}>
        <h3>🌤️ Weather now</h3>
        {wx ? (
          <>
            <div className="seo-aqi-hero">
              <div className="seo-aqi-num">
                {wx.temperature != null ? `${Math.round(wx.temperature)}°` : "—"}
              </div>
              <div>
                <div className="seo-aqi-band">
                  {wx.emoji} {wx.description}
                </div>
                <div className="seo-row-sub">
                  {wx.apparent != null ? `Feels like ${Math.round(wx.apparent)}°` : ""}
                  {wx.humidity != null ? ` · ${wx.humidity}% humidity` : ""}
                </div>
                <div className="seo-row-sub">
                  {wx.sunrise ? `🌅 ${wx.sunrise}` : ""}
                  {wx.sunset ? ` · 🌇 ${wx.sunset}` : ""}
                </div>
              </div>
            </div>
            <Link href="/weather" className="seo-more">
              Hourly &amp; 7-day forecast →
            </Link>
          </>
        ) : (
          <div className="skeleton sk-block" />
        )}
      </section>

      <section className="panel col-half seo-block" style={{ "--i": 2 } as React.CSSProperties}>
        <h3>🌫️ Air quality</h3>
        {air ? (
          <>
            <div className="seo-aqi-hero">
              <div className="seo-aqi-num" style={{ color: aqiColor(air.usAqi) }}>
                {air.usAqi ?? "—"}
              </div>
              <div>
                <div className="seo-aqi-band" style={{ color: aqiColor(air.usAqi) }}>
                  {air.category}
                </div>
                <div className="seo-row-sub">
                  US AQI · Connaught Place
                  {air.pm2_5 != null ? ` · PM2.5 ${Math.round(air.pm2_5)}` : ""}
                </div>
              </div>
            </div>
            <Link href="/aqi" className="seo-more">
              AQI in your area →
            </Link>
          </>
        ) : (
          <div className="skeleton sk-block" />
        )}
      </section>

      <section className="panel col-full seo-block" style={{ "--i": 3 } as React.CSSProperties}>
        <h3>🎫 On in the city</h3>
        {events && events.events.length > 0 ? (
          <>
            {events.events.slice(0, 3).map((e) => (
              <div className="seo-row" key={e.id}>
                <div>
                  <b>
                    {e.url ? (
                      <a href={e.url} target="_blank" rel="noopener noreferrer">
                        {e.name}
                      </a>
                    ) : (
                      e.name
                    )}
                  </b>
                  <div className="seo-row-sub">
                    {e.dateLabel}
                    {e.venue ? ` · ${e.venue}` : ""}
                  </div>
                </div>
              </div>
            ))}
            <Link href="/events" className="seo-more">
              All events &amp; restaurants →
            </Link>
          </>
        ) : (
          <div className="seo-row-sub">
            {eventsEnv ? "Nothing major listed today." : "Loading events…"}
          </div>
        )}
      </section>
    </>
  );
}
