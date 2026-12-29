// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the sidebar with everything there is, and the stage with
// what is open. At first that is the user's own desktop, where a click on a
// component opens it. The calendar or a board then has the stage to itself.
// Every change goes onto the real desktop by itself (see desk.ts). Whatever
// isn't needed right now stays out of sight: options until they are asked for,
// Undo until there is something to undo.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { api as realApi, type Api } from "../api";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { WeekView } from "../generated/WeekView";
import { formatTime, rangeLabel } from "../render/format";
import { BoardEditor } from "./BoardEditor";
import { CalendarStage, type Hit, type Place, type Slot } from "./CalendarStage";
import { Canvas } from "./Canvas";
import { Connect } from "./Connect";
import { Desk, errorText } from "./desk";
import { AddDetails, CalendarDetails, isKind, SettingsDetails, ZoneDetails } from "./Details";
import { EventCard, type Draft } from "./EventCard";
import { addDays, daysBetween, happensOn, isoDate, LAST_MINUTE, MY_EVENTS_FILE, toMinute, toTime, whenIs } from "./events";
import { itemName, withItem, withNew, without, type Kind } from "./kinds";
import { nextColor } from "./palette";
import { SAMPLE_CALENDAR, sampleWeek } from "./sample";
import { Sidebar, type View } from "./Sidebar";
import { GLYPH, Icon, ToastBar, type Toast } from "./ui";
import { CLICK_PX } from "./usePointerDrag";
import { Welcome } from "./Welcome";

