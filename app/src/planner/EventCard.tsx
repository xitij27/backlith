// SPDX-License-Identifier: GPL-3.0-or-later
// The box for one event or deadline. It opens beside the day it is about, ready
// for the title. What the event has is in sight, how it repeats as a sentence to
// open, and the rest is behind one line.
// Enter, or a click anywhere else, saves; Escape and the cross don't. A change
// or a delete of a repeating event then asks which of them it is for. What the
// title of a new event says besides its name, such as "tomorrow 18:00", sets the
// fields while it is typed (typed.ts).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { Repeat } from "../generated/Repeat";
import { dayOfMonth, parseDate, weekdayShort } from "../render/format";
import { addDays, countsByItself, DAYS, daysBetween, daysOf, isAllDay, isDue, isoDate, isSeries, isStay, LAST_MINUTE, once, toMinute, toTime, whichDays, type Day, type Edit, type Scope } from "./events";
import { readTitle, type Read } from "./typed";
import { Cross, GLYPH, Icon, Select, Swatches } from "./ui";

export type Draft = {
  /** The calendar it is in: null for "My events", which may not be there yet. */
  calendar: string | null;
  /** Its place there, or null for a new one. */
  index: number | null;
  event: PlannedEvent;
  /** The day it was opened on. */
  on: string;
  /** The time zone its times are in, when that isn't the computer's. */
  timeZone?: string;
  /** The time of a new one is only a guess, not picked on the calendar. */
  guessed?: boolean;
  /** What the box opens next to, in window coordinates; without it, the middle of the stage. */
  beside: { left: number; top: number; right: number } | null;
};

type Props = {
  draft: Draft;
  /** The calendars it can be in. */
  calendars: { id: string | null; name: string; color: string }[];
  /** Whether there is a countdown on the desktop, for it to be on. */
  counting: boolean;
  locale?: string;
  /** Why the last try to save it failed. */
  problem: string | null;
  /** The event as it is being changed, to show on the calendar. */
  onChange: (edit: Edit) => void;
  /** `asked`: whether the user said which of its days it is for. */
  onSave: (edit: Edit, calendar: string | null, scope: Scope, asked: boolean) => void;
  onDelete: (scope: Scope) => void;
  onClose: () => void;
};

const GAP = 12;
/** An event with times, all day, or a moment by which something is due. */
type Kind = "timed" | "allDay" | "due";
const kindOf = (e: PlannedEvent): Kind => (isAllDay(e) ? "allDay" : isDue(e) ? "due" : "timed");

/** The fields an event needn't have, in the order they stand in. */
const EXTRAS = ["kind", "repeat", "place", "remind", "countdown", "color", "notes", "calendar"] as const;
type Extra = (typeof EXTRAS)[number];
const EXTRA_NAME: Record<Extra, string> = { kind: "all day", repeat: "repeat", place: "place", remind: "reminder", countdown: "countdown", color: "colour", notes: "notes", calendar: "calendar" };

/** How it repeats and how many days, weeks, months or years apart. */
const REPEATS = ["daily:1", "workdays", "weekly:1", "weekly:2", "monthly:1", "yearly:1"];
const UNIT = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };
const WORKDAYS = DAYS.slice(0, 5);
const REMINDERS = [0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080];
/** For an all-day event, which starts at midnight: 6 pm and 9 am the day before, and 9 am two days and a week before. */
const DAY_REMINDERS = [360, 900, 2340, 9540];

