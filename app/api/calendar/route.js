import { NextResponse } from "next/server";

// GET /api/calendar — high and medium impact economic events for this week
// and next, from the public ForexFactory calendar feed (the same events the
// ByteFX bot uses). Cached for 30 minutes: the feed asks clients not to poll it
// often, and the schedule rarely changes within a day.

export const revalidate = 1800;

const FEEDS = [
  "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
  "https://nfs.faireconomy.media/ff_calendar_nextweek.json",
];

// Instruments each currency's news usually moves, gold and silver first.
const AFFECTS = {
  USD: ["XAUUSD", "XAGUSD", "EURUSD", "GBPUSD", "USDJPY", "BTCUSD"],
  EUR: ["EURUSD", "XAUUSD"],
  GBP: ["GBPUSD"],
  JPY: ["USDJPY"],
  CNY: ["USDCNH", "XAUUSD"],
  AUD: ["AUDUSD"],
  NZD: ["NZDUSD"],
  CAD: ["USDCAD", "USOIL"],
  CHF: ["USDCHF"],
};

async function readFeed(url) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; TradeWithLK/1.0)" },
      next: { revalidate },
    });
    if (!res.ok) return [];
    const data = await res.json(); // a rate-limit page is HTML and throws here
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const lists = await Promise.all(FEEDS.map(readFeed));
  const seen = new Set();
  const events = lists
    .flat()
    .filter((e) => (e?.impact === "High" || e?.impact === "Medium") && AFFECTS[e.country])
    .map((e) => {
      const time = new Date(e.date);
      return {
        id: `${e.date}|${e.country}|${e.title}`,
        time: Number.isNaN(time.getTime()) ? null : time.toISOString(),
        currency: e.country,
        impact: e.impact,
        title: String(e.title || "").trim(),
        forecast: String(e.forecast || "").trim(),
        previous: String(e.previous || "").trim(),
        affects: AFFECTS[e.country],
      };
    })
    .filter((e) => e.time && e.title && !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => a.time.localeCompare(b.time));

  if (!events.length && lists.every((l) => !l.length)) {
    return NextResponse.json({ events: [], error: "Calendar is unavailable right now." }, { status: 502 });
  }
  return NextResponse.json({ events, source: "ForexFactory" });
}
