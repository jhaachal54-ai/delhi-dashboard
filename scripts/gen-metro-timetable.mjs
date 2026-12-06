// Builds src/data/metroTimetable.json from the official DMRC GTFS in gtfs/dmrc:
// for every station, the scheduled departure minutes (since midnight IST) of
// each line + direction ("towards <terminal>"). The published GTFS only carries
// a full weekday service (Saturday is a stub, Sunday absent), so weekday
// departures are used; the UI labels them as scheduled weekday times.
// The station pages read it at build time and pass only their own slice to the
// browser, so the full file never ships to visitors.
//
//   node scripts/gen-metro-timetable.mjs
import { readFileSync, writeFileSync } from "fs";

const dir = "gtfs/dmrc";
const out = "src/data/metroTimetable.json";

const rows = (f) =>
  readFileSync(`${dir}/${f}`, "utf8").trim().split(/\r?\n/).map((l) => l.split(","));

// Same renames and line keys as gen-metro.mjs, so names match metroNetwork.json.
const RENAME = { "Huda City Centre": "Millennium City Centre" };
const [sh, ...srows] = rows("stops.txt");
const sid = sh.indexOf("stop_id"), snm = sh.indexOf("stop_name");
const nameById = new Map(
  srows.map((r) => {
    const nm = r[snm].trim();
    return [r[sid], RENAME[nm] ?? nm];
  })
);

const keyOf = (long) => {
  const p = long.split("_")[0].trim().toUpperCase();
  if (p === "GRAY") return "grey";
  if (p === "ORANGE/AIRPORT") return "airport";
  return p.toLowerCase();
};
const [rh, ...rrows] = rows("routes.txt");
const rid = rh.indexOf("route_id"), rln = rh.indexOf("route_long_name");
const lineByRoute = new Map(rrows.map((r) => [r[rid], keyOf(r[rln])]));


const [th, ...trows] = rows("trips.txt");
const tid = th.indexOf("trip_id"), trt = th.indexOf("route_id"), tsv = th.indexOf("service_id");
const tripMeta = new Map(
  trows
    .filter((r) => r[tsv] === "weekday")
    .map((r) => [r[tid], { line: lineByRoute.get(r[trt]) }])
);

const [qh, ...qrows] = rows("stop_times.txt");
const qt = qh.indexOf("trip_id"), qs = qh.indexOf("stop_id"), qq = qh.indexOf("stop_sequence");
const qd = qh.indexOf("departure_time");
const toMin = (hms) => {
  const [h, m] = (hms ?? "").split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

const byTrip = new Map();
for (const r of qrows) {
  if (!byTrip.has(r[qt])) byTrip.set(r[qt], []);
  byTrip.get(r[qt]).push([+r[qq], r[qs], toMin(r[qd])]);
}

// table[station]["line|towards"] = sorted departure minutes
const table = {};
let deps = 0;
for (const [trip, seq] of byTrip) {
  const meta = tripMeta.get(trip);
  if (!meta?.line) continue;
  seq.sort((a, b) => a[0] - b[0]);
  const towards = nameById.get(seq[seq.length - 1][1]);
  if (!towards) continue;
  // The terminal itself has no onward departure.
  for (let i = 0; i < seq.length - 1; i++) {
    const [, stop, min] = seq[i];
    const station = nameById.get(stop);
    if (!station || min == null) continue;
    const key = `${meta.line}|${towards}`;
    ((table[station] ??= {})[key] ??= []).push(min);
    deps++;
  }
}
for (const dirs of Object.values(table)) {
  for (const k of Object.keys(dirs)) dirs[k] = [...new Set(dirs[k])].sort((a, b) => a - b);
}

writeFileSync(out, JSON.stringify(table));
console.log(`stations: ${Object.keys(table).length}, departures: ${deps}`);
console.log("Rajiv Chowk directions:", Object.keys(table["Rajiv Chowk"] ?? {}).join(", "));