function reminder(minutes: number, allDay: boolean): string {
  if (allDay && DAY_REMINDERS.includes(minutes)) return ["The evening before", "The day before", "2 days before", "A week before"][DAY_REMINDERS.indexOf(minutes)];
  if (minutes === 0) return "At the time";
  const [n, unit] = minutes % 10080 === 0 ? [minutes / 10080, "week"] : minutes % 1440 === 0 ? [minutes / 1440, "day"] : minutes % 60 === 0 ? [minutes / 60, "hour"] : [minutes, "min"];
  return `${n} ${unit}${n === 1 || unit === "min" ? "" : "s"} before`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A field with its name on the left. */
const Row = ({ label, said, children }: { label: string; /** Its value comes from the title. */ said?: boolean; children: ReactNode }) => (
  <label className="row" data-said={said || undefined}>
    <span>{label}</span>
    {children}
  </label>
);

export function EventCard({ draft, calendars, counting, locale, problem, onChange, onSave, onDelete, onClose }: Props) {
  const isNew = draft.index === null;
  /** A new date to count down to: a name and a day are enough, and the rest stays behind the line. */
  const justDate = isNew && !!draft.event.countdown;
  const [event, setEvent] = useState(draft.event);
  const [day, setDay] = useState(draft.on);
  const [calendar, setCalendar] = useState(draft.calendar);
  const [kind, setKind] = useState<Kind>(kindOf(draft.event));
  /** An all-day event's last day as it is typed, once it was: on the way there it is empty or a very old one, and putting another in its place would end the typing. */
  const [last, setLast] = useState(isStay(draft.event) ? draft.event.until! : null);
  /** What it had when it was opened stays in sight; the rest stays behind the line, also once it is filled in. */
  const [has, setHas] = useState<Extra[]>(() => {
    const { repeat, location, remind, countdown, color, notes } = draft.event;
    const set: Record<Extra, boolean> = { kind: kindOf(draft.event) !== "timed" && !justDate, repeat: !!repeat && !isStay(draft.event), place: !!location, remind: remind != null, countdown: countdown != null && !justDate, color: !!color, notes: !!notes, calendar: false };
    return EXTRAS.filter((x) => set[x]);
  });
  /** How it repeats is a sentence until it is pressed. */
  const [repeatOpen, setRepeatOpen] = useState(!has.includes("repeat"));
  /** Set once saving was tried, so nothing is called wrong before it's typed. */
  const [tried, setTried] = useState(false);
  /** Waiting to hear which of its days this is for. */
  const [asking, setAsking] = useState<"save" | "delete" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  // Beside the slot, on the side with room, and inside the window, also as it grows. Without one, in the middle of the stage.
  useLayoutEffect(() => {
    const place = () => {
      const { offsetWidth: w, offsetHeight: h } = box.current!;
      const [ww, wh] = [document.documentElement.clientWidth, document.documentElement.clientHeight];
      const b = draft.beside;
      const stage = document.querySelector("main")!.getBoundingClientRect();
      const left = !b ? stage.left + (stage.width - w) / 2 : b.right + GAP + w <= ww - GAP ? b.right + GAP : Math.max(GAP, b.left - GAP - w);
      setAt({ left, top: Math.max(GAP, Math.min(b ? b.top : (wh - h) / 2, wh - h - GAP)) });
    };
    place();
    const grows = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    grows?.observe(box.current!);
    return () => grows?.disconnect();
  }, [draft.beside]);
  useEffect(
    () => () => {
      if (opener?.isConnected) opener.focus();
    },
    [opener],
  );

  /** What the title says besides the name. It is read until it is left with something read, so that what was read wrong can be put right. */
  const [read, setRead] = useState<Read | null>(null);
  const reading = useRef(isNew);
  /** Everything as it was before the title said otherwise. */
  const unread = useRef({ event, day, kind });
  if (!read) unread.current = { event, day, kind };
  const said: Extra[] = !read ? [] : EXTRAS.filter((x) => ({ kind: read.kind !== undefined && read.kind !== "timed" && kind === read.kind && !(justDate && kind === "allDay"), repeat: !!read.event.repeat && !read.trip, place: !!read.event.location, remind: false, countdown: false, color: false, notes: false, calendar: false })[x]);

  /** The event as it would be saved. */
  const made = (e = event, k = kind, title = read?.title ?? e.title): PlannedEvent => ({
    ...(e.repeat ? e : once(e)),
    title: title.trim(),
    start: k === "allDay" ? "" : e.start,
    end: k === "allDay" ? "" : k === "due" ? e.start : e.end,
    location: e.location?.trim() || undefined,
    notes: e.notes?.trim() || undefined,
    skip: e.repeat && e.skip?.length ? e.skip : undefined,
  });
  const change = (patch: Partial<PlannedEvent>, to = day, k = kind) => {
    const next = { ...event, ...patch };
    setEvent(next);
    onChange({ event: made(next, k), day: to });
  };
  const changeDay = (to: string) => {
    setDay(to);
    // One of many knows its first day by itself.
    if (!isNew && isSeries(draft.event)) return change({}, to);
    // A trip stays as long as it is.
    const until = isStay(event) && to !== "" && event.date !== "" ? addDays(event.until!, daysBetween(event.date, to)) : undefined;
    if (until) setLast(until);
    change({ date: to, ...(until && { until }) }, to);
  };
  /** How long it lasts, which stays as it is when it starts at another time. An hour for what had no length. */
  const length = useRef((kindOf(draft.event) === "timed" && toMinute(draft.event.end) - toMinute(draft.event.start)) || 60);
  const endFor = (start: string) => toTime(Math.min(LAST_MINUTE, toMinute(start) + length.current));
  const changeEnd = (end: string) => {
    if (event.start !== "" && end > event.start) length.current = toMinute(end) - toMinute(event.start);
    change({ end });
  };
  const changeKind = (to: Kind) => {
    setKind(to);
    // From a day or a moment to a time, it needs an end, and first of all a start.
    const start = event.start || "09:00";
    const { remind } = event;
    // What reminds before a day doesn't suit an hour, and the other way round.
    const remindToo = remind != null && (to === "allDay") !== (kind === "allDay") ? { remind: to === "allDay" ? 900 : 10 } : {};
    change({ ...(to !== "allDay" && { start, ...(event.end <= start && { end: endFor(start) }) }), ...remindToo }, day, to);
  };

  const typeTitle = (title: string) => {
    if (!reading.current) return change({ title });
    const was = unread.current;
    const says = readTitle(title, isoDate(new Date()));
    // A day alone doesn't take away a time that was picked on the calendar.
    const k = says?.kind === "allDay" && !says.trip && !draft.guessed ? was.kind : (says?.kind ?? was.kind);
    const to = says?.day ?? was.day;
    const next = { ...was.event, ...says?.event, title, date: to };
    if (k === "timed") length.current = toMinute(next.end) - toMinute(next.start);
    setRead(says);
    setEvent(next);
    setDay(to);
    setKind(k);
    setLast(says?.trip ? says.event.until! : null);
    onChange({ event: made(next, k, says?.title ?? title), day: to });
  };
  const leaveTitle = () => {
    if (!read) return;
    reading.current = false;
    setEvent({ ...event, title: read.title });
    setHas(EXTRAS.filter((x) => has.includes(x) || said.includes(x)));
    if (said.includes("repeat")) setRepeatOpen(false);
    setRead(null);
  };

  const now = made();
  const before = made(draft.event, kindOf(draft.event));
  const unchanged = JSON.stringify([now, day, calendar]) === JSON.stringify([before, draft.on, draft.calendar]);
  const pattern = ({ repeat, every, days, until, skip, date }: PlannedEvent) => JSON.stringify([repeat, every, days, until, skip, date]);
  /** When it repeats was changed, so it can't be for one of its days alone. That it no longer does, can. */
  const otherPattern = !!now.repeat && pattern(now) !== pattern(before);
  const wrong =
    now.title === ""
      ? "Give it a name."
      : day === "" || (kind !== "allDay" && event.start === "")
        ? `Pick a day${kind === "allDay" ? "" : " and a time"}.`
        : kind === "timed" && event.end <= event.start
          ? "It has to end after it starts, on the same day."
          : now.repeat && now.until && now.until < (isNew ? day : now.date)
            ? "Its last day is before its first."
            : null;
  const many = !isNew && isSeries(draft.event);
  const save = (scope?: Scope, asked = true) => {
    setTried(true);
    if (wrong) return setAsking(null);
    if (many && !scope) return setAsking("save");
    onSave({ event: isNew ? { ...now, date: day } : now, day }, calendar, scope ?? "all", asked);
  };
  const leave = useRef(() => {});
  leave.current = () => {
    // Left with nothing typed, or as it was, there is nothing to save. A delete that wasn't said yes to is a no.
    if ((isNew ? event.title.trim() === "" : unchanged) || asking === "delete") return onClose();
    // Asked and left unanswered, it is for the least: this one. The note offers the rest.
    save(asking === "save" ? (otherPattern ? "later" : "one") : undefined, false);
  };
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

  const pickRepeat = (choice: string) => {
    if (choice === "") return change({ repeat: undefined, days: undefined, every: undefined, until: undefined, skip: undefined });
    if (choice === "workdays") return change({ repeat: "weekly", days: [...WORKDAYS], every: undefined });
    const [repeat, n] = choice.split(":") as [Repeat, string];
    change({ repeat, every: n === "1" ? undefined : Number(n), days: repeat === "weekly" && event.repeat === "weekly" && !onWorkdays ? event.days : undefined });
  };
  const stay = isStay(now);
  const opened = () => `${weekdayShort(draft.on, locale)} ${dayOfMonth(draft.on)}`;
  const days = event.repeat === "weekly" ? daysOf({ ...event, date: isNew ? day || event.date : event.date }) : [];
  const onWorkdays = event.repeat === "weekly" && !event.every && days.join() === WORKDAYS.join();
  const repeats = event.repeat && !stay ? `${event.repeat}:${event.every ?? 1}` : "";
  const pressDay = (d: Day) => {
    const next = DAYS.filter((x) => (x === d ? !days.includes(d) : days.includes(x)));
    // One day at least is left.
    if (next.length > 0) change({ days: next });
  };
  const repeatName = (choice: string) => {
    const [repeat, n] = choice.split(":") as [Repeat, string];
    return n === "1" ? `Every ${UNIT[repeat]}` : n === "2" ? `Every other ${UNIT[repeat]}` : `Every ${n} ${UNIT[repeat]}s`;
  };
  // What an all-day event does every day it has a last day for. What a timetable has besides, such as every third week, is there too.
  const choices = [...REPEATS.filter((r) => kind !== "allDay" || r !== "daily:1"), ...(repeats && !REPEATS.includes(repeats) ? [repeats] : [])];
  if (repeats === "daily:1" && !choices.includes(repeats)) choices.unshift(repeats);
  const short = (date: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(parseDate(date));

  const ofCalendar = calendars.find((c) => c.id === calendar)?.color ?? "";
  const until = event.until ? ` until ${short(event.until)}` : "";
  const fields: Record<Extra, ReactNode> = {
    kind: (
      <Row key="kind" label="Kind" said={said.includes("kind")}>
        <Select value={kind} onChange={(e) => changeKind(e.target.value as Kind)}>
          <option value="timed">At a time</option>
          <option value="allDay">All day</option>
          <option value="due">Deadline</option>
        </Select>
      </Row>
    ),
    repeat: repeatOpen && !said.includes("repeat") ? (
      <div key="repeat" className="repeats">
        <Row label="Repeats">
          <Select value={onWorkdays ? "workdays" : repeats} onChange={(e) => pickRepeat(e.target.value)}>
            <option value="">Never</option>
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {choice === "workdays" ? "Monday to Friday" : repeatName(choice)}
              </option>
            ))}
          </Select>
        </Row>
        {event.repeat === "weekly" && (
          <div className="weekdays" role="group" aria-label="On">
            {DAYS.map((d, i) => {
              const name = new Intl.DateTimeFormat("en", { weekday: "long" }).format(parseDate(`2026-11-${23 + i}`));
              return (
                <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => pressDay(d)}>
                  {name.slice(0, 2)}
                  <span className="rest">{name.slice(2)}</span>
                </button>
              );
            })}
          </div>
        )}
        {event.repeat && !stay && (
          <>
            {many && (
              <Row label="From">
                <input type="date" className="field" value={event.date} onChange={(e) => change({ date: e.target.value })} />
              </Row>
            )}
            <Row label="Until">
              <input type="date" className="field" min={isNew ? day : event.date} value={event.until ?? ""} onChange={(e) => change({ until: e.target.value || undefined })} />
            </Row>
          </>
        )}
        {event.repeat && !!event.skip?.length && (
          <div className="row" role="group" aria-label="Not on">
            <span>Not on</span>
            <div className="skips">
              {event.skip.map((s) => {
                const name = [...new Set(s.split("/"))].map(short).join(" – ");
                return (
                  <span key={s}>
                    {name}
                    <Cross label={`Put ${name} back`} title="Put it back" onClick={() => change({ skip: event.skip!.filter((x) => x !== s) })} />
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    ) : (
      <div key="repeat" className="row" data-said={said.includes("repeat") || undefined}>
        <span>Repeats</span>
        <button type="button" className="sentence" title="Change how it repeats" onClick={() => setRepeatOpen(true)}>
          {capital(event.repeat ? whichDays(event, locale) + until : "never")}
        </button>
      </div>
    ),
    place: (
      <Row key="place" label="Place" said={said.includes("place")}>
        <input className="field" value={event.location ?? ""} onChange={(e) => change({ location: e.target.value })} />
      </Row>
    ),
    remind: (
      <Row key="remind" label="Reminder">
        <Select value={event.remind ?? ""} onChange={(e) => change({ remind: e.target.value === "" ? undefined : Number(e.target.value) })}>
          <option value="">None</option>
          {[...new Set([...(kind === "allDay" ? DAY_REMINDERS : REMINDERS), ...(event.remind != null ? [event.remind] : [])])]
            .sort((a, b) => a - b)
            .map((m) => (
              <option key={m} value={m}>
                {reminder(m, kind === "allDay")}
              </option>
            ))}
        </Select>
      </Row>
    ),
    countdown: (counting || event.countdown != null) && !justDate && (
      <Row key="countdown" label="Countdown">
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={event.countdown ?? countsByItself(now)}
          onChange={(e) => change({ countdown: e.target.checked === countsByItself(now) ? undefined : e.target.checked })}
        />
      </Row>
    ),
    color: (
      <div key="color" className="row">
        <span aria-hidden="true">Colour</span>
        {/* Its calendar's is no colour of its own, so it changes along with it. */}
        <Swatches value={event.color ?? ofCalendar} onPick={(hex) => change({ color: hex === ofCalendar ? undefined : hex })} />
      </div>
    ),
    notes: (
      <Row key="notes" label="Notes">
        <textarea className="field" rows={2} value={event.notes ?? ""} onChange={(e) => change({ notes: e.target.value })} />
      </Row>
    ),
    calendar: calendars.length > 1 && (
      <Row key="calendar" label="Calendar">
        <Select value={calendar ?? ""} onChange={(e) => setCalendar(e.target.value || null)}>
          {calendars.map((c) => (
            <option key={c.id} value={c.id ?? ""}>
              {c.name}
            </option>
          ))}
        </Select>
      </Row>
    ),
  };
  const seen = EXTRAS.filter((x) => has.includes(x) || said.includes(x));
  const more = EXTRAS.filter((x) => !seen.includes(x) && fields[x]);
  const moreNames = more.length > 3 ? `${more.filter((x) => x !== "kind").slice(0, 3).map((x) => EXTRA_NAME[x]).join(", ")} and more` : more.map((x) => EXTRA_NAME[x]).join(", ");

  return (
    <div
      ref={box}
      className="event-card"
      role="dialog"
      aria-label={`${isNew ? "New" : "Change"} ${kind === "due" ? "deadline" : "event"}`}
      // Not `visibility`: a hidden field can't take the focus.
      style={at ?? { left: 0, top: 0, opacity: 0 }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        if (asking) setAsking(null);
        else onClose();
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          className="event-title"
          aria-label="Title"
          autoFocus
          value={event.title}
          onChange={(e) => typeTitle(e.target.value)}
          onBlur={leaveTitle}
          placeholder={justDate ? "e.g. Exam on 12 Feb" : draft.guessed ? "e.g. Gym tomorrow 18:00" : "What is it?"}
        />
        <Row label={stay ? "First day" : "Day"} said={!!read?.day}>
          <input type="date" className="field" value={day} onChange={(e) => changeDay(e.target.value)} />
        </Row>
        {kind === "allDay" && (stay || (!event.repeat && !justDate)) && (
          <Row label="Last day" said={read?.trip}>
            <input
              type="date"
              className="field"
              min={day}
              value={last ?? day}
              onChange={(e) => {
                setLast(e.target.value);
                change(e.target.value > day ? { repeat: "daily", until: e.target.value } : { repeat: undefined, until: undefined });
              }}
            />
          </Row>
        )}
        {kind === "timed" && (
          <div className="row" data-said={!!read?.event.start || undefined}>
            <span aria-hidden="true">Time</span>
            <div className="times">
              <input type="time" step={300} className="field" aria-label="Starts" value={event.start} onChange={(e) => change({ start: e.target.value, ...(e.target.value !== "" && { end: endFor(e.target.value) }) })} />
              <span aria-hidden="true">–</span>
              <input type="time" step={300} className="field" aria-label="Ends" value={event.end} onChange={(e) => changeEnd(e.target.value)} />
            </div>
          </div>
        )}
        {kind === "due" && (
          <Row label="Due" said={!!read?.event.start}>
            <input type="time" step={300} className="field" value={event.start} onChange={(e) => change({ start: e.target.value })} />
          </Row>
        )}
        {draft.timeZone && kind !== "allDay" && <p className="caption">Times are those of {draft.timeZone.replaceAll("_", " ")}, as in the rest of this calendar.</p>}
        {seen.map((x) => fields[x])}
        {more.length > 0 && (
          <details className="more">
            <summary>{capital(moreNames)}</summary>
            {more.map((x) => fields[x])}
          </details>
        )}
        {!event.repeat && day !== "" && day < isoDate(new Date()) && (isNew || day !== draft.on) && <p className="caption">This day has already passed.</p>}
        {((tried && wrong) || problem) && (
          <p className="caption bad" role="alert">
            {(tried && wrong) || problem}
          </p>
        )}
        {asking ? (
          <div className="which" role="group" aria-label={asking === "save" ? "Change which?" : "Delete which?"}>
            <p>{asking === "save" ? "Change which?" : "Delete which?"}</p>
            {(["one", "later", "all"] as const)
              .filter((scope) => scope !== "one" || asking === "delete" || !otherPattern)
              .map((scope, i) => (
                <button key={scope} type="button" className="btn" autoFocus={i === 0} onClick={() => (asking === "save" ? save(scope) : onDelete(scope))}>
                  {scope === "one" ? `Only ${opened()}` : scope === "later" ? `${opened()} and later` : "All of them"}
                </button>
              ))}
          </div>
        ) : (
          <div className="buttons">
            {!isNew && (
              <button type="button" className="btn quiet danger" onClick={() => (many ? setAsking("delete") : onDelete("all"))}>
                <Icon glyph={GLYPH.delete} />
                Delete
              </button>
            )}
            <button type="submit" className="btn main">
              {isNew ? "Add" : "Done"}
            </button>
          </div>
        )}
      </form>
      <Cross label="Close without saving" title="Close without saving (Esc)" onClick={onClose} />
    </div>
  );
}
