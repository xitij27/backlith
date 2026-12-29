// SPDX-License-Identifier: GPL-3.0-or-later
// The days left to the next date that counts, in large, and to those after it.
import type { ComingEvent } from "../generated/ComingEvent";
import { oneLine } from "./calendar/parts";
import { dateLabel, formatTime } from "./format";
import type { Box } from "./geometry";
import { asManyAsFit, lines, Nothing, PAD, Panel, whole } from "./Panel";
import { theme } from "./theme";

/** In the colour of its calendar. A card has none, and isn't to look less important for it. */
export const daysColor = (e: ComingEvent, colors: Map<string, string>) => e.color ?? colors.get(e.calendarId) ?? theme.text;

/** The days left, as a number and its word. */
const daysLeft = ({ inDays }: ComingEvent) => (inDays === 0 ? ["Today"] : [String(inDays), inDays === 1 ? "day" : "days"]);

export function CountdownBlock({ events, colors, showTitles, box, locale }: { events: ComingEvent[]; colors: Map<string, string>; showTitles: boolean; box: Box; locale?: string }) {
  const [width, height] = [box.width - 2 * PAD, box.height - 2 * PAD];
  const [first, ...rest] = events;
  if (!first)
    return (
      <Panel name="countdown" box={box}>
        <Nothing>Nothing to count down to yet</Nothing>
      </Panel>
    );
  /** Too low for the name under the number: it goes beside it, and the other dates beside that. */
  const low = height < 110;
  const narrow = width < 180;
  const [number, unit] = daysLeft(first);
  // As wide as three digits at least, so that it stays the same from day to day.
  const size = Math.min(48, height, width / (0.62 * Math.max(3, number.length)));
  // With titles hidden, a date says nothing about what is on it.
  const title = (e: ComingEvent) => (showTitles ? e.title : dateLabel(e.date, locale));

  const top = (
    <div style={{ ...whole, display: "flex", flexDirection: low ? "row" : "column", gap: low ? 16 : 8, ...(low && { flex: "1 1 0", alignItems: "center" }) }}>
      <div style={{ flex: "none", maxWidth: "100%", display: "flex", flexWrap: narrow && !low ? "wrap" : "nowrap", alignItems: "baseline", columnGap: size * 0.16, fontFamily: theme.display, fontWeight: 600, lineHeight: 1 }}>
        <span style={{ fontSize: size, color: daysColor(first, colors) }}>{number}</span>
        {unit && <span style={{ fontSize: Math.max(12, size * 0.42), color: theme.soft }}>{unit}</span>}
      </div>
      <div style={{ minWidth: 0, paddingBottom: low ? 0 : 12 }}>
        <div style={{ ...lines(low ? 1 : 2), fontSize: narrow ? 14 : 16, fontWeight: 600, lineHeight: 1.3 }}>{title(first)}</div>
        {showTitles && <div style={{ ...oneLine, marginTop: 2, fontSize: 13, color: theme.muted }}>{dateLabel(first.date, locale) + (first.startMinute === null ? "" : `, ${formatTime(first.startMinute, locale)}`)}</div>}
      </div>
    </div>
  );
  const rows = rest.map((e, i) => (
    <div key={i} style={{ ...whole, display: "flex", flexDirection: narrow ? "column" : "row", justifyContent: "space-between", columnGap: 12, padding: narrow ? "4px 0" : "5px 0", fontSize: 13, lineHeight: "16px" }}>
      <span style={{ ...oneLine, minWidth: 0 }}>{title(e)}</span>
      <span style={{ flex: "none", color: narrow ? theme.muted : theme.soft }}>{daysLeft(e).join(" ")}</span>
    </div>
  ));
  return (
    <Panel name="countdown" box={box}>
      {low ? (
        <div style={{ display: "flex", gap: 32, height: "100%" }}>
          {top}
          {width >= 440 && rows.length > 0 && <div style={{ ...asManyAsFit, flex: "1 1 0" }}>{rows}</div>}
        </div>
      ) : (
        <div style={asManyAsFit}>
          {top}
          {rows}
        </div>
      )}
    </Panel>
  );
}
