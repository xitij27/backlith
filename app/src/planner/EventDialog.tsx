// SPDX-License-Identifier: GPL-3.0-or-later
// Adding, changing or deleting one of your own events or deadlines: the box
// that opens from the preview in "Add events" mode. A deadline is an event
// that ends when it starts (`end` = `start`, its due time). Events go into the "My events"
// calendar, kept in the schedule format (calendars/my-events.json), and are
// saved at once, like calendar sources. A repeating one is one event with its
// first day: a change or delete is for every repeat.
import { useState } from "react";
import type { Api } from "../api";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { Repeat } from "../generated/Repeat";
import { parseDate } from "../render/format";
import { Dialog, Note, Select } from "./ui";

/** The file that marks the "My events" calendar: MY_EVENTS_FILE in app/src-tauri/src/core.rs. */
export const MY_EVENTS_FILE = "my-events.json";
/** The schedule format has no 24:00, so an event ends by 23:59. */
export const LAST_MINUTE = 23 * 60 + 59;

const pad = (n: number) => String(n).padStart(2, "0");
export const toTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
export const toMinute = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Whether `e` is on `date`. The same rule as event_dates in crates/backlith-core/src/schedule.rs. */
export function happensOn(e: PlannedEvent, date: string): boolean {
  if (!e.repeat || date < e.date || (e.until && date > e.until)) return date === e.date;
  const [first, day] = [parseDate(e.date), parseDate(date)];
  if (e.repeat === "weekly") return day.getDay() === first.getDay();
  // A 31st falls on the last day of a shorter month: day 0 of the next one.
  if (e.repeat === "monthly") return day.getDate() === Math.min(first.getDate(), new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate());
  return true;
}

/** `index` is the event's place in the list when changing one, null for a new one. */
export type Draft = { index: number | null; event: PlannedEvent };

const errorText = (e: unknown) => (typeof e === "string" ? e : e instanceof Error ? e.message : String(e));

