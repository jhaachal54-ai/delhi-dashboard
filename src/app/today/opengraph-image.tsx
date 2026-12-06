import { ImageResponse } from "next/og";
import { aqiBand, aqiColor } from "@/lib/aqi";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Delhi today — live score card by NETRA";

// Live share card: whoever pastes the /today link into WhatsApp gets today's
// actual AQI and temperature on the preview. Best-effort — falls back to a
// plain card if the upstream calls fail.
async function liveNumbers(): Promise<{ aqi: number | null; temp: number | null }> {
  try {
    const [airRes, wxRes] = await Promise.allSettled([
      fetch(
        "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6139&longitude=77.209&current=us_aqi&timezone=Asia%2FKolkata",
        { cache: "no-store", signal: AbortSignal.timeout(4000) }
      ).then((r) => r.json()),
      fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.209&current=temperature_2m&timezone=Asia%2FKolkata",
        { cache: "no-store", signal: AbortSignal.timeout(4000) }
      ).then((r) => r.json()),
    ]);
    return {
      aqi: airRes.status === "fulfilled" ? airRes.value?.current?.us_aqi ?? null : null,
      temp: wxRes.status === "fulfilled" ? wxRes.value?.current?.temperature_2m ?? null : null,
    };
  } catch {
    return { aqi: null, temp: null };
  }
}

export default async function Image() {
  const { aqi, temp } = await liveNumbers();
  const date = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #0b1020 0%, #131b36 100%)",
          color: "#eef1fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              border: "5px solid #7ce0c3",
              display: "flex",
            }}
          />
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 8, display: "flex" }}>
            NETRA
          </div>
          <div style={{ fontSize: 26, color: "#9aa4c6", display: "flex" }}>{date}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, display: "flex" }}>Delhi, today</div>
          <div style={{ display: "flex", gap: 20 }}>
            {aqi != null && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  background: "rgba(255,255,255,0.07)",
                  borderRadius: 24,
                  padding: "24px 40px",
                }}
              >
                <div style={{ fontSize: 26, color: "#9aa4c6", display: "flex" }}>US AQI</div>
                <div style={{ fontSize: 64, fontWeight: 800, color: aqiColor(aqi), display: "flex" }}>
                  {Math.round(aqi)}
                </div>
                <div style={{ fontSize: 26, color: aqiColor(aqi), display: "flex" }}>
                  {aqiBand(aqi)}
                </div>
              </div>
            )}
            {temp != null && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  background: "rgba(255,255,255,0.07)",
                  borderRadius: 24,
                  padding: "24px 40px",
                }}
              >
                <div style={{ fontSize: 26, color: "#9aa4c6", display: "flex" }}>Temperature</div>
                <div style={{ fontSize: 64, fontWeight: 800, display: "flex" }}>
                  {Math.round(temp)}°C
                </div>
                <div style={{ fontSize: 26, color: "#9aa4c6", display: "flex" }}>Connaught Place</div>
              </div>
            )}
            {aqi == null && temp == null && (
              <div style={{ fontSize: 34, color: "#c9d4f0", display: "flex" }}>
                Live score · air · weather · events — in one glance
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9aa4c6" }}>
          <div style={{ display: "flex" }}>Should you head out? One live number decides.</div>
          <div style={{ display: "flex", color: "#7ce0c3" }}>netra · live Delhi dashboard</div>
        </div>
      </div>
    ),
    size
  );
}
