// SPDX-License-Identifier: GPL-3.0-or-later
// The kinds of component there are, each with its name, its glyph and what it is
// in a few words. They are all listed as equals: a new kind of tool gets its
// line here.
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import { toFraction } from "../render/geometry";
import { newColumns } from "./cards";
import { boardSize, findFreeSpot, largestFreeSpot, makeRoom } from "./geometry";
import { GLYPH } from "./ui";

export type Kind = LayoutItem["item"]["kind"];

export const KINDS: { kind: Kind; label: string; about: string; glyph: number }[] = [
  { kind: "calendar", label: "Calendar", about: "From Google, Outlook, a photo and more", glyph: GLYPH.calendar },
  { kind: "board", label: "Board", about: "What's to do", glyph: GLYPH.board },
  { kind: "iconZone", label: "Icon zone", about: "One tidy place for desktop icons", glyph: GLYPH.zone },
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
