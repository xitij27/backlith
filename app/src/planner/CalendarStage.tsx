// SPDX-License-Identifier: GPL-3.0-or-later
// The calendar, opened to work on: as the wallpaper draws it, but with less on
// it, and as large as the window allows, so its hours can be aimed at. A press or
// drag on a day becomes a slot for a new event, and a click on an event says
// which one. One that Backlith can change is dragged to another time or day, or by
// its lower edge to another length. Over the hours, a day's head is for events
// that last all day. The renderer marks days and events with data attributes for
// this (see TimeGrid's day columns and `eventData`).
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { CalendarSource } from "../generated/CalendarSource";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { EventRef } from "../generated/EventRef";
import type { WeekView } from "../generated/WeekView";
import { CalendarBlock } from "../render/calendar/CalendarBlock";
import { formatTime } from "../render/format";
import { inherited, theme } from "../render/theme";
import { endOf, LAST_MINUTE } from "./events";
import { CLICK_PX } from "./usePointerDrag";

/** An event as it is drawn, its times in minutes; an all-day event has none. `event` is which one of its calendar's own file it is, if it has one. */
export type Hit = { calendarId: string; title: string; start: number; end: number; allDay: boolean; event?: EventRef | null };
/** What a press on the calendar picked: the day, the time when the style has an hours axis, and the event under the pointer if it wasn't dragged. */
export type Slot = { date: string; start: number | null; end: number | null; /** Pressed over the hours, where all-day events are. */ allDay: boolean; hit: Hit | null; /** Where it is in the window, for what opens beside it. */ at: { left: number; top: number; right: number } };
/** Where an event was dragged to. */
export type Place = { date: string; start: number; end: number };

const SNAP = 15;
type Ghost = { left: number; width: number; top: number; height: number; when: string };
/** One of the user's own events in hand, by its lower edge or not, pressed at `x`, `y`. Once it is dragged, `to` is where it would go. */
type Held = { el: HTMLElement; edge: boolean; x: number; y: number; to: Place | null; ghost: Ghost | null };
/** `a` is the step pressed, `b` the step under the pointer now, `r` the step line nearest the pointer. Without an `id` it was let go. */
type Pick = { date: string; head: boolean; col: DOMRect; stage: DOMRect; from: number; to: number; timed: boolean; hit: Hit | null; held: Held | null; id: number | null; a: number; b: number; r: number };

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

/** The drawn event under the pointer. */
function hitAt(target: Element): { el: HTMLElement; hit: Hit } | null {
  const el = target.closest<HTMLElement>("[data-calendar]");
  if (!el) return null;
  const { calendar, title, start, end, event } = el.dataset;
  const [index, date] = event?.split(" ") ?? [];
  return { el, hit: { calendarId: calendar!, title: title!, start: Number(start ?? 0), end: Number(end ?? 1440), allDay: start === undefined, event: event ? { index: Number(index), date } : null } };
}

/** Whether `y` is on an event's lower edge, by which it gets longer or shorter. A deadline has no length. */
function onEdge(el: HTMLElement, y: number): boolean {
  const { bottom, height } = el.getBoundingClientRect();
  return el.dataset.start !== undefined && el.dataset.start !== el.dataset.end && bottom - y <= Math.min(8, height / 3);
}

type Props = {
  settings: CalendarToolSettings;
  week: WeekView;
  calendars: CalendarSource[];
  width: number;
  height: number;
  locale?: string;
  /** The time of the event being typed, to show where it will be. */
  slot: Place | null;
  onSlot: (slot: Slot) => void;
  /** An event that can be changed was dragged from its day to another place. Resolves to whether that is saved. */
  onMove: (hit: Hit, date: string, to: Place) => Promise<boolean>;
};

