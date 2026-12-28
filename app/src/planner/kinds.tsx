// SPDX-License-Identifier: GPL-3.0-or-later
// The kinds of component there are, each with its name, its glyph and a small
// drawing of it as the wallpaper shows it. They are all listed as equals: a new
// kind of tool gets its line here.
import type { ReactElement } from "react";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import { toFraction } from "../render/geometry";
import { GROUND, LINE, TimeGridDrawing } from "./CalendarLook";
import { newColumns } from "./cards";
import { boardSize, findFreeSpot, largestFreeSpot, makeRoom } from "./geometry";
import { GLYPH } from "./ui";

export type Kind = LayoutItem["item"]["kind"];

export function ListDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      <rect x="7" y="7" width="38" height="5" rx="1.5" fill="rgba(255,255,255,0.75)" />
      {[60, 38, 72].map((w, i) => (
        <g key={i}>
          <rect x="7" y={17 + i * 16} width="106" height="13" rx="2" fill={LINE} />
          <rect x="11" y={22 + i * 16} width={w} height="3" rx="1" fill="rgba(255,255,255,0.6)" />
        </g>
      ))}
    </svg>
  );
}

export function BoardDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      {[3, 1, 2].map((cards, c) => (
        // The last column is done, so it is dimmed, as on the wallpaper.
        <g key={c} opacity={c === 2 ? 0.5 : 1}>
          <rect x={7 + c * 36.5} y="8" width="15" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
          {Array.from({ length: cards }, (_, i) => (
            <g key={i}>
              <rect x={7 + c * 36.5} y={17 + i * 16} width="33" height="13" rx="2" fill={LINE} />
              <rect x={11 + c * 36.5} y={22 + i * 16} width={i % 2 ? 17 : 23} height="3" rx="1" fill="rgba(255,255,255,0.6)" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

function ZoneDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      <rect x="22" y="6" width="76" height="60" rx="5" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
      <rect x="29" y="12" width="20" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={`translate(${31 + (i % 3) * 22} ${21 + Math.floor(i / 3) * 22})`}>
          <rect x="1" width="12" height="11" rx="2.5" fill="rgba(255,255,255,0.6)" />
          <rect y="14" width="14" height="2.4" rx="1" fill="rgba(255,255,255,0.3)" />
        </g>
      ))}
    </svg>
  );
}

export const KINDS: { kind: Kind; label: string; about: string; glyph: number; drawing: () => ReactElement }[] = [
  { kind: "calendar", label: "Calendar", about: "Your days, and how full they are", glyph: GLYPH.calendar, drawing: TimeGridDrawing },
  { kind: "board", label: "Board", about: "What's to do, in one list or in columns", glyph: GLYPH.board, drawing: BoardDrawing },
  { kind: "iconZone", label: "Icon zone", about: "One tidy place for desktop icons", glyph: GLYPH.zone, drawing: ZoneDrawing },
];
const kindOf = (item: LayoutItem) => KINDS.find((k) => k.kind === item.item.kind)!;

/** What a component is called: its own name, or its kind's when it has none. */
export function itemName(item: LayoutItem): string {
  return (item.item.kind !== "calendar" && item.item.name.trim()) || kindOf(item).label;
}

/** The calendar as it starts out: CalendarToolSettings::default() in crates/backlith-core/src/layout.rs. */
const NEW_CALENDAR: CalendarToolSettings = { style: "timeGrid", week: { mode: "thisWeek", days: 7, showWeekend: true, fullDayMinutes: 480 }, calendarIds: [], showTitles: true, dayStartHour: 7, dayEndHour: 22 };

/** `name`, or with a number after it when a component is already called that. */
function unused(name: string, layout: Layout): string {
  const taken = new Set(layout.items.map(itemName));
  let n = 1;
  while (taken.has(n === 1 ? name : `${name} ${n}`)) n += 1;
  return n === 1 ? name : `${name} ${n}`;
}

/**
 * `layout` with a new component in free space. The calendar often fills the
 * screen: then it is narrowed to make room, and `narrowed` says so. Null when
 * there is no room even so.
 */
export function withNew(kind: Kind, layout: Layout, { workArea, grid }: Pick<PlannerState, "workArea" | "grid">): { layout: Layout; id: string; narrowed: boolean } | null {
  const size = kind === "board" ? boardSize(grid) : undefined;
  const spot = kind === "calendar" ? largestFreeSpot(layout, workArea, grid) : findFreeSpot(layout, workArea, grid, size);
  const place = spot ? { layout, spot } : makeRoom(layout, workArea, grid, size);
  if (!place) return null;
  const item: LayoutItem["item"] =
    kind === "calendar"
      ? { kind, ...NEW_CALENDAR }
      : kind === "board"
        ? { kind, name: unused("New board", layout), columns: newColumns() }
        : { kind, name: unused("New zone", layout), takesNewIcons: !layout.items.some((i) => i.item.kind === kind), iconOrder: [] };
  const id = `${kind}-${Date.now().toString(36)}`;
  return { layout: { ...place.layout, items: [...place.layout.items, { id, rect: toFraction(place.spot, workArea), item }] }, id, narrowed: !spot };
}

/** `layout` without a component. If new icons went there, they go to the next zone. */
export function without(layout: Layout, gone: LayoutItem): Layout {
  const rest = layout.items.filter((i) => i.id !== gone.id);
  const heir = gone.item.kind === "iconZone" && gone.item.takesNewIcons ? rest.find((i) => i.item.kind === "iconZone")?.id : undefined;
  return { ...layout, items: rest.map((i) => (i.id === heir && i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: true } } : i)) };
}

/** `layout` with a component's settings changed. */
export const withItem = (layout: Layout, id: string, item: LayoutItem["item"]): Layout => ({ ...layout, items: layout.items.map((i) => (i.id === id ? { ...i, item } : i)) });
