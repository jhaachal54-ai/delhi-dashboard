// Scheduled frequency + operator per painted bus number, from the bus GTFS.
// Only fields the GTFS actually states are emitted (no guessed AC/electric flags).
// One streaming pass over stop_times.txt picks each trip's first departure;
// headways are the median gap between trip starts in each direction.
// Run from the project root: node scripts/gen-bus-frequency.mjs
import { createReadStream, readFileSync, writeFileSync } from "fs";
import { createInterface } from "readline";

const GTFS = process.env.BUS_GTFS_DIR ?? `${process.env.USERPROFILE ?? process.env.HOME}/Downloads/GTFS`;
const names = JSON.parse(readFileSync("src/data/busRouteNames.json", "utf8"));
const out = "src/data/busFrequency.json";

const csv = (file) => {
  const rows = readFileSync(`${GTFS}/${file}`, "utf8").trim().split(/\r?\n/);
  return { head: rows[0].split(","), rows: rows.slice(1).map((r) => r.split(",")) };
};

// route_id -> { agency, long name }
const routes = csv("routes.txt");
const rId = routes.head.indexOf("route_id");
const rAg = routes.head.indexOf("agency_id");
const rLong = routes.head.indexOf("route_long_name");
const routeInfo = new Map();
for (const c of routes.rows) routeInfo.set(c[rId], { agency: c[rAg] ?? "", long: c[rLong] ?? "" });

// trip_id -> route_id
const trips = csv("trips.txt");
const tRoute = trips.head.indexOf("route_id");
const tTrip = trips.head.indexOf("trip_id");
const routeByTrip = new Map(trips.rows.map((c) => [c[tTrip], c[tRoute]]));

// trip_id -> first departure (minutes since midnight)
const firstDep = new Map();
const rl = createInterface({ input: createReadStream(`${GTFS}/stop_times.txt`) });
let head = null;
let iTrip, iDep, iSeq;
const firstSeq = new Map();
for await (const line of rl) {
  const c = line.split(",");
  if (!head) {
    head = c;
    iTrip = head.indexOf("trip_id");
    iDep = head.indexOf("departure_time");
    iSeq = head.indexOf("stop_sequence");
    continue;
  }
  const seq = Number(c[iSeq]);
  const trip = c[iTrip];
  if (firstSeq.has(trip) && firstSeq.get(trip) <= seq) continue;
  const [h, m] = (c[iDep] ?? "").split(":").map(Number);
  if (!Number.isFinite(h)) continue;
  firstSeq.set(trip, seq);
  firstDep.set(trip, h * 60 + m);
}

// route_id (one direction) -> sorted unique start minutes
const starts = new Map();
for (const [trip, min] of firstDep) {
  const rid = routeByTrip.get(trip);
  if (!rid) continue;
  if (!starts.has(rid)) starts.set(rid, new Set());
  starts.get(rid).add(min);
}

const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);
const inPeak = (m) => (m >= 480 && m < 660) || (m >= 1020 && m < 1200);
const hhmm = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const result = {};
for (const [rid, set] of starts) {
  const num = names[rid];
  if (!num) continue;
  const times = [...set].sort((a, b) => a - b);
  const peakGaps = [];
  const offGaps = [];
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    if (gap <= 0 || gap > 180) continue;
    (inPeak(times[i]) ? peakGaps : offGaps).push(gap);
  }
  const info = routeInfo.get(rid) ?? { agency: "", long: "" };
  const cur = result[num] ?? { peak: null, offPeak: null, first: null, last: null, operator: null, _f: Infinity, _l: -1 };
  const p = median(peakGaps);
  const o = median(offGaps);
  // keep the better-served direction
  if (p != null && (cur.peak == null || p < cur.peak)) cur.peak = p;
  if (o != null && (cur.offPeak == null || o < cur.offPeak)) cur.offPeak = o;
  cur._f = Math.min(cur._f, times[0]);
  cur._l = Math.max(cur._l, times[times.length - 1]);
  cur.operator = /dtc/i.test(info.agency) ? "DTC" : info.agency ? "Cluster" : cur.operator;
  result[num] = cur;
}
for (const v of Object.values(result)) {
  v.first = Number.isFinite(v._f) ? hhmm(v._f) : null;
  v.last = v._l >= 0 ? hhmm(v._l) : null;
  delete v._f;
  delete v._l;
}

writeFileSync(out, JSON.stringify(result));
console.log(`wrote ${Object.keys(result).length} routes to ${out}`);
