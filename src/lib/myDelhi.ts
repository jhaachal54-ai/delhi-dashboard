"use client";

import { useCallback, useEffect, useState } from "react";

// Personal, device-only state: monument passport stamps, saved places and a
// home station. Lives in localStorage — no accounts, no server, nothing leaves
// the browser.
export interface MyDelhi {
  visited: Record<string, string>; // place key -> ISO date stamped
  saved: string[]; // place keys
  homeStation: string | null;
}

const KEY = "netra-mydelhi";
const EVENT = "netra-mydelhi-change";
const EMPTY: MyDelhi = { visited: {}, saved: [], homeStation: null };

function read(): MyDelhi {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<MyDelhi>;
    return {
      visited: v.visited && typeof v.visited === "object" ? v.visited : {},
      saved: Array.isArray(v.saved) ? v.saved : [],
      homeStation: typeof v.homeStation === "string" ? v.homeStation : null,
    };
  } catch {
    return EMPTY;
  }
}

function write(next: MyDelhi) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled — the UI just won't persist */
  }
  window.dispatchEvent(new Event(EVENT));
}

// Shared hook: every component using it stays in sync, across tabs too.
// `ready` is false during SSR/first paint so pages don't flash wrong state.
export function useMyDelhi() {
  const [state, setState] = useState<MyDelhi>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setState(read());
    sync();
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback((fn: (s: MyDelhi) => MyDelhi) => write(fn(read())), []);

  const toggleVisited = useCallback(
    (key: string) =>
      update((s) => {
        const visited = { ...s.visited };
        if (visited[key]) delete visited[key];
        else visited[key] = new Date().toISOString().slice(0, 10);
        return { ...s, visited };
      }),
    [update]
  );

  const toggleSaved = useCallback(
    (key: string) =>
      update((s) => ({
        ...s,
        saved: s.saved.includes(key) ? s.saved.filter((k) => k !== key) : [...s.saved, key],
      })),
    [update]
  );

  const setHomeStation = useCallback(
    (name: string | null) => update((s) => ({ ...s, homeStation: name })),
    [update]
  );

  return { state, ready, toggleVisited, toggleSaved, setHomeStation };
}
