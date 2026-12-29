// SPDX-License-Identifier: GPL-3.0-or-later
// Each column fills from the bottom by how busy the day is, so the week
// reads like a skyline. docs/mockups/Skyline.dc.html.
import { fitCount, hoursFontPx, skylineFillPx } from "../fit";
import { formatHours } from "../format";
import { dim, theme } from "../theme";
import type { StyleProps } from "./CalendarBlock";
import { AllDayChips, colorOf, DayName, EventRow, LEVEL_LABEL, ROW_PX } from "./parts";

const HEAD_PX = 64;

const FILL = {
  light: { fill: "rgba(230,235,242,0.06)", edge: "rgba(230,235,242,0.25)" },
  steady: { fill: "rgba(230,235,242,0.10)", edge: "rgba(230,235,242,0.35)" },
  busy: { fill: "rgba(230,235,242,0.15)", edge: "rgba(230,235,242,0.50)" },
  packed: { fill: "rgba(255,159,138,0.20)", edge: theme.packed },
} as const;

export function Skyline({ week, settings, colors, height, dayPx, locale }: StyleProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${week.days.length}, minmax(0, 1fr))`, gap: 12, height }}>
      {week.days.map((day) => {
        const fill = skylineFillPx(day.bookedMinutes, settings.week.fullDayMinutes, height, 1);
        const { shown, more } = fitCount(height - fill - HEAD_PX - 16, ROW_PX, day.events.length);
        const packed = day.level === "packed";
        return (
          <div
            key={day.date}
            data-testid="day-column"
            data-date={day.date}
            style={{ position: "relative", overflow: "hidden", borderRadius: 16, background: "rgba(255,255,255,0.025)", border: `1px solid ${day.isToday ? "rgba(230,235,242,0.45)" : "rgba(255,255,255,0.07)"}`, minWidth: 0 }}
          >
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: fill, boxSizing: "border-box", padding: "14px 16px", background: FILL[day.level].fill, borderTop: `2px solid ${FILL[day.level].edge}`, display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: theme.display, fontSize: hoursFontPx(dayPx, 44), whiteSpace: "nowrap", fontWeight: 600, lineHeight: 1, color: packed ? "#FFB8A8" : theme.text }}>{formatHours(day.bookedMinutes)}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: packed ? "#FFB8A8" : theme.soft }}>{LEVEL_LABEL[day.level]}</span>
            </div>
            <div style={{ position: "relative", padding: "16px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ opacity: day.isPast ? dim(0.55) : 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <DayName day={day} locale={locale} />
                <AllDayChips day={day} colors={colors} showTitles={settings.showTitles} dayPx={dayPx} />
              </div>
              <div>
                {day.events.slice(0, shown).map((e, i) => (
                  <EventRow key={i} e={e} color={colorOf(e, colors)} showTitles={settings.showTitles} locale={locale} />
                ))}
                {more > 0 && <div style={{ fontSize: 12, fontWeight: 600, color: theme.muted }}>{`+${more} more`}</div>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
