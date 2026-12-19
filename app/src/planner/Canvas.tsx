// SPDX-License-Identifier: GPL-3.0-or-later
// The screen at small scale: the live wallpaper preview, a frame over each
// tool and zone, and the icons where they will sit. Changes go to
// `onChange`; nothing is applied until the planner's Apply.
//
// In "events" mode the frames step aside and the calendar itself takes the
// pointer: a press or drag on a day becomes a slot for a new event, and a
// click on an event says which one. The renderer marks days and events with
// data attributes for this (see TimeGrid's day columns and `eventData`).
import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Layout } from "../generated/Layout";
import type { PlannerState } from "../generated/PlannerState";
import type { PointPx } from "../generated/PointPx";
import type { RectPx } from "../generated/RectPx";
import type { RenderInput } from "../generated/RenderInput";
import { toFraction, toPx } from "../render/geometry";
import { Wallpaper } from "../render/Wallpaper";
import { collides, growToFit, labelPx, moveRect, placeIcons, resizeRect, snapMove, snapRect, type Handle } from "./geometry";
import { IconLayer } from "./IconLayer";
import { ItemFrame } from "./ItemFrame";
import { Taskbar } from "./Taskbar";
import { LAST_MINUTE } from "./EventDialog";
import { formatTime } from "../render/format";

/** What a press on the calendar picked: the day, the time when the style has an hours axis, and the event under the pointer if it wasn't dragged. */
export type Slot = { date: string; start: number | null; end: number | null; hit: { calendarId: string; title: string; start: number; end: number } | null };

const SNAP = 15;
/** `a` is the step pressed, `b` the step under the pointer now, `r` the step line nearest the pointer. */
type Pick = { date: string; col: DOMRect; screen: DOMRect; from: number; to: number; timed: boolean; hit: Slot["hit"]; id: number; a: number; b: number; r: number };

/** The minute under `clientY` in a day column covering `from`..`to`: the 15-minute step it is in, or with `nearest`, the nearest step line. */
function minuteAt(p: Pick, clientY: number, nearest = false): number {
  const frac = p.col.height > 0 ? (clientY - p.col.top) / p.col.height : 0;
  const m = (nearest ? Math.round : Math.floor)((p.from + frac * (p.to - p.from)) / SNAP) * SNAP;
  return Math.min(nearest ? p.to : p.to - SNAP, Math.max(p.from, m));
}

/** The start and end a drag picks: down, from the step pressed to the line nearest the pointer; up, from the step under the pointer to the end of the step pressed. */
function span(p: Pick): [number, number] {
  return p.b >= p.a ? [p.a, Math.max(p.a + SNAP, p.r)] : [p.b, p.a + SNAP];
}

