// SPDX-License-Identifier: GPL-3.0-or-later
// The events the planner can change: your own, in the "My events" calendar
// (calendars/my-events.json), and those of an added timetable, both kept in the
// schedule format. A deadline is an event that ends when it starts (`end` =
// `start`, its due time), and an all-day event has no times. What repeats is one
// event with a first day; a change can be for one of its days, that one and
// later ones, or all.
import type { CalendarSource } from "../generated/CalendarSource";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { WeekOptions } from "../generated/WeekOptions";
import { dayOfMonth, daysBetween, formatTime, isoDate, parseDate, weekdayShort } from "../render/format";

export { daysBetween, isoDate };

/** The file that marks the "My events" calendar: MY_EVENTS_FILE in app/src-tauri/src/core.rs. */
export const MY_EVENTS_FILE = "my-events.json";
/** Whether a calendar is "My events". */
export const isMine = ({ kind }: CalendarSource) => kind.kind === "schedule" && kind.file === MY_EVENTS_FILE;
/** The schedule format has no 24:00, so an event ends by 23:59. */
export const LAST_MINUTE = 23 * 60 + 59;
/** When it ends, counted as the hours it stands for: until 23:59 is until midnight. */
export const endOf = (minute: number) => (minute === LAST_MINUTE ? 1440 : minute);

const pad = (n: number) => String(n).padStart(2, "0");
export const toTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
export const toMinute = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
/** `date` as it is `days` later, or earlier. */
export function addDays(date: string, days: number): string {
  const d = parseDate(date);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}
export const isDue = (e: PlannedEvent) => e.start !== "" && e.start === e.end;

export const isAllDay = (e: PlannedEvent) => e.start === "" && e.end === "";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
/** 0 for a Monday, 6 for a Sunday. */
const fromMonday = (date: string) => (parseDate(date).getDay() + 6) % 7;
export const weekdayOf = (date: string): Day => DAYS[fromMonday(date)];
/** The weekdays a weekly event is on, Monday first. */
export const daysOf = (e: PlannedEvent): Day[] => (e.days ? DAYS.filter((d) => e.days!.includes(d)) : [weekdayOf(e.date)]);

/** The day that the calendar's next screen is around, or with -1 the one before, when it now shows the days around `day`. Hidden weekend days don't count as days. */
export function turn(day: string, { mode, days, showWeekend }: WeekOptions, by: 1 | -1): string {
  if (mode === "thisWeek") return addDays(day, 7 * by);
  let at = by > 0 ? day : addDays(day, -1);
  for (let left = days; ; at = addDays(at, by)) if ((showWeekend || fromMonday(at) < 5) && left-- === (by > 0 ? 0 : 1)) return at;
}

/** A stretch of days left out: its first and last, the same for a single one. */
const stretch = (skip: string): [string, string] => {
  const [first, last = first] = skip.split("/");
  return [first, last];
};

/** Whether `e` is on `date`. The same rule as event_dates in crates/backlith-core/src/schedule.rs. */
export function happensOn(e: PlannedEvent, date: string): boolean {
  if (!e.repeat) return date === e.date;
  if (date < e.date || (e.until && date > e.until)) return false;
  if (e.skip?.map(stretch).some(([first, last]) => first <= date && date <= last)) return false;
  const [first, day] = [parseDate(e.date), parseDate(date)];
  // A 31st falls on the last day of a shorter month: day 0 of the next one.
  const sameDay = day.getDate() === Math.min(first.getDate(), new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate());
  const months = (day.getFullYear() - first.getFullYear()) * 12 + day.getMonth() - first.getMonth();
  // How many days, weeks, months or years after the first one it is; not a whole number on any other day.
  const apart = {
    daily: () => daysBetween(e.date, date),
    weekly: () => (daysOf(e).includes(weekdayOf(date)) ? (daysBetween(e.date, date) + fromMonday(e.date) - fromMonday(date)) / 7 : NaN),
    monthly: () => (sameDay ? months : NaN),
    yearly: () => (sameDay ? months / 12 : NaN),
  }[e.repeat]();
  return apart % (e.every ?? 1) === 0;
}

