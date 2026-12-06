import type { Metadata } from "next";
import Link from "next/link";
import { PassportContent } from "@/components/PassportContent";

export const metadata: Metadata = {
  title: "My Delhi passport — collect stamps & badges for places you've visited | NETRA",
  description:
    "Stamp the Delhi landmarks you've visited — Red Fort, Qutub Minar, India Gate and more — and earn badges like Old Delhi Explorer and True Dilliwala. Free, no sign-up.",
  alternates: { canonical: "/passport" },
};

export default function PassportPage() {
  return (
    <div className="grid">
      <div className="page-head col-full">
        <h2>My Delhi passport</h2>
        <p>
          Collect a stamp for every place you visit and unlock badges along the way. Not sure where
          next? <Link href="/places">Browse all places</Link>.
        </p>
      </div>
      <PassportContent />
    </div>
  );
}
