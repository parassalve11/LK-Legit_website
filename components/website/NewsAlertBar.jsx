"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { clockTime, countdown, dayLabel, loadCalendar } from "@/lib/calendar";
import { cn } from "@/lib/utils";

// Thin alert strip above the navbar while a high or medium impact event is
// coming up: from 24 hours before it until 15 minutes after. The header moves
// down by --alert-h while the strip is showing.

const BEFORE_MS = 24 * 60 * 60_000;
const AFTER_MS = 15 * 60_000;
const DISMISS_KEY = "lk-news-alert-dismissed";
const BAR_HEIGHT = "38px";

function readDismissed() {
  try {
    return JSON.parse(sessionStorage.getItem(DISMISS_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function NewsAlertBar() {
  const [events, setEvents] = useState([]);
  const [now, setNow] = useState(0);
  const [dismissed, setDismissed] = useState([]);

  useEffect(() => {
    let alive = true;
    loadCalendar().then((list) => {
      if (!alive) return;
      setEvents(list);
      setDismissed(readDismissed());
      setNow(Date.now());
    });
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const active = now
    ? events.filter((e) => {
        const t = new Date(e.time).getTime();
        return t - now <= BEFORE_MS && now - t <= AFTER_MS && !dismissed.includes(e.id);
      })
    : [];
  // Soonest first; at the same time, High impact before Medium.
  active.sort((a, b) => a.time.localeCompare(b.time) || (a.impact === b.impact ? 0 : a.impact === "High" ? -1 : 1));
  const top = active[0];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--alert-h", top ? BAR_HEIGHT : "0px");
    return () => root.style.setProperty("--alert-h", "0px");
  }, [top]);

  if (!top) return null;

  const high = top.impact === "High";
  const left = countdown(top.time, now);
  const released = !left;
  const others = active.length - 1;

  const dismiss = () => {
    const next = [...dismissed, ...active.map((e) => e.id)];
    setDismissed(next);
    try {
      sessionStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <div
      role="status"
      className={cn(
        "fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 px-10 text-[12px] font-bold text-white sm:text-[13px]",
        high
          ? "bg-[linear-gradient(90deg,#7d1610,#c62d22,#7d1610)]"
          : "bg-[linear-gradient(90deg,#7a4d06,#c98a14,#7a4d06)]",
      )}
      style={{ height: BAR_HEIGHT }}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:hidden" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      <a href="#news" className="min-w-0 truncate hover:underline">
        <span className="uppercase tracking-wider">{high ? "High impact" : "Medium impact"}</span>
        <span className="mx-1.5 opacity-70">·</span>
        {top.currency} {top.title}
        <span className="mx-1.5 opacity-70">·</span>
        {dayLabel(top.time, new Date(now))} {clockTime(top.time)}{" "}
        <span className="rounded bg-black/25 px-1.5 py-0.5">{released ? "just released" : left}</span>
        {others > 0 ? <span className="ml-1.5 opacity-80">+{others} more</span> : null}
      </a>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss news alert"
        className="absolute right-2 grid h-7 w-7 place-items-center rounded-full hover:bg-black/20"
      >
        <X size={15} />
      </button>
    </div>
  );
}
