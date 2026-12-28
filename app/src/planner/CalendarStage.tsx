// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar, opened to work on: as the wallpaper draws it, but with less on
// it, and as large as the window allows, so its hours can be aimed at. A press or
// drag on a day becomes a slot for a new event, and a click on an event says
// which one. The renderer marks days and events with data attributes for this
// (see TimeGrid's day columns and `eventData`).
import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { CalendarSource } from "../generated/CalendarSource";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { WeekView } from "../generated/WeekView";
import { CalendarBlock } from "../render/calendar/CalendarBlock";
import { formatTime } from "../render/format";
import { inherited, theme } from "../render/theme";
import { LAST_MINUTE } from "./events";

/** What a press on the calendar picked: the day, the time when the style has an hours axis, and the event under the pointer if it wasn't dragged. */
export type Slot = { date: string; start: number | null; end: number | null; hit: { calendarId: string; title: string; start: number; end: number } | null; /** Where it is in the window, for what opens beside it. */ at: { left: number; top: number; right: number } };

const SNAP = 15;
/** `a` is the step pressed, `b` the step under the pointer now, `r` the step line nearest the pointer. */
type Ghost = { left: number; width: number; top: number; height: number; when: string };
type Pick = { date: string; col: DOMRect; stage: DOMRect; from: number; to: number; timed: boolean; hit: Slot["hit"]; id: number; a: number; b: number; r: number };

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

export function CalendarStage({ settings, week, calendars, width, height, locale, slot, onSlot }: { settings: CalendarToolSettings; week: WeekView; calendars: CalendarSource[]; width: number; height: number; locale?: string; /** The time of the event being typed, to show where it will be. */ slot: { date: string; start: number; end: number } | null; onSlot: (slot: Slot) => void }) {
  const [pick, setPick] = useState<Pick | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState<Ghost | null>(null);
  // With too little room for its days it is drawn wider and scaled down. The styles without hours need more: they show how full a day is in large type.
  const perDay = settings.style === "timeGrid" || week.days.length > 7 ? 100 : 185;
  const scale = Math.min(1, width / (110 + Math.min(7, week.days.length) * perDay));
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
      const p: Pick = { date: col.dataset.date!, col: col.getBoundingClientRect(), stage: e.currentTarget.getBoundingClientRect(), from: Number(col.dataset.from ?? 0), to: Number(col.dataset.to ?? 1440), timed, hit, id: e.pointerId, a: 0, b: 0, r: 0 };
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
      // A click gives an hour; a drag ends where the pointer let go.
      const [start, dragEnd] = span(pick);
      const end = Math.min(LAST_MINUTE, dragged ? dragEnd : start + 60);
      const { left, right } = pick.col;
      const top = pick.timed ? pick.col.top + ((start - pick.from) / (pick.to - pick.from)) * pick.col.height : e.clientY;
      onSlot({ date: pick.date, start: pick.timed ? start : null, end: pick.timed ? end : null, hit: dragged ? null : pick.hit, at: { left, right, top } });
    },
    onPointerCancel: () => setPick(null),
  };
  /** A slot drawn over its day's column, whose hours run from `from` to `to`. */
  const over = (col: DOMRect, stage: DOMRect, from: number, to: number, [s, e]: [number, number]): Ghost => {
    const perMinute = col.height / (to - from);
    return { left: col.left - stage.left, width: col.width, top: col.top - stage.top + (s - from) * perMinute, height: Math.max(3, (e - s) * perMinute), when: s === e ? formatTime(s, locale) : `${formatTime(s, locale)} – ${formatTime(e, locale)}` };
  };
  // The event being typed stays marked where it will be, also as its times are changed.
  useLayoutEffect(() => {
    const col = slot && root.current?.querySelector<HTMLElement>(`[data-date="${slot.date}"][data-from]`);
    const [from, to] = [Number(col?.dataset.from), Number(col?.dataset.to)];
    // Outside the hours shown there is nowhere to mark it.
    setTyped(col && slot.start < to && slot.end > from ? over(col.getBoundingClientRect(), root.current!.getBoundingClientRect(), from, to, [Math.max(from, slot.start), Math.min(to, slot.end)]) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot?.date, slot?.start, slot?.end, week, width, height]);
  const ghost = pick?.timed && pick.a !== pick.b ? over(pick.col, pick.stage, pick.from, pick.to, span(pick)) : typed;

  return (
    <div ref={root} className="slab calendar-stage" data-testid="calendar-stage" {...slots} style={{ width, height, background: theme.ground, ...inherited }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <CalendarBlock settings={settings} week={week} calendars={calendars} box={{ left: 0, top: 0, width: width / scale, height: height / scale }} locale={locale} plain />
      </div>
      {ghost && (
        <div className="slot-ghost" style={{ left: ghost.left, top: ghost.top, width: ghost.width, height: ghost.height }}>
          {/* Once the event's box is open, it says the time. */}
          {ghost !== typed && <span className="when">{ghost.when}</span>}
        </div>
      )}
    </div>
  );
}
