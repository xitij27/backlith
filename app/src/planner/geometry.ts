// SPDX-License-Identifier: GPL-3.0-or-later
// Planner maths. snapRect and placeIcons follow backlith-core's
// snap_to_grid and plan_icons, so the preview matches the real desktop;
// the core stays the authority when icons are really moved.
import type { DesktopIcon } from "../generated/DesktopIcon";
import type { IconGrid } from "../generated/IconGrid";
import type { Layout } from "../generated/Layout";
import type { PointPx } from "../generated/PointPx";
import type { RectPx } from "../generated/RectPx";
import { toFraction, toPx } from "../render/geometry";
import type { Kind } from "./kinds";

export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const HANDLES: Handle[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

/** Height of a zone's label strip, in physical px: ZONE_LABEL_PX × scale. */
export function labelPx(grid: IconGrid): number {
  return Math.round(28 * grid.scale);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const roundTo = (v: number, step: number) => Math.round(v / step) * step;

export function moveRect(r: RectPx, dx: number, dy: number, bounds: RectPx): RectPx {
  return {
    ...r,
    x: Math.round(clamp(r.x + dx, bounds.x, bounds.x + bounds.w - r.w)),
    y: Math.round(clamp(r.y + dy, bounds.y, bounds.y + bounds.h - r.h)),
  };
}

export function resizeRect(r: RectPx, h: Handle, dx: number, dy: number, min: { w: number; h: number }, bounds: RectPx): RectPx {
  let left = r.x;
  let top = r.y;
  let right = r.x + r.w;
  let bottom = r.y + r.h;
  if (h.includes("w")) left = clamp(left + dx, bounds.x, right - min.w);
  if (h.includes("e")) right = clamp(right + dx, left + min.w, bounds.x + bounds.w);
  if (h.includes("n")) top = clamp(top + dy, bounds.y, bottom - min.h);
  if (h.includes("s")) bottom = clamp(bottom + dy, top + min.h, bounds.y + bounds.h);
  return { x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) };
}

/** The nearest of: the grid line near `v`, either end of [lo, hi], or one of `stops`. */
function snapEdge(v: number, cell: number, lo: number, hi: number, stops: number[]): number {
  const grid = lo + roundTo(v - lo, cell);
  const nearest = [grid, lo, hi, ...stops].reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  return clamp(nearest, lo, hi);
}

/** Snaps both ends of a span, keeping it inside [lo, hi] and at least one cell long, unless it stays as it was. */
function snapSpan(start: number, end: number, cell: number, lo: number, hi: number, stops: number[]): [number, number] {
  let a = snapEdge(start, cell, lo, hi, stops);
  let b = snapEdge(end, cell, lo, hi, stops);
  if (b - a < cell && (a !== start || b !== end)) {
    b = Math.min(hi, a + cell);
    a = Math.max(lo, b - cell);
  }
  return [a, b];
}

const edgesX = (rects: RectPx[]) => rects.flatMap((r) => [r.x, r.x + r.w]);
const edgesY = (rects: RectPx[]) => rects.flatMap((r) => [r.y, r.y + r.h]);

/**
 * Same rule as backlith-core's snap_to_grid, for resizing: each edge goes to
 * the nearest grid line or work-area edge. The work area is rarely a whole
 * number of cells, so without its edges a block could never reach the
 * taskbar or the screen's side again once moved.
 *
 * `placed`, all components as they are, are lines to stop at too. The grid
 * changes with the size of the desktop's icons, so what was placed before is
 * between its lines: nothing could sit flush against it otherwise, and a
 * component's own edges would jump when another of them is dragged.
 */
export function snapRect(r: RectPx, workArea: RectPx, grid: IconGrid, placed: RectPx[] = []): RectPx {
  const [x, right] = snapSpan(r.x, r.x + r.w, Math.max(1, grid.cellW), workArea.x, workArea.x + workArea.w, edgesX(placed));
  const [y, bottom] = snapSpan(r.y, r.y + r.h, Math.max(1, grid.cellH), workArea.y, workArea.y + workArea.h, edgesY(placed));
  return { x, y, w: right - x, h: bottom - y };
}

/** For moving: keeps the size; the leading or the far edge goes to a line as in snapRect, whichever is nearer. */
export function snapMove(r: RectPx, workArea: RectPx, grid: IconGrid, placed: RectPx[] = []): RectPx {
  const place = (pos: number, size: number, cell: number, lo: number, hi: number, stops: number[]) => {
    const byStart = snapEdge(pos, cell, lo, hi, stops);
    const byEnd = snapEdge(pos + size, cell, lo, hi, stops) - size;
    const best = Math.abs(byEnd - pos) < Math.abs(byStart - pos) ? byEnd : byStart;
    return clamp(best, lo, hi - size);
  };
  return {
    x: place(r.x, r.w, Math.max(1, grid.cellW), workArea.x, workArea.x + workArea.w, edgesX(placed)),
    y: place(r.y, r.h, Math.max(1, grid.cellH), workArea.y, workArea.y + workArea.h, edgesY(placed)),
    w: r.w,
    h: r.h,
  };
}

/** Touching edges don't collide. */
export function collides(r: RectPx, others: RectPx[]): boolean {
  return others.some((o) => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h);
}

export function zoneCapacity(zone: RectPx, grid: IconGrid): number {
  const cols = Math.max(0, Math.floor(zone.w / Math.max(1, grid.cellW)));
  const rows = Math.max(0, Math.floor(Math.max(0, zone.h - labelPx(grid)) / Math.max(1, grid.cellH)));
  return cols * rows;
}

/** A zone grown to hold `iconCount` icons: downwards first, then to the right. Null if both are blocked. */
export function growToFit(zone: RectPx, iconCount: number, grid: IconGrid, bounds: RectPx, others: RectPx[]): RectPx | null {
  const fits = (r: RectPx) => r.y + r.h <= bounds.y + bounds.h && r.x + r.w <= bounds.x + bounds.w && !collides(r, others);
  const cols = Math.max(1, Math.floor(zone.w / grid.cellW));
  const down = { ...zone, h: labelPx(grid) + Math.ceil(iconCount / cols) * grid.cellH };
  if (fits(down)) return down;
  const rows = Math.max(1, Math.floor((zone.h - labelPx(grid)) / grid.cellH));
  const right = { ...zone, w: Math.ceil(iconCount / rows) * grid.cellW };
  if (fits(right)) return right;
  return null;
}

export type Placement = {
  /** Where each placed icon sits. Icons that overflow, or that have no zone, are absent. */
  positions: Map<string, PointPx>;
  /** Each zone's icons, in order, including those that overflow. */
  lists: Map<string, string[]>;
  overflow: Map<string, string[]>;
};

/** Same rule as backlith-core's plan_icons. */
export function placeIcons(layout: Layout, icons: DesktopIcon[], workArea: RectPx, grid: IconGrid): Placement {
  const result: Placement = { positions: new Map(), lists: new Map(), overflow: new Map() };
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");
  if (zones.length === 0) return result;
  const present = new Set(icons.map((i) => i.id));
  const placed = new Set<string>();
  for (const z of zones) {
    if (z.item.kind !== "iconZone") continue;
    const list = z.item.iconOrder.filter((id) => present.has(id) && !placed.has(id));
    list.forEach((id) => placed.add(id));
    result.lists.set(z.id, list);
  }
  const inbox = zones.find((z) => z.item.kind === "iconZone" && z.item.takesNewIcons);
  if (inbox) {
    const reading = [...icons].sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x || (a.id < b.id ? -1 : 1));
    for (const icon of reading) {
      if (!placed.has(icon.id)) {
        placed.add(icon.id);
        result.lists.get(inbox.id)!.push(icon.id);
      }
    }
  }
  for (const z of zones) {
    const rect = toPx(z.rect, workArea);
    const cols = Math.max(1, Math.floor(rect.w / grid.cellW));
    const capacity = zoneCapacity(rect, grid);
    const list = result.lists.get(z.id)!;
    list.slice(0, capacity).forEach((id, i) => {
      result.positions.set(id, { x: rect.x + (i % cols) * grid.cellW, y: rect.y + labelPx(grid) + Math.floor(i / cols) * grid.cellH });
    });
    result.overflow.set(z.id, list.slice(capacity));
  }
  return result;
}

