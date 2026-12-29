// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the sidebar with everything there is, and the stage with
// what is open. At first that is the user's own desktop, where a click on a
// component opens it. It then has the stage to itself, but for an icon zone, whose
// icons are on the desktop.
// Every change goes onto the real desktop by itself (see desk.ts). Whatever
// isn't needed right now stays out of sight: options until they are asked for,
// Undo until there is something to undo.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { api as realApi, type Api } from "../api";
import type { ComingEvent } from "../generated/ComingEvent";
import type { LayoutItem } from "../generated/LayoutItem";
import type { WeekView } from "../generated/WeekView";
import { colorsOf } from "../render/calendar/parts";
import { dayOfMonth, formatSpan, formatTime, rangeLabel, weekdayShort } from "../render/format";
import { BoardEditor } from "./BoardEditor";
import { CalendarStage, type Hit, type Place, type Slot } from "./CalendarStage";
import { Canvas } from "./Canvas";
import { Connect, readBytes, type Place as CalendarPlace } from "./Connect";
import { Desk, errorText } from "./desk";
import { AddDetails, CalendarDetails, isKind, SettingsDetails, ZoneDetails } from "./Details";
import { EventCard, type Draft } from "./EventCard";
import { addDays, change, countsByItself, daysBetween, endOf, isMine, isoDate, isSeries, isStay, LAST_MINUTE, once, shift, toMinute, toTime, turn, whenIs, type Edit, type Scope } from "./events";
import { itemName, ONLY_ONE, withItem, withNew, without, type Kind } from "./kinds";
import { NoteEditor } from "./NoteEditor";
import { nextColor } from "./palette";
import { SAMPLE_CALENDAR, sampleWeek } from "./sample";
import { ShownEvents } from "./ShownEvents";
import { Sidebar, type View } from "./Sidebar";
import { GLYPH, Icon, isTyping, PickDay, ToastBar, type Toast } from "./ui";
import { CLICK_PX } from "./usePointerDrag";
import { Welcome } from "./Welcome";

// The window's parts around what is on the stage, in CSS px (planner.css).
const SIDE_PX = 248;
const BAR_PX = 64;
const PAD_PX = 32;
/** Windows' own time for a double-click. */
const DOUBLE_CLICK_MS = 500;
/** What a component is called when it is added. */
const A_NEW: Record<Kind, string> = { calendar: "a calendar", upNext: "Up next", countdown: "a countdown", board: "a board", note: "a note", iconZone: "an icon zone" };

/** Makes a change that swaps what is on the stage: the one grows out of the other. jsdom has no view transitions, so tests see the plain change. */
function smoothly(change: () => void) {
  if (document.startViewTransition) document.startViewTransition(() => flushSync(change));
  else change();
}

