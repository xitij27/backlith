// SPDX-License-Identifier: GPL-3.0-or-later
// Reads when an event is out of what is typed as its title: "Gym tomorrow
// 18:00", "Essay due Fri", "Lab every Tue 10-12 until 12 Feb". Only what stands
// after the name counts, from the end backwards, so that "Sunday roast" and
// "Read chapter 10-12" stay names. In English, as the window is.
import type { PlannedEvent } from "../generated/PlannedEvent";
import { addDays, DAYS, daysBetween, isoDate, LAST_MINUTE, toMinute, toTime, weekdayOf, type Day } from "./events";

/** What was read, and the title without it. */
export type Read = {
  title: string;
  day?: string;
  /** All day also when only no time was said; `trip` when several days were. */
  kind?: "timed" | "allDay" | "due";
  trip?: boolean;
  event: Partial<Pick<PlannedEvent, "start" | "end" | "repeat" | "days" | "every" | "until" | "location">>;
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAY = "(?:mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)";
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NTH = "(\\d{1,2})(?:st|nd|rd|th|\\.)?";
/** A time that can be nothing else, or after "at" or beside another, a bare hour. */
const CLOCK = "(\\d{1,2}[:.]\\d{2}(?:\\s?[ap]m)?|\\d{1,2}\\s?[ap]m|noon|midnight)";
const HOUR = "(\\d{1,2}(?:[:.]\\d{2})?(?:\\s?[ap]m)?|noon|midnight)";
const TO = "\\s?(?:-|–|—|to|till|until)\\s?";
const DATE = `(?:on\\s)?(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\.\\d{1,2}\\.(?:\\d{4})?|${NTH}\\s(?:of\\s)?${MONTH}(?:,?\\s\\d{4})?|${MONTH}\\s${NTH}(?:,?\\s\\d{4})?|today|tonight|tomorrow|tmrw?|next\\sweek|in\\s(?:an?|\\d+)\\s(?:day|week|month)s?|(?:(?:this|next)\\s)?${WEEKDAY})`.replaceAll("(\\d{1,2})", "\\d{1,2}");
const LIST = `${WEEKDAY}s?(?:(?:,\\s?|\\s?(?:,\\s?)?(?:and|&)\\s?|\\s)${WEEKDAY}s?)*`;

const weekday = (word: string): Day => word.slice(0, 3).toLowerCase() as Day;
const WORKDAYS: Day[] = DAYS.slice(0, 5);
/** Names that end like a date. */
const NAMES = /(?:black|good|casual|ash|holy|easter|palm|cyber|shrove|super)$/i;
/** What a number after it counts, so that it is no time. */
const COUNTED = /\b(?:chapters?|ch|pages?|pp?|parts?|rooms?|exercises?|ex|sheets?|weeks?|units?|lessons?|sections?|tasks?|no|nr|number|questions?|problems?|version|v|vs|lectures?|level|step|gate|line|bus)\.?$/i;

/** The minute of the day a time stands for. A bare hour before the day begins, such as "at 6", is in the evening. */
function minuteOf(text: string, bare = false): number | null {
  const t = text.toLowerCase().trim();
  if (t === "noon") return 720;
  if (t === "midnight") return 0;
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s?([ap]m)?$/.exec(t);
  if (!m) return null;
  let [h, min] = [Number(m[1]), Number(m[2] ?? 0)];
  if (h > 24 || min > 59 || (m[3] && (h < 1 || h > 12))) return null;
  if (m[3]) h = (h % 12) + (m[3] === "pm" ? 12 : 0);
  else if (bare && !m[2] && h > 0 && h < 7) h += 12;
  return Math.min(LAST_MINUTE, h * 60 + min);
}

/** The day a date stands for, seen from `today`: without a year the next one, counting today. */
function dayOf(text: string, today: string): string | null {
  const t = text.toLowerCase().trim().replace(/\s+/g, " ").replace(/^on /, "").replace(/^this /, "");
  if (t === "today" || t === "tonight") return today;
  if (/^(tomorrow|tmrw?)$/.test(t)) return addDays(today, 1);
  /** From today to Monday. */
  const toMonday = DAYS.indexOf(weekdayOf(today));
  if (t === "next week") return addDays(today, 7 - toMonday);
  const later = /^in (an?|\d+) (day|week|month)s?$/.exec(t);
  if (later) {
    const n = /^an?$/.test(later[1]) ? 1 : Number(later[1]);
    if (later[2] !== "month") return addDays(today, n * (later[2] === "week" ? 7 : 1));
    const [y, m, d] = today.split("-").map(Number);
    return isoDate(new Date(y, m - 1 + n, Math.min(d, new Date(y, m + n, 0).getDate())));
  }
  const named = new RegExp(`^(next )?(${WEEKDAY})$`).exec(t);
  if (named) {
    const at = DAYS.indexOf(weekday(named[2]));
    return addDays(today, named[1] ? 7 - toMonday + at : (at - toMonday + 7) % 7);
  }
  if (/^\d{4}-/.test(t)) return daysBetween(t, t) === 0 && isoDate(new Date(`${t}T12:00`)) === t ? t : null;
  const dotted = /^(\d{1,2})\.(\d{1,2})\.(\d{4})?$/.exec(t);
  const worded = new RegExp(`^${NTH} (?:of )?(${MONTH})(?:,? (\\d{4}))?$`).exec(t);
  const month1st = new RegExp(`^(${MONTH}) ${NTH}(?:,? (\\d{4}))?$`).exec(t);
  const [d, m, y] = dotted ? [Number(dotted[1]), Number(dotted[2]) - 1, dotted[3]] : worded ? [Number(worded[1]), MONTHS.indexOf(worded[2].slice(0, 3)), worded[3]] : month1st ? [Number(month1st[2]), MONTHS.indexOf(month1st[1].slice(0, 3)), month1st[3]] : [NaN, NaN, undefined];
  const inYear = (year: number) => {
    const date = new Date(year, m, d);
    return date.getMonth() === m && date.getDate() === d ? isoDate(date) : null;
  };
  if (Number.isNaN(d)) return null;
  if (y) return inYear(Number(y));
  const year = Number(today.slice(0, 4));
  // A 29 February waits for a year that has one.
  return [0, 1, 2, 3, 4].map((n) => inYear(year + n)).find((date) => date && date >= today) ?? null;
}

type Found = Read["event"] & { day?: string; last?: string; due?: boolean; evening?: boolean; minutes?: number; until?: string };

/** How often: "every other week", "every Mon and Thu", "Mondays", "daily". */
function again([nth, unit, word]: string[], found: Found, today: string): boolean {
  if (found.repeat) return false;
  const n = !nth ? 1 : /^(other|second|2nd)/i.test(nth) ? 2 : /^(third|3rd)/i.test(nth) ? 3 : Number(nth);
  const every = n > 1 ? { every: n } : {};
  const u = (unit || word).toLowerCase().trim();
  if (n < 1) return false;
  if (/weekdays?$|workday/.test(u)) Object.assign(found, { repeat: "weekly", days: WORKDAYS });
  else if (/^(day|daily)$/.test(u)) Object.assign(found, { repeat: "daily", ...every });
  else if (/^(week|weekly)$/.test(u)) Object.assign(found, { repeat: "weekly", ...every });
  else if (/^(fortnightly|biweekly)$/.test(u)) Object.assign(found, { repeat: "weekly", every: 2 });
  else if (/^(month|monthly)$/.test(u)) Object.assign(found, { repeat: "monthly", ...every });
  else if (/^(year|yearly|annually)$/.test(u)) Object.assign(found, { repeat: "yearly", ...every });
  else {
    const said = (u.match(new RegExp(WEEKDAY, "g")) ?? []).map(weekday);
    const days = DAYS.filter((d) => said.includes(d));
    const next = days.map((d) => dayOf(d, today)!).sort()[0];
    Object.assign(found, { repeat: "weekly", ...every, ...(days.length > 1 && { days }) });
    found.day ??= next;
  }
  return true;
}

/** Each way to say something, at the end of the text. `take` gets its parts and says whether it makes sense. A `weak` one could be part of the name, and only counts beside another. */
const WAYS: { says: string; weak?: boolean; take: (parts: string[], found: Found, today: string, before: string) => boolean }[] = [
  {
    says: `(?:until|till|til)\\s(${DATE})`,
    take([date], found, today) {
      found.until = dayOf(date, today) ?? undefined;
      return !!found.until;
    },
  },
  {
    // "3-7 Jan", "3 Jan to 7 Jan"
    says: `(?:(?:from|on)\\s)?(${DATE}|\\d{1,2})${TO}(${DATE})`,
    take([from, to], found, today) {
      if (found.day || found.repeat) return false;
      const last = dayOf(to, today);
      if (!last) return false;
      const first = /^\d{1,2}$/.test(from) ? `${last.slice(0, 8)}${from.padStart(2, "0")}` : dayOf(from, today);
      if (!first || first >= last || isoDate(new Date(`${first}T12:00`)) !== first) return false;
      Object.assign(found, { day: first, last });
      return true;
    },
  },
  {
    says: `(?:every|each)\\s(other\\s|second\\s|2nd\\s|third\\s|3rd\\s|\\d+\\s)?(day|week|month|year|weekday|workday|${LIST})s?|(?:on\\s)?(weekdays|(?:mon|tues|wednes|thurs|fri|satur|sun)days(?:(?:,\\s?|\\s?(?:,\\s?)?(?:and|&)\\s?)(?:mon|tues|wednes|thurs|fri|satur|sun)days)*)`,
    take: again,
  },
  {
    // "Marketing weekly" is a name; "Pills daily at 8" isn't.
    says: `()()(daily|weekly|fortnightly|biweekly|monthly|yearly|annually)`,
    weak: true,
    take: again,
  },
  {
    says: `for\\s(an?|half\\san|\\d+(?:[.,]\\d+)?)\\s?(h|hrs?|hours?|m|mins?|minutes?)`,
    take([n, unit], found) {
      const amount = /^an?$/i.test(n) ? 1 : /^half/i.test(n) ? 0.5 : Number(n.replace(",", "."));
      found.minutes = Math.round(amount * (/^h/i.test(unit) ? 60 : 1));
      return found.minutes > 0;
    },
  },
  {
    says: `(?:(?:from|at)\\s)?${HOUR}${TO}${HOUR}`,
    weak: true,
    take([a, b], found, _today, before) {
      // "10-12pm" is from ten in the morning, "2-4pm" from two in the afternoon.
      const pm = /pm/i.test(b) && !/[ap]m/i.test(a) && (minuteOf(`${a} pm`) ?? 0) < minuteOf(b)! ? " pm" : "";
      const [start, end] = [minuteOf(a + pm, true), minuteOf(b, true)];
      if (found.start || start === null || end === null || end <= start || (/^[\d.]+$/.test(a + b) && COUNTED.test(before))) return false;
      Object.assign(found, { start: toTime(start), end: toTime(end) });
      return true;
    },
  },
  {
    says: `(?:at\\s)?${CLOCK}|at\\s(\\d{1,2})`,
    weak: true,
    take([clock, bare], found, _today, before) {
      const start = minuteOf(clock ?? bare, true);
      // "Party until midnight" doesn't say when it starts.
      if (/\b(?:until|till|til|to)$/i.test(before)) return false;
      if (found.start || start === null || (/^\d+\.\d+$/.test(clock ?? "") && COUNTED.test(before))) return false;
      found.start = toTime(start);
      return true;
    },
  },
  {
    says: `(${DATE})`,
    take([date], found, today, before) {
      const day = dayOf(date, today);
      if (found.day || !day || NAMES.test(before)) return false;
      found.day = day;
      found.evening = /tonight/i.test(date);
      return true;
    },
  },
  {
    says: `(?:is\\s)?(?:due|deadline)(?:\\s(?:on|by|at))?|(by)`,
    weak: true,
    take([by], found) {
      if (found.due || found.repeat || found.last || !(found.day || found.start)) return false;
      found.due = true;
      return !by || !found.end;
    },
  },
  {
    says: `@\\s?([^@]+)`,
    take([place], found) {
      if (found.location || /^\S+\.\S+$/.test(place)) return false;
      found.location = place.trim();
      return true;
    },
  },
];
const READERS = WAYS.map((way) => ({ ...way, at: new RegExp(`(?:^|[\\s,;(]+)(?:${way.says})[\\s,.;)]*$`, "i") }));

const DUE = new RegExp(`[\\s,;(]+(?:is\\s)?(?:due|by)\\s(${DATE})[\\s,.;)]*$`, "i");

/** What a card says to do, and the day it says that is due: "Write the report by Friday", "Essay due 12 Feb". Without such a day, the text as it is. */
export function readDue(text: string, today: string): { text: string; due: string } {
  const m = DUE.exec(text);
  const due = m && dayOf(m[1], today);
  return due ? { text: text.slice(0, m.index).trim(), due } : { text, due: "" };
}

/** What `text` says besides its name, or null when it says nothing or has no name. */
export function readTitle(text: string, today: string): Read | null {
  let rest = text.trim();
  const found: Found = {};
  let sure = false;
  for (let on = true; on; ) {
    on = false;
    for (const { at, weak, take } of READERS) {
      const m = at.exec(rest);
      if (!m) continue;
      const trial = { ...found };
      const before = rest.slice(0, m.index).replace(/[\s,;:–—-]+$/, "");
      if (!take(m.slice(1), trial, today, before)) continue;
      Object.assign(found, trial);
      // A time like 18:00 or 6 pm, or after "at", can be nothing else. "Release 1.10" can.
      sure ||= !weak || /:\d{2}|\d\s?[ap]m|noon|midnight|\b(?:from|at)\s/i.test(m[0]);
      rest = before;
      on = true;
      break;
    }
  }
  // Nothing said, or only the "10-12" of a chapter, or no name left.
  if (!sure || rest === "") return null;

  const { day, last, due, evening, minutes, until, ...said } = found;
  const event: Read["event"] = said;
  const read: Read = { title: rest, event };
  if (day) read.day = day;
  if (last) return { ...read, kind: "allDay", trip: true, event: { location: event.location, repeat: "daily", until: last } };
  if (until && event.repeat) event.until = until;
  if (due) {
    read.kind = "due";
    event.start ??= toTime(LAST_MINUTE);
    event.end = event.start;
    return read;
  }
  if (evening) event.start ??= "19:00";
  if (event.start) {
    read.kind = "timed";
    event.end ??= toTime(Math.min(LAST_MINUTE, toMinute(event.start) + (minutes ?? 60)));
  } else if (day || event.repeat) read.kind = "allDay";
  return read;
}
