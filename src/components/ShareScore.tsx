"use client";

import { useState } from "react";
import { aqiBand, aqiColor } from "@/lib/aqi";
import { useFeeds } from "@/lib/feeds";
import type { HeadOutScore } from "@/lib/score";

interface StoryExtras {
  aqi: number | null;
  temp: number | null;
  emoji: string | null;
  desc: string | null;
}

// Renders the current "should I head out?" score as a shareable PNG card,
// drawn on a canvas (no libraries). Uses the Web Share API when available,
// otherwise downloads the file.
function drawCard(s: HeadOutScore): HTMLCanvasElement {
  const S = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  // backdrop + a glow in the score's colour
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, S, S);
  const glow = ctx.createRadialGradient(S / 2, 430, 30, S / 2, 430, 560);
  glow.addColorStop(0, `${s.color}44`);
  glow.addColorStop(1, "#0b102000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, S, S);

  // wordmark
  ctx.textAlign = "center";
  ctx.fillStyle = "#eef1fb";
  ctx.font = "800 46px Segoe UI, Arial, sans-serif";
  ctx.letterSpacing = "6px";
  ctx.fillText("NETRA", S / 2, 108);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = "#8e98b8";
  ctx.font = "400 22px Segoe UI, Arial, sans-serif";
  ctx.fillText("NCR · Events · Transit · Rain · Air", S / 2, 146);

  // score ring
  const cx = S / 2;
  const cy = 440;
  const r = 165;
  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1b2340";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = s.color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * s.score) / 100);
  ctx.stroke();

  // score number
  ctx.fillStyle = s.color;
  ctx.font = "800 168px Segoe UI, Arial, sans-serif";
  ctx.fillText(String(s.score), cx, cy + 52);
  ctx.fillStyle = "#8e98b8";
  ctx.font = "500 30px Segoe UI, Arial, sans-serif";
  ctx.fillText("/ 100", cx, cy + 100);

  // question + verdict
  ctx.fillStyle = "#8e98b8";
  ctx.font = "600 26px Segoe UI, Arial, sans-serif";
  ctx.fillText("SHOULD I HEAD OUT IN DELHI RIGHT NOW?", cx, 700);
  ctx.fillStyle = "#eef1fb";
  ctx.font = "700 46px Segoe UI, Arial, sans-serif";
  // shrink the verdict until it fits the card width
  let size = 46;
  while (ctx.measureText(s.verdict).width > S - 120 && size > 24) {
    size -= 2;
    ctx.font = `700 ${size}px Segoe UI, Arial, sans-serif`;
  }
  ctx.fillText(s.verdict, cx, 764);

  // reason chips
  const chips = s.reasons.slice(0, 3).map((x) => x.text);
  ctx.font = "500 24px Segoe UI, Arial, sans-serif";
  const widths = chips.map((c) => ctx.measureText(c).width + 44);
  const gap = 16;
  let total = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
  let x = cx - total / 2;
  const y = 850;
  chips.forEach((c, i) => {
    const w = widths[i];
    ctx.fillStyle = "#161d38";
    ctx.beginPath();
    ctx.roundRect(x, y, w, 56, 28);
    ctx.fill();
    ctx.fillStyle = "#c3ccec";
    ctx.textAlign = "center";
    ctx.fillText(c, x + w / 2, y + 37);
    x += w + gap;
  });

  // footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#5f688a";
  ctx.font = "400 22px Segoe UI, Arial, sans-serif";
  const when = new Date().toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
  ctx.fillText(`${when} IST · the eye on Delhi`, cx, 1000);

  return canvas;
}

const FONT = "Segoe UI, Arial, sans-serif";

