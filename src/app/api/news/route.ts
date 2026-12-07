import { NextResponse } from "next/server";
import { fetchWithTimeout } from "@/lib/http";
import { readFresh, readStale, write } from "@/lib/serverCache";
import type { ApiEnvelope, NewsData, NewsItem } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cache headlines for 3h — well under GNews's 100 req/day free tier, and
// polite to the publishers' RSS feeds.
const CACHE_TTL_MS = 3 * 60 * 60_000;

// Publishers' own Delhi-section RSS feeds: free, no key, updated all day.
// Headlines link out to the publisher; nothing beyond title + photo is shown.
const RSS_FEEDS: { source: string; url: string }[] = [
  { source: "The Hindu", url: "https://www.thehindu.com/news/cities/Delhi/feeder/default.rss" },
  { source: "Hindustan Times", url: "https://www.hindustantimes.com/feeds/rss/cities/delhi-news/rssfeed.xml" },
  { source: "The Indian Express", url: "https://indianexpress.com/section/cities/delhi/feed/" },
];
const MAX_ITEMS = 8;

// RSS feeds first, optional GNEWS_KEY as a backup. If every source fails,
// the last good headlines are shown, else nothing (never made-up items).
export async function GET() {
  const cached = readFresh<NewsData>("news", CACHE_TTL_MS);
  if (cached && cached.status === "live") return NextResponse.json(cached);
  const envelope = await build();
  if (envelope.status === "live") write("news", envelope);
  return NextResponse.json(envelope);
}

async function build(): Promise<ApiEnvelope<NewsData>> {
  // Publishers' Delhi feeds first: Delhi-specific and no daily quota.
  try {
    const items = await fromRss();
    return {
      status: "live",
      source: "The Hindu · Hindustan Times · Indian Express (RSS)",
      fetchedAt: new Date().toISOString(),
      data: { items },
    };
  } catch {
    /* fall through to GNews */
  }
  const key = process.env.GNEWS_KEY;
  if (key) {
    try {
      return { status: "live", source: "GNews · Delhi headlines", fetchedAt: new Date().toISOString(), data: { items: await fromGNews(key) } };
    } catch {
      /* fall through */
    }
  }
  const stale = readStale<NewsData>("news");
  if (stale && stale.status === "live") {
    return { ...stale, note: "Showing the last headlines we fetched — news sources are unavailable right now." };
  }
  return {
    status: "error",
    source: "Delhi headlines",
    fetchedAt: new Date().toISOString(),
    note: "Headlines are unavailable right now.",
    data: { items: [] },
  };
}

async function fromGNews(key: string): Promise<NewsItem[]> {
  const url =
    "https://gnews.io/api/v4/search?" +
    new URLSearchParams({ q: "Delhi", lang: "en", country: "in", max: String(MAX_ITEMS), apikey: key }).toString();
  const res = await fetchWithTimeout(url, { timeoutMs: 9000 });
  if (!res.ok) throw new Error(`GNews responded ${res.status}`);
  const j = await res.json();
  const items: NewsItem[] = (Array.isArray(j?.articles) ? j.articles : []).slice(0, MAX_ITEMS).map((a: any) => ({
    title: a?.title ?? "—",
    source: a?.source?.name ?? "News",
    url: a?.url ?? null,
    publishedAt: a?.publishedAt ?? null,
    image: a?.image ?? null,
  }));
  if (items.length === 0) throw new Error("no articles");
  return items;
}

// ─── RSS ─────────────────────────────────────────────────────────────────────
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .trim();
}
const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : null;
};
const attr = (xml: string, name: string, a: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*\\s${a}="([^"]+)"`, "i"));
  return m ? decode(m[1]) : null;
};

async function readFeed(feed: { source: string; url: string }): Promise<NewsItem[]> {
  const res = await fetchWithTimeout(feed.url, {
    timeoutMs: 9000,
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NETRA-dashboard)" },
  });
  if (!res.ok) throw new Error(`${feed.source} responded ${res.status}`);
  const xml = await res.text();
  const items: NewsItem[] = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const it = m[0];
    const title = tag(it, "title");
    const link = tag(it, "link");
    if (!title || !link || !/^https:\/\//.test(link)) continue;
    const pub = tag(it, "pubDate");
    const date = pub ? new Date(pub) : null;
    const image = attr(it, "media:content", "url") ?? attr(it, "enclosure", "url") ?? attr(it, "media:thumbnail", "url");
    items.push({
      title,
      source: feed.source,
      url: link,
      publishedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
      image: image && /^https:\/\//.test(image) ? image : null,
    });
    if (items.length >= 10) break;
  }
  return items;
}

async function fromRss(): Promise<NewsItem[]> {
  const results = await Promise.allSettled(RSS_FEEDS.map(readFeed));
  const perFeed = results.map((r) => (r.status === "fulfilled" ? r.value : []));
  // Newest first, at most 3 per publisher so one feed can't take over.
  const seen = new Set<string>();
  const merged = perFeed
    .flatMap((items) => items.slice(0, 3))
    .filter((n) => {
      const k = n.title.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, MAX_ITEMS);
  if (merged.length === 0) throw new Error("no headlines from any feed");
  return merged;
}
