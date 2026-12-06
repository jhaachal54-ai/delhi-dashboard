"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

// "Keep NETRA free" — UPI + Buy Me a Coffee, both zero-cost to accept.
// Configure in .env.local:
//   NEXT_PUBLIC_UPI_ID=yourname@bank      (your UPI VPA)
//   NEXT_PUBLIC_UPI_NAME=Your Name        (payee name shown in UPI apps)
//   NEXT_PUBLIC_BMC_USERNAME=yourhandle   (buymeacoffee.com/yourhandle)
// Renders nothing in production until at least one is set.
const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID ?? "";
const UPI_NAME = process.env.NEXT_PUBLIC_UPI_NAME ?? "NETRA";
const BMC = process.env.NEXT_PUBLIC_BMC_USERNAME ?? "";
const DEV = process.env.NODE_ENV !== "production";

export function SupportCard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);

  const upiUri = UPI_ID
    ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&cu=INR&tn=${encodeURIComponent("Support NETRA")}`
    : "";

  useEffect(() => {
    if (upiUri && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, upiUri, { width: 148, margin: 1 }).catch(() => {});
    }
  }, [upiUri]);

  if (!UPI_ID && !BMC) {
    return DEV ? (
      <section className="panel col-full about-section support-card">
        <h3>☕ Support NETRA (not configured)</h3>
        <div className="note">
          Set <code>NEXT_PUBLIC_UPI_ID</code> (and optionally <code>NEXT_PUBLIC_UPI_NAME</code>,{" "}
          <code>NEXT_PUBLIC_BMC_USERNAME</code>) in .env.local to show the donation card here.
        </div>
      </section>
    ) : null;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section className="panel col-full about-section support-card">
      <h3>☕ Keep NETRA free</h3>
      <p>
        NETRA runs on free public data feeds and zero ads-tracking. If it saved you a bad-air
        outing or a missed train, a chai&apos;s worth of support keeps it running.
      </p>
      <div className="support-row">
        {UPI_ID && (
          <div className="support-upi">
            <canvas ref={canvasRef} width={148} height={148} aria-label="UPI QR code" />
            <div>
              <div className="seo-row-sub">Scan with any UPI app, or</div>
              <button className="chip" onClick={copy}>
                {copied ? "✅ Copied!" : `📋 ${UPI_ID}`}
              </button>
              <div>
                <a className="seo-more" href={upiUri}>
                  Open in UPI app →
                </a>
              </div>
            </div>
          </div>
        )}
        {BMC && (
          <a
            className="about-cta seo-cta"
            href={`https://buymeacoffee.com/${BMC}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            ☕ Buy me a coffee
          </a>
        )}
      </div>
    </section>
  );
}
