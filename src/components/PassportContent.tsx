"use client";

import Link from "next/link";
import { useMyDelhi } from "@/lib/myDelhi";
import { BADGES, badgeProgress } from "@/lib/passport";
import { PLACES } from "@/lib/places";

// The monument passport: every place as a stamp slot, plus badges.
export function PassportContent() {
  const { state, ready, toggleVisited } = useMyDelhi();
  const visited = ready ? state.visited : {};
  const have = PLACES.filter((p) => visited[p.key]).length;
  const pct = Math.round((have / PLACES.length) * 100);
  const earned = BADGES.filter((b) => {
    const p = badgeProgress(b, visited);
    return p.have >= p.need;
  }).length;

  return (
    <>
      <section className="panel col-full seo-block passport-hero" style={{ "--i": 0 } as React.CSSProperties}>
        <div className="pp-ring" style={{ "--pct": pct } as React.CSSProperties} aria-hidden="true">
          <span>{have}</span>
        </div>
        <div>
          <h3>
            {have} of {PLACES.length} places stamped
          </h3>
          <p className="seo-p">
            {earned} of {BADGES.length} badges earned.{" "}
            {have === 0
              ? "Tap a place below once you've visited it — or use “I've been here” on any place page."
              : "Keep going — every stamp brings a new badge closer."}
          </p>
          <div className="note">Saved on this device only. No account, nothing uploaded.</div>
        </div>
      </section>

      <section className="panel col-full seo-block" style={{ "--i": 1 } as React.CSSProperties}>
        <h3>🏅 Badges</h3>
        <div className="pp-badges">
          {BADGES.map((b) => {
            const p = badgeProgress(b, visited);
            const done = p.have >= p.need;
            return (
              <div key={b.id} className={`pp-badge${done ? " pp-done" : ""}`} title={b.hint}>
                <span className="pp-badge-emoji">{b.emoji}</span>
                <b>{b.name}</b>
                <span className="seo-row-sub">{b.hint}</span>
                <div className="pp-bar">
                  <i style={{ width: `${(p.have / p.need) * 100}%` }} />
                </div>
                <span className="pp-count">
                  {done ? "Earned ✓" : `${p.have}/${p.need}`}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel col-full seo-block" style={{ "--i": 2 } as React.CSSProperties}>
        <h3>🎟️ Stamps</h3>
        <div className="pp-stamps">
          {PLACES.map((p) => {
            const on = visited[p.key];
            return (
              <div key={p.key} className={`pp-stamp${on ? " pp-on" : ""}`}>
                <button
                  className="pp-stamp-btn"
                  onClick={() => toggleVisited(p.key)}
                  aria-pressed={!!on}
                  disabled={!ready}
                  title={on ? `Stamped ${on} — tap to remove` : `Tap to stamp ${p.name}`}
                >
                  <span className="pp-stamp-emoji">{p.emoji}</span>
                  {on && <span className="pp-stamp-date">{on.slice(5).split("-").reverse().join("/")}</span>}
                </button>
                <Link href={`/places/${p.key}`} className="pp-stamp-name">
                  {p.name}
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
