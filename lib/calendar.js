// Client helpers for the economic calendar (data from /api/calendar).

let pending = null;

/** Fetch the calendar once per page view; the alert bar and the table share it. */
export function loadCalendar() {
  if (!pending) {
    pending = fetch("/api/calendar")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d.events) ? d.events : []))
      .catch(() => {
        pending = null; // allow a retry later
        return [];
      });
  }
  return pending;
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "Today", "Tomorrow" or "Wednesday 23 Dec", in the visitor's time zone. */
export function dayLabel(iso, now = new Date()) {
  const d = new Date(iso);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(d, now)) return "Today";
  if (sameDay(d, tomorrow)) return "Tomorrow";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
}

/** "19:00" in the visitor's time zone. */
export function clockTime(iso) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** "in 1h 05m", "in 12m", "now", or "" once more than a minute has passed. */
export function countdown(iso, now = Date.now()) {
  const mins = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (mins < -1) return "";
  if (mins <= 0) return "now";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `in ${h}h ${String(m).padStart(2, "0")}m` : `in ${m}m`;
}
