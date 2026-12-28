// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar's look: its style, shown as small drawings of each, and the days it covers.
import type { ReactElement } from "react";
import type { CalendarStyle } from "../generated/CalendarStyle";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import { formatTime } from "../render/format";
import { GLYPH, Icon, Looks, Select, Toggle } from "./ui";

// The wallpaper's own colours (app/src/render/theme.ts and the palette), so
// each drawing looks like the style it names.
export const GROUND = "#0D1117";
const BLUE = "#5A8CF0";
const ORANGE = "#F5B65C";
export const LINE = "rgba(255,255,255,0.12)";
const NOW = "#FF7A66";
const COLUMNS = [0, 1, 2, 3, 4];

export function TimeGridDrawing() {
  const blocks = [
    [0, 10, 14, BLUE],
    [0, 34, 10, ORANGE],
    [1, 18, 22, BLUE],
    [2, 8, 8, ORANGE],
    [2, 40, 16, BLUE],
    [3, 14, 30, ORANGE],
    [4, 24, 12, BLUE],
  ] as const;
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      {COLUMNS.map((c) => (
        <rect key={c} x={6 + c * 22.4} y="4" width="21" height="4" rx="1" fill={LINE} />
      ))}
      {blocks.map(([c, y, h, color], i) => (
        <rect key={i} x={6 + c * 22.4} y={y} width="21" height={h} rx="1.5" fill={color} opacity="0.85" />
      ))}
      <rect x={6 + 22.4} y="30" width="21" height="1.2" fill={NOW} />
    </svg>
  );
}

function DayStacksDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      {COLUMNS.map((c) => (
        <g key={c}>
          <rect x={5 + c * 22.4} y="5" width="20.5" height="62" rx="2" fill="rgba(255,255,255,0.06)" stroke={c === 1 ? NOW : "none"} strokeWidth="0.8" />
          <rect x={8 + c * 22.4} y="9" width="9" height="5" rx="1" fill="rgba(255,255,255,0.55)" />
          {[0, 1, 2].slice(0, 1 + ((c * 2) % 3)).map((r) => (
            <rect key={r} x={8 + c * 22.4} y={20 + r * 8} width="14.5" height="5" rx="1" fill={(c + r) % 2 ? ORANGE : BLUE} opacity="0.85" />
          ))}
        </g>
      ))}
    </svg>
  );
}

function SkylineDrawing() {
  const fill = [0.35, 0.7, 0.5, 0.9, 0.25];
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      {COLUMNS.map((c) => {
        const h = 58 * fill[c];
        return (
          <g key={c}>
            <rect x={6 + c * 22.4} y={68 - h} width="21" height={h} rx="1.5" fill={fill[c] > 0.8 ? NOW : BLUE} opacity="0.55" />
            <rect x={8 + c * 22.4} y={8} width="13" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
            <rect x={8 + c * 22.4} y={14} width="17" height="3" rx="1" fill={LINE} />
          </g>
        );
      })}
    </svg>
  );
}

const STYLES: { value: CalendarStyle; label: string; drawing: () => ReactElement }[] = [
  { value: "timeGrid", label: "Time grid", drawing: TimeGridDrawing },
  { value: "dayStacks", label: "Day stacks", drawing: DayStacksDrawing },
  { value: "skyline", label: "Skyline", drawing: SkylineDrawing },
];

/** The most days the calendar shows: MAX_DAYS in crates/backlith-core/src/week.rs. */
const MAX_DAYS = 31;

/** One option per whole hour from `from` to `to`; 24 is midnight at the end of the day. */
function hours(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => (
    <option key={h} value={h}>
      {h === 24 ? "Midnight" : formatTime(h * 60)}
    </option>
  ));
}

export function CalendarLook({ settings, onChange }: { settings: CalendarToolSettings; onChange: (s: CalendarToolSettings, key?: string) => void }) {
  const { mode, days, showWeekend, fullDayMinutes } = settings.week;
  const week = (patch: Partial<CalendarToolSettings["week"]>, key?: string) => onChange({ ...settings, week: { ...settings.week, ...patch } }, key);
  const setDays = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_DAYS && week({ days: n }, "days");
  return (
    <>
      <Looks label="Style" looks={STYLES} value={settings.style} onChange={(style) => onChange({ ...settings, style })} />
      <div className="segmented" role="group" aria-label="Which days">
        <button type="button" aria-pressed={mode === "thisWeek"} onClick={() => week({ mode: "thisWeek" })}>
          This week
        </button>
        <button type="button" aria-pressed={mode !== "thisWeek"} onClick={() => week({ mode: "next7Days" })}>
          From today
        </button>
      </div>
      {mode !== "thisWeek" && (
        <div className="stepper" role="group" aria-label="How many days">
          <button type="button" className="btn square" aria-label="Fewer days" disabled={days <= 1} onClick={() => setDays(days - 1)}>
            <Icon glyph={GLYPH.minus} />
          </button>
          <label>
            <input type="number" className="field" aria-label="Days shown" min={1} max={MAX_DAYS} value={days} onChange={(e) => setDays(Number(e.target.value))} />
            {days === 1 ? "day" : "days"}
          </label>
          <button type="button" className="btn square" aria-label="More days" disabled={days >= MAX_DAYS} onClick={() => setDays(days + 1)}>
            <Icon glyph={GLYPH.add} />
          </button>
        </div>
      )}
      {mode !== "thisWeek" && days > 7 && <p className="caption">More than 7 days are drawn as rows of weeks, whatever the style.</p>}
      <details className="more">
        <summary>More options</summary>
        <Toggle label="Show weekends" checked={showWeekend} onChange={(on) => week({ showWeekend: on })} />
        <Toggle label="Show what events are" hint="Off, they only say “Busy”" checked={settings.showTitles} onChange={(on) => onChange({ ...settings, showTitles: on })} />
        {settings.style === "timeGrid" && (
          <div className="hours">
            <span id="cal-hours">The day runs from</span>
            <span className="pair" role="group" aria-labelledby="cal-hours">
              <Select aria-label="Day starts" value={settings.dayStartHour} onChange={(e) => onChange({ ...settings, dayStartHour: Number(e.target.value) })}>
                {hours(0, settings.dayEndHour - 1)}
              </Select>
              <Select aria-label="Day ends" value={settings.dayEndHour} onChange={(e) => onChange({ ...settings, dayEndHour: Number(e.target.value) })}>
                {hours(settings.dayStartHour + 1, 24)}
              </Select>
            </span>
          </div>
        )}
        <label className="toggle">
          <span>
            Hours that fill a day
            <span className="caption">For the bar that shows how full it is</span>
          </span>
          <input
            className="field short"
            type="number"
            min={1}
            max={16}
            value={Math.round(fullDayMinutes / 60)}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1 && n <= 16) week({ fullDayMinutes: n * 60 }, "full day");
            }}
          />
        </label>
      </details>
    </>
  );
}
