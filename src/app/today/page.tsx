import type { Metadata } from "next";
import Link from "next/link";
import { NewsletterCard } from "@/components/NewsletterCard";
import { TodayContent } from "@/components/TodayContent";

export const metadata: Metadata = {
  title: "How's Delhi today? Live score, AQI, weather & events | NETRA",
  description:
    "One number for the whole city: NETRA's live 'should I head out?' score for Delhi today, with air quality, weather, and what's on — updated continuously.",
  alternates: { canonical: "/today" },
};

export default function TodayPage() {
  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>Delhi, today</h2>
        <p>
          The whole city in one glance — live air, weather, and what&apos;s happening. Share it
          with whoever keeps asking &ldquo;bahar chalein?&rdquo;
        </p>
      </div>
      <TodayContent />
      <div className="col-full" style={{ "--i": 4 } as React.CSSProperties}>
        <NewsletterCard />
      </div>
      <section className="panel col-full seo-block seo-foot-links" style={{ "--i": 5 } as React.CSSProperties}>
        <Link href="/places">Places to visit</Link>
        <Link href="/metro">Metro stations</Link>
        <Link href="/aqi">AQI by area</Link>
      </section>
    </div>
  );
}
