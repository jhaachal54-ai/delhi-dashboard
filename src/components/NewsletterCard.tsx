"use client";

import { useState } from "react";

// Daily-brief signup. Hidden until NEXT_PUBLIC_NEWSLETTER_ON=1 is set (pair it
// with BUTTONDOWN_API_KEY server-side); in dev a setup hint shows instead.
const ENABLED = process.env.NEXT_PUBLIC_NEWSLETTER_ON === "1";
const DEV = process.env.NODE_ENV !== "production";

export function NewsletterCard() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  if (!ENABLED) {
    return DEV ? (
      <section className="panel seo-block nl-card">
        <h3>📬 Newsletter (not configured)</h3>
        <div className="note">
          Create a free Buttondown account, then set <code>BUTTONDOWN_API_KEY</code> and{" "}
          <code>NEXT_PUBLIC_NEWSLETTER_ON=1</code> in .env.local to show the signup card here.
        </div>
      </section>
    ) : null;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    setState("busy");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (json.ok) {
        setState("done");
        setMsg(json.note ?? "Done! Check your inbox to confirm.");
      } else {
        setState("error");
        setMsg(json.error ?? "Something went wrong.");
      }
    } catch {
      setState("error");
      setMsg("Something went wrong — try again.");
    }
  };

  return (
    <section className="panel seo-block nl-card">
      <h3>📬 Delhi in your inbox, every morning</h3>
      <p className="seo-p">
        The day&apos;s score, AQI, weather and what&apos;s on — one short email at 7 am. Free,
        no spam, unsubscribe anytime.
      </p>
      {state === "done" ? (
        <div className="hint">✅ {msg}</div>
      ) : (
        <form className="nl-form" onSubmit={submit}>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email address"
          />
          <button type="submit" className="about-cta" disabled={state === "busy"}>
            {state === "busy" ? "Signing up…" : "Sign up"}
          </button>
        </form>
      )}
      {state === "error" && <div className="note">{msg}</div>}
    </section>
  );
}
