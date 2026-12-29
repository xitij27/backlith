// SPDX-License-Identifier: GPL-3.0-or-later
// Hours down the side, events as blocks at their real times, and a "now"
// line in today's column. docs/mockups/TimeGrid.dc.html.
import type { DayEvent } from "../../generated/DayEvent";
import { eventText, lanes, visibleHours } from "../fit";
import { formatHours, formatTime } from "../format";
import { dim, ink, theme, tint } from "../theme";
import type { StyleProps } from "./CalendarBlock";
import { AllDayChips, colorOf, DayName, eventData, FullnessBar, hiddenTitle, isDeadline, LEVEL_LABEL, levelColor, oneLine, whenText, WhenWhere } from "./parts";

const DAY_HEAD_PX = 92;
/** Without the bar and the hours booked. */
const PLAIN_HEAD_PX = 64;
/** An all-day event, with the gap under it. */
const CHIP_PX = 21;

/** Up to `lines` lines, ending in "…" only if the text needs more; a word too long for the width breaks. */
const clamp = (lines: number) => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden", overflowWrap: "break-word", hyphens: "auto" }) as const;
const GUTTER_PX = 56;
/** A deadline's flag, under its line, or over it when the line is at the bottom. */
const FLAG_PX = 20;

/** A deadline: a line across the day at the due time, and a flag with the time and title. */
function DeadlineMark({ e, top, color, showTitles, locale, above }: { e: DayEvent; top: number; color: string; showTitles: boolean; locale?: string; above: boolean }) {
  return (
    <div data-testid="deadline" {...eventData(e)} style={{ position: "absolute", left: 0, right: 0, top: top - 1, height: 2, background: color, opacity: e.done ? dim(0.45) : 1 }}>
      <div style={{ position: "absolute", left: 4, maxWidth: "calc(100% - 8px)", [above ? "bottom" : "top"]: 2, height: FLAG_PX - 2, boxSizing: "border-box", padding: "0 6px", display: "flex", alignItems: "center", gap: 6, borderRadius: 4, background: `color-mix(in srgb, ${color.slice(0, 7)} 35%, ${theme.ground})`, color: ink(color), fontSize: 11.5, ...oneLine }}>
        <span style={{ fontWeight: 600 }}>{whenText(e.startMinute, e.endMinute, locale)}</span>
        <span data-testid="event-title" style={oneLine}>{showTitles ? e.title : hiddenTitle(e.startMinute, e.endMinute)}</span>
      </div>
    </div>
  );
}

function EventBlock({ e, top, height, color, showTitles, locale, lane }: { e: DayEvent; top: number; height: number; color: string; showTitles: boolean; locale?: string; lane: { lane: number; of: number } }) {
  const fit = eventText(height);
  return (
    <div
      data-lane={`${lane.lane}/${lane.of}`}
      {...eventData(e)}
      style={{
        position: "absolute",
        left: `calc(${(lane.lane * 100) / lane.of}% + 4px)`,
        width: `calc(${100 / lane.of}% - 8px)`,
        top,
        height: Math.max(2, height),
        boxSizing: "border-box",
        padding: `${fit.padY}px 8px`,
        borderRadius: 6,
        background: tint(color, e.countsAsBusy ? 0.2 : 0.08),
        border: e.countsAsBusy ? "none" : `1px dashed ${tint(color, 0.5)}`,
        color: ink(color),
        opacity: e.done ? dim(0.45) : 1,
        overflow: "hidden",
        fontSize: fit.fontPx,
        lineHeight: fit.lines === 2 ? 1.3 : 1.2,
      }}
    >
      {fit.lines > 0 && (
        <div data-testid="event-title" style={{ ...(fit.lines === 2 ? clamp(fit.titleLines) : oneLine), fontWeight: 600 }}>
          {showTitles ? e.title : "Busy"}
        </div>
      )}
      {fit.lines === 2 && (
        <div style={{ fontSize: 11.5 }}>
          <WhenWhere e={e} showPlace={showTitles} lines={fit.timeLines} linePx={15} locale={locale} />
        </div>
      )}
    </div>
  );
}