type Size = { w: number; h: number };

/** The height `h`, or all of `room` when what's left of it is too low for another one. */
const fill = (h: number, room: number) => (room - h < h ? room : h);

/**
 * How large a new one is, in CSS px and then rounded up to whole cells. Three
 * boards fit under each other on a 1080p screen. What an AI agent adds is placed
 * by room_for in crates/backlith-core/src/layout.rs, by the same rule as here and
 * below.
 */
const NEW_PX: Partial<Record<Kind, [number, number]>> = { board: [440, 300], upNext: [300, 300], countdown: [300, 200], note: [300, 200] };

export function newSize(kind: Kind, grid: IconGrid): Size {
  const px = NEW_PX[kind];
  // A zone: 3 cells wide and 3 rows tall plus its label.
  if (!px) return { w: 3 * grid.cellW, h: labelPx(grid) + 3 * grid.cellH };
  return { w: Math.ceil((px[0] * grid.scale) / grid.cellW) * grid.cellW, h: Math.ceil((px[1] * grid.scale) / grid.cellH) * grid.cellH };
}

/**
 * The first free spot of this size, scanning the grid row by row. Less than a cell from the screen's right edge, it
 * reaches the edge, as makeRoom's does. With less room under it than another
 * like it needs, it takes that too, rather than leave a strip nothing fits in.
 */
