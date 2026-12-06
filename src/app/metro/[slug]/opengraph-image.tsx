import { ImageResponse } from "next/og";
import { stationInfo } from "@/lib/stationInfo";
import { ALL_STATION_SLUGS, STATION_BY_SLUG } from "@/lib/stationSlugs";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Delhi Metro station card by NETRA";

export function generateStaticParams() {
  return ALL_STATION_SLUGS.map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const name = STATION_BY_SLUG.get(slug) ?? "Delhi Metro";
  const info = stationInfo(name);
  const lines = info?.lines ?? [];
  const first = info?.service[0]?.first;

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
          <div style={{ fontSize: 26, color: "#9aa4c6", display: "flex" }}>the eye on Delhi</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 30, color: "#9aa4c6", display: "flex" }}>
            DELHI METRO STATION
          </div>
          <div style={{ fontSize: name.length > 22 ? 62 : 84, fontWeight: 800, display: "flex" }}>
            {name}
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {lines.map((l) => (
              <div
                key={l.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: 999,
                  padding: "10px 24px",
                  fontSize: 28,
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    background: l.color,
                    display: "flex",
                  }}
                />
                {l.name} Line
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9aa4c6" }}>
          <div style={{ display: "flex" }}>
            {first ? `First train ${first} · timings, interchanges & nearby places` : "Timings, interchanges & nearby places"}
          </div>
          <div style={{ display: "flex", color: "#7ce0c3" }}>netra · live Delhi dashboard</div>
        </div>
      </div>
    ),
    size
  );
}
