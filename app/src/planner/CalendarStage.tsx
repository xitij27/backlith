// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar opened from the list, in place of the screen: as the wallpaper
// draws it, but as large as the window allows, so its text can be read and its
// hours aimed at. A press or drag on a day becomes a slot for a new event, and
// a click on an event says which one. The renderer marks days and events with
// data attributes for this (see TimeGrid's day columns and `eventData`).
import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { CalendarSource } from "../generated/CalendarSource";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { WeekView } from "../generated/WeekView";
import { CalendarBlock } from "../render/calendar/CalendarBlock";
import { formatTime } from "../render/format";
import { inherited, theme } from "../render/theme";
import { LAST_MINUTE } from "./EventDialog";

/** What a press on the calendar picked: the day, the time when the style has an hours axis, and the event under the pointer if it wasn't dragged. */
export type Slot = { date: string; start: number | null; end: number | null; hit: { calendarId: string; title: string; start: number; end: number } | null };

const SNAP = 15;
/** `a` is the step pressed, `b` the step under the pointer now, `r` the step line nearest the pointer. */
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

export function CalendarStage({ settings, week, calendars, width, height, locale, onSlot }: { settings: CalendarToolSettings; week: WeekView; calendars: CalendarSource[]; width: number; height: number; locale?: string; onSlot: (slot: Slot) => void }) {
  const [pick, setPick] = useState<Pick | null>(null);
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
      // A click gives half an hour; a drag ends where the pointer let go.
      const [start, dragEnd] = span(pick);
      const end = Math.min(LAST_MINUTE, dragged ? dragEnd : start + 30);
      onSlot({ date: pick.date, start: pick.timed ? start : null, end: pick.timed ? end : null, hit: dragged ? null : pick.hit });
    },
    onPointerCancel: () => setPick(null),
  };
  // The slot being dragged, over its day column.
  const ghost = pick?.timed && pick.a !== pick.b ? (() => {
    const perMinute = pick.col.height / (pick.to - pick.from);
    const [s, e] = span(pick);
    return { left: pick.col.left - pick.stage.left, width: pick.col.width, top: pick.col.top - pick.stage.top + (s - pick.from) * perMinute, height: (e - s) * perMinute, when: `${formatTime(s, locale)} – ${formatTime(e, locale)}` };
  })() : null;

  return (
    <div className="screen calendar-stage" data-testid="calendar-stage" {...slots} style={{ width, height, borderRadius: 20 * scale, background: theme.ground, ...inherited }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <CalendarBlock settings={settings} week={week} calendars={calendars} box={{ left: 0, top: 0, width: width / scale, height: height / scale }} locale={locale} />
      </div>
      {ghost && (
        <div className="slot-ghost" style={{ left: ghost.left, top: ghost.top, width: ghost.width, height: ghost.height }}>
          <span className="when">{ghost.when}</span>
        </div>
      )}
    </div>
  );
}
