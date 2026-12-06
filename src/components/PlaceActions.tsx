"use client";

import Link from "next/link";
import { useMyDelhi } from "@/lib/myDelhi";
import { BADGES, badgeProgress } from "@/lib/passport";

// "Save" + "Stamp my passport" buttons on a place page. Stamping can complete
// a badge, which gets a little celebration line.
export function PlaceActions({ placeKey, placeName }: { placeKey: string; placeName: string }) {
  const { state, ready, toggleVisited, toggleSaved } = useMyDelhi();
  if (!ready) return <div className="place-actions" aria-hidden="true" />;

  const stamped = state.visited[placeKey];
  const saved = state.saved.includes(placeKey);
  const earned = stamped
    ? BADGES.filter((b) => b.places?.includes(placeKey)).filter((b) => {
        const p = badgeProgress(b, state.visited);
        return p.have >= p.need;
      })
    : [];

  return (
    <div className="place-actions">
      <button
        className={`near-btn pa-btn${saved ? " pa-on" : ""}`}
        onClick={() => toggleSaved(placeKey)}
        aria-pressed={saved}
        title={saved ? "Remove from My Delhi" : "Save to My Delhi on the home page"}
      >
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
      <button
        className={`near-btn pa-btn pa-stamp${stamped ? " pa-on" : ""}`}
        onClick={() => toggleVisited(placeKey)}
        aria-pressed={!!stamped}
        title={stamped ? "Remove the stamp" : `Stamp ${placeName} in your Delhi passport`}
      >
        {stamped ? `✅ Stamped ${new Date(stamped).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "🎟️ I've been here"}
      </button>
      <Link href="/passport" className="pa-link">
        My passport →
      </Link>
      {earned.length > 0 && (
        <div className="pa-earned">
          {earned.map((b) => (
            <span key={b.id}>
              {b.emoji} Badge earned: <b>{b.name}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