/** `onDeleted` gets the list as it was before the delete, so the planner can offer Undo. */
export function EventDialog({ api, events, draft, onClose, reload, onDeleted, onSaved, paused }: { api: Api; events: PlannedEvent[]; draft: Draft; onClose: () => void; reload: () => Promise<void>; onDeleted?: (before: PlannedEvent[], title: string) => void; onSaved?: (before: PlannedEvent[], title: string) => void; paused?: boolean }) {
  const [event, setEvent] = useState(draft.event);
  const [deadline, setDeadline] = useState(draft.event.start !== "" && draft.event.start === draft.event.end);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<PlannedEvent>) => setEvent({ ...event, ...patch });
  const toEvent = () => {
    setDeadline(false);
    // Turned from a deadline, it has no end yet: give it an hour.
    if (event.start !== "" && event.end <= event.start) set({ end: toTime(Math.min(LAST_MINUTE, toMinute(event.start) + 60)) });
  };
  const endsBeforeStart = !deadline && event.start !== "" && event.end !== "" && event.end <= event.start;
  const valid = event.title.trim() !== "" && event.date !== "" && event.start !== "" && !endsBeforeStart;
  const noun = deadline ? "deadline" : "event";
  const series = draft.index !== null && draft.event.repeat !== undefined;

  const save = async (list: PlannedEvent[], deleted = false) => {
    setBusy(true);
    setError(null);
    try {
      await api.savePlannedEvents(list);
      onClose();
      if (deleted) onDeleted?.(events, draft.event.title);
      else onSaved?.(events, list.find((e) => !events.includes(e))?.title ?? draft.event.title);
      await reload();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  const submit = () => {
    if (!valid) return;
    const saved = { ...event, title: event.title.trim(), end: deadline ? event.start : event.end };
    void save(draft.index === null ? [...events, saved] : events.map((e, i) => (i === draft.index ? saved : e)));
  };

  return (
    <Dialog
      title={draft.index === null ? `New ${noun}` : `Edit ${noun}`}
      onCancel={onClose}
      buttons={
        <>
          <button type="submit" form="event-form" className="btn accent" disabled={!valid || busy}>
            {busy ? "Saving…" : "Save"}
          </button>
          {draft.index !== null && (
            <button type="button" className="btn danger" disabled={busy} onClick={() => void save(events.filter((_, i) => i !== draft.index), true)}>
              {series ? "Delete every repeat" : "Delete"}
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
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
        <div className="segmented" role="group" aria-label="What to add">
          <button type="button" className="btn" aria-pressed={!deadline} onClick={toEvent} title="Something that takes time, such as a meeting or the gym">
            Event
          </button>
          <button type="button" className="btn" aria-pressed={deadline} onClick={() => setDeadline(true)} title="Something due by a time, such as an assignment or a form">
            Deadline
          </button>
        </div>
        <div>
          <label htmlFor="event-title" className="label">
            Title
          </label>
          <input id="event-title" className="field" autoFocus value={event.title} onChange={(e) => set({ title: e.target.value })} placeholder={deadline ? "Essay, form, payment…" : "Gym, call, deep work…"} />
        </div>
        <div>
          <label htmlFor="event-date" className="label">
            {event.repeat ? "First day" : "Day"}
          </label>
          <input id="event-date" type="date" className="field" value={event.date} onChange={(e) => set({ date: e.target.value })} />
        </div>
        {deadline ? (
          <div>
            <label htmlFor="event-due" className="label">
              Due
            </label>
            <input id="event-due" type="time" step={300} className="field" value={event.start} onChange={(e) => set({ start: e.target.value })} />
          </div>
        ) : (
          <div className="cluster" style={{ gap: 12 }}>
            <div className="grow">
              <label htmlFor="event-start" className="label">
                Starts
              </label>
              <input id="event-start" type="time" step={300} className="field" value={event.start} onChange={(e) => set({ start: e.target.value })} />
            </div>
            <div className="grow">
              <label htmlFor="event-end" className="label">
                Ends
              </label>
              <input id="event-end" type="time" step={300} className="field" value={event.end} onChange={(e) => set({ end: e.target.value })} />
            </div>
          </div>
        )}
        {endsBeforeStart && <p className="caption bad">The event must end after it starts, on the same day.</p>}
        <div className="cluster" style={{ gap: 12 }}>
          <div>
            <label htmlFor="event-repeat" className="label">
              Repeats
            </label>
            <Select id="event-repeat" value={event.repeat ?? ""} onChange={(e) => set({ repeat: (e.target.value || undefined) as Repeat | undefined, until: e.target.value ? event.until : undefined })}>
              <option value="">Never</option>
              <option value="daily">Every day</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
            </Select>
          </div>
          <div>
            <label htmlFor="event-remind" className="label">
              Remind me
            </label>
            <Select id="event-remind" value={event.remind ?? ""} onChange={(e) => set({ remind: e.target.value === "" ? undefined : Number(e.target.value) })}>
              <option value="">No reminder</option>
              <option value={0}>At the time</option>
              <option value={10}>10 minutes before</option>
              <option value={60}>1 hour before</option>
              <option value={1440}>1 day before</option>
            </Select>
          </div>
        </div>
        {event.repeat && (
          <div>
            <label htmlFor="event-until" className="label">
              Until (optional)
            </label>
            <input id="event-until" type="date" className="field" min={event.date} value={event.until ?? ""} onChange={(e) => set({ until: e.target.value || undefined })} />
          </div>
        )}
        {series && <p className="caption">This event repeats. What you change here changes every repeat.</p>}
        {!event.repeat && event.date !== "" && event.date < isoDate(new Date()) && <p className="caption">This day has already passed.</p>}
        <p className="caption">
          {paused ? "It goes into the “My events” calendar, and shows on your wallpaper once you resume Backlith." : "It shows on your wallpaper straight away, in the “My events” calendar."} It isn't added to Google, Outlook or any other calendar.
        </p>
        {error && <Note tone="error">{error}</Note>}
      </form>
    </Dialog>
  );
}