/** An event some minutes later, or earlier, and longer, or shorter, in its own calendar's times. `days` tells when that is on another day there. */
export function shift(e: PlannedEvent, minutes: number, longer: number): { start: string; end: string; days: number } {
  const start = toMinute(e.start) + minutes;
  const days = Math.floor(start / 1440);
  // It can't go on into the next day.
  const until = endOf(toMinute(e.end)) + minutes + longer - days * 1440;
  return { start: toTime(start - days * 1440), end: isDue(e) ? toTime(start - days * 1440) : toTime(Math.min(LAST_MINUTE, until)), days };
}

/** Whether Countdown shows the days left to an event that doesn't say: a deadline that comes once. The same rule as counted_down in crates/backlith-core/src/schedule.rs. */
export const countsByItself = (e: PlannedEvent) => isDue(e) && !e.repeat;

/** All-day events on days in a row are one thing, such as a trip, not something that repeats. */
export const isStay = (e: PlannedEvent) => isAllDay(e) && e.repeat === "daily" && !!e.until && !e.every;
/** Whether a change can be for some of its days only. */
export const isSeries = (e: PlannedEvent) => !!e.repeat && !isStay(e);

/** `events` with those that repeat left out from `first` to `last`. */
export const withDaysOff = (events: PlannedEvent[], first: string, last: string): PlannedEvent[] => events.map((e) => (isSeries(e) ? { ...e, skip: [...(e.skip ?? []), first === last ? first : `${first}/${last}`] } : e));
export const withoutDaysOff = (events: PlannedEvent[], off: string): PlannedEvent[] =>
  events.map((e) => {
    const skip = e.skip?.filter((s) => s !== off);
    return { ...e, skip: skip?.length ? skip : undefined };
  });
/** The days, or stretches of them, on which none of the events that repeat is on, as they are left out. A lecture cancelled beside others that day isn't one. */
export function daysOff(events: PlannedEvent[]): string[] {
  const series = events.filter(isSeries);
  const free = (off: string) => {
    const [first, last] = stretch(off);
    for (let day = first; day <= last; day = addDays(day, 1)) if (series.some((e) => happensOn(e, day))) return false;
    return true;
  };
  return [...new Set(series.flatMap((e) => e.skip ?? []))].filter(free).sort();
}

