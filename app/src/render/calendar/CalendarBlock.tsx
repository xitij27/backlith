// SPDX-License-Identifier: GPL-3.0-or-later
import type { CalendarSource } from "../../generated/CalendarSource";
import type { CalendarToolSettings } from "../../generated/CalendarToolSettings";
import type { WeekView } from "../../generated/WeekView";
import type { Box } from "../geometry";
import { theme } from "../theme";
import { DayStacks } from "./DayStacks";
import { colorsOf } from "./parts";
import { Skyline } from "./Skyline";
import { TimeGrid } from "./TimeGrid";
import { WeekRows } from "./WeekRows";

const PAD = 24;

/** `plain`: with less on it, for the planner, where the calendar is worked on rather than glanced at. */
export function CalendarBlock(props: { settings: CalendarToolSettings; week: WeekView; calendars: CalendarSource[]; box: Box; locale?: string; plain?: boolean }) {
  const { settings, week, calendars, box, locale, plain } = props;
  const colors = colorsOf(calendars);
  const height = Math.max(0, box.height - 2 * PAD);
  const body = { week, settings, colors, height, dayPx: (box.width - 2 * PAD) / Math.min(7, Math.max(1, week.days.length)), locale, plain };
  return (
    <div
      data-testid="calendar"
      style={{
        position: "absolute",
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        boxSizing: "border-box",
        padding: PAD,
        borderRadius: 20,
        background: plain ? undefined : theme.panel,
        border: plain ? undefined : `1px solid ${theme.panelBorder}`,
        overflow: "hidden",
      }}
    >
      {week.days.length > 7 ? (
        <WeekRows {...body} />
      ) : (
        <>
          {settings.style === "timeGrid" && <TimeGrid {...body} />}
          {settings.style === "dayStacks" && <DayStacks {...body} />}
          {settings.style === "skyline" && <Skyline {...body} />}
        </>
      )}
    </div>
  );
}

export type StyleProps = {
  week: WeekView;
  settings: CalendarToolSettings;
  colors: Map<string, string>;
  /** CSS px available inside the panel. */
  height: number;
  /** About how wide a day is. */
  dayPx: number;
  locale?: string;
  /** The Time grid without how full each day is, and with every second hour. The other two are about how full days are. */
  plain?: boolean;
};
