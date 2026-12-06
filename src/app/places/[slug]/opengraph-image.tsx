import { ImageResponse } from "next/og";
import { PLACES, PLACE_BY_KEY } from "@/lib/places";
import { bestTimeFor } from "@/lib/placeTime";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Delhi place guide card by NETRA";

export function generateStaticParams() {
  return PLACES.map((p) => ({ slug: p.key }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PLACE_BY_KEY.get(slug);
  const name = p?.name ?? "Delhi";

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
          background: "linear-gradient(135deg, #0b1020 0%, #16224a 100%)",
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
          <div style={{ fontSize: 30, color: "#9aa4c6", display: "flex" }}>VISIT DELHI</div>
          <div style={{ fontSize: name.length > 24 ? 58 : 80, fontWeight: 800, display: "flex" }}>
            {name}
          </div>
          {p && (
            <div style={{ fontSize: 32, color: "#c9d4f0", display: "flex", maxWidth: 1000 }}>
              {p.blurb}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9aa4c6" }}>
          <div style={{ display: "flex" }}>
            {p ? `Nearest metro ${p.station} · Best time: ${bestTimeFor(p)}` : ""}
          </div>
          <div style={{ display: "flex", color: "#7ce0c3" }}>netra · live Delhi dashboard</div>
        </div>
      </div>
    ),
    size
  );
}