export function Canvas(props: { state: PlannerState; layout: Layout; onChange: (layout: Layout) => void; viewScale: number; selectedId?: string | null; onSelect?: (id: string, how?: "pointer" | "focus") => void; locale?: string; baseImageUrl?: string; mode?: "arrange" | "events"; onSlot?: (slot: Slot) => void; focus?: RectPx; onOverlap?: () => void }) {
  const { state, layout, onChange, viewScale: k, locale } = props;
  const { workArea: wa, grid, screen } = state;
  const [live, setLive] = useState<{ id: string; rect: RectPx } | null>(null);
  const [noRoom, setNoRoom] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const events = props.mode === "events";

  const slots = {
    onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = e.target as Element;
      const col = target.closest<HTMLElement>("[data-date]");
      if (!col) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const ev = target.closest<HTMLElement>("[data-calendar]");
      const hit = ev ? { calendarId: ev.dataset.calendar!, title: ev.dataset.title!, start: Number(ev.dataset.start), end: Number(ev.dataset.end) } : null;
      const timed = col.dataset.from !== undefined;
      const p: Pick = { date: col.dataset.date!, col: col.getBoundingClientRect(), screen: e.currentTarget.parentElement!.getBoundingClientRect(), from: Number(col.dataset.from ?? 0), to: Number(col.dataset.to ?? 1440), timed, hit, id: e.pointerId, a: 0, b: 0, r: 0 };
      p.a = p.b = timed ? minuteAt(p, e.clientY) : 0;
      p.r = p.a;
      setPick(p);
    },
    onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
      if (pick?.id === e.pointerId && pick.timed) setPick({ ...pick, b: minuteAt(pick, e.clientY), r: minuteAt(pick, e.clientY, true) });
    },
    onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
      if (pick?.id !== e.pointerId) return;
      setPick(null);
      const dragged = pick.a !== pick.b;
      // A click gives half an hour; a drag ends where the pointer let go.
      const [start, dragEnd] = span(pick);
      const end = Math.min(LAST_MINUTE, dragged ? dragEnd : start + 30);
      props.onSlot?.({ date: pick.date, start: pick.timed ? start : null, end: pick.timed ? end : null, hit: dragged ? null : pick.hit });
    },
    onPointerCancel: () => setPick(null),
  };
  // The slot being dragged, over its day column.
  const ghost = pick?.timed && pick.a !== pick.b ? (() => {
    const perMinute = pick.col.height / (pick.to - pick.from);
    const [s, e] = span(pick);
    return { left: pick.col.left - pick.screen.left, width: pick.col.width, top: pick.col.top - pick.screen.top + (s - pick.from) * perMinute, height: (e - s) * perMinute, when: `${formatTime(s, locale)} – ${formatTime(e, locale)}` };
  })() : null;

  const items = layout.items.map((i) => ({ item: i, rect: toPx(i.rect, wa) }));
  const placement = placeIcons(layout, state.icons, wa, grid);
  const input: RenderInput = { layout, week: state.week, calendars: state.settings.calendars, screen, workArea: wa, scale: grid.scale };
  // The part of the screen shown: all of it, or only `focus` (Add events zooms to the calendar).
  const view = props.focus ?? screen;
  const origin = { x: view.x, y: view.y };
  const minSize = { w: grid.cellW, h: grid.cellH };
  // What the work area leaves out of the screen: the taskbar, on whichever edge it sits.
  const taskbar = [
    { x: screen.x, y: screen.y, w: screen.w, h: wa.y - screen.y },
    { x: screen.x, y: wa.y + wa.h, w: screen.w, h: screen.y + screen.h - (wa.y + wa.h) },
    { x: screen.x, y: wa.y, w: wa.x - screen.x, h: wa.h },
    { x: wa.x + wa.w, y: wa.y, w: screen.x + screen.w - (wa.x + wa.w), h: wa.h },
  ].filter((r) => r.w > 0 && r.h > 0);

  const others = (id: string) => items.filter((o) => o.item.id !== id).map((o) => o.rect);
  const withRect = (id: string, r: RectPx): Layout => ({ ...layout, items: layout.items.map((i) => (i.id === id ? { ...i, rect: toFraction(r, wa) } : i)) });
  /** Commits a new rectangle, or snaps back if it would land on another item. */
  const commit = (id: string, r: RectPx, from: RectPx) => {
    setLive(null);
    if (r.x === from.x && r.y === from.y && r.w === from.w && r.h === from.h) return;
    if (collides(r, others(id))) return props.onOverlap?.();
    onChange(withRect(id, r));
  };

  const zoneAt = (p: PointPx) => items.find(({ item, rect }) => item.item.kind === "iconZone" && p.x >= rect.x && p.x < rect.x + rect.w && p.y >= rect.y && p.y < rect.y + rect.h);
  const selectZoneAt = (p: PointPx) => {
    const zone = zoneAt(p);
    if (zone) props.onSelect?.(zone.item.id);
  };

  const dropIcon = (iconId: string, center: PointPx) => {
    const target = zoneAt(center);
    if (!target) return;
    const cols = Math.max(1, Math.floor(target.rect.w / grid.cellW));
    const col = Math.min(cols - 1, Math.max(0, Math.floor((center.x - target.rect.x) / grid.cellW)));
    const row = Math.max(0, Math.floor((center.y - target.rect.y - labelPx(grid)) / grid.cellH));
    const lists = new Map([...placement.lists].map(([z, ids]) => [z, ids.filter((x) => x !== iconId)]));
    const list = lists.get(target.item.id) ?? [];
    list.splice(Math.min(list.length, row * cols + col), 0, iconId);
    lists.set(target.item.id, list);
    onChange({
      ...layout,
      items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, iconOrder: lists.get(i.id) ?? [] } } : i)),
    });
  };

  return (
    <div className="screen" style={{ width: view.w * k, height: view.h * k }}>
      <div
        aria-hidden="true"
        data-testid="preview"
        {...(events ? slots : {})}
        style={{ position: "absolute", left: (screen.x - view.x) * k, top: (screen.y - view.y) * k, transform: `scale(${k * grid.scale})`, transformOrigin: "0 0", pointerEvents: events ? "auto" : "none", cursor: events ? "cell" : undefined, touchAction: events ? "none" : undefined }}
      >
        <Wallpaper input={input} baseImageUrl={layout.base.kind === "image" ? props.baseImageUrl : undefined} locale={locale} />
      </div>
      {taskbar.map((r) => (
        <Taskbar key={`${r.x},${r.y}`} left={(r.x - origin.x) * k} top={(r.y - origin.y) * k} width={r.w * k} height={r.h * k} />
      ))}
      {ghost && (
        <div className="slot-ghost" style={{ left: ghost.left, top: ghost.top, width: ghost.width, height: ghost.height }}>
          <span className="when">{ghost.when}</span>
        </div>
      )}
      {!events && items.map(({ item, rect }) => {
        const shown = live?.id === item.id ? live.rect : rect;
        return (
          <ItemFrame
            key={item.id}
            id={item.id}
            label={item.item.kind === "iconZone" ? item.item.name : "Calendar"}
            rect={shown}
            origin={origin}
            scale={k}
            selected={props.selectedId === item.id}
            invalid={live?.id === item.id && collides(live.rect, others(item.id))}
            onSelect={(how) => props.onSelect?.(item.id, how)}
            onMove={(dx, dy) => setLive({ id: item.id, rect: snapMove(moveRect(rect, dx, dy, wa), wa, grid) })}
            onMoveEnd={(dx, dy) => commit(item.id, snapMove(moveRect(rect, dx, dy, wa), wa, grid), rect)}
            onResize={(h: Handle, dx, dy) => setLive({ id: item.id, rect: snapRect(resizeRect(rect, h, dx, dy, minSize, wa), wa, grid) })}
            onResizeEnd={(h: Handle, dx, dy) => commit(item.id, snapRect(resizeRect(rect, h, dx, dy, minSize, wa), wa, grid), rect)}
            step={{ w: grid.cellW, h: grid.cellH }}
          />
        );
      })}
      <div style={{ display: "contents", pointerEvents: events ? "none" : undefined }}>
        <IconLayer icons={state.icons} positions={placement.positions} grid={grid} origin={origin} scale={k} onDrop={dropIcon} onTap={selectZoneAt} />
      </div>
      {!events && items.map(({ item, rect }) => {
        const extra = placement.overflow.get(item.id)?.length ?? 0;
        if (item.item.kind !== "iconZone" || extra === 0) return null;
        const total = (placement.lists.get(item.id)?.length ?? 0);
        const grow = () => {
          const r = growToFit(rect, total, grid, wa, others(item.id));
          if (r) {
            setNoRoom(null);
            onChange(withRect(item.id, r));
          } else {
            setNoRoom(item.id);
          }
        };
        return (
          <div key={`over-${item.id}`} className="overflow" style={{ left: (rect.x - origin.x) * k, top: (rect.y + rect.h - origin.y) * k + 4 }}>
            <span>{extra === 1 ? "1 icon doesn't fit" : `${extra} icons don't fit`}</span>
            <button type="button" className="btn accent small" onClick={grow}>
              Make bigger
            </button>
            {noRoom === item.id && <span className="bad">No room to grow this zone.</span>}
          </div>
        );
      })}
    </div>
  );
}
