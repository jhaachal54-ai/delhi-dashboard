"use client";

import { useEffect, useRef } from "react";

// Visitor tips & comments via Giscus — free, stored as GitHub Discussions in
// your own repo, sign-in with GitHub (which keeps spam down). No database.
// Setup: enable Discussions on the repo, install the giscus app
// (github.com/apps/giscus), then copy the four values from giscus.app into:
//   NEXT_PUBLIC_GISCUS_REPO=owner/repo
//   NEXT_PUBLIC_GISCUS_REPO_ID=...
//   NEXT_PUBLIC_GISCUS_CATEGORY=Comments
//   NEXT_PUBLIC_GISCUS_CATEGORY_ID=...
const REPO = process.env.NEXT_PUBLIC_GISCUS_REPO ?? "";
const REPO_ID = process.env.NEXT_PUBLIC_GISCUS_REPO_ID ?? "";
const CATEGORY = process.env.NEXT_PUBLIC_GISCUS_CATEGORY ?? "";
const CATEGORY_ID = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ?? "";
const CONFIGURED = Boolean(REPO && REPO_ID && CATEGORY && CATEGORY_ID);
const DEV = process.env.NODE_ENV !== "production";

const giscusTheme = () =>
  document.documentElement.dataset.theme === "light" ? "light" : "transparent_dark";

export function Comments({ term, title }: { term: string; title: string }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!CONFIGURED || !box) return;
    box.innerHTML = "";
    const s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    const attrs: Record<string, string> = {
      "data-repo": REPO,
      "data-repo-id": REPO_ID,
      "data-category": CATEGORY,
      "data-category-id": CATEGORY_ID,
      "data-mapping": "specific",
      "data-term": term,
      "data-strict": "1",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": "top",
      "data-theme": giscusTheme(),
      "data-lang": "en",
      "data-loading": "lazy",
    };
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
    box.appendChild(s);

    // Keep the widget in step with the site's day/night theme.
    const obs = new MutationObserver(() => {
      const frame = box.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
      frame?.contentWindow?.postMessage(
        { giscus: { setConfig: { theme: giscusTheme() } } },
        "https://giscus.app"
      );
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, [term]);

  if (!CONFIGURED && !DEV) return null;

  return (
    <section className="panel col-full seo-block comments" style={{ "--i": 3 } as React.CSSProperties}>
      <h3>💬 Tips from visitors — {title}</h3>
      {CONFIGURED ? (
        <div ref={boxRef} className="giscus" />
      ) : (
        <div className="note">
          (Only you see this, in development.) Comments are off until the NEXT_PUBLIC_GISCUS_*
          values are set in .env.local — see .env.local.example.
        </div>
      )}
    </section>
  );
}