export function findFreeSpot(layout: Layout, workArea: RectPx, grid: IconGrid, { w, h }: Size): RectPx | null {
  const taken = layout.items.map((i) => toPx(i.rect, workArea));
  const right = workArea.x + workArea.w;
  for (let y = workArea.y; y + h <= workArea.y + workArea.h; y += grid.cellH) {
    for (let x = workArea.x; x + w <= right; x += grid.cellW) {
      const spot = { x, y, w: right - (x + w) < grid.cellW ? right - x : w, h };
      if (collides(spot, taken)) continue;
      const floor = Math.min(workArea.y + workArea.h, ...taken.filter((r) => r.y >= y + h && r.x < x + spot.w && x < r.x + r.w).map((r) => r.y));
      return { ...spot, h: fill(h, floor - y) };
    }
  }
  return null;
}

/** The narrowest calendar, whether it makes room for another component or is added itself: 8 icon columns. */
const MIN_CALENDAR_CELLS = 8;

/**
 * The largest free place, for a calendar added to the desktop. Each of its
 * edges is an edge of another component or of the work area. Null when no place
 * is 8 columns wide and as tall as a new board.
 */
export function largestFreeSpot(layout: Layout, workArea: RectPx, grid: IconGrid): RectPx | null {
  const taken = layout.items.map((i) => toPx(i.rect, workArea));
  const min = { w: MIN_CALENDAR_CELLS * grid.cellW, h: newSize("board", grid).h };
  let best: RectPx | null = null;
  for (const left of [workArea.x, ...taken.map((r) => r.x + r.w)]) {
    for (const right of [workArea.x + workArea.w, ...taken.map((r) => r.x)]) {
      for (const top of [workArea.y, ...taken.map((r) => r.y + r.h)]) {
        for (const bottom of [workArea.y + workArea.h, ...taken.map((r) => r.y)]) {
          const spot = { x: left, y: top, w: right - left, h: bottom - top };
          if (spot.w >= min.w && spot.h >= min.h && spot.w * spot.h > (best ? best.w * best.h : 0) && !collides(spot, taken)) best = spot;
        }
      }
    }
  }
  return best;
}

/**
 * Room for a new block at the calendar's right end: the calendar narrowed to
 * the grid line at least the block's width in, and the block filling the rest
 * up to the calendar's old right edge, from its top. So adding a component makes
 * its own room instead of failing on a layout the calendar fills. Null when
 * there is no calendar, or it would get narrower than 8 columns or is too short for the block.
 */
export function makeRoom(layout: Layout, workArea: RectPx, grid: IconGrid, { w, h }: Size): { layout: Layout; spot: RectPx } | null {
  const calendar = layout.items.find((i) => i.item.kind === "calendar");
  if (!calendar) return null;
  const r = toPx(calendar.rect, workArea);
  const right = r.x + r.w;
  const x = workArea.x + Math.floor((right - w - workArea.x) / grid.cellW) * grid.cellW;
  if (x - r.x < MIN_CALENDAR_CELLS * grid.cellW || h > r.h) return null;
  const narrowed: Layout = { ...layout, items: layout.items.map((i) => (i === calendar ? { ...i, rect: toFraction({ ...r, w: x - r.x }, workArea) } : i)) };
  return { layout: narrowed, spot: { x, y: r.y, w: right - x, h: fill(h, r.h) } };
}
