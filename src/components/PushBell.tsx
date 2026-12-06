"use client";

import { useEffect, useState } from "react";

// Subscribe/unsubscribe this browser to AQI alert pushes. Renders nothing when
// VAPID keys aren't configured or the browser can't do push. Also fires the
// opportunistic /api/push/check ping (server-side throttled to 30 min).
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function b64ToUint8(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushBell() {
  const [state, setState] = useState<"unsupported" | "off" | "on" | "busy">("unsupported");

  useEffect(() => {
    if (!PUBLIC_KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    fetch("/api/push/check").catch(() => {});
    navigator.serviceWorker.ready.then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    });
  }, []);

  if (state === "unsupported") return null;

  const toggle = async () => {
    if (state === "busy") return;
    const prev = state;
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setState("off");
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("off");
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: b64ToUint8(PUBLIC_KEY) as unknown as BufferSource,
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      setState(res.ok ? "on" : "off");
    } catch {
      setState(prev);
    }
  };

  return (
    <section className="panel seo-block col-half push-card">
      <h3>🔔 AQI alerts</h3>
      <p className="seo-p">
        {state === "on"
          ? "This browser gets a ping when the air turns bad — and when it clears up."
          : "One notification when Delhi's air crosses into Very Unhealthy — and one when it recovers. No account needed."}
      </p>
      <button className="about-cta seo-cta" onClick={toggle} disabled={state === "busy"}>
        {state === "on" ? "Turn alerts off" : state === "busy" ? "…" : "Turn alerts on"}
      </button>
    </section>
  );
}
