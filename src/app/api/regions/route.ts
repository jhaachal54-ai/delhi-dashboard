import { NextResponse } from "next/server";
import { fetchWithTimeout } from "@/lib/http";
import { REGIONS } from "@/lib/regions";
import type { ApiEnvelope, RegionWx } from "@/lib/types";
import { describeWmo } from "@/lib/wmo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WX_URL =
  "https://api.open-meteo.com/v1/forecast?" +
  new URLSearchParams({
    latitude: REGIONS.map((r) => r.lat).join(","),
    longitude: REGIONS.map((r) => r.lng).join(","),
    current: "temperature_2m,apparent_temperature,precipitation,weather_code,is_day",
    timezone: "Asia/Kolkata",
  }).toString();

const AIR_URL =
  "https://air-quality-api.open-meteo.com/v1/air-quality?" +
  new URLSearchParams({
    latitude: REGIONS.map((r) => r.lat).join(","),
    longitude: REGIONS.map((r) => r.lng).join(","),
    current: "us_aqi,pm2_5",
    timezone: "Asia/Kolkata",
  }).toString();

export async function GET() {
  try {
    const [wxRes, airRes] = await Promise.all([
      fetchWithTimeout(WX_URL, { timeoutMs: 9000 }),
      fetchWithTimeout(AIR_URL, { timeoutMs: 9000 }),
    ]);
    if (!wxRes.ok) throw new Error(`Open-Meteo regions responded ${wxRes.status}`);
    const json = await wxRes.json();
    // Air quality is a bonus layer — tolerate its failure without killing weather.
    const airJson = airRes.ok ? await airRes.json() : null;
    // Single-location responses are an object; multi-location is an array.
    const arr: any[] = Array.isArray(json) ? json : [json];
    const airArr: any[] = airJson ? (Array.isArray(airJson) ? airJson : [airJson]) : [];

    const regions: RegionWx[] = REGIONS.map((r, i) => {
      const c = arr[i]?.current ?? {};
      const a = airArr[i]?.current ?? {};
      const { description, emoji } = describeWmo(c.weather_code ?? null, c.is_day === 1);
      return {
        key: r.key,
        name: r.name,
        lat: r.lat,
        lng: r.lng,
        temperature: c.temperature_2m ?? null,
        apparent: c.apparent_temperature ?? null,
        precipitation: c.precipitation ?? null,
        description,
        emoji,
        usAqi: a.us_aqi ?? null,
        pm2_5: a.pm2_5 ?? null,
      };
    });

    const envelope: ApiEnvelope<{ regions: RegionWx[] }> = {
      status: "live",
      source: "Open-Meteo (12 NCR locations)",
      fetchedAt: new Date().toISOString(),
      data: { regions },
    };
    return NextResponse.json(envelope);
  } catch (err) {
    const envelope: ApiEnvelope<{ regions: RegionWx[] }> = {
      status: "error",
      source: "Open-Meteo (12 NCR locations)",
      fetchedAt: new Date().toISOString(),
      note: err instanceof Error ? err.message : "Failed to fetch region weather.",
      data: { regions: [] },
    };
    return NextResponse.json(envelope, { status: 200 });
  }
}
