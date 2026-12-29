// SPDX-License-Identifier: GPL-3.0-or-later
// Your own events and deadlines. A deadline is an event that ends when it
// starts (`end` = `start`, its due time). They are in the "My events" calendar,
// kept in the schedule format (calendars/my-events.json).
import type { PlannedEvent } from "../generated/PlannedEvent";
import { dayOfMonth, formatTime, parseDate, weekdayShort } from "../render/format";

/** The file that marks the "My events" calendar: MY_EVENTS_FILE in app/src-tauri/src/core.rs. */
export const MY_EVENTS_FILE = "my-events.json";
/** The schedule format has no 24:00, so an event ends by 23:59. */
export const LAST_MINUTE = 23 * 60 + 59;

const pad = (n: number) => String(n).padStart(2, "0");
export const toTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
export const toMinute = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** `date` as it is `days` later, or earlier. */
export function addDays(date: string, days: number): string {
  const d = parseDate(date);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}
/** How many days `to` is after `from`. Rounded, as a day of a clock change has an hour more or less. */
export const daysBetween = (from: string, to: string) => Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000);
export const isDue = (e: PlannedEvent) => e.start !== "" && e.start === e.end;

/** Whether `e` is on `date`. The same rule as event_dates in crates/backlith-core/src/schedule.rs. */
export function happensOn(e: PlannedEvent, date: string): boolean {
  if (!e.repeat || date < e.date || (e.until && date > e.until)) return date === e.date;
  const [first, day] = [parseDate(e.date), parseDate(date)];
  if (e.repeat === "weekly") return day.getDay() === first.getDay();
  // A 31st falls on the last day of a shorter month: day 0 of the next one.
  if (e.repeat === "monthly") return day.getDate() === Math.min(first.getDate(), new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate());
  return true;
}

/** When an event is, in a few words: "Sat 2, 10:00", "every Sat, 10:00", "day 31 of every month, due 12:00". */
export function whenIs(e: PlannedEvent, locale?: string): string {
  const day = e.repeat === "daily" ? "every day" : e.repeat === "weekly" ? `every ${weekdayShort(e.date, locale)}` : e.repeat === "monthly" ? `day ${dayOfMonth(e.date)} of every month` : `${weekdayShort(e.date, locale)} ${dayOfMonth(e.date)}`;
  return `${day}, ${isDue(e) ? "due " : ""}${formatTime(toMinute(e.start), locale)}`;
}
