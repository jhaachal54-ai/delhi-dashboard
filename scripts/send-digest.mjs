// Morning digest for a Telegram channel: today's air, weather and the best
// window to head out, posted by a free Telegram bot. Standalone (plain Node 18+
// fetch, no build), so it runs from GitHub Actions on a schedule even before
// the site is deployed — see .github/workflows/digest.yml.
//
//   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=@yourchannel node scripts/send-digest.mjs
//   node scripts/send-digest.mjs --dry-run      # print the message, send nothing
//
// Setup (all free): talk to @BotFather in Telegram -> /newbot -> copy the token.
// Create a channel, add the bot as an admin, and use "@channelname" as the chat id.
// Locally the script also reads both values from .env.local.
import { existsSync, readFileSync } from "fs";

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] == null && m[2] !== "") process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const DRY = process.argv.includes("--dry-run");
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT = process.env.TELEGRAM_CHAT_ID;
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const LAT = 28.6139, LNG = 77.209, TZ = "Asia/Kolkata";

if (!DRY && (!TOKEN || !CHAT)) {
  console.log("Telegram digest not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) — skipping.");
  process.exit(0);
}

const band = (a) =>
  a == null ? "Unknown" : a <= 50 ? "Good" : a <= 100 ? "Moderate" : a <= 150 ? "Unhealthy for sensitive groups"
  : a <= 200 ? "Unhealthy" : a <= 300 ? "Very unhealthy" : "Hazardous";
const dot = (a) => (a == null ? "⚪" : a <= 50 ? "🟢" : a <= 100 ? "🟡" : a <= 150 ? "🟠" : a <= 200 ? "🔴" : a <= 300 ? "🟣" : "🟤");
const advice = (a) =>
  a == null ? "" : a <= 100 ? "Good day to be outdoors." : a <= 150 ? "Sensitive groups should go easy outdoors."
  : a <= 200 ? "Wear an N95 outdoors and keep workouts indoors." : "Limit time outside; N95 essential, purifier on indoors.";
const ampm = (h) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res.json();
}

const q = (o) => new URLSearchParams({ latitude: LAT, longitude: LNG, timezone: TZ, forecast_days: "1", ...o });
const [air, wx] = await Promise.all([
  getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${q({ current: "us_aqi", hourly: "us_aqi" })}`),
  getJson(
    `https://api.open-meteo.com/v1/forecast?${q({
      current: "temperature_2m",
      hourly: "apparent_temperature,precipitation_probability",
      daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset",
    })}`
  ),
]);

const aqi = air.current?.us_aqi ?? null;
const tMax = wx.daily?.temperature_2m_max?.[0], tMin = wx.daily?.temperature_2m_min?.[0];
const rain = wx.daily?.precipitation_probability_max?.[0] ?? 0;
const sunset = (wx.daily?.sunset?.[0] ?? "").slice(11, 16);

// Best two-hour window between 7 am and 9 pm (same scoring as the site).
const hourAqi = new Map((air.hourly?.time ?? []).map((t, i) => [t, air.hourly.us_aqi[i]]));
const hours = (wx.hourly?.time ?? [])
  .map((t, i) => {
    const a = hourAqi.get(t) ?? null, app = wx.hourly.apparent_temperature[i], r = wx.hourly.precipitation_probability[i];
    let s = 100;
    if (a != null) s -= Math.min(70, a / 4);
    if (app != null) s -= Math.min(30, Math.abs(app - 24) * 1.6);
    if (r != null) s -= r * 0.35;
    return { h: Number(t.slice(11, 13)), a, s };
  })
  .filter((x) => x.h >= 7 && x.h <= 21);
let best = null;
for (let i = 0; i < hours.length - 1; i++) {
  const s = hours[i].s + hours[i + 1].s;
  if (!best || s > best.s) best = { s, from: hours[i].h, a: hours[i].a };
}

const date = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date());
const lines = [
  `👁️ <b>NETRA · Delhi today</b> — ${date}`,
  "",
  `${dot(aqi)} <b>Air:</b> AQI ${aqi ?? "—"} · ${band(aqi)}`,
  advice(aqi) && `   ${advice(aqi)}`,
  `🌡️ <b>Weather:</b> ${tMin != null ? Math.round(tMin) : "—"}° – ${tMax != null ? Math.round(tMax) : "—"}°${rain >= 30 ? ` · 🌧️ ${rain}% chance of rain` : " · dry"}`,
  best && `🕰️ <b>Best time out:</b> ${ampm(best.from)} – ${ampm(best.from + 2)}${best.a != null ? ` (AQI ~${Math.round(best.a)})` : ""}`,
  sunset && `🌇 Sunset ${sunset}`,
  "",
  SITE ? `Live score, events & metro → ${SITE}/today` : "Live score, events & metro on NETRA",
].filter((l) => l !== false && l != null);
const text = lines.join("\n");

if (DRY) {
  console.log(text);
  process.exit(0);
}

const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ chat_id: CHAT, text, parse_mode: "HTML", disable_web_page_preview: !SITE }),
});
const out = await res.json().catch(() => ({}));
if (!res.ok || !out.ok) {
  console.error("Telegram refused the message:", out.description ?? res.status);
  process.exit(1);
}
console.log("Digest sent.");
