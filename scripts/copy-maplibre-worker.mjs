// MapLibre GL v6 runs its tile parsing in a separate module worker file that
// Next's bundler doesn't emit, so we serve the package's own copy from
// /public. Runs automatically before `npm run dev` and `npm run build`, so the
// worker always matches the installed maplibre-gl version.
import { copyFileSync, existsSync } from "fs";

const src = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
if (existsSync(src)) copyFileSync(src, "public/maplibre-gl-worker.mjs");
else console.warn("maplibre-gl not installed — skipping worker copy");
