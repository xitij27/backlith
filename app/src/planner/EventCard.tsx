// SPDX-License-Identifier: GPL-3.0-or-later
// The box for one of your events or deadlines. It opens beside the day it is
// about, ready for the title. Enter, or a click anywhere else, saves; Escape
// doesn't. A repeating event is one event with its first day: a change or a
// delete is for every repeat.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { Repeat } from "../generated/Repeat";
import { isDue, isoDate, LAST_MINUTE, toMinute, toTime } from "./events";
import { GLYPH, Icon, Select } from "./ui";

/** `index` is the event's place in the list when changing one, null for a new one. `beside` is what the box opens next to, in window coordinates; without it, the middle. */
export type Draft = { index: number | null; event: PlannedEvent; beside: { left: number; top: number; right: number } | null };

const GAP = 12;

export function EventCard({ draft, problem, onChange, onSave, onDelete, onClose }: { draft: Draft; /** Why the last try to save it failed. */ problem: string | null; /** Its times as they are being changed, to show on the calendar. */ onChange: (event: PlannedEvent) => void; onSave: (event: PlannedEvent) => void; onDelete: () => void; onClose: () => void }) {
  const isNew = draft.index === null;
  const [event, setEvent] = useState(draft.event);
  const [deadline, setDeadline] = useState(isDue(draft.event));
  /** Set once saving was tried, so nothing is called wrong before it's typed. */
  const [tried, setTried] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  // Beside the slot, on the side with room, and inside the window.
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = box.current!;
    const [ww, wh] = [document.documentElement.clientWidth, document.documentElement.clientHeight];
    const b = draft.beside;
    const left = !b ? (ww - w) / 2 : b.right + GAP + w <= ww - GAP ? b.right + GAP : Math.max(GAP, b.left - GAP - w);
    setAt({ left, top: Math.max(GAP, Math.min(b ? b.top : (wh - h) / 2, wh - h - GAP)) });
  }, [draft.beside, deadline, event.repeat]);
  useEffect(
    () => () => {
      if (opener?.isConnected) opener.focus();
    },
    [opener],
  );

  const change = (patch: Partial<PlannedEvent>) => {
    const next = { ...event, ...patch };
    setEvent(next);
    onChange(next);
  };
  const toDeadline = (on: boolean) => {
    setDeadline(on);
    // Turned from a deadline, it has no end yet: give it an hour.
    if (!on && event.start !== "" && event.end <= event.start) change({ end: toTime(Math.min(LAST_MINUTE, toMinute(event.start) + 60)) });
  };
  const wrong = event.title.trim() === "" ? "Give it a name." : event.date === "" || event.start === "" ? "Pick a day and a time." : !deadline && event.end <= event.start ? "It has to end after it starts, on the same day." : null;
  const save = () => {
    setTried(true);
    if (!wrong) onSave({ ...event, title: event.title.trim(), end: deadline ? event.start : event.end });
  };
  const leave = useRef(() => {});
  // Left with nothing typed, or as it was, there is nothing to save.
  leave.current = () => (isNew ? event.title.trim() === "" : JSON.stringify(event) === JSON.stringify(draft.event) && deadline === isDue(draft.event)) ? onClose() : save();
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (box.current?.contains(e.target as Node)) return;
      // This press only closes the box: it doesn't also start another event under it.
      e.stopPropagation();
      e.preventDefault();
      leave.current();
    };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, []);

  return (
    <div
      ref={box}
      className="event-card"
      role="dialog"
      aria-label={`${isNew ? "New" : "Change"} ${deadline ? "deadline" : "event"}`}
      // Not `visibility`: a hidden field can't take the focus.
      style={at ?? { left: 0, top: 0, opacity: 0 }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input className="event-title" aria-label="Title" autoFocus value={event.title} onChange={(e) => change({ title: e.target.value })} placeholder={deadline ? "What is due?" : "What is it?"} />
        <div className="segmented" role="group" aria-label="What kind">
          <button type="button" aria-pressed={!deadline} onClick={() => toDeadline(false)} title="Something that takes time, such as a meeting or the gym">
            Event
          </button>
          <button type="button" aria-pressed={deadline} onClick={() => toDeadline(true)} title="Something due by a time, such as an assignment or a form">
            Deadline
          </button>
        </div>
        <label>
          {event.repeat ? "First day" : "Day"}
          <input type="date" className="field" value={event.date} onChange={(e) => change({ date: e.target.value })} />
        </label>
        <div className="pair">
          <label>
            {deadline ? "Due" : "Starts"}
            <input type="time" step={300} className="field" value={event.start} onChange={(e) => change({ start: e.target.value })} />
          </label>
          {!deadline && (
            <label>
              Ends
              <input type="time" step={300} className="field" value={event.end} onChange={(e) => change({ end: e.target.value })} />
            </label>
          )}
        </div>
        <div className="pair">
          <label>
            Repeats
            <Select value={event.repeat ?? ""} onChange={(e) => change({ repeat: (e.target.value || undefined) as Repeat | undefined, until: e.target.value ? event.until : undefined })}>
              <option value="">Never</option>
              <option value="daily">Every day</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
            </Select>
          </label>
          <label>
            Reminds you
            <Select value={event.remind ?? ""} onChange={(e) => change({ remind: e.target.value === "" ? undefined : Number(e.target.value) })}>
              <option value="">Not at all</option>
              <option value={0}>At the time</option>
              <option value={10}>10 min before</option>
              <option value={60}>1 hour before</option>
              <option value={1440}>1 day before</option>
            </Select>
          </label>
        </div>
        {event.repeat && (
          <label>
            Until (optional)
            <input type="date" className="field" min={event.date} value={event.until ?? ""} onChange={(e) => change({ until: e.target.value || undefined })} />
          </label>
        )}
        {!isNew && draft.event.repeat && <p className="caption">This is for every repeat, not only this one.</p>}
        {!event.repeat && event.date !== "" && event.date < isoDate(new Date()) && <p className="caption">This day has already passed.</p>}
        {((tried && wrong) || problem) && (
          <p className="caption bad" role="alert">
            {(tried && wrong) || problem}
          </p>
        )}
        <div className="buttons">
          {!isNew && (
            <button type="button" className="btn quiet danger" onClick={onDelete}>
              <Icon glyph={GLYPH.delete} />
              {draft.event.repeat ? "Delete every repeat" : "Delete"}
            </button>
          )}
          <button type="submit" className="btn main">
            {isNew ? "Add" : "Done"}
          </button>
        </div>
      </form>
    </div>
  );
}
