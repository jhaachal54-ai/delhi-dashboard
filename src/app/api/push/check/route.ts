import { NextResponse } from "next/server";
import webpush from "web-push";
import { aqiBand } from "@/lib/aqi";
import { fetchWithTimeout } from "@/lib/http";
import { allSubs, removeSub } from "@/lib/pushStore";
import { readFresh, readStale, write } from "@/lib/serverCache";
import type { ApiEnvelope } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Opportunistic alert check: every visitor's browser pings this once per page
// load; the serverCache throttle means the real work (one Open-Meteo call +
// pushes) runs at most every 30 minutes no matter the traffic. Alerts fire
// when the AQI band crosses into/out of "Very unhealthy" (>200).
const CHECK_TTL = 30 * 60_000;
const ALERT_ABOVE = 200;

interface CheckState {
  aqi: number | null;
  alerted: boolean; // were subscribers last told the air is bad?
  sent: number;
}

export async function GET() {
  const cached = readFresh<CheckState>("push-check", CHECK_TTL);
  if (cached) return NextResponse.json({ ok: true, throttled: true, ...cached.data });

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const state: CheckState = { aqi: null, alerted: false, sent: 0 };
  // Previous state regardless of age, to detect band crossings across checks.
  const prev = readStale<CheckState>("push-check")?.data ?? null;

  try {
    const res = await fetchWithTimeout(
      "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6139&longitude=77.209&current=us_aqi&timezone=Asia%2FKolkata",
      { timeoutMs: 8000 }
    );
    const json = await res.json();
    state.aqi = json?.current?.us_aqi ?? null;
  } catch {
    /* leave aqi null */
  }

  const bad = state.aqi != null && state.aqi > ALERT_ABOVE;
  state.alerted = prev?.alerted ?? false;

  if (publicKey && privateKey && state.aqi != null && bad !== state.alerted) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
      publicKey,
      privateKey
    );
    const payload = JSON.stringify(
      bad
        ? {
            title: `Delhi AQI is ${Math.round(state.aqi)} — ${aqiBand(state.aqi)}`,
            body: "Mask up outdoors and keep outings short. Tap for area-wise readings.",
            url: "/aqi",
          }
        : {
            title: `Air improved — AQI ${Math.round(state.aqi)} (${aqiBand(state.aqi)})`,
            body: "Better window to head out. Tap to see the live score.",
            url: "/today",
          }
    );
    for (const sub of allSubs()) {
      try {
        await webpush.sendNotification(sub, payload);
        state.sent++;
      } catch (err: unknown) {
        const code = (err as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) removeSub(sub.endpoint); // dead subscription
      }
    }
    state.alerted = bad;
  }

  const envelope: ApiEnvelope<CheckState> = {
    status: "live",
    source: "NETRA push check",
    fetchedAt: new Date().toISOString(),
    data: state,
  };
  write("push-check", envelope);
  return NextResponse.json({ ok: true, throttled: false, ...state });
}
