// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar's look: its style and the days it covers. The open calendar beside
// this shows a change at once, so nothing here needs a picture.
import type { CalendarStyle } from "../generated/CalendarStyle";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import { formatTime } from "../render/format";
import { Select, Toggle } from "./ui";

const STYLES: { value: CalendarStyle; label: string }[] = [
  { value: "timeGrid", label: "Time grid" },
  { value: "dayStacks", label: "Day stacks" },
  { value: "skyline", label: "Skyline" },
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
  return (
    <>
      <label>
        Style
        <Select value={settings.style} onChange={(e) => onChange({ ...settings, style: e.target.value as CalendarStyle })}>
          {STYLES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </label>
      <label>
        Days
        <Select value={mode === "thisWeek" ? "week" : days} onChange={(e) => (e.target.value === "week" ? week({ mode: "thisWeek" }) : week({ mode: "next7Days", days: Number(e.target.value) }))}>
          <option value="week">This week</option>
          {Array.from({ length: MAX_DAYS }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "Today" : `${n} days from today`}
            </option>
          ))}
        </Select>
      </label>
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
            <span className="caption">For the bar over each day on your desktop</span>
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
