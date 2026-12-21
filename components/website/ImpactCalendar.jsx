"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "@/components/common/icons";
import { clockTime, countdown, dayLabel, loadCalendar } from "@/lib/calendar";
import { cn } from "@/lib/utils";

// High / medium impact economic events in a frosted-glass table.
// Desktop: a table grouped by day. Phones: one card per event.

const glass =
  "rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))] shadow-[0_20px_60px_-25px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl";

function ImpactBadge({ impact }) {
  const high = impact === "High";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider",
        high
          ? "bg-[rgba(230,72,60,0.16)] text-[#ff8a7f] ring-1 ring-[rgba(230,72,60,0.45)]"
          : "bg-[rgba(245,170,50,0.14)] text-[#ffc861] ring-1 ring-[rgba(245,170,50,0.4)]",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", high ? "bg-[#ff5a4d]" : "bg-[#f5aa32]")} />
      {impact}
    </span>
  );
}

function Affects({ list }) {
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((s) => (
        <span
          key={s}
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide",
            s === "XAUUSD" || s === "XAGUSD"
              ? "bg-[rgba(245,196,81,0.16)] text-[#f5c451]"
              : "bg-white/[0.07] text-[#d8d3c6]",
          )}
        >
          {s}
        </span>
      ))}
    </div>
  );
}

function groupByDay(events, now) {
  const groups = [];
  for (const e of events) {
    const label = dayLabel(e.time, now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return groups;
}

export default function ImpactCalendar() {
  const [events, setEvents] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    loadCalendar().then((list) => alive && setEvents(list));
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (events === null) {
    return (
      <div className={cn(glass, "flex min-h-100 items-center justify-center")}>
        <Loader2 className="h-8 w-8 animate-spin text-[#f5c451]" />
      </div>
    );
  }

  // From the start of today onward; earlier events of the week are dropped.
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const upcoming = events.filter((e) => new Date(e.time) >= startOfToday);

  if (!upcoming.length) {
    return (
      <div className={cn(glass, "flex min-h-100 items-center justify-center p-8 text-center text-sm font-semibold text-[#c9c4b8]")}>
        No high or medium impact news scheduled right now. Check back soon.
      </div>
    );
  }

  const groups = groupByDay(upcoming, new Date(now));
  const isPast = (e) => new Date(e.time).getTime() < now - 60_000;

  return (
    <div>
      {/* Desktop / tablet: table */}
      <div className={cn(glass, "hidden overflow-hidden md:block")}>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#a19c8f]">
              <th className="px-5 py-4">Time</th>
              <th className="px-3 py-4">Impact</th>
              <th className="px-3 py-4">Event</th>
              <th className="px-3 py-4 text-right">Forecast</th>
              <th className="px-3 py-4 text-right">Previous</th>
              <th className="px-5 py-4">Affects</th>
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.label}>
              <tr>
                <td
                  colSpan={6}
                  className="border-y border-white/[0.07] bg-white/[0.04] px-5 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#f5c451]"
                >
                  {g.label}
                </td>
              </tr>
              {g.items.map((e) => {
                const left = countdown(e.time, now);
                return (
                  <tr
                    key={e.id}
                    className={cn(
                      "border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.04]",
                      isPast(e) && "opacity-50",
                    )}
                  >
                    <td className="whitespace-nowrap px-5 py-4 align-top">
                      <div className="text-[15px] font-extrabold text-[#f2f0eb]">{clockTime(e.time)}</div>
                      {left && left !== "now" && g.label === "Today" ? (
                        <div className="mt-0.5 text-[11px] font-bold text-[#f5c451]">{left}</div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 align-top">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-extrabold text-[#f2f0eb]">{e.currency}</span>
                        <ImpactBadge impact={e.impact} />
                      </div>
                    </td>
                    <td className="px-3 py-4 align-top text-[14.5px] font-bold leading-snug text-[#f2f0eb]">{e.title}</td>
                    <td className="whitespace-nowrap px-3 py-4 text-right align-top text-[14px] font-bold text-[#f2f0eb]">
                      {e.forecast || "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-right align-top text-[14px] font-semibold text-[#b9b4a7]">
                      {e.previous || "—"}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <Affects list={e.affects} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>

      {/* Phones: cards */}
      <div className="space-y-5 md:hidden">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#f5c451]">{g.label}</p>
            <ul className={cn(glass, "divide-y divide-white/[0.07]")}>
              {g.items.map((e) => (
                <li key={e.id} className={cn("p-4", isPast(e) && "opacity-50")}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[15px] font-extrabold text-[#f2f0eb]">
                      {clockTime(e.time)} <span className="ml-1 text-[13px] text-[#c9c4b8]">{e.currency}</span>
                    </span>
                    <ImpactBadge impact={e.impact} />
                  </div>
                  <p className="mt-2 text-[15px] font-bold leading-snug text-[#f2f0eb]">{e.title}</p>
                  <p className="mt-1.5 text-[13px] font-semibold text-[#b9b4a7]">
                    Forecast <span className="text-[#f2f0eb]">{e.forecast || "—"}</span>
                    <span className="mx-2 text-[#6f6a5f]">|</span>
                    Previous <span className="text-[#f2f0eb]">{e.previous || "—"}</span>
                  </p>
                  <div className="mt-2.5">
                    <Affects list={e.affects} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs font-semibold text-[#a19c8f]">
        Times shown in your local time zone · Source: ForexFactory calendar
      </p>
    </div>
  );
}
