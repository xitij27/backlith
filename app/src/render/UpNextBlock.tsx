// SPDX-License-Identifier: GPL-3.0-or-later
// What is on now and what comes next, in large, and then what follows. It tells
// the time of day, not the minutes left: the picture is redrawn when something
// starts or ends, but not every minute.
import type { ComingEvent } from "../generated/ComingEvent";
import { colorOf, Dot, hiddenTitle, oneLine, placeOf, whenText } from "./calendar/parts";
import { dayName, formatTime, parseDate } from "./format";
import type { Box } from "./geometry";
import { asManyAsFit, heading, lines, Nothing, overline, PAD, Panel, whole } from "./Panel";
import { theme } from "./theme";

const GAP = 16;
/** An event in large, with its title on one line. */
const LARGE_PX = 64;
/** The width it needs beside another. */
const COLUMN_PX = 200;

type Timed = ComingEvent & { startMinute: number; endMinute: number };
export const isTimed = (e: ComingEvent): e is Timed => e.startMinute !== null && e.endMinute !== null;

/** "Until 11:40", and when that is later than the next morning "Until Friday 18:00", or "Until Friday" for all of it. */
export function until(e: Timed, locale?: string): string {
  const time = formatTime(e.endMinute % 1440, locale);
  if (e.endMinute <= 1440 + 720) return `Until ${time}`;
  const day = parseDate(e.date);
  day.setMinutes(e.endMinute - 1);
  return `Until ${new Intl.DateTimeFormat(locale, { weekday: "long" }).format(day)}${e.endMinute % 1440 === 0 ? "" : ` ${time}`}`;
}

export function UpNextBlock({ events, colors, showTitles, box, locale }: { events: ComingEvent[]; colors: Map<string, string>; showTitles: boolean; box: Box; locale?: string }) {
  const [width, height] = [box.width - 2 * PAD, box.height - 2 * PAD];
  const timed = events.filter(isTimed);
  // Of several at once, the one that began last: within a day at work, the meeting.
  const now = timed.findLast((e) => e.now);
  const next = timed.find((e) => !e.now);
  const columns = Math.floor((width + GAP) / (COLUMN_PX + GAP));
  /** Too low for two under each other: they stand side by side as far as there is room, and what follows beside them. */
  const low = height < 2 * LARGE_PX + GAP;
  // With room for only one, what comes next says more than what is on.
  const large = [now, next].filter((e) => e !== undefined).slice(low && columns < 2 ? -1 : 0);
  const title = (e: Timed) => (showTitles ? e.title : hiddenTitle(e.startMinute, e.endMinute));

  const tops = large.map((e) => (
    <div key={e.now ? "now" : "next"} style={{ ...whole, ...((low || columns > 1) && { flex: "1 1 0" }) }}>
      <div style={{ ...overline, display: "flex", alignItems: "center", gap: 8, color: e.now ? theme.now : theme.muted }}>
        <Dot e={e} color={colorOf(e, colors)} />
        {e.now ? "Now" : e.inDays === 0 ? "Next" : dayName(e.date, e.inDays, locale)}
      </div>
      <div style={{ ...heading, ...lines(low ? 1 : 2), fontSize: width < 140 ? 15 : heading.fontSize, marginTop: 4 }}>{title(e)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", columnGap: 8, margin: `3px 0 ${GAP}px`, maxHeight: low ? 18 : undefined, overflow: "hidden", fontSize: 13.5, lineHeight: "18px", color: theme.soft }}>
        <span>{e.now ? until(e, locale) : whenText(e.startMinute, e.endMinute, locale)}</span>
        {showTitles && <span style={{ ...oneLine, maxWidth: "100%" }}>{placeOf(e)}</span>}
      </div>
    </div>
  ));
  let day = next?.inDays;
  const rows = timed
    .filter((e) => !large.includes(e))
    .map((e, i) => {
      const another = !e.now && e.inDays !== day;
      if (another) day = e.inDays;
      return (
        // A day's name stays with its first event.
        <div key={i} style={whole}>
          {another && <div style={{ ...overline, padding: "8px 0 6px" }}>{dayName(e.date, e.inDays, locale)}</div>}
          <div style={{ display: "flex", alignItems: "center", gap: 8, height: 24 }}>
            <Dot e={e} color={colorOf(e, colors)} />
            <span style={{ flex: "none", fontSize: 12, fontVariantNumeric: "tabular-nums", color: theme.muted }}>{e.now ? "Now" : `${e.startMinute === e.endMinute ? "Due " : ""}${formatTime(e.startMinute, locale)}`}</span>
            <span style={{ ...oneLine, fontSize: 13 }}>{title(e)}</span>
          </div>
        </div>
      );
    });
  return (
    <Panel name="up-next" box={box}>
      {large.length === 0 ? (
        <Nothing>Nothing in the next 7 days</Nothing>
      ) : low ? (
        <div style={{ display: "flex", gap: GAP, height: "100%" }}>
          {tops}
          {columns > large.length && rows.length > 0 && <div style={{ ...asManyAsFit, flex: "1 1 0" }}>{rows}</div>}
        </div>
      ) : (
        <div style={asManyAsFit}>
          {columns > 1 ? <div style={{ ...whole, display: "flex", gap: GAP }}>{tops}</div> : tops}
          {rows}
        </div>
      )}
    </Panel>
  );
}
