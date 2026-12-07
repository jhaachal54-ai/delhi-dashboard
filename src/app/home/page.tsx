import type { Metadata } from "next";
import { BestHour } from "@/components/BestHour";
import { HeadOutPanel } from "@/components/HeadOutPanel";
import { MyDelhiCard } from "@/components/MyDelhiCard";
import { NewsPanel } from "@/components/NewsPanel";
import { PlanVisit } from "@/components/PlanVisit";
import { PlacesGrid } from "@/components/PlacesGrid";

export const metadata: Metadata = {
  title: "Home — NETRA",
  description:
    "Should you head out right now? Live score for Delhi plus a trip planner with metro routes, bus routes, events and food.",
};

export default function HomePage() {
  return (
    <>
      <HeadOutPanel />
      <div className="grid">
        <BestHour className="col-half" />
        <div className="col-half" style={{ "--i": 0 } as React.CSSProperties}>
          <MyDelhiCard />
        </div>
        <div className="col-full" style={{ "--i": 0 } as React.CSSProperties}>
          <PlanVisit />
        </div>
        <div className="col-full" style={{ "--i": 1 } as React.CSSProperties}>
          <NewsPanel />
        </div>
      </div>
      <PlacesGrid />
    </>
  );
}
