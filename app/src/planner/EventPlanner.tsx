// SPDX-License-Identifier: GPL-3.0-or-later
// The planner's own week grid, as in a calendar app: drag down a day to pick
// a time, name it, and it goes into the "My events" calendar, kept in the
// schedule format (calendars/my-events.json). Click one of your events to
// change or delete it. Other calendars show faintly behind, to see clashes.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Api } from "../api";
import type { DayView } from "../generated/DayView";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { PlannerState } from "../generated/PlannerState";
import type { WeekView } from "../generated/WeekView";
import { lanes } from "../render/fit";
import { dayOfMonth, formatTime, parseDate, rangeLabel, weekdayShort } from "../render/format";
import { tint } from "../render/theme";
import { nextColor } from "./palette";
import { Dialog, GLYPH, Icon, Note } from "./ui";

/** The file that marks the "My events" calendar: MY_EVENTS_FILE in app/src-tauri/src/core.rs. */
export const MY_EVENTS_FILE = "my-events.json";

const HOUR_PX = 48;
const GUTTER_PX = 56;
const SNAP = 15;
/** The schedule format has no 24:00, so an event ends by 23:59. */
const LAST_MINUTE = 23 * 60 + 59;

const pad = (n: number) => String(n).padStart(2, "0");
const toTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
const toMinute = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon, so a daylight-saving change at midnight can't move the date. */
export const addDays = (iso: string, n: number) => {
  const d = parseDate(iso);
  return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12));
};
export const mondayOf = (d: Date) => isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12));
const errorText = (e: unknown) => (typeof e === "string" ? e : e instanceof Error ? e.message : String(e));

type Draft = { index: number | null; event: PlannedEvent };
type Drag = { date: string; a: number; b: number };