/** What an event is about: "Databases (lecture)" and "Databases (tutorial)" are the same subject. */
const subject = (e: PlannedEvent) => e.title.replace(/\s*[([].*$/, "").trim().toLowerCase();
export const subjects = (events: PlannedEvent[]) => [...new Set(events.map(subject))];
/** The events with a colour for each subject, in the order they come, or without any of their own. */
export function inColours(events: PlannedEvent[], colours: string[] | null): PlannedEvent[] {
  const all = subjects(events);
  return events.map(({ color: _color, ...e }) => (colours ? { ...e, color: colours[all.indexOf(subject(e)) % colours.length] } : e));
}

/** Which of an event's days a change is for: the one it was made on, that one and all after it, or all. */
export type Scope = "one" | "later" | "all";
/** An event as it was changed, and the day the one it was opened on goes to. */
export type Edit = { event: PlannedEvent; day: string };

/** `e` without its repeats. */
export const once = ({ repeat: _repeat, days: _days, every: _every, until: _until, skip: _skip, ...e }: PlannedEvent): PlannedEvent => e;

/** The series with the days left out that still matter, or nothing when none of its days is left. */
function whatIsLeft(e: PlannedEvent): PlannedEvent[] {
  const skip = e.skip?.filter((s) => stretch(s)[1] >= e.date && (!e.until || stretch(s)[0] <= e.until));
  const series = { ...e, skip: skip?.length ? skip : undefined };
  if (!e.until) return [series];
  for (let d = e.date; d <= e.until; d = addDays(d, 1)) if (happensOn(series, d)) return [series];
  return [];
}

/** The event with its day `on` moved to `day`, and all its others along with it. */
function moved({ event: e, day }: Edit, on: string): PlannedEvent {
  // No longer repeating, it is where it was opened.
  if (!e.repeat) return { ...once(e), date: day };
  const by = daysBetween(on, day);
  if (by === 0) return e;
  /** Single days left out go along; holidays stay when they are. */
  const skipping = (goes: (date: string) => boolean = () => true) => e.skip?.map((s) => (s.includes("/") || !goes(s) ? s : addDays(s, by)));
  if (e.repeat === "weekly" && e.days) {
    // One weekday gives way to another. The first and last day are the term's, not the event's: they go along only as far
    // as the new day needs, and by whole weeks when it is the same weekday or not every week.
    const weeks = weekdayOf(on) === weekdayOf(day) || (e.every ?? 1) > 1 ? by + fromMonday(on) - fromMonday(day) : 0;
    const days = DAYS.filter((d) => d === weekdayOf(day) || (d !== weekdayOf(on) && e.days!.includes(d)));
    const [first, last] = [addDays(e.date, weeks), e.until && addDays(e.until, weeks)];
    return { ...e, days, date: first < day ? first : day, until: last && (last > day ? last : day), skip: skipping((s) => weekdayOf(s) === weekdayOf(on)) };
  }
  const until = e.until && addDays(e.until, by);
  if (e.repeat === "daily" || e.repeat === "weekly") return { ...e, date: addDays(e.date, by), until, skip: skipping() };
  // To the day of the month it was moved to, not as many days on: a 31st can have been opened on a 28 February.
  const [first, from, to] = [e.date, on, day].map(parseDate);
  let month = first.getMonth() + (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
  const start = () => new Date(first.getFullYear(), month, to.getDate());
  // The first one has to be in a month that has such a day.
  while (start().getDate() !== to.getDate()) month += e.repeat === "yearly" ? 12 : 1;
  return { ...e, date: isoDate(start()), until, skip: skipping() };
}

/**
 * What a change to the event `e`, opened on its day `on`, makes of it: `kept`
 * is what is left of it as it was, `made` what is new. Without an `edit`, those
 * days are deleted.
 */
export function change(e: PlannedEvent, on: string, edit: Edit | null, scope: Scope): { kept: PlannedEvent[]; made: PlannedEvent[] } {
  // One that is changed as a whole has its first day changed with it.
  if (!isSeries(e)) return { kept: [], made: edit ? [edit.event.repeat ? edit.event : { ...once(edit.event), date: edit.day }] : [] };
  if (scope === "all") return { kept: [], made: edit ? [moved(edit, on)] : [] };
  if (scope === "one") return { kept: whatIsLeft({ ...e, skip: [...(e.skip ?? []), on] }), made: edit ? [{ ...once(edit.event), date: edit.day }] : [] };
  return {
    kept: on > e.date ? whatIsLeft({ ...e, until: addDays(on, -1) }) : [],
    // From this day on it is a series of its own.
    made: edit ? whatIsLeft(moved({ ...edit, event: { ...edit.event, date: on } }, on)) : [],
  };
}

const every = (n: number, one: string) => (n === 1 ? `every ${one}` : n === 2 ? `every other ${one}` : `every ${n} ${one}s`);

/** On which days an event is, in a few words: "Sat 2", "every Mon and Thu", "day 31 of every month". */
export function whichDays(e: PlannedEvent, locale?: string): string {
  const on = (date: string) => `${weekdayShort(date, locale)} ${dayOfMonth(date)}`;
  if (isStay(e)) return `${on(e.date)} – ${on(e.until!)}`;
  const n = e.every ?? 1;
  const dayName = (d: Day) => weekdayShort(`2026-11-${23 + DAYS.indexOf(d)}`, locale); // A Monday to a Sunday.
  const names = e.repeat === "weekly" ? daysOf(e).map(dayName) : [];
  const listed = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  return {
    daily: () => every(n, "day"),
    weekly: () => (names.length === 7 && n === 1 ? "every day" : n === 1 ? `every ${listed}` : `${every(n, "week")} on ${listed}`),
    monthly: () => `day ${dayOfMonth(e.date)} of ${every(n, "month")}`,
    yearly: () => `${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(parseDate(e.date))}, ${every(n, "year")}`,
    once: () => on(e.date),
  }[e.repeat ?? "once"]();
}

/** When an event is: "Sat 2, 10:00", "every Mon and Thu, 10:00", "day 31 of every month, due 12:00". */
export const whenIs = (e: PlannedEvent, locale?: string) => (isAllDay(e) ? whichDays(e, locale) : `${whichDays(e, locale)}, ${isDue(e) ? "due " : ""}${formatTime(toMinute(e.start), locale)}`);
