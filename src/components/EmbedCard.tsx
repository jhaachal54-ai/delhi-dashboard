"use client";

import { useEffect, useState } from "react";

// "Put Delhi's AQI on your site" — the widget costs nothing to serve and every
// embed is a live backlink to NETRA.
export function EmbedCard() {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const snippet = `<iframe src="${origin || "https://your-site"}/embed/aqi" width="260" height="150" style="border:0;border-radius:16px" title="Delhi AQI — NETRA" loading="lazy"></iframe>`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section className="panel col-full about-section embed-card">
      <h3>📦 Put Delhi&apos;s live AQI on your site</h3>
      <p>
        Run a blog, school site or society page? Embed NETRA&apos;s live AQI card — free,
        auto-refreshing, one line of HTML:
      </p>
      <div className="embed-demo">
        {origin && (
          <iframe
            src={`${origin}/embed/aqi`}
            width={260}
            height={150}
            style={{ border: 0, borderRadius: 16 }}
            title="Delhi AQI — NETRA"
            loading="lazy"
          />
        )}
        <div className="embed-code">
          <code>{snippet}</code>
          <button className="chip" onClick={copy}>
            {copied ? "✅ Copied!" : "📋 Copy embed code"}
          </button>
        </div>
      </div>
    </section>
  );
}
