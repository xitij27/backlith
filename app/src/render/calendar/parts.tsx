// SPDX-License-Identifier: GPL-3.0-or-later
// Pieces the three styles share.
import type { DayEvent } from "../../generated/DayEvent";
import type { DayView } from "../../generated/DayView";
import { dayOfMonth, formatTime, LEVEL_LABEL, weekdayShort } from "../format";
import { dim, theme } from "../theme";

export function TodayPill() {
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: theme.text, color: theme.ground }}>Today</span>;
}

/** In a column too narrow for "Today" beside the date, it wraps onto a second line, which has no height and is cut off: each style marks today's column anyway. */
export function DayName({ day, locale }: { day: DayView; locale?: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 8, marginRight: -8, overflowY: "clip", whiteSpace: "nowrap" }}>
      <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: theme.muted }}>{weekdayShort(day.date, locale)}</span>
        <span style={{ fontFamily: theme.display, fontSize: 26, fontWeight: 600 }}>{dayOfMonth(day.date)}</span>
      </span>
      {day.isToday && (
        <span style={{ height: 0 }}>
          <TodayPill />
        </span>
      )}
    </div>
  );
}

export function FullnessBar({ day, fullDay }: { day: DayView; fullDay: number }) {
  const width = Math.min(100, Math.round((day.bookedMinutes / Math.max(1, fullDay)) * 100));
  return (
    <div style={{ height: 6, borderRadius: 3, background: theme.track, overflow: "hidden" }}>
      <div style={{ height: 6, width: `${width}%`, borderRadius: 3, background: day.level === "packed" ? theme.packed : theme.text }} />
    </div>
  );
}

export function levelColor(day: DayView): string {
  return day.level === "packed" ? theme.packed : theme.muted;
}

export { LEVEL_LABEL };

/** Text that stays on one line and ends in an ellipsis when too long. */
/** Marks a drawn event, so the planner's preview can tell which one was clicked. Nothing visible. */
export const eventData = (calendarId: string, title: string, start: number, end: number) => ({ "data-calendar": calendarId, "data-title": title, "data-start": start, "data-end": end });

/** A deadline is a moment: an event that ends when it starts (`due` in the schedule format). */
export const isDeadline = (e: { startMinute: number; endMinute: number }) => e.startMinute === e.endMinute;

/** "09:00 – 10:30", or "Due 17:00" for a deadline. */
export const whenText = (start: number, end: number, locale?: string) => (start === end ? `Due ${formatTime(start, locale)}` : `${formatTime(start, locale)} – ${formatTime(end % 1440, locale)}`);

/** What stands for the title when titles are hidden. */
export const hiddenTitle = (start: number, end: number) => (start === end ? "Deadline" : "Busy");

export const oneLine = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

/** An event on one line, with the gap under it. */
export const ROW_PX = 24;

/** An event on one line: its calendar's dot, its start and its title. A deadline's dot is a diamond. */
export function EventRow({ e, color, showTitles, locale }: { e: DayEvent; color: string; showTitles: boolean; locale?: string }) {
  return (
    <div {...eventData(e.calendarId, e.title, e.startMinute, e.endMinute)} style={{ height: ROW_PX - 4, marginBottom: 4, display: "flex", alignItems: "center", gap: 8, opacity: e.done ? dim(0.45) : 1, minWidth: 0 }}>
      <span style={{ flex: "none", width: 8, height: 8, borderRadius: isDeadline(e) ? 1 : 4, transform: isDeadline(e) ? "rotate(45deg) scale(0.9)" : undefined, background: color }} />
      <span style={{ flex: "none", fontSize: 12, color: theme.muted }}>{isDeadline(e) ? `Due ${formatTime(e.startMinute, locale)}` : formatTime(e.startMinute, locale)}</span>
      <span data-testid="event-title" style={{ ...oneLine, fontSize: 13, color: theme.text }}>
        {showTitles ? e.title : hiddenTitle(e.startMinute, e.endMinute)}
      </span>
    </div>
  );
}

/** All-day events. With titles hidden, each reads "All day": the switch is for people who share their screen. */
export function AllDayChips({ day, colors, showTitles }: { day: DayView; colors: Map<string, string>; showTitles: boolean }) {
  if (day.allDay.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: 4, minWidth: 0 }}>
      {day.allDay.slice(0, 2).map((e, i) => (
        <span key={i} style={{ ...oneLine, fontSize: 11, padding: "2px 6px", borderRadius: 6, background: `${(colors.get(e.calendarId) ?? theme.fallbackCalendar).slice(0, 7)}3D`, minWidth: 0 }}>
          {showTitles ? e.title : "All day"}
        </span>
      ))}
      {day.allDay.length > 2 && <span style={{ fontSize: 11, color: theme.muted }}>+{day.allDay.length - 2}</span>}
    </div>
  );
}
