// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar's look: its style, shown as small drawings of each, and the week it covers.
import type { ReactElement } from "react";
import type { CalendarStyle } from "../generated/CalendarStyle";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import { formatTime } from "../render/format";
import { Select } from "./ui";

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
  { value: "skyline", label: "Load skyline", drawing: SkylineDrawing },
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

export function CalendarSettings({ settings, onChange }: { settings: CalendarToolSettings; onChange: (s: CalendarToolSettings) => void }) {
  const week = (patch: Partial<CalendarToolSettings["week"]>) => onChange({ ...settings, week: { ...settings.week, ...patch } });
  return (
    <>
      <div className="choices" role="radiogroup" aria-label="Style">
        {STYLES.map(({ value, label, drawing: Drawing }) => (
          <label key={value} className="choice">
            <input type="radio" name="cal-style" value={value} checked={settings.style === value} onChange={() => onChange({ ...settings, style: value })} />
            <Drawing />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="card">
        <div className="row">
          <div className="grow">
            <label htmlFor="cal-days">Days shown</label>
            <p id="cal-days-help" className="caption">
              More than 7 are drawn as rows of weeks, whatever the style
            </p>
          </div>
          <div style={{ width: 190 }}>
            <Select
              id="cal-days"
              aria-describedby="cal-days-help"
              value={settings.week.mode === "thisWeek" ? "week" : settings.week.days}
              onChange={(e) => week(e.target.value === "week" ? { mode: "thisWeek" } : { mode: "next7Days", days: Number(e.target.value) })}
            >
              <option value="week">This week (Mon–Sun)</option>
              {Array.from({ length: MAX_DAYS }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i === 0 ? "Today" : `Next ${i + 1} days`}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="row">
          <div className="grow">
            <label htmlFor="cal-full-day">Full day (hours)</label>
            <p id="cal-full-day-help" className="caption">
              How many booked hours make a day count as full
            </p>
          </div>
          <input
            id="cal-full-day"
            aria-describedby="cal-full-day-help"
            className="field short num"
            type="number"
            min={1}
            max={16}
            step={1}
            value={Math.round(settings.week.fullDayMinutes / 60)}
            onChange={(e) => {
              const hours = Number(e.target.value);
              if (Number.isFinite(hours) && hours >= 1 && hours <= 16) week({ fullDayMinutes: Math.round(hours) * 60 });
            }}
          />
        </div>
        {settings.style === "timeGrid" && (
          <div className="row stacked">
            <div>
              <label htmlFor="cal-day-start">Day starts and ends</label>
              <p id="cal-day-help" className="caption">
                The hours the Time grid shows. It still stretches to fit an earlier or later event.
              </p>
            </div>
            <div className="cluster" style={{ gap: 8 }}>
              <Select id="cal-day-start" aria-label="Day starts" aria-describedby="cal-day-help" value={settings.dayStartHour} onChange={(e) => onChange({ ...settings, dayStartHour: Number(e.target.value) })}>
                {hours(0, settings.dayEndHour - 1)}
              </Select>
              <span className="caption">to</span>
              <Select id="cal-day-end" aria-label="Day ends" aria-describedby="cal-day-help" value={settings.dayEndHour} onChange={(e) => onChange({ ...settings, dayEndHour: Number(e.target.value) })}>
                {hours(settings.dayStartHour + 1, 24)}
              </Select>
            </div>
          </div>
        )}
        <label className="row">
          <span className="grow">Show the weekend</span>
          <input type="checkbox" role="switch" className="switch" checked={settings.week.showWeekend} onChange={(e) => week({ showWeekend: e.target.checked })} />
        </label>
        <label className="row">
          <span className="grow">Show event titles</span>
          <input type="checkbox" role="switch" className="switch" checked={settings.showTitles} onChange={(e) => onChange({ ...settings, showTitles: e.target.checked })} />
        </label>
      </div>
    </>
  );
}
