"use client";

import { amazonSearch } from "@/lib/affiliates";
import { useFeeds } from "@/lib/feeds";

// Contextual (and honest) commerce: only appears when the air is actually bad
// enough that masks/purifiers are sensible advice, not clutter.
export function AirShopCard() {
  const aqi = useFeeds().air.data?.data.usAqi ?? null;
  if (aqi == null || aqi < 150) return null;

  const severe = aqi > 200;
  return (
    <section className="panel seo-block air-shop col-half">
      <h3>😷 {severe ? "Protect yourself today" : "Worth having on days like this"}</h3>
      <p className="seo-p">
        At AQI {aqi}, doctors recommend an N95/FFP2 mask outdoors
        {severe ? " and a HEPA purifier for the room you sleep in." : "."}
      </p>
      <div className="air-shop-links">
        <a href={amazonSearch("N95 mask pack")} target="_blank" rel="noopener noreferrer nofollow sponsored">
          N95 masks →
        </a>
        <a
          href={amazonSearch("HEPA air purifier bedroom")}
          target="_blank"
          rel="noopener noreferrer nofollow sponsored"
        >
          Air purifiers →
        </a>
        <a
          href={amazonSearch("car cabin air filter PM2.5")}
          target="_blank"
          rel="noopener noreferrer nofollow sponsored"
        >
          Car cabin filters →
        </a>
      </div>
      <div className="note">
        Links open Amazon.in search results; purchases may earn NETRA a small commission at no
        extra cost to you. That&apos;s what keeps this site free.
      </div>
    </section>
  );
}
