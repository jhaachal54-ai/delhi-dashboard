import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

// Tiny disk store for web-push subscriptions (same .cache dir as serverCache).
// Best-effort like everything else here: on a read-only serverless FS the
// subscriptions won't survive a cold start — fine for the local/dev server,
// and a reminder that alerts really want a persistent host.

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

const FILE = join(process.cwd(), ".cache", "push-subs.json");
let mem: PushSub[] | null = null;

function load(): PushSub[] {
  if (mem) return mem;
  try {
    mem = JSON.parse(readFileSync(FILE, "utf8")) as PushSub[];
  } catch {
    mem = [];
  }
  return mem;
}

function persist(subs: PushSub[]): void {
  mem = subs;
  try {
    mkdirSync(join(process.cwd(), ".cache"), { recursive: true });
    writeFileSync(FILE, JSON.stringify(subs));
  } catch {
    /* best-effort */
  }
}

export function allSubs(): PushSub[] {
  return load();
}

export function addSub(sub: PushSub): void {
  const subs = load().filter((s) => s.endpoint !== sub.endpoint);
  subs.push(sub);
  persist(subs);
}

export function removeSub(endpoint: string): void {
  persist(load().filter((s) => s.endpoint !== endpoint));
}
