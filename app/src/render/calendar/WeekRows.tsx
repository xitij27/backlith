// SPDX-License-Identifier: GPL-3.0-or-later
// More than seven days, whatever the style: a row for each week and a cell
// for each day, with its events on a line each.
import { fitCount } from "../fit";
import { theme } from "../theme";
import type { StyleProps } from "./CalendarBlock";
import { AllDayChips, DayName, EventRow, FullnessBar, ROW_PX } from "./parts";

const GAP = 8;
const PAD = 10;
/** A cell's day name and fullness bar. */
const HEAD_PX = 50;
const CHIPS_PX = 24;

export function WeekRows({ week, settings, colors, height, locale }: StyleProps) {
  const columns = settings.week.showWeekend ? 7 : 5;
  const rows = Math.ceil(week.days.length / columns);
  const rowPx = (height - GAP * (rows - 1)) / rows;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: rowPx, gap: GAP }}>
      {week.days.map((day) => {
        const { shown, more } = fitCount(rowPx - 2 * PAD - HEAD_PX - (day.allDay.length > 0 ? CHIPS_PX : 0), ROW_PX, day.events.length);
        return (
          <div key={day.date} data-testid="day-cell" data-date={day.date} style={{ boxSizing: "border-box", padding: PAD, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: `1px solid ${day.isToday ? "rgba(230,235,242,0.45)" : theme.panelBorder}`, minWidth: 0, overflow: "hidden" }}>
            <div style={{ height: HEAD_PX }}>
              <DayName day={day} locale={locale} />
              <FullnessBar day={day} fullDay={settings.week.fullDayMinutes} />
            </div>
            {day.allDay.length > 0 && (
              <div style={{ height: CHIPS_PX }}>
                <AllDayChips day={day} colors={colors} showTitles={settings.showTitles} />
              </div>
            )}
            {day.events.slice(0, shown).map((e, i) => (
              <EventRow key={i} e={e} color={colors.get(e.calendarId) ?? theme.fallbackCalendar} showTitles={settings.showTitles} locale={locale} />
            ))}
            {more > 0 && <div style={{ fontSize: 12, fontWeight: 600, color: theme.muted }}>{`+${more} more`}</div>}
          </div>
        );
      })}
    </div>
  );
}
