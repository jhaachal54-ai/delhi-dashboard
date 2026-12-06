import { ImageResponse } from "next/og";
import { REGION_BY_SLUG, REGION_SLUGS } from "@/lib/regions";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Delhi area AQI card by NETRA";

export function generateStaticParams() {
  return REGION_SLUGS.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const region = REGION_BY_SLUG.get(slug);
  const name = region?.name ?? "Delhi NCR";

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
          background: "linear-gradient(135deg, #0b1020 0%, #1a2410 100%)",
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

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 30, color: "#9aa4c6", display: "flex" }}>
            LIVE AIR QUALITY
          </div>
          <div style={{ fontSize: name.length > 22 ? 60 : 80, fontWeight: 800, display: "flex" }}>
            {name}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {["#4ade80", "#facc15", "#fb923c", "#fb7185", "#c084fc", "#f43f5e"].map((c) => (
              <div
                key={c}
                style={{ width: 120, height: 16, borderRadius: 8, background: c, display: "flex" }}
              />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9aa4c6" }}>
          <div style={{ display: "flex" }}>
            Live US AQI · seasonal pattern · what to do about it
          </div>
          <div style={{ display: "flex", color: "#7ce0c3" }}>netra · live Delhi dashboard</div>
        </div>
      </div>
    ),
    size
  );
}