/** The room there is on the stage, in CSS px. */
function useRoom(): { w: number; h: number } {
  const measure = useCallback(() => {
    // clientWidth/Height leave out scrollbars, so the stage never causes one.
    const root = document.documentElement;
    return { w: (root.clientWidth || 1280) - SIDE_PX - 2 * PAD_PX, h: (root.clientHeight || 800) - BAR_PX - PAD_PX };
  }, []);
  const [room, setRoom] = useState(measure);
  useLayoutEffect(() => {
    const onResize = () => setRoom(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);
  return room;
}

export function Planner({ api = realApi, locale }: { api?: Api; locale?: string }) {
  const [desk] = useState(() => new Desk(api));
  useSyncExternalStore(desk.subscribe, desk.snapshot);
  const [view, setView] = useState<View>("desktop");
  /** Marked on the preview and in the sidebar: the last one pressed or reached by keyboard. */
  const [selected, setSelected] = useState<string | null>(null);
  /** Just added, so its name is the first thing to type. */
  const [fresh, setFresh] = useState<string | null>(null);
  /** The component whose name is being typed in the sidebar. */
  const [naming, setNaming] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  /** What was dropped on the window for the page that connects a calendar. */
  const [dropped, setDropped] = useState<{ file?: File; start: CalendarPlace } | null>(null);
  /** Whether the open calendar's options show. */
  const [options, setOptions] = useState(false);
  /** The open calendar can look at any other days, those around this one. The desktop always shows its own. */
  const [around, setAround] = useState<string | null>(null);
  const [noRoom, setNoRoom] = useState<Kind | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** The event in the box as it is being changed, to mark on the calendar. */
  const [typed, setTyped] = useState<Edit | null>(null);
  const [draftProblem, setDraftProblem] = useState<string | null>(null);
  /** `at` ties a note to the step it is about, with an Undo for it: once another is made, the note is out of date. */
  const [note, setNote] = useState<(Toast & { at?: number }) | null>(null);
  const [week, setWeek] = useState<WeekView | null>(null);
  /** The tray asked for a new event, by the page's address when the window wasn't open yet. */
  const [wanted, setWanted] = useState(() => location.hash === "#new-event");
  /** Counts the changes that reached the desktop while the window was open, to say so each time. */
  const [landed, setLanded] = useState(0);
  const room = useRoom();
  const { state, layout } = desk;

  // Back from the desktop, too: Ctrl and the wheel change the size of its icons there, and with it the grid that things snap to.
  // The wheel works without a click, so the window may never have lost the focus. A change on its way out reloads by itself.
  useEffect(() => {
    const look = () => void (desk.dirty || desk.reload());
    look();
    window.addEventListener("focus", look);
    document.documentElement.addEventListener("mouseenter", look);
    return () => {
      window.removeEventListener("focus", look);
      document.documentElement.removeEventListener("mouseenter", look);
    };
  }, [desk]);

  useEffect(() => {
    const listeners = [
      // Backlith can go off by itself (the wallpaper was changed outside it) or from the tray: show it at once.
      api.onPausedChanged(() => void desk.reload()),
      api.onNewEvent(() => setWanted(true)),
      api.onDrawing(desk.drawing),
      api.onDrawn(desk.drawn),
      // Closing waits until the last change is safe. If it can't be, closing again closes.
      api.onCloseRequested(() => {
        if (!desk.dirty || desk.state?.firstRun || desk.status === "failed") return false;
        void desk.flush().then((done) => void (done && api.closeWindow()));
        return true;
      }),
    ];
    return () => listeners.forEach((l) => l.then((stop) => stop(), () => {}));
  }, [api, desk]);

  // A calendar or a picture can be dropped anywhere on the window; by itself, the web view would open it in place of the planner.
  const takeIn = useRef<((file: File) => void) | null>(null);
  // Its own menu for the right button, with Refresh and Print, only helps in a text field, where it can paste. On something of the
  // user's own, a right click opens it as a click does: there is what such a menu would offer.
  useEffect(() => {
    const menu = (e: MouseEvent) => {
      const on = e.target as Element;
      if (on.closest("input, textarea")) return;
      e.preventDefault();
      on.closest<HTMLElement>(".card-face, .shown li > button:first-child, .nav-row > button:first-child, .source > .name")?.click();
    };
    const over = (e: DragEvent) => {
      if ((e.target as Element).closest(".drop")) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = takeIn.current && e.dataTransfer.types.includes("Files") ? "copy" : "none";
    };
    const drop = (e: DragEvent) => {
      if ((e.target as Element).closest(".drop")) return;
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file) takeIn.current?.(file);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    window.addEventListener("contextmenu", menu);
    return () => {
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []);

  // Many people double-click everything in Windows. The first click did it, and the second would press whatever came under the pointer,
  // such as the cross of the next card, or close the event's box that has just opened.
  useEffect(() => {
    let last = { x: 0, y: 0, at: -DOUBLE_CLICK_MS };
    const near = (e: PointerEvent) => Math.hypot(e.clientX - last.x, e.clientY - last.y) < CLICK_PX;
    const press = (e: PointerEvent) => {
      const second = near(e) && e.timeStamp - last.at < DOUBLE_CLICK_MS;
      // One beside the box only closed it, so the next is the first one there.
      const closes = !second && !!document.querySelector("[role=dialog]") && !(e.target as Element).closest("[role=dialog]");
      last = { x: e.clientX, y: e.clientY, at: closes ? -DOUBLE_CLICK_MS : e.timeStamp };
      if (second) e.stopImmediatePropagation();
    };
    // Let go elsewhere, it was a drag, and the next press can be one from the same place.
    const release = (e: PointerEvent) => void (near(e) || (last.at = -DOUBLE_CLICK_MS));
    const click = (e: MouseEvent) => {
      const on = e.target as Element;
      // The weeks and Undo are pressed several times in a row.
      if (e.detail < 2 || !on.closest("button, summary") || on.closest(".bar")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", release, true);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("click", click, true);
    };
  }, []);

  const was = useRef(desk.status);
  useEffect(() => {
    if (was.current === "updating" && desk.status === "shown") setLanded((n) => n + 1);
    was.current = desk.status;
  }, [desk.status]);

  // The week depends on the calendar's settings, which show here before they are on the desktop.
  const calendar = layout?.items.find((i) => i.item.kind === "calendar");
  const settings = isKind(calendar, "calendar") ? calendar.item : null;
  const looks = JSON.stringify(settings);
  const calendarOpen = !!calendar && view === calendar.id;
  const shownAround = calendarOpen ? around : null;
  useEffect(() => {
    if (!settings) return;
    let live = true;
    const { kind: _kind, ...tool } = settings;
    api.previewWeek(tool, shownAround).then((w) => live && setWeek(w), () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looks, api, state, shownAround]);

  const addNow = useRef(() => {});
  const ready = !!state && !state.firstRun;
  useEffect(() => {
    if (!wanted || !ready) return;
    setWanted(false);
    addNow.current();
  }, [wanted, ready]);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // What had the keyboard's focus may be gone with what it did: the focus then goes to what is open, not back to the start of the window.
  // Not at once: on its way from one thing to the next, for a moment nothing has it.
  const focused = useRef(false);
  useEffect(() => {
    if (document.activeElement !== document.body) focused.current = true;
    if (!focused.current) return;
    const look = setTimeout(() => document.activeElement === document.body && document.querySelector<HTMLElement>(".sidebar [aria-current]")?.focus({ preventScroll: true }));
    return () => clearTimeout(look);
  });

  if (!state || !layout) {
    return (
      <p className="loading" role={desk.problem ? "alert" : "status"}>
        {desk.problem ?? "One moment…"}
      </p>
    );
  }

  const scale = Math.max(0.1, Math.min(room.w / state.screen.w, room.h / state.screen.h));
  const shown = week ?? state.week;
  // Undone, a component is gone, and the desktop shows instead.
  const open = layout.items.find((i) => i.id === view);
  const here: View = open || view === "add" || view === "settings" ? view : "desktop";
  const { calendars } = state.settings;

  const say = (text: string, undo = false, actions?: Toast["actions"]) => setNote({ text, actions, at: undo ? desk.moment : undefined });
  const undo = () => {
    setNote(null);
    void desk.undo();
  };
  /** Opens something. `then` goes with it: on its own, it would come before the change of the stage. */
  const show = (to: View, { isNew = false, connect = false, from = null as typeof dropped, then = () => {} } = {}) => {
    const next = desk.layout!.items.find((i) => i.id === to);
    const change = () => {
      setView(to);
      setSelected(next ? to : null);
      setFresh(isNew ? to : null);
      // A board's name is typed on the board; an icon zone has only its row.
      setNaming(isNew && next?.item.kind === "iconZone" ? to : null);
      setNoRoom(null);
      setDraft(null);
      setOptions(false);
      setConnecting(next?.item.kind === "calendar" && (connect || calendars.length === 0));
      setDropped(from);
      // At the weekend most of a Monday-to-Sunday week is past, so the calendar opens on the next one.
      setAround(next?.item.kind === "calendar" && next.item.week.mode === "thisWeek" && [0, 6].includes(new Date().getDay()) ? addDays(today, 7) : null);
      // A countdown to nothing: what to?
      if (isNew && next?.item.kind === "countdown" && state.counted.length === 0) newDate();
      then();
    };
    const alone = (i?: LayoutItem) => !!i && i.item.kind !== "iconZone";
    if (alone(next) || alone(open)) smoothly(change);
    else change();
  };
  const add = (kind: Kind, from: typeof dropped = null) => {
    const there = ONLY_ONE.includes(kind) && layout.items.find((i) => i.item.kind === kind);
    // There is one calendar component, for all calendars: adding a calendar connects one more to it.
    if (there) return show(there.id, { connect: kind === "calendar", from });
    const made = withNew(kind, layout, state);
    // What there is to add has the place to say so.
    if (!made) return here === "add" || layout.items.length === 0 ? setNoRoom(kind) : show("add", { then: () => setNoRoom(kind) });
    desk.edit(made.layout);
    show(made.id, { isNew: true, connect: !!from, from });
    say(`Added ${A_NEW[kind]}.${made.narrowed ? " The calendar made room for it." : ""}`, true);
  };
  takeIn.current = state.firstRun
    ? null
    : (file) => {
        const type = (file.name.split(".").pop() ?? "").toLowerCase();
        if (type === "ics" || type === "json") return add("calendar", { file, start: "file" });
        // Only a chatbot can read that.
        if (type === "pdf") return add("calendar", { start: "timetable" });
        if (!["png", "jpg", "jpeg", "bmp", "webp"].includes(type)) return say("Backlith takes a calendar file (.ics), or a picture for the background.");
        void readBytes(file)
          .then((bytes) => api.saveBasePicture(bytes, type))
          .then(
            (path) => {
              desk.edit({ ...desk.layout!, base: { kind: "image", path } });
              say("That picture is your background now.", true);
            },
            (e) => say(errorText(e)),
          );
      };
  const remove = (gone: LayoutItem) => {
    desk.edit(without(layout, gone));
    if (view === gone.id) show("desktop");
    setNoRoom(null);
    const { item } = gone;
    const cards = item.kind === "board" ? item.columns.reduce((n, c) => n + c.cards.length, 0) : 0;
    say(
      item.kind === "calendar"
        ? "The calendar is off your desktop. Your events are kept."
        : `Removed “${itemName(gone)}”${cards > 0 ? ` and its ${cards === 1 ? "card" : `${cards} cards`}` : ""}.${item.kind === "iconZone" ? " Its icons stay on your desktop." : item.kind === "countdown" && state.counted.length > 0 ? " Its dates stay in your calendar." : ""}`,
      true,
    );
  };
  const rename = (renamed: LayoutItem, name: string) => {
    setNaming(null);
    const { id, item } = renamed;
    // One without a name goes by its kind's, which isn't to become its own.
    if ("name" in item && name !== itemName(renamed)) desk.edit(withItem(desk.layout!, id, { ...item, name }));
  };

  const today = isoDate(new Date());
  const mine = calendars.find(isMine)?.id ?? null;
  /** Where a new event goes without a press on a day: today, or the first of the later days that are looked at. */
  const firstShown = () => (shown.days[0]?.date > today ? shown.days[0].date : today);
  /** Opens the box for a new event on `date`: the next hour today, once its day has begun, and otherwise 9 am, unless the press gave times or was where all-day events are. */
  const newEvent = (date: string, start: number | null = null, end: number | null = null, beside: Draft["beside"] = null, allDay = false) => {
    const next = new Date().getHours() + 1;
    const from = start ?? (date === today && next >= (settings?.dayStartHour ?? 0) ? Math.min(22, next) : 9) * 60;
    const times = allDay ? { start: "", end: "" } : { start: toTime(from), end: toTime(end ?? Math.min(LAST_MINUTE, from + 60)) };
    openEvent({ calendar: mine, index: null, event: { title: "", date, ...times }, on: date, beside, guessed: start === null && !allDay });
  };
  /** Opens the box for something to count down to. */
  const newDate = () => openEvent({ calendar: mine, index: null, event: { title: "", date: "", start: "", end: "", countdown: true }, on: "", beside: null, guessed: true });
  addNow.current = () => {
    // What is being typed isn't thrown away for it.
    if (draft) return;
    const box = () => (setConnecting(false), newEvent(today));
    if (calendar) show(calendar.id, { then: box });
    else box();
  };
  const openEvent = (next: Draft) => {
    // It opens beside its day, if that is in sight.
    const day = document.querySelector(`.calendar-stage [data-date="${next.on}"]`)?.getBoundingClientRect();
    setNote(null);
    setDraftProblem(null);
    setTyped({ event: next.event, day: next.on });
    setDraft({ ...next, beside: next.beside ?? day ?? null });
  };
  /** The event of Backlith's own that this is. None for one it only reads. */
  const own = ({ calendarId, event }: Pick<Hit, "calendarId" | "event">): Omit<Draft, "beside"> | undefined => {
    const list = event && state.events.find((l) => l.calendarId === calendarId);
    const found = list?.events[event!.index];
    // A trip is opened as a whole, whichever of its days was pressed.
    return found && { calendar: calendarId, index: event!.index, event: found, on: isStay(found) ? found.date : event!.date, timeZone: list!.timeZone };
  };
  /** The same for one that is drawn on the calendar, but not while that is about to show another state. */
  const drawn = (hit: Hit) => (shown.eventsVersion === state.week.eventsVersion ? own(hit) : undefined);
  /** Saves what a change makes of the event's calendar, and of the one it goes to if that is another. Without an `edit` it is deleted. */
  const saveEvent = async (from: Omit<Draft, "beside">, edit: Edit | null, scope: Scope, to = from.calendar) => {
    // A new one has the colour of those that are called the same.
    const alike = from.index === null ? desk.eventsOf(to).find((e) => e.color && e.title.toLowerCase() === edit!.event.title.toLowerCase()) : undefined;
    const { kept, made } = from.index === null ? { kept: [], made: [{ ...(alike && { color: alike.color }), ...edit!.event }] } : change(from.event, from.on, edit, scope);
    const list = desk.eventsOf(from.calendar);
    // Found by what it is, not where it was: the list can have changed since.
    const at = from.index === null ? -1 : list.findIndex((e) => JSON.stringify(e) === JSON.stringify(from.event));
    if (from.index !== null && at < 0) throw "That event isn't there any more.";
    const left = (more = kept) => list.toSpliced(at, 1, ...more);
    await desk.saveEvents(
      from.index === null || to !== from.calendar
        ? [{ calendar: to, events: [...desk.eventsOf(to), ...made] }, ...(from.index === null ? [] : [{ calendar: from.calendar, events: left() }])]
        : [{ calendar: to, events: left([...kept, ...made]) }],
    );
  };
  /** Which of an event's days something was done to: " on Thu 26 only". */
  const which = (from: Omit<Draft, "beside">, scope: Scope) => {
    const day = `${weekdayShort(from.on, locale)} ${dayOfMonth(from.on)}`;
    return !isSeries(from.event) || scope === "all" ? "" : scope === "one" ? ` on ${day} only` : ` from ${day} on`;
  };
  const named = (from: Omit<Draft, "beside">, scope: Scope, title = from.event.title) => `${isSeries(from.event) && scope === "all" ? "every " : ""}“${title}”${which(from, scope)}`;
  /** For what was done to one of many without being asked: the same for all of them. */
  const forAll = (label: string, from: Omit<Draft, "beside">, edit: Edit, said: string): Toast["actions"] =>
    isSeries(from.event)
      ? [
          {
            label,
            run: () =>
              void desk
                .undo()
                .then(() => saveEvent(from, edit, "all"))
                .then(
                  () => say(said, true),
                  (e) => say(errorText(e)),
                ),
          },
        ]
      : undefined;

  /** Puts an event where it was dragged to: one of many by itself, as that is what was seen to move. */
  const moveEvent = async (hit: Hit, date: string, to: Place) => {
    const from = drawn(hit);
    if (!from) return false;
    const { start, end, days } = shift(from.event, to.start - hit.start, endOf(to.end) - to.start - (endOf(hit.end) - hit.start));
    const edit = { event: { ...from.event, start, end }, day: addDays(from.on, daysBetween(date, to.date) + days) };
    try {
      await saveEvent(from, edit, "one");
    } catch (e) {
      say(errorText(e));
      return false;
    }
    const { title } = from.event;
    const longer = to.date === date && to.start === hit.start;
    const only = isSeries(from.event) ? ", only this one" : "";
    say(
      longer ? `“${title}” now ends at ${formatTime(to.end, locale)}${only}.` : `Moved “${title}” to ${whenIs({ ...once(edit.event), date: edit.day }, locale)}${only}.`,
      true,
      forAll(longer ? "Change all" : "Move all", from, edit, `${longer ? "Changed" : "Moved"} every “${title}”.`),
    );
    return true;
  };
  const onSlot = ({ date, start, end, allDay, hit, at }: Slot) => {
    if (!hit) return newEvent(date, start, end, at, allDay);
    const mineThere = drawn(hit);
    if (mineThere) return openEvent({ ...mineThere, beside: at });
    if (hit.event || openBoardOf(hit.calendarId)) return;
    // At another calendar's deadline, the new event gets the usual hour rather than becoming a deadline too.
    sayWhose(hit, allDay, [{ label: "Add my own here", run: () => newEvent(date, allDay ? null : hit.start, !allDay && hit.end > hit.start ? Math.min(LAST_MINUTE, hit.end) : null, at, allDay) }]);
  };
  /** What is due on a day can be a card: then its board opens. */
  const openBoardOf = (id: string) => {
    const board = layout.items.some((i) => i.id === id);
    if (board) show(id);
    return board;
  };
  /** Of an event Backlith only reads: where it is from, and how it can be changed. */
  const sayWhose = ({ calendarId, title, start, end }: Hit, allDay: boolean, actions?: Toast["actions"]) => {
    const source = calendars.find((c) => c.id === calendarId);
    const when = allDay ? "all day" : start === end ? `due ${formatTime(start, locale)}` : formatSpan(start, end, locale);
    // A file has no "there".
    setNote({ text: `“${title}”, ${when}, is from ${source?.name ?? "another calendar"}. ${source && source.kind.kind !== "link" ? "To change it, add that calendar again." : "Change it there."}`, actions });
  };
  /** Opens an event that Up next or Countdown shows. */
  const openShown = (e: ComingEvent, beside: Draft["beside"]) => {
    const found = own(e);
    if (found) return openEvent({ ...found, beside });
    if (openBoardOf(e.calendarId)) return;
    sayWhose({ ...e, start: e.startMinute ?? 0, end: e.endMinute ?? 0, allDay: e.startMinute === null }, e.startMinute === null);
  };
  const stopCounting = async (e: ComingEvent) => {
    const from = own(e);
    if (!from) return;
    try {
      await saveEvent(from, { event: { ...from.event, countdown: countsByItself(from.event) ? false : undefined }, day: from.on }, "all");
      say(`“${e.title}” is off the countdown. It stays in your calendar.`, true);
    } catch (problem) {
      say(errorText(problem));
    }
  };

  /** What there is to add to what is open: the one button that stands out, and what typing begins. */
  const addTo =
    open?.item.kind === "countdown"
      ? { label: "Add a date", title: "Or just type", run: newDate }
      : open?.item.kind === "upNext" || (open?.item.kind === "calendar" && !connecting)
        ? { label: "New event", title: open.item.kind === "calendar" ? "Or drag down a day, or just type" : "Or just type", run: () => newEvent(firstShown()) }
        : null;

  const openCalendar = isKind(open, "calendar") ? open : null;
  const turnTo = (by: 1 | -1) => setAround(turn(around ?? today, openCalendar!.item.week, by));

  keys.current = (e) => {
    // Text fields have their own undo; switches and lists don't, so there Ctrl+Z still takes back the last change.
    if (e.target instanceof Element && e.target.closest("input:not([type=radio], [type=checkbox], [type=color]), textarea, [role=dialog]")) return;
    const key = e.key.toLowerCase();
    if (addTo && key === "n" && e.ctrlKey) {
      e.preventDefault();
      return addTo.run();
    }
    // Whoever just types is typing something new: the box has the focus before the letter arrives, so it is the first one of the title.
    if (addTo && isTyping(e)) return addTo.run();
    // A list takes the arrows itself.
    if (openCalendar && !connecting && (key === "arrowleft" || key === "arrowright") && !(e.target instanceof Element && e.target.closest("select"))) return turnTo(key === "arrowleft" ? -1 : 1);
    if (key === "escape" && options) return setOptions(false);
    if (key === "escape" && here !== "desktop") return show("desktop");
    if (!(e.ctrlKey || e.metaKey) || (key !== "z" && key !== "y")) return;
    e.preventDefault();
    if (key === "y" || e.shiftKey) void desk.redo();
    else undo();
  };

  /** Closes the event's box once its change is saved, or says in it why it can't be. */
  const finish = async (saved: Promise<void>, said: string, actions?: Toast["actions"]) => {
    try {
      await saved;
      setDraft(null);
      say(said, true, actions);
    } catch (e) {
      setDraftProblem(errorText(e));
    }
  };
  const ownCalendars = [
    calendars.find(isMine) ?? { id: null, name: "My events", color: nextColor(calendars.map((c) => c.color)) },
    ...calendars.filter((c) => !isMine(c) && state.events.some((l) => l.calendarId === c.id)),
  ];

  const canvas = (preview = state) => (
    <Canvas
      state={{ ...preview, week: preview === state ? shown : preview.week }}
      layout={layout}
      baseImageUrl={layout.base.kind === "image" ? api.assetUrl(layout.base.path) : undefined}
      onChange={(next) => desk.edit(next)}
      viewScale={scale}
      selectedId={selected}
      onSelect={setSelected}
      onOpen={state.firstRun ? undefined : (id) => show(id)}
      onRemove={(id) => {
        const gone = layout.items.find((i) => i.id === id);
        if (gone) remove(gone);
      }}
      locale={locale}
      iconsFollow={state.firstRun || desk.iconsFollow}
      onOverlap={() => say("It went back, as there is something else there. Make that smaller first.")}
    />
  );

  const frame = (side: ReactNode, bar: ReactNode, scene: ReactNode, hint?: string) => (
    <div className="planner">
      <div className="side">{side}</div>
      <main className="stage" style={{ "--room": `${Math.max(320, room.h)}px` } as CSSProperties}>
        {!state.firstRun && <h1 className="unseen">{open ? itemName(open) : here === "add" ? "Add a component" : here === "settings" ? "Settings" : "My desktop"}</h1>}
        <header className="bar">{bar}</header>
        <div className="scene">
          {scene}
          {hint && <p className="hint">{hint}</p>}
        </div>
      </main>
      {note && (note.at === undefined || note.at === desk.moment) && desk.status !== "failed" && (
        <ToastBar toast={{ text: note.text, actions: [...(note.actions ?? []).map(({ label, run }) => ({ label, run: () => (setNote(null), run()) })), ...(note.at === undefined ? [] : [{ label: "Undo", run: undo }])] }} onDismiss={dismiss} />
      )}
      {desk.status === "failed" && !state.firstRun && (
        <div className="toast" role="alert">
          <span>That isn't on your desktop yet: {desk.problem}</span>
          <button type="button" className="btn quiet" onClick={() => void desk.flush()}>
            Try again
          </button>
        </div>
      )}
      {draft && (
        <EventCard
          key={JSON.stringify([draft.calendar, draft.index, draft.on, draft.event])}
          draft={draft}
          calendars={ownCalendars}
          counting={layout.items.some((i) => i.item.kind === "countdown")}
          locale={locale}
          problem={draftProblem}
          onChange={setTyped}
          onSave={(edit, calendar, scope, asked) =>
            void finish(
              saveEvent(draft, edit, scope, calendar),
              draft.index === null ? `Added “${edit.event.title}”.` : `Changed ${named(draft, scope, edit.event.title)}.`,
              asked || scope !== "one" ? undefined : forAll("Change all", draft, edit, `Changed every “${edit.event.title}”.`),
            )
          }
          onDelete={(scope) => void finish(saveEvent(draft, null, scope), `Deleted ${named(draft, scope)}.`)}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );

  if (state.firstRun) {
    const example = { ...state, week: sampleWeek(shown, settings?.week.fullDayMinutes ?? 480), settings: { ...state.settings, calendars: [SAMPLE_CALENDAR] } };
    return frame(
      <Welcome
        desk={desk}
        onStart={() => {
          const first = desk.layout!.items.find((i) => i.item.kind === "calendar") ?? desk.layout!.items.find((i) => i.item.kind === "board");
          show(first?.id ?? "desktop");
          say("It's on your desktop. Change something here, and it changes there.");
        }}
      />,
      null,
      canvas(example),
      settings ? "Your screen, with made-up events" : "Your screen",
    );
  }

  const openBoard = isKind(open, "board") ? open : null;
  const openZone = isKind(open, "iconZone") ? open : null;
  const openNote = isKind(open, "note") ? open : null;
  const weekly = settings?.week.mode === "thisWeek" || (settings?.week.days === 7 && settings.week.showWeekend);
  const [firstDay, lastDay] = [shown.days[0]?.date ?? today, shown.days.at(-1)?.date ?? today];

  const details = openZone ? (
    <ZoneDetails key={openZone.id} desk={desk} open={openZone} />
  ) : here === "settings" ? (
    <SettingsDetails desk={desk} api={api} onDone={say} />
  ) : here === "add" || layout.items.length === 0 ? (
    <AddDetails onAdd={add} noRoom={noRoom} />
  ) : options && openCalendar ? (
    <CalendarDetails
      desk={desk}
      api={api}
      open={openCalendar}
      locale={locale}
      onConnect={() => {
        setOptions(false);
        setConnecting(true);
      }}
      onEvent={(next) => openEvent({ ...next, beside: null })}
      onSaid={(said) => say(said, true)}
    />
  ) : null;
  // What fails is told where it can be seen, as the options it is in are closed.
  const silent = calendars.find((c) => c.enabled && state.sources.some((s) => s.id === c.id && !s.ok));
  const trouble = calendar && silent ? { id: calendar.id, what: `${silent.name}: ${state.sources.find((s) => s.id === silent.id)!.message}` } : null;

  // From the change itself on, not only once it is on its way.
  const going = desk.status === "shown" && desk.dirty ? "updating" : desk.status;
  const bar = (
    <>
      {openCalendar && !connecting && (
        <div className="weeks" role="group" aria-label={weekly ? "Which week" : "Which days"}>
          <PickDay day={around ?? today} label="Go to a day" title="Go to a day" onPick={(day) => setAround(day || null)}>
            <span aria-live="polite">{rangeLabel(firstDay, lastDay, locale)}</span>
          </PickDay>
          <button type="button" className="btn quiet square" aria-label={weekly ? "Earlier week" : "Earlier days"} onClick={() => turnTo(-1)}>
            <Icon glyph={GLYPH.chevronLeft} />
          </button>
          <button type="button" className="btn quiet square" aria-label={weekly ? "Later week" : "Later days"} onClick={() => turnTo(1)}>
            <Icon glyph={GLYPH.chevronRight} />
          </button>
          {around !== null && (
            <button type="button" className="btn quiet" onClick={() => setAround(null)}>
              Today
            </button>
          )}
        </div>
      )}
      <span className="spring" />
      {state.settings.paused ? (
        <button type="button" className="btn" onClick={() => void api.resume().catch((e) => say(errorText(e))).then(() => desk.reload())}>
          Backlith is off. Switch it on
        </button>
      ) : going !== "shown" ? (
        <span className="status">{going === "failed" ? "Not on your desktop yet" : "Updating your desktop"}</span>
      ) : (
        // Said for a moment each time a change has landed, and then there is nothing to say.
        landed > 0 && (
          <span key={landed} className="status landed">
            On your desktop
          </span>
        )
      )}
      {desk.canUndo && (
        <button type="button" className="btn quiet square" aria-label="Undo" title="Undo (Ctrl+Z)" onClick={undo}>
          <Icon glyph={GLYPH.undo} />
        </button>
      )}
      {desk.canRedo && (
        <button type="button" className="btn quiet square" aria-label="Redo" title="Redo (Ctrl+Y)" onClick={() => void desk.redo()}>
          <Icon glyph={GLYPH.redo} />
        </button>
      )}
      {addTo && (
        <button type="button" className="btn main" title={addTo.title} onClick={addTo.run}>
          {addTo.label}
        </button>
      )}
    </>
  );

  const scene =
    openCalendar && connecting ? (
      <Connect
        // A new page for what is dropped while it is open.
        key={dropped ? `${dropped.start} ${dropped.file?.name} ${dropped.file?.lastModified}` : ""}
        api={api}
        start={dropped?.start}
        file={dropped?.file}
        color={nextColor(calendars.map((c) => c.color))}
        first={calendars.length === 0}
        onSkip={() => setConnecting(false)}
        onDone={(said) => {
          setConnecting(false);
          say(said);
          void desk.reload();
        }}
      />
    ) : openCalendar ? (
      <CalendarStage settings={openCalendar.item} week={shown} calendars={calendars} width={room.w} height={Math.max(320, room.h)} locale={locale} slot={draft && !draft.timeZone && typed?.event.start && typed.event.end ? { date: typed.day, start: toMinute(typed.event.start), end: toMinute(typed.event.end) } : null} onSlot={onSlot} onMove={moveEvent} />
    ) : openBoard ? (
      <BoardEditor
        key={openBoard.id}
        board={openBoard.item}
        isNew={fresh === openBoard.id}
        locale={locale}
        onChange={(board, key, said) => {
          desk.edit(withItem(desk.layout!, openBoard.id, { ...board, kind: "board" }), key && `${openBoard.id} ${key}`);
          if (said) say(said, true);
        }}
      />
    ) : openNote ? (
      <NoteEditor key={openNote.id} note={openNote.item} onChange={(next, key) => desk.edit(withItem(desk.layout!, openNote.id, { ...next, kind: "note" }), `${openNote.id} ${key}`)} onDone={() => show("desktop")} />
    ) : open?.item.kind === "upNext" || open?.item.kind === "countdown" ? (
      <ShownEvents kind={open.item.kind} events={open.item.kind === "upNext" ? state.coming : state.counted} colors={colorsOf(calendars)} locale={locale} onOpen={openShown} onRemove={(e) => void stopCounting(e)}>
        {/* While a date is being added, the box says what to do. */}
        {draft ? null : open.item.kind === "countdown" ? (
          <p>Deadlines show here by themselves. For an exam or a trip, add its date.</p>
        ) : calendars.length > 0 ? (
          <p>There is nothing in the next 7 days.</p>
        ) : (
          <>
            <p>This shows what is in your calendars. There are none here yet.</p>
            <button type="button" className="btn" onClick={() => add("calendar")}>
              Connect a calendar
            </button>
          </>
        )}
      </ShownEvents>
    ) : (
      canvas()
    );

  return frame(
    <Sidebar items={layout.items} view={here} selected={selected} naming={naming} trouble={trouble} options={openCalendar ? options : null} onOpen={(to) => show(to)} onOptions={() => setOptions(!options)} onNaming={(item) => setNaming(item.id)} onRename={rename} onRemove={remove}>
      {details}
    </Sidebar>,
    bar,
    scene,
  );

  function dismiss() {
    setNote(null);
  }
}