export function CalendarStage({ settings, week, calendars, width, height, locale, slot, onSlot, onMove }: Props) {
  const [pick, setPick] = useState<Pick | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState<Ghost | null>(null);
  // With too little room for its days it is drawn wider and scaled down. The styles without hours need more: they show how full a day is in large type.
  const perDay = settings.style === "timeGrid" || week.days.length > 7 ? 100 : 185;
  const scale = Math.min(1, width / (110 + Math.min(7, week.days.length) * perDay));
  const slots = {
    onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
      // The right button does what the left one does: what its menu would offer is in the box that opens.
      if (e.pointerType === "mouse" && e.button === 1) return;
      const target = e.target as Element;
      const col = target.closest<HTMLElement>("[data-date], [data-head]");
      if (!col) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const pressed = hitAt(target);
      const hit = pressed?.hit ?? null;
      const held = hit?.event && !hit.allDay ? { el: pressed!.el, edge: onEdge(pressed!.el, e.clientY), x: e.clientX, y: e.clientY, to: null, ghost: null } : null;
      const timed = col.dataset.from !== undefined;
      const p: Pick = { date: (col.dataset.date ?? col.dataset.head)!, head: col.dataset.head !== undefined, col: col.getBoundingClientRect(), stage: e.currentTarget.getBoundingClientRect(), from: Number(col.dataset.from ?? 0), to: Number(col.dataset.to ?? 1440), timed, hit, held, id: e.pointerId, a: 0, b: 0, r: 0 };
      p.a = p.b = timed ? minuteAt(p, e.clientY) : 0;
      p.r = p.a;
      setPick(p);
    },
    onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
      if (pick?.id !== e.pointerId) {
        const over = hitAt(e.target as Element);
        root.current!.toggleAttribute("data-edge", !!over?.hit.event && onEdge(over.el, e.clientY));
      } else if (pick.held) {
        const held = carry(pick, pick.held, e.clientX, e.clientY);
        if (held !== pick.held) setPick({ ...pick, held });
      } else if (pick.timed) setPick({ ...pick, b: minuteAt(pick, e.clientY), r: minuteAt(pick, e.clientY, true) });
    },
    onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
      if (pick?.id !== e.pointerId) return;
      const to = pick.held?.to;
      if (to) {
        if (to.date === pick.date && to.start === pick.hit!.start && to.end === pick.hit!.end) return setPick(null);
        // It stays marked where it was let go until the calendar shows it there.
        setPick({ ...pick, id: null });
        return void onMove(pick.hit!, pick.date, to).then((saved) => saved || setPick(null));
      }
      setPick(null);
      const dragged = pick.a !== pick.b;
      // A click gives an hour; a drag ends where the pointer let go.
      const [start, dragEnd] = span(pick);
      const end = Math.min(LAST_MINUTE, dragged ? dragEnd : start + 60);
      const { left, right } = pick.col;
      const top = pick.timed ? pick.col.top + ((start - pick.from) / (pick.to - pick.from)) * pick.col.height : e.clientY;
      onSlot({ date: pick.date, start: pick.timed ? start : null, end: pick.timed ? end : null, allDay: pick.head || !!pick.hit?.allDay, hit: dragged ? null : pick.hit, at: { left, right, top } });
    },
    onPointerCancel: () => setPick(null),
  };
  /** The event in hand, carried to `x`, `y`: to the day there, and by steps of 15 minutes from where it was. */
  const carry = (p: Pick, held: Held, x: number, y: number): Held => {
    // It could still be a click.
    if (!held.to && Math.hypot(x - held.x, y - held.y) < CLICK_PX) return held;
    const { start } = p.hit!;
    const end = endOf(p.hit!.end);
    const by = p.timed ? Math.round((((y - held.y) / p.col.height) * (p.to - p.from)) / SNAP) * SNAP : 0;
    const days = [...root.current!.querySelectorAll<HTMLElement>("[data-date]")].map((el) => ({ date: el.dataset.date!, at: el.getBoundingClientRect() }));
    const under = held.edge ? undefined : days.find(({ at }) => x >= at.left && x < at.right && (p.timed || (y >= at.top && y < at.bottom)));
    const day = under ?? days.find((d) => d.date === (held.to?.date ?? p.date));
    if (!day) return held;
    const from = held.edge ? start : Math.max(p.from, Math.min(p.to - (end - start), start + by));
    const until = held.edge ? Math.min(p.to, Math.max(start + SNAP, end + by)) : from + end - start;
    const to = { date: day.date, start: from, end: Math.min(LAST_MINUTE, until) };
    if (held.to?.date === to.date && held.to.start === to.start && held.to.end === to.end) return held;
    // Without hours to show, the whole day is marked.
    return { ...held, to, ghost: p.timed ? over(day.at, p.stage, p.from, p.to, [to.start, to.end]) : over(day.at, p.stage, 0, 1, [0, 1]) };
  };
  // The calendar shows it where it was let go: the mark has done its work.
  useEffect(() => setPick((p) => (p?.id === null ? null : p)), [week]);
  // Where it was, it is faint meanwhile.
  const lifted = pick?.held?.to ? pick.held.el : null;
  useEffect(() => {
    lifted?.toggleAttribute("data-held", true);
    return () => void lifted?.toggleAttribute("data-held", false);
  }, [lifted]);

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
  const ghost = pick?.held?.ghost ?? (pick?.timed && pick.a !== pick.b ? over(pick.col, pick.stage, pick.from, pick.to, span(pick)) : typed);

  return (
    <div ref={root} className="slab calendar-stage" data-testid="calendar-stage" data-moving={(lifted && !pick!.held!.edge) || undefined} {...slots} style={{ width, height, background: theme.ground, ...inherited }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <CalendarBlock settings={settings} week={week} calendars={calendars} box={{ left: 0, top: 0, width: width / scale, height: height / scale }} locale={locale} plain />
      </div>
      {ghost && (
        <div className="slot-ghost" style={{ left: ghost.left, top: ghost.top, width: ghost.width, height: ghost.height }}>
          {/* Once the event's box is open, it says the time. A style without hours has none to say. */}
          {ghost !== typed && pick?.timed && <span className="when">{ghost.when}</span>}
        </div>
      )}
    </div>
  );
}