export function TimeGrid({ week, settings, colors, height, dayPx, locale, plain }: StyleProps) {
  const [from, to] = visibleHours(week, settings.dayStartHour, settings.dayEndHour);
  // The head grows by a line for each all-day event of the fullest day, as far as that leaves the hours their room.
  const rows = Math.max(1, Math.min(plain ? 6 : 3, Math.floor(height / 5 / CHIP_PX), Math.max(0, ...week.days.map((d) => d.allDay.length))));
  const headPx = (plain ? PLAIN_HEAD_PX : DAY_HEAD_PX) + (rows - 1) * CHIP_PX;
  const bodyHeight = Math.max(0, height - headPx);
  const hourPx = bodyHeight / Math.max(1, to - from);
  const columns = `repeat(${week.days.length}, minmax(0, 1fr))`;
  const y = (minute: number) => (minute / 60 - from) * hourPx;
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((h) => !plain || h % 2 === 0);
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: `${GUTTER_PX}px ${columns}`, height: headPx }}>
        <div />
        {week.days.map((day) => (
          <div key={day.date} data-head={day.date} style={{ padding: "0 10px", display: "flex", flexDirection: "column", gap: 6, opacity: day.isPast ? dim(0.55) : 1, minWidth: 0 }}>
            <DayName day={day} locale={locale} />
            {!plain && <FullnessBar day={day} fullDay={settings.week.fullDayMinutes} />}
            {!plain && <div style={{ ...oneLine, fontSize: 12, color: levelColor(day) }}>{`${formatHours(day.bookedMinutes)} · ${LEVEL_LABEL[day.level]}`}</div>}
            <AllDayChips day={day} colors={colors} showTitles={settings.showTitles} dayPx={dayPx} rows={rows} />
          </div>
        ))}
      </div>
      <div style={{ position: "relative", height: bodyHeight }}>
        {hours.map((h) => (
          <div key={h}>
            <div style={{ position: "absolute", left: 0, width: GUTTER_PX - 12, top: y(h * 60) - 7, fontSize: 11, textAlign: "right", whiteSpace: "nowrap", color: theme.muted }}>{formatTime((h % 24) * 60, locale)}</div>
            <div style={{ position: "absolute", left: GUTTER_PX, right: 0, top: y(h * 60), borderTop: `1px solid ${theme.line}` }} />
          </div>
        ))}
        <div style={{ position: "absolute", left: GUTTER_PX, right: 0, top: 0, bottom: 0, display: "grid", gridTemplateColumns: columns }}>
          {week.days.map((day) => {
            // Deadlines take no time, so they get no lane: they're drawn across the day, over the events.
            const spans = day.events.filter((e) => !isDeadline(e));
            const placed = lanes(spans);
            return (
            <div key={day.date} data-testid="day-column" data-date={day.date} data-from={from * 60} data-to={to * 60} style={{ position: "relative", borderLeft: `1px solid ${theme.line}`, background: day.isToday ? "rgba(255,255,255,0.035)" : "transparent" }}>
              {spans.map((e, i) => (
                <EventBlock
                  key={i}
                  e={e}
                  top={y(e.startMinute) + 1}
                  height={y(e.endMinute) - y(e.startMinute) - 3}
                  color={colorOf(e, colors)}
                  showTitles={settings.showTitles}
                  locale={locale}
                  lane={placed[i]}
                />
              ))}
              {day.events.filter(isDeadline).map((e, i) => (
                <DeadlineMark key={`due${i}`} e={e} top={y(e.startMinute)} color={colorOf(e, colors)} showTitles={settings.showTitles} locale={locale} above={y(e.startMinute) > bodyHeight - FLAG_PX} />
              ))}
              {/* Outside the hours shown (before 7 am, say) there's no place for the line: it would land in the header.
                  Redraws are skipped by this rule too: drawn_minute in crates/backlith-core/src/redraw.rs. */}
              {day.isToday && week.nowMinute >= from * 60 && week.nowMinute <= to * 60 && (
                <div data-testid="now-line" style={{ position: "absolute", left: 0, right: 0, top: y(week.nowMinute), height: 2, background: theme.now }}>
                  <div style={{ position: "absolute", left: -5, top: -4, width: 10, height: 10, borderRadius: 5, background: theme.now }} />
                </div>
              )}
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