export function EventPlanner({ api, state, reload, locale }: { api: Api; state: PlannerState; reload: () => Promise<void>; locale?: string }) {
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [week, setWeek] = useState<WeekView | null>(null);
  const [events, setEvents] = useState<PlannedEvent[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const mine = state.settings.calendars.find((c) => c.kind.kind === "schedule" && c.kind.file === MY_EVENTS_FILE);
  const myColor = mine?.color ?? nextColor(state.settings.calendars.map((c) => c.color));
  const colors = new Map(state.settings.calendars.map((c) => [c.id, c.color]));
  const calendar = state.settings.layout.items.find((i) => i.item.kind === "calendar")?.item;
  const startHour = calendar?.kind === "calendar" ? calendar.dayStartHour : 7;

  // `state` changes after every reload, so a calendar added elsewhere shows here too.
  useEffect(() => {
    let live = true;
    api.eventsWeek(weekStart).then(
      (w) => live && setWeek(w),
      (e) => live && setLoadError(errorText(e)),
    );
    return () => {
      live = false;
    };
  }, [api, weekStart, state]);
  useEffect(() => {
    let live = true;
    api.plannedEvents().then(
      (list) => live && setEvents(list),
      (e) => live && setLoadError(errorText(e)),
    );
    return () => {
      live = false;
    };
  }, [api, state]);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = startHour * HOUR_PX;
  }, [startHour]);

  const minuteAt = (e: ReactPointerEvent<HTMLElement>) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    return Math.min(1440 - SNAP, Math.max(0, Math.floor((y / HOUR_PX) * 60 / SNAP) * SNAP));
  };
  const onPointerDown = (date: string) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const m = minuteAt(e);
    setDrag({ date, a: m, b: m });
  };
  const onPointerMove = (date: string) => (e: ReactPointerEvent<HTMLElement>) => {
    if (drag?.date === date) setDrag({ ...drag, b: minuteAt(e) });
  };
  const onPointerUp = () => {
    if (!drag) return;
    const start = Math.min(drag.a, drag.b);
    // A click gives half an hour; a drag covers every slot it touched.
    const end = Math.min(LAST_MINUTE, Math.max(start + 30, Math.max(drag.a, drag.b) + SNAP));
    setDrag(null);
    openDraft({ index: null, event: { title: "", date: drag.date, start: toTime(start), end: toTime(end) } });
  };

  const openDraft = (d: Draft) => {
    setError(null);
    setDraft(d);
  };
  const newEvent = () => {
    const today = isoDate(new Date());
    const date = week?.days.some((d) => d.date === today) ? today : weekStart;
    const start = Math.min(22, new Date().getHours() + 1) * 60;
    openDraft({ index: null, event: { title: "", date, start: toTime(start), end: toTime(start + 60) } });
  };
  const save = async (list: PlannedEvent[]) => {
    setBusy(true);
    setError(null);
    try {
      await api.savePlannedEvents(list);
      setDraft(null);
      await reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const valid = draft !== null && draft.event.title.trim() !== "" && draft.event.date !== "" && draft.event.start !== "" && draft.event.end > draft.event.start;
  const submit = () => {
    if (!draft || !valid) return;
    const event = { ...draft.event, title: draft.event.title.trim() };
    void save(draft.index === null ? [...events, event] : events.map((e, i) => (i === draft.index ? event : e)));
  };
  const setField = (patch: Partial<PlannedEvent>) => draft && setDraft({ ...draft, event: { ...draft.event, ...patch } });

  // Until the week arrives, empty days, so the grid doesn't jump.
  const days: Pick<DayView, "date" | "isToday" | "events">[] = week?.days ?? Array.from({ length: 7 }, (_, i) => ({ date: addDays(weekStart, i), isToday: false, events: [] }));
  const ghost = drag ? { date: drag.date, start: Math.min(drag.a, drag.b), end: Math.max(drag.a, drag.b) + SNAP } : draft?.index === null ? { date: draft.event.date, start: toMinute(draft.event.start || "00:00"), end: toMinute(draft.event.end || "00:00") } : null;

  return (
    <div className="week-planner">
      <div className="week-bar">
        <button type="button" className="btn subtle square" aria-label="Previous week" onClick={() => setWeekStart(addDays(weekStart, -7))}>
          <Icon glyph={GLYPH.chevronLeft} />
        </button>
        <button type="button" className="btn subtle square" aria-label="Next week" onClick={() => setWeekStart(addDays(weekStart, 7))}>
          <Icon glyph={GLYPH.chevronRight} />
        </button>
        <button type="button" className="btn subtle" onClick={() => setWeekStart(mondayOf(new Date()))}>
          This week
        </button>
        <h2 aria-live="polite">
          {rangeLabel(weekStart, addDays(weekStart, 6), locale)}
        </h2>
        <button type="button" className="btn accent" onClick={newEvent}>
          <Icon glyph={GLYPH.add} />
          New event
        </button>
      </div>
      {loadError && <Note tone="error">{loadError}</Note>}
      <div className="week-head" style={{ gridTemplateColumns: `${GUTTER_PX}px repeat(7, minmax(0, 1fr))` }}>
        <div />
        {days.map((d) => (
          <div key={d.date} className="day" aria-current={d.isToday ? "date" : undefined}>
            <span className="caption">{weekdayShort(d.date, locale)}</span>
            <span className="num">{dayOfMonth(d.date)}</span>
          </div>
        ))}
      </div>
      <div className="week-scroll" ref={scroller}>
        <div className="week-body" style={{ height: 24 * HOUR_PX, gridTemplateColumns: `${GUTTER_PX}px repeat(7, minmax(0, 1fr))` }}>
          <div className="hours" aria-hidden="true">
            {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => (
              <span key={h} style={{ top: h * HOUR_PX - 7 }}>
                {formatTime(h * 60, locale)}
              </span>
            ))}
          </div>
          {days.map((d) => {
            const others = d.events.filter((e) => e.calendarId !== mine?.id).map((e) => ({ title: e.title, startMinute: e.startMinute, endMinute: e.endMinute, color: colors.get(e.calendarId) ?? myColor, index: null as number | null }));
            const own = events.flatMap((e, index) => (e.date === d.date ? [{ title: e.title, startMinute: toMinute(e.start), endMinute: toMinute(e.end), color: myColor, index }] : []));
            const all = [...others, ...own];
            const placed = lanes(all);
            return (
              <div
                key={d.date}
                data-testid="plan-day"
                data-date={d.date}
                className={`column${d.isToday ? " today" : ""}`}
                style={{ backgroundSize: `100% ${HOUR_PX}px` }}
                onPointerDown={onPointerDown(d.date)}
                onPointerMove={onPointerMove(d.date)}
                onPointerUp={onPointerUp}
                onPointerCancel={() => setDrag(null)}
              >
                {all.map((e, i) => {
                  const style = {
                    top: (e.startMinute / 60) * HOUR_PX + 1,
                    height: Math.max(14, ((e.endMinute - e.startMinute) / 60) * HOUR_PX - 2),
                    left: `calc(${(placed[i].lane * 100) / placed[i].of}% + 2px)`,
                    width: `calc(${100 / placed[i].of}% - 4px)`,
                    background: tint(e.color, e.index === null ? 0.18 : 0.35),
                    borderLeftColor: e.color,
                  };
                  const when = `${formatTime(e.startMinute, locale)} – ${formatTime(e.endMinute, locale)}`;
                  return e.index === null ? (
                    <div key={i} className="event other" style={style} aria-hidden="true">
                      {e.title}
                    </div>
                  ) : (
                    <button
                      key={i}
                      type="button"
                      className="event mine"
                      style={style}
                      aria-label={`${e.title}, ${weekdayShort(d.date, locale)} ${dayOfMonth(d.date)}, ${when}`}
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={() => openDraft({ index: e.index, event: events[e.index!] })}
                    >
                      <strong>{e.title}</strong>
                      <span>{when}</span>
                    </button>
                  );
                })}
                {ghost?.date === d.date && ghost.end > ghost.start && (
                  <div className="event ghost" style={{ top: (ghost.start / 60) * HOUR_PX + 1, height: ((ghost.end - ghost.start) / 60) * HOUR_PX - 2, borderLeftColor: myColor, background: tint(myColor, 0.35) }}>
                    {`${formatTime(ghost.start, locale)} – ${formatTime(ghost.end, locale)}`}
                  </div>
                )}
                {d.isToday && week && <div className="now" style={{ top: (week.nowMinute / 60) * HOUR_PX }} />}
              </div>
            );
          })}
        </div>
      </div>
      {draft && (
        <Dialog
          title={draft.index === null ? "New event" : "Edit event"}
          onCancel={() => setDraft(null)}
          buttons={
            <>
              <button type="submit" form="event-form" className="btn accent" disabled={!valid || busy}>
                {busy ? "Saving…" : "Save"}
              </button>
              {draft.index !== null && (
                <button type="button" className="btn danger" disabled={busy} onClick={() => void save(events.filter((_, i) => i !== draft.index))}>
                  Delete
                </button>
              )}
              <button type="button" className="btn" onClick={() => setDraft(null)}>
                Cancel
              </button>
            </>
          }
        >
          <form
            id="event-form"
            className="stack"
            style={{ gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div>
              <label htmlFor="event-title" className="label">
                Title
              </label>
              <input id="event-title" className="field" autoFocus value={draft.event.title} onChange={(e) => setField({ title: e.target.value })} placeholder="Gym, call, deep work…" />
            </div>
            <div>
              <label htmlFor="event-date" className="label">
                Day
              </label>
              <input id="event-date" type="date" className="field" value={draft.event.date} onChange={(e) => setField({ date: e.target.value })} />
            </div>
            <div className="cluster" style={{ gap: 12, alignItems: "flex-end" }}>
              <div className="grow">
                <label htmlFor="event-start" className="label">
                  Starts
                </label>
                <input id="event-start" type="time" step={300} className="field" value={draft.event.start} onChange={(e) => setField({ start: e.target.value })} />
              </div>
              <div className="grow">
                <label htmlFor="event-end" className="label">
                  Ends
                </label>
                <input id="event-end" type="time" step={300} className="field" value={draft.event.end} onChange={(e) => setField({ end: e.target.value })} />
              </div>
            </div>
            {draft.event.end !== "" && draft.event.start !== "" && draft.event.end <= draft.event.start && <p className="caption bad">The event must end after it starts, on the same day.</p>}
            {error && <Note tone="error">{error}</Note>}
          </form>
        </Dialog>
      )}
    </div>
  );
}
