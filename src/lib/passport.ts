// Monument passport badges: themed sets of places from src/lib/places.ts.
// A badge is earned when every place in its set is stamped (or, for the
// milestone badges, when enough stamps are collected overall).
import { PLACES } from "./places";

const HALF = Math.ceil(PLACES.length / 2);
export interface Badge {
  id: string;
  emoji: string;
  name: string;
  hint: string;
  places?: string[]; // themed set — all required
  count?: number; // milestone — this many stamps in total
}

export const BADGES: Badge[] = [
  { id: "first", emoji: "🎟️", name: "First stamp", hint: "Stamp any place", count: 1 },
  {
    id: "old-delhi",
    emoji: "🏮",
    name: "Old Delhi Explorer",
    hint: "Walled-city classics",
    places: ["red-fort", "jama-masjid", "chandni-chowk", "raj-ghat"],
  },
  {
    id: "empire",
    emoji: "🏯",
    name: "Monuments of Empire",
    hint: "Sultanate & Mughal landmarks",
    places: ["qutub-minar", "humayun-tomb", "purana-qila", "red-fort", "agrasen-baoli"],
  },
  {
    id: "lutyens",
    emoji: "🇮🇳",
    name: "Lutyens' Delhi",
    hint: "The capital's grand centre",
    places: ["india-gate", "rashtrapati-bhavan", "connaught-place", "jantar-mantar", "national-museum"],
  },
  {
    id: "faith",
    emoji: "🪷",
    name: "Faith & Peace",
    hint: "Temples, gurudwara & dargah",
    places: [
      "lotus-temple",
      "akshardham",
      "bangla-sahib",
      "iskcon-temple",
      "chhatarpur",
      "nizamuddin-dargah",
      "birla-mandir",
      "jhandewalan-hanuman",
    ],
  },
  {
    id: "green",
    emoji: "🌳",
    name: "Green Lungs",
    hint: "Gardens & parks",
    places: ["lodhi-garden", "sunder-nursery", "five-senses", "delhi-zoo", "waste-to-wonder"],
  },
  {
    id: "shopper",
    emoji: "🛍️",
    name: "Bazaar Hopper",
    hint: "Markets & malls",
    places: ["connaught-place", "khan-market", "sarojini-nagar", "dilli-haat", "select-citywalk", "majnu-ka-tila"],
  },
  {
    id: "curious",
    emoji: "🔭",
    name: "Curious Mind",
    hint: "Science & history",
    places: ["nehru-planetarium", "national-museum", "jantar-mantar"],
  },
  { id: "half", emoji: "🧭", name: "Halfway Dilliwala", hint: `Stamp ${HALF} places`, count: HALF },
  { id: "all", emoji: "👑", name: "True Dilliwala", hint: `Stamp all ${PLACES.length} places`, count: PLACES.length },
];

export function badgeProgress(b: Badge, visited: Record<string, string>): { have: number; need: number } {
  const total = Object.keys(visited).length;
  if (b.count != null) return { have: Math.min(total, b.count), need: b.count };
  const set = b.places ?? [];
  return { have: set.filter((k) => visited[k]).length, need: set.length };
}
