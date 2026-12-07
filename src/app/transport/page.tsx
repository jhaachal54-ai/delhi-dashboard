import type { Metadata } from "next";
import { FlightsPanel } from "@/components/FlightsPanel";
import { PageHead } from "@/components/PageHead";
import { TrainsPanel } from "@/components/TrainsPanel";
import { BusRouteExplorer } from "@/components/BusRouteExplorer";
import { MetroPanel } from "@/components/MetroPanel";
import { MetroMap } from "@/components/MetroMap";

export const metadata: Metadata = {
  title: "Transport — NETRA",
  description:
    "Search every DTC/DIMTS bus route and stop in Delhi, plus the full Delhi Metro network with operating status.",
};

export default function TransportPage() {
  return (
    <>
      <PageHead page="transport" />
      <div className="grid">
        <div className="col-full" style={{ "--i": 0 } as React.CSSProperties}>
          <BusRouteExplorer />
        </div>
        <div className="col-full" style={{ "--i": 1 } as React.CSSProperties}>
          <MetroPanel />
        </div>
        <div className="col-full" style={{ "--i": 2 } as React.CSSProperties}>
          <MetroMap />
        </div>
        <div className="col-half" style={{ "--i": 3 } as React.CSSProperties}>
          <FlightsPanel />
        </div>
        <div className="col-half" style={{ "--i": 4 } as React.CSSProperties}>
          <TrainsPanel />
        </div>
      </div>
    </>
  );
}
