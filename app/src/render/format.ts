// SPDX-License-Identifier: GPL-3.0-or-later
import type { Level } from "../generated/Level";

/** 270 → "4h 30m", 480 → "8h". */
export function formatHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** A time of day in the locale's own style: "09:30" in en-GB, "9:30 AM" in en-US, never broken before its AM, and for a whole hour "9 AM", as it is said. */
export function formatTime(minuteOfDay: number, locale?: string): string {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  const hour = cycle === "h23" || cycle === "h24" ? "2-digit" : "numeric";
  const d = new Date(2000, 0, 1, Math.floor(minuteOfDay / 60), minuteOfDay % 60);
  return new Intl.DateTimeFormat(locale, { hour, minute: "2-digit" }).format(d).replace(/\s/g, "\u00a0").replace(/:00(?=\s?[ap]\.?\s?m)/i, "");
}

/** From when to when: "09:00 – 10:30", or "9 – 10:30 am" and "10 am – 12 pm". */
export function formatSpan(start: number, end: number, locale?: string): string {
  const half = /\s?[ap]\.?\s?m\.?$/i;
  const [from, to] = [formatTime(start, locale), formatTime(end % 1440, locale)];
  return `${from.match(half)?.[0] === to.match(half)?.[0] ? from.replace(half, "") : from} – ${to}`;
}

export const LEVEL_LABEL: Record<Level, string> = {
  light: "Light",
  steady: "Steady",
  busy: "Busy",
  packed: "Packed",
};

/** "2026-11-25" → a local Date at midnight. */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** How many days `to` is after `from`. Rounded, as a day of a clock change has an hour more or less. */
export const daysBetween = (from: string, to: string) => Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000);

/** What a card says, and the day it is due when its text ends in that: "Report (due 2027-01-08)". So a card is still plain text, for an older Backlith and for AI agents too. */
export function readCard(card: string): { text: string; due: string } {
  const [, text, due] = /^(.*\S)\s*\(due (\d{4}-\d{2}-\d{2})\)$/s.exec(card) ?? [];
  return due && isoDate(parseDate(due)) === due ? { text, due } : { text: card, due: "" };
}

/** When something is due, in a word: "Today", "Fri", "12 Feb". */
export function dueLabel(due: string, locale?: string): { when: string; late: boolean } {
  const days = daysBetween(isoDate(new Date()), due);
  const named = { [-1]: "Yesterday", 0: "Today", 1: "Tomorrow" }[days];
  return { when: named ?? (days > 0 && days < 7 ? weekdayShort(due, locale) : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(parseDate(due))), late: days < 0 };
}

export function weekdayShort(iso: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(parseDate(iso));
}

/** "Tomorrow", or the day's full name, which is enough within a week. */
export function dayName(iso: string, inDays: number, locale?: string): string {
  return inDays === 1 ? "Tomorrow" : new Intl.DateTimeFormat(locale, { weekday: "long" }).format(parseDate(iso));
}

/** "Fri 18 Dec" in en-GB, "Fri, Dec 18" in en-US, and with the year when that is another one. */
export function dateLabel(iso: string, locale?: string): string {
  const date = parseDate(iso);
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }).format(date);
}

export function dayOfMonth(iso: string): string {
  return String(parseDate(iso).getDate());
}

/** "23 – 29 November", "30 November – 6 December" across months, or "23 November" for one day. With the year when it is another one. */
export function rangeLabel(first: string, last: string, locale?: string): string {
  const a = parseDate(first);
  const b = parseDate(last);
  const month = (d: Date) => new Intl.DateTimeFormat(locale, { month: "long" }).format(d);
  const end = `${b.getDate()} ${month(b)}${a.getFullYear() === new Date().getFullYear() ? "" : ` ${b.getFullYear()}`}`;
  if (first === last) return end;
  return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${end}` : `${a.getDate()} ${month(a)} – ${end}`;
}