// The window's parts around what is on the stage, in CSS px (planner.css).
const SIDE_PX = 248;
const BAR_PX = 64;
const PAD_PX = 32;
/** Windows' own time for a double-click. */
const DOUBLE_CLICK_MS = 500;
/** How far ahead the calendar can look. */
const MAX_DAYS_AHEAD = 56;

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
  /** Whether the open calendar's options show. */
  const [options, setOptions] = useState(false);
  /** The open calendar can look at later days, this many screens on. The desktop always shows its own. */
  const [ahead, setAhead] = useState(0);
  const [noRoom, setNoRoom] = useState<Kind | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** The event in the box as it is being changed, to mark on the calendar. */
  const [typed, setTyped] = useState<PlannedEvent | null>(null);
  const [draftProblem, setDraftProblem] = useState<string | null>(null);
  /** `at` ties a note's Undo to its step: once another is made, the note is out of date. */
  const [note, setNote] = useState<(Toast & { at?: number }) | null>(null);
  const [week, setWeek] = useState<WeekView | null>(null);
  /** Counts the changes that reached the desktop while the window was open, to say so each time. */
  const [landed, setLanded] = useState(0);
  const room = useRoom();
  const { state, layout } = desk;

  useEffect(() => void desk.reload(), [desk]);

  useEffect(() => {
    const listeners = [
      // Backlith can go off by itself (the wallpaper was changed outside it) or from the tray: show it at once.
      api.onPausedChanged(() => void desk.reload()),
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

  // Files can be dropped onto the page for adding a calendar. Anywhere else, the web view would open them in place of the planner.
  // Its own menu for the right button, with Refresh and Print, only helps in a text field, where it can paste.
  useEffect(() => {
    const menu = (e: MouseEvent) => void ((e.target as Element).closest("input, textarea") || e.preventDefault());
    const over = (e: DragEvent) => {
      if ((e.target as Element).closest(".drop")) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", over);
    window.addEventListener("contextmenu", menu);
    return () => {
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", over);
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
  const shownAhead = calendarOpen ? ahead : 0;
  useEffect(() => {
    if (!settings) return;
    let live = true;
    const { kind: _kind, ...tool } = settings;
    api.previewWeek(tool, shownAhead).then((w) => live && setWeek(w), () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looks, api, state, shownAhead]);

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

  const say = (text: string, undo = false) => setNote({ text, at: undo ? desk.moment : undefined });
  const undo = () => {
    setNote(null);
    void desk.undo();
  };
  const show = (to: View, isNew = false, connect = false) => {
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
      // At the weekend most of a Monday-to-Sunday week is past, so the calendar opens on the next one.
      setAhead(next?.item.kind === "calendar" && next.item.week.mode === "thisWeek" && [0, 6].includes(new Date().getDay()) ? 1 : 0);
    };
    const alone = (i?: LayoutItem) => i?.item.kind === "calendar" || i?.item.kind === "board";
    if (alone(next) || alone(open)) smoothly(change);
    else change();
  };
  const add = (kind: Kind) => {
    // There is one calendar component, for all calendars: adding a calendar connects one more to it.
    if (kind === "calendar" && calendar) return show(calendar.id, false, true);
    const made = withNew(kind, layout, state);
    if (!made) return setNoRoom(kind);
    desk.edit(made.layout);
    show(made.id, true);
    say(`Added ${kind === "iconZone" ? "an icon zone" : `a ${kind}`}.${made.narrowed ? " The calendar made room for it." : ""}`, true);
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
        : `Removed “${itemName(gone)}”${cards > 0 ? ` and its ${cards === 1 ? "card" : `${cards} cards`}` : ""}.${item.kind === "iconZone" ? " Its icons stay on your desktop." : ""}`,
      true,
    );
  };
  const rename = ({ id, item }: LayoutItem, name: string) => {
    setNaming(null);
    if (item.kind !== "calendar" && name !== item.name) desk.edit(withItem(desk.layout!, id, { ...item, name }));
  };

  const today = isoDate(new Date());
  /** Opens the box for a new event on `date`: the next hour today, once its day has begun, and otherwise 9 am, unless the press gave times. */
  const newEvent = (date: string, start: number | null = null, end: number | null = null, beside: Draft["beside"] = null) => {
    const next = new Date().getHours() + 1;
    const from = start ?? (date === today && next >= (settings?.dayStartHour ?? 0) ? Math.min(22, next) : 9) * 60;
    openEvent({ index: null, event: { title: "", date, start: toTime(from), end: toTime(end ?? Math.min(LAST_MINUTE, from + 60)) }, beside });
  };
  const openEvent = (next: Draft) => {
    // It opens beside its day, if that is in sight.
    const day = document.querySelector(`.calendar-stage [data-date="${next.event.date}"]`)?.getBoundingClientRect();
    setNote(null);
    setDraftProblem(null);
    setTyped(next.event);
    setDraft({ ...next, beside: next.beside ?? day ?? null });
  };
  const saveEvents = async (list: PlannedEvent[], said: string) => {
    try {
      await desk.saveEvents(list);
      setDraft(null);
      say(said, true);
    } catch (e) {
      setDraftProblem(errorText(e));
    }
  };
  const mine = calendars.find((c) => c.kind.kind === "schedule" && c.kind.file === MY_EVENTS_FILE);
  /** Which of the user's own events is drawn there; -1 for another calendar's. */
  const indexOf = (hit: Hit, date: string) => (hit.calendarId === mine?.id ? desk.events.findIndex((e) => happensOn(e, date) && e.title === hit.title && toMinute(e.start) === hit.start && toMinute(e.end) === hit.end) : -1);
  /** Puts one of them where it was dragged to, with all its repeats. */
  const moveEvent = async (hit: Hit, date: string, to: Place) => {
    const index = indexOf(hit, date);
    if (index < 0) return false;
    const event = desk.events[index];
    // Every day has one already, so there only the time changes.
    // shortcut: one on the 31st, dragged in a shorter month, can stay on that month's last day. Counting from the day it is on would mend it.
    const by = event.repeat === "daily" ? 0 : daysBetween(date, to.date);
    if (by === 0 && to.start === hit.start && to.end === hit.end) {
      say(`“${event.title}” is on every day already.`);
      return false;
    }
    const moved = { ...event, date: addDays(event.date, by), start: toTime(to.start), end: toTime(to.end), ...(event.until && { until: addDays(event.until, by) }) };
    try {
      await desk.saveEvents(desk.events.with(index, moved));
    } catch (e) {
      say(errorText(e));
      return false;
    }
    say(by === 0 && to.start === hit.start ? `“${event.title}” now ends at ${formatTime(to.end, locale)}.` : `Moved “${event.title}” to ${whenIs(moved, locale)}.`, true);
    return true;
  };
  const onSlot = ({ date, start, end, hit, at }: Slot) => {
    if (!hit) return newEvent(date, start, end, at);
    const index = indexOf(hit, date);
    if (index >= 0) return openEvent({ index, event: desk.events[index], beside: at });
    const source = calendars.find((c) => c.id === hit.calendarId);
    const when = hit.start === hit.end ? `due ${formatTime(hit.start, locale)}` : `${formatTime(hit.start, locale)} – ${formatTime(hit.end % 1440, locale)}`;
    setNote({
      // A file, or a chatbot's answer, has no "there".
      text: `“${hit.title}”, ${when}, is from ${source?.name ?? "another calendar"}. ${source && source.kind.kind !== "link" ? "To change it, add that calendar again." : "Change it there."}`,
      // At another calendar's deadline, the new event gets the usual hour rather than becoming a deadline too.
      action: { label: "Add my own here", run: () => newEvent(date, hit.start, hit.end > hit.start ? Math.min(LAST_MINUTE, hit.end) : null, at) },
    });
  };

  keys.current = (e) => {
    // Text fields have their own undo; switches and lists don't, so there Ctrl+Z still takes back the last change.
    if (e.target instanceof Element && e.target.closest("input:not([type=radio], [type=checkbox], [type=color]), textarea, [role=dialog]")) return;
    const key = e.key.toLowerCase();
    if (key === "escape" && options) return setOptions(false);
    if (key === "escape" && here !== "desktop") return show("desktop");
    if (!(e.ctrlKey || e.metaKey) || (key !== "z" && key !== "y")) return;
    e.preventDefault();
    if (key === "y" || e.shiftKey) void desk.redo();
    else undo();
  };

  const canvas = (preview = state) => (
    <Canvas
      state={{ ...preview, week: preview === state ? shown : preview.week }}
      layout={layout}
      baseImageUrl={layout.base.kind === "image" ? api.assetUrl(layout.base.path) : undefined}
      onChange={(next) => desk.edit(next)}
      viewScale={scale}
      selectedId={selected}
      onSelect={setSelected}
      onOpen={state.firstRun ? undefined : show}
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
      {note && (note.at === undefined || note.at === desk.moment) && desk.status !== "failed" && <ToastBar toast={{ text: note.text, action: note.at === undefined ? note.action && { ...note.action, run: () => (setNote(null), note.action!.run()) } : { label: "Undo", run: undo } }} onDismiss={dismiss} />}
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
          key={JSON.stringify([draft.index, draft.event])}
          draft={draft}
          problem={draftProblem}
          onChange={setTyped}
          onSave={(event) => void saveEvents(draft.index === null ? [...desk.events, event] : desk.events.map((e, i) => (i === draft.index ? event : e)), `${draft.index === null ? "Added" : "Changed"} “${event.title}”.`)}
          onDelete={() => void saveEvents(desk.events.filter((_, i) => i !== draft.index), `Deleted “${draft.event.title}”.`)}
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

  const openCalendar = isKind(open, "calendar") ? open : null;
  const openBoard = isKind(open, "board") ? open : null;
  const openZone = isKind(open, "iconZone") ? open : null;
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
      onEvent={(e) => openEvent({ index: desk.events.indexOf(e), event: e, beside: null })}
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
          <span aria-live="polite">{rangeLabel(firstDay, lastDay, locale)}</span>
          {ahead > 0 && (
            <button type="button" className="btn quiet square" aria-label={weekly ? "Earlier week" : "Earlier days"} onClick={() => setAhead(ahead - 1)}>
              <Icon glyph={GLYPH.chevronLeft} />
            </button>
          )}
          <button type="button" className="btn quiet square" aria-label={weekly ? "Later week" : "Later days"} disabled={(ahead + 1) * (weekly ? 7 : shown.days.length) > MAX_DAYS_AHEAD} onClick={() => setAhead(ahead + 1)}>
            <Icon glyph={GLYPH.chevronRight} />
          </button>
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
      {openCalendar && !connecting && (
        <button type="button" className="btn main" title="Or drag down a day" onClick={() => newEvent(ahead > 0 ? firstDay : today)}>
          New event
        </button>
      )}
    </>
  );

  const scene =
    openCalendar && connecting ? (
      <Connect
        api={api}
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
      <CalendarStage settings={openCalendar.item} week={shown} calendars={calendars} width={room.w} height={Math.max(320, room.h)} locale={locale} mine={mine?.id} slot={draft && typed && typed.start && typed.end ? { date: typed.date, start: toMinute(typed.start), end: toMinute(typed.end) } : null} onSlot={onSlot} onMove={moveEvent} />
    ) : openBoard ? (
      <BoardEditor
        key={openBoard.id}
        board={openBoard.item}
        isNew={fresh === openBoard.id}
        onChange={(board, key, said) => {
          desk.edit(withItem(desk.layout!, openBoard.id, { ...board, kind: "board" }), key && `${openBoard.id} ${key}`);
          if (said) say(said, true);
        }}
      />
    ) : (
      canvas()
    );

  return frame(
    <Sidebar items={layout.items} view={here} selected={selected} naming={naming} trouble={trouble} options={openCalendar ? options : null} onOpen={show} onOptions={() => setOptions(!options)} onNaming={(item) => setNaming(item.id)} onRename={rename} onRemove={remove}>
      {details}
    </Sidebar>,
    bar,
    scene,
  );

  function dismiss() {
    setNote(null);
  }
}
