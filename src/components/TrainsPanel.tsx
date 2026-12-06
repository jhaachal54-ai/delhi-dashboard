"use client";

import { REFRESH } from "@/lib/config";
import type { TrainItem, TrainsData } from "@/lib/types";
import { usePolling } from "@/lib/usePolling";
import { Panel } from "./Panel";

export function TrainsPanel() {
  const { data } = usePolling<TrainsData>("/api/trains", REFRESH.trains);
  const d = data?.data;

  const col = (title: string, list: TrainItem[], dir: "from" | "to") => (
    <div className="analytics-col">
      <div className="analytics-h">
        {title}
        {list.length > 0 && <span className="train-count">{list.length}</span>}
      </div>
      <div className="train-list">
        {list.map((t, i) => {
          const delayed = t.status.toLowerCase().includes("delay");
          return (
            <div className="train-row" key={`${t.number}-${i}`}>
              <span className="train-time">{t.time}</span>
              <span className="train-main">
                <b>{t.name}</b>
                <span className="train-sub">
                  {t.number}
                  {t.place ? ` ${dir === "to" ? "→" : "←"} ${t.place}` : ""}
                </span>
              </span>
              {t.platform && <span className="train-pf">PF {t.platform}</span>}
              <span className={`flight-status ${delayed ? "bad" : "good"}`}>{t.status}</span>
            </div>
          );
        })}
        {list.length === 0 && <div className="hint">None listed in this window.</div>}
      </div>
    </div>
  );

  return (
    <Panel
      title="New Delhi Station"
      icon="🚆"
      source={data?.source ?? "IRCTC · New Delhi (NDLS)"}
      status={data?.status ?? null}
      updated={data ? new Date(data.fetchedAt) : null}
    >
      {!data && (
        <div className="sk-rows" aria-hidden="true">
          <div className="skeleton sk-line" />
          <div className="skeleton sk-line" style={{ width: "82%" }} />
          <div className="skeleton sk-line" style={{ width: "68%" }} />
        </div>
      )}
      {data?.note && <div className="note">{data.note}</div>}
      {d && (
        <div className="analytics-grid">
          {col("Arrivals", d.arrivals, "from")}
          {col("Departures", d.departures, "to")}
        </div>
      )}
    </Panel>
  );
}