// Tall 9:16 card sized for Instagram Stories / WhatsApp Status.
function drawStory(s: HeadOutScore, x: StoryExtras): HTMLCanvasElement {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const cx = W / 2;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0b1020");
  bg.addColorStop(1, "#141d3c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(cx, 700, 40, cx, 700, 760);
  glow.addColorStop(0, `${s.color}55`);
  glow.addColorStop(1, "#0b102000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  // header (kept clear of the top ~220px that story UIs cover)
  ctx.fillStyle = "#eef1fb";
  ctx.font = `800 60px ${FONT}`;
  ctx.letterSpacing = "10px";
  ctx.fillText("NETRA", cx, 300);
  ctx.letterSpacing = "0px";
  const date = new Date().toLocaleString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });
  ctx.fillStyle = "#8e98b8";
  ctx.font = `400 32px ${FONT}`;
  ctx.fillText(`${date} · Delhi`, cx, 352);

  ctx.fillStyle = "#c3ccec";
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText("Should I head out right now?", cx, 470);

  // ring
  const cy = 760;
  const r = 230;
  ctx.lineWidth = 34;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1b2340";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = s.color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * s.score) / 100);
  ctx.stroke();
  ctx.fillStyle = s.color;
  ctx.font = `800 230px ${FONT}`;
  ctx.fillText(String(s.score), cx, cy + 75);
  ctx.fillStyle = "#8e98b8";
  ctx.font = `500 40px ${FONT}`;
  ctx.fillText("/ 100", cx, cy + 140);

  // verdict, shrunk to fit
  ctx.fillStyle = "#eef1fb";
  let size = 64;
  ctx.font = `800 ${size}px ${FONT}`;
  while (ctx.measureText(s.verdict).width > W - 140 && size > 30) {
    size -= 2;
    ctx.font = `800 ${size}px ${FONT}`;
  }
  ctx.fillText(s.verdict, cx, 1130);

  // AQI + weather tiles
  const tiles: { k: string; v: string; sub: string; color: string }[] = [];
  if (x.aqi != null)
    tiles.push({ k: "AIR", v: String(Math.round(x.aqi)), sub: aqiBand(x.aqi), color: aqiColor(x.aqi) });
  if (x.temp != null)
    tiles.push({
      k: "WEATHER",
      v: `${Math.round(x.temp)}°`,
      sub: `${x.emoji ?? ""} ${x.desc ?? ""}`.trim(),
      color: "#eef1fb",
    });
  const tw = 420;
  const gap = 40;
  let tx = cx - (tiles.length * tw + (tiles.length - 1) * gap) / 2;
  for (const t of tiles) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.roundRect(tx, 1210, tw, 250, 36);
    ctx.fill();
    ctx.fillStyle = "#8e98b8";
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText(t.k, tx + tw / 2, 1268);
    ctx.fillStyle = t.color;
    ctx.font = `800 96px ${FONT}`;
    ctx.fillText(t.v, tx + tw / 2, 1370);
    ctx.font = `500 30px ${FONT}`;
    let sub = t.sub;
    while (ctx.measureText(sub).width > tw - 40 && sub.length > 4) sub = sub.slice(0, -2);
    ctx.fillText(sub, tx + tw / 2, 1420);
    tx += tw + gap;
  }

  // reasons as stacked pills
  ctx.font = `500 32px ${FONT}`;
  s.reasons.slice(0, 3).forEach((reason, i) => {
    const w = Math.min(W - 160, ctx.measureText(reason.text).width + 70);
    const y = 1510 + i * 82;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y, w, 64, 32);
    ctx.fill();
    ctx.fillStyle = "#c3ccec";
    ctx.fillText(reason.text, cx, y + 43, W - 200);
  });

  // footer (above the bottom ~200px reply bar)
  ctx.fillStyle = "#7ce0c3";
  ctx.font = `600 32px ${FONT}`;
  ctx.fillText("Check yours live on NETRA · the eye on Delhi", cx, 1800);
  return canvas;
}

export function ShareScore({ score }: { score: HeadOutScore }) {
  const feeds = useFeeds();
  const [done, setDone] = useState<"square" | "story" | null>(null);

  const share = async (mode: "square" | "story") => {
    try {
      const wx = feeds.weather.data?.data ?? null;
      const canvas =
        mode === "story"
          ? drawStory(score, {
              aqi: feeds.air.data?.data.usAqi ?? null,
              temp: wx?.temperature ?? null,
              emoji: wx?.emoji ?? null,
              desc: wx?.description ?? null,
            })
          : drawCard(score);
      const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/png"));
      if (!blob) return;
      const name = mode === "story" ? "netra-story.png" : "netra-score.png";
      const file = new File([blob], name, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: "NETRA — the eye on Delhi" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
      setDone(mode);
      setTimeout(() => setDone(null), 2500);
    } catch {
      /* user cancelled the share sheet, or canvas unavailable */
    }
  };

  return (
    <>
      <button className="near-btn share-score" onClick={() => share("square")} title="Share this score as a square image">
        📸 {done === "square" ? "Saved ✓" : "Share score"}
      </button>
      <button
        className="near-btn share-score"
        onClick={() => share("story")}
        title="Tall image for Instagram Stories or WhatsApp Status"
      >
        📱 {done === "story" ? "Saved ✓" : "Story"}
      </button>
    </>
  );
}
