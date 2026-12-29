// SPDX-License-Identifier: GPL-3.0-or-later
import type { WeekView } from "../generated/WeekView";

/** How many items of `itemPx` fit in `availablePx`; when not all do, one row is kept for "+N more". */
export function fitCount(availablePx: number, itemPx: number, total: number): { shown: number; more: number } {
  const fits = Math.max(0, Math.floor(availablePx / itemPx));
  if (total <= fits) return { shown: total, more: 0 };
  const shown = Math.max(0, fits - 1);
  return { shown, more: total - shown };
}

/** A board's card of up to two lines, with the gap under it. */
export const CARD_PX = 48;

/**
 * How a board's `count` columns share `width` x `height`: side by side, or
 * under each other when that leaves too little width for a few words and the
 * board is tall enough for it. `columnPx` is each column's height.
 */
export function boardFit(width: number, height: number, count: number, gap: number): { stacked: boolean; columnPx: number } {
  const stacked = (width - gap * (count - 1)) / count < 96 && height > 1.5 * width;
  return { stacked, columnPx: Math.max(0, stacked ? (height - gap * (count - 1)) / count : height) };
}

/** How large a day's hours can be written, up to `most`, for "10h 30m" to fit on a line in a day `dayPx` wide: that is 4.3 times as wide as high, and its card has 44 px around it. */
export const hoursFontPx = (dayPx: number, most: number): number => Math.max(14, Math.min(most, Math.floor((dayPx - 44) / 4.3)));

/** The skyline's fill: 1.25 full days fill 65% of the column, never less than 88 px. */
export function skylineFillPx(booked: number, fullDay: number, columnPx: number, scale: number): number {
  const share = Math.min(1, booked / (1.25 * Math.max(1, fullDay)));
  return Math.max(88 * scale, Math.round(share * 0.65 * columnPx));
}

/** The hours the time grid shows: the day's start to its end hour, widened to whole hours around any event outside them. */
export function visibleHours(week: WeekView, dayStartHour: number, dayEndHour: number): [number, number] {
  let start = dayStartHour;
  let end = dayEndHour;
  for (const day of week.days) {
    for (const e of day.events) {
      start = Math.min(start, Math.floor(e.startMinute / 60));
      end = Math.max(end, Math.ceil(e.endMinute / 60));
    }
  }
  return [start, Math.min(24, end)];
}

/**
 * Side-by-side lanes for one day's events, in input order: events that
 * overlap, directly or through others, share a group and each gets its
 * own lane, so none is drawn on top of another.
 */
export function lanes(events: { startMinute: number; endMinute: number }[]): { lane: number; of: number }[] {
  const out = events.map(() => ({ lane: 0, of: 1 }));
  const order = events.map((_, i) => i).sort((a, b) => events[a].startMinute - events[b].startMinute || events[a].endMinute - events[b].endMinute);
  let group: number[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -1;
  const close = () => group.forEach((i) => (out[i].of = laneEnds.length));
  for (const i of order) {
    const e = events[i];
    if (group.length > 0 && e.startMinute >= groupEnd) {
      close();
      group = [];
      laneEnds = [];
    }
    let lane = laneEnds.findIndex((end) => end <= e.startMinute);
    if (lane === -1) lane = laneEnds.push(0) - 1;
    laneEnds[lane] = e.endMinute;
    out[i].lane = lane;
    group.push(i);
    groupEnd = Math.max(groupEnd, e.endMinute);
  }
  close();
  return out;
}

/**
 * What an event block of `heightPx` shows: title and time (2 lines), the
 * title alone (1), or nothing (0), and the font and vertical padding that
 * fit. At 125% and 150% blocks are shorter in CSS px, so text must follow.
 */
export function eventText(heightPx: number): { lines: 0 | 1 | 2; fontPx: number; padY: number; titleLines: number; timeLines: number } {
  if (heightPx >= 44) {
    // A tall block lets a long title wrap instead of ending in "…": the title's lines are 12.5 × 1.3 px, the time's about 15.
    // In a narrow column the time takes two, with the place under them.
    const room = heightPx - 2 * 6;
    const timeLines = room >= 110 ? 3 : room >= 65 ? 2 : 1;
    return { lines: 2, fontPx: 12.5, padY: 6, titleLines: Math.max(1, Math.floor((room - timeLines * 15) / 16.25)), timeLines };
  }
  if (heightPx >= 21) return { lines: 1, fontPx: 12.5, padY: 2, titleLines: 1, timeLines: 0 };
  if (heightPx >= 9) return { lines: 1, fontPx: Math.min(12.5, Math.floor(((heightPx - 2) / 1.2) * 2) / 2), padY: 1, titleLines: 1, timeLines: 0 };
  return { lines: 0, fontPx: 0, padY: 0, titleLines: 0, timeLines: 0 };
}

/** Side padding of a zone's label: less on narrow zones. */
export function labelPadPx(widthPx: number): number {
  return widthPx >= 120 ? 12 : 6;
}

/** A zone label's font size: 12 px, shrunk (to 8 at least) so the name fits the zone's width. */
export function labelFontPx(widthPx: number, name: string): number {
  // About 0.75 em per uppercase letter with the label's letter spacing.
  const fit = (widthPx - 2 * labelPadPx(widthPx)) / (Math.max(1, name.length) * 0.75);
  return Math.max(8, Math.min(12, Math.floor(fit * 2) / 2));
}
