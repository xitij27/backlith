// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the sidebar with everything there is, and the stage with
// what is open. At first that is the user's own desktop, where a click on a
// component opens it. The calendar or a board then has the stage to itself.
// Every change goes onto the real desktop by itself (see desk.ts).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { api as realApi, type Api } from "../api";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { WeekView } from "../generated/WeekView";
import { formatTime, rangeLabel } from "../render/format";
import { BoardEditor } from "./BoardEditor";
import { CalendarStage, type Slot } from "./CalendarStage";
import { isList } from "./cards";
import { Canvas } from "./Canvas";
import { Connect } from "./Connect";
import { Desk, errorText } from "./desk";
import { BackgroundDetails, BoardDetails, CalendarDetails, DesktopDetails, isKind, SettingsDetails, ZoneDetails } from "./Details";
import { EventCard, type Draft } from "./EventCard";
import { happensOn, isoDate, LAST_MINUTE, MY_EVENTS_FILE, toMinute, toTime } from "./events";
import { itemName, withItem, withNew, without, type Kind } from "./kinds";
import { nextColor } from "./palette";
import { SAMPLE_CALENDAR, sampleWeek } from "./sample";
import { Sidebar, type View } from "./Sidebar";
import { GLYPH, Icon, ToastBar, type Toast } from "./ui";
import { Welcome } from "./Welcome";

// The window's parts around what is on the stage, in CSS px (planner.css).
const SIDE_PX = 320;
const BAR_PX = 64;
const FLOOR_PX = 64;
const PAD_PX = 32;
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
    return { w: (root.clientWidth || 1280) - SIDE_PX - 2 * PAD_PX, h: (root.clientHeight || 800) - BAR_PX - FLOOR_PX };
  }, []);
  const [room, setRoom] = useState(measure);
  useLayoutEffect(() => {
    const onResize = () => setRoom(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);
  return room;
}

/** Many people double-click everything in Windows. The first click did it, and the second would press whatever came under the pointer, such as Remove. */
const ignoreSecondClick = (e: React.MouseEvent) => {
  if (e.detail < 2 || !(e.target as Element).closest("button")) return;
  e.preventDefault();
  e.stopPropagation();
};

export function Planner({ api = realApi, locale }: { api?: Api; locale?: string }) {
  const [desk] = useState(() => new Desk(api));
  useSyncExternalStore(desk.subscribe, desk.snapshot);
  const [view, setView] = useState<View>("desktop");
  /** Marked on the preview and in the sidebar: the last one pressed or reached by keyboard. */
  const [selected, setSelected] = useState<string | null>(null);
  /** Just added, so its name is the first thing to type. */
  const [fresh, setFresh] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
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
  const [lit, setLit] = useState(0);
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
  useEffect(() => {
    const over = (e: DragEvent) => {
      if ((e.target as Element).closest(".drop")) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", over);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", over);
    };
  }, []);

  // The light behind the stage swells once a change has reached the desktop.
  const was = useRef(desk.status);
  useEffect(() => {
    if (was.current === "updating" && desk.status === "shown") setLit((n) => n + 1);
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
  const focused = useRef(false);
  useEffect(() => {
    if (document.activeElement !== document.body) focused.current = true;
    else if (focused.current) document.querySelector<HTMLElement>(".sidebar [aria-current]")?.focus({ preventScroll: true });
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
  const here: View = open || view === "background" || view === "settings" ? view : "desktop";
  const { calendars } = state.settings;

  const say = (text: string, undo = false) => setNote({ text, at: undo ? desk.moment : undefined });
  const undo = () => {
    setNote(null);
    void desk.undo();
  };
  const show = (to: View, isNew = false) => {
    const next = desk.layout!.items.find((i) => i.id === to);
    const change = () => {
      setView(to);
      setSelected(next ? to : null);
      setFresh(isNew ? to : null);
      setNoRoom(null);
      setDraft(null);
      setConnecting(next?.item.kind === "calendar" && calendars.length === 0);
      // At the weekend most of a Monday-to-Sunday week is past, so the calendar opens on the next one.
      setAhead(next?.item.kind === "calendar" && next.item.week.mode === "thisWeek" && [0, 6].includes(new Date().getDay()) ? 1 : 0);
    };
    const alone = (i?: LayoutItem) => i?.item.kind === "calendar" || i?.item.kind === "board";
    if (alone(next) || alone(open)) smoothly(change);
    else change();
  };
  const add = (kind: Kind) => {
    const made = withNew(kind, layout, state);
    if (!made) return setNoRoom(kind);
    desk.edit(made.layout);
    show(made.id, true);
    say(`Added ${kind === "iconZone" ? "an icon zone" : `a ${kind}`}.${made.narrowed ? " The calendar made room for it." : ""}`, true);
  };
  const remove = (gone: LayoutItem) => {
    desk.edit(without(layout, gone));
    show("desktop");
    say(`Removed ${gone.item.kind === "calendar" ? "the calendar" : `“${itemName(gone)}”`}.`, true);
  };

  const today = isoDate(new Date());
  /** Opens the box for a new event on `date`: the next hour today, 9 am on other days, unless the press gave times. */
  const newEvent = (date: string, start: number | null = null, end: number | null = null, beside: Draft["beside"] = null) => {
    const from = start ?? (date === today ? Math.min(22, new Date().getHours() + 1) : 9) * 60;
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
  const onSlot = ({ date, start, end, hit, at }: Slot) => {
    if (!hit) return newEvent(date, start, end, at);
    if (hit.calendarId === mine?.id) {
      const index = desk.events.findIndex((e) => happensOn(e, date) && e.title === hit.title && toMinute(e.start) === hit.start && toMinute(e.end) === hit.end);
      if (index >= 0) return openEvent({ index, event: desk.events[index], beside: at });
    }
    const from = calendars.find((c) => c.id === hit.calendarId)?.name ?? "another calendar";
    const when = hit.start === hit.end ? `due ${formatTime(hit.start, locale)}` : `${formatTime(hit.start, locale)} – ${formatTime(hit.end % 1440, locale)}`;
    setNote({
      text: `“${hit.title}”, ${when}, is from ${from}. Change it there.`,
      // At another calendar's deadline, the new event gets the usual hour rather than becoming a deadline too.
      action: { label: "Add my own here", run: () => newEvent(date, hit.start, hit.end > hit.start ? Math.min(LAST_MINUTE, hit.end) : null, at) },
    });
  };

  keys.current = (e) => {
    // Text fields have their own undo; switches and lists don't, so there Ctrl+Z still takes back the last change.
    if (e.target instanceof Element && e.target.closest("input:not([type=radio], [type=checkbox], [type=color]), textarea, [role=dialog]")) return;
    const key = e.key.toLowerCase();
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

  const undoable = (
    <>
      <button type="button" className="btn quiet square" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!desk.canUndo} onClick={undo}>
        <Icon glyph={GLYPH.undo} />
      </button>
      <button type="button" className="btn quiet square" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!desk.canRedo} onClick={() => void desk.redo()}>
        <Icon glyph={GLYPH.redo} />
      </button>
    </>
  );
  const frame = (side: ReactNode, bar: ReactNode, scene: ReactNode, hint: ReactNode) => (
    <div className="planner">
      <div className="side" onClickCapture={ignoreSecondClick}>
        {side}
      </div>
      <main className="stage" style={{ "--room": `${Math.max(320, room.h)}px` } as CSSProperties}>
        <header className="bar">{bar}</header>
        <div className="scene">
          {lit > 0 && <span key={lit} className="swell" aria-hidden="true" />}
          {scene}
        </div>
        <p className="floor">{hint}</p>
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
          say("It's on your desktop. What you change here shows there straight away.");
        }}
      />,
      null,
      canvas(example),
      settings ? "This is your screen. The events are only an example." : "This is your screen.",
    );
  }

  const openCalendar = isKind(open, "calendar") ? open : null;
  const openBoard = isKind(open, "board") ? open : null;
  const openZone = isKind(open, "iconZone") ? open : null;
  const weekly = settings?.week.mode === "thisWeek" || (settings?.week.days === 7 && settings.week.showWeekend);
  const timed = settings?.style === "timeGrid" && shown.days.length <= 7;
  const [firstDay, lastDay] = [shown.days[0]?.date ?? today, shown.days.at(-1)?.date ?? today];

  const details = openCalendar ? (
    <CalendarDetails desk={desk} api={api} open={openCalendar} locale={locale} onConnect={() => setConnecting(true)} onEvent={(e) => openEvent({ index: desk.events.indexOf(e), event: e, beside: null })} onRemove={() => remove(openCalendar)} />
  ) : openBoard ? (
    <BoardDetails desk={desk} open={openBoard} onSaid={(said) => say(said, true)} onRemove={() => remove(openBoard)} />
  ) : openZone ? (
    <ZoneDetails key={openZone.id} desk={desk} open={openZone} isNew={fresh === openZone.id} onRemove={() => remove(openZone)} />
  ) : here === "background" ? (
    <BackgroundDetails desk={desk} api={api} />
  ) : here === "settings" ? (
    <SettingsDetails desk={desk} api={api} onDone={say} />
  ) : (
    <DesktopDetails desk={desk} onAdd={add} noRoom={noRoom} />
  );

  // From the change itself on, not only once it is on its way.
  const going = desk.status === "shown" && desk.dirty ? "updating" : desk.status;
  const bar = (
    <>
      {openCalendar && !connecting && (
        <>
          <button type="button" className="btn main" onClick={() => newEvent(ahead > 0 ? firstDay : today)}>
            <Icon glyph={GLYPH.add} />
            New event
          </button>
          <div className="weeks" role="group" aria-label={weekly ? "Which week" : "Which days"}>
            <button type="button" className="btn quiet square" aria-label={weekly ? "Earlier week" : "Earlier days"} disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}>
              <Icon glyph={GLYPH.chevronLeft} />
            </button>
            <button type="button" className="btn quiet square" aria-label={weekly ? "Later week" : "Later days"} disabled={(ahead + 1) * (weekly ? 7 : shown.days.length) > MAX_DAYS_AHEAD} onClick={() => setAhead(ahead + 1)}>
              <Icon glyph={GLYPH.chevronRight} />
            </button>
            <span aria-live="polite">{rangeLabel(firstDay, lastDay, locale)}</span>
          </div>
        </>
      )}
      <span className="spring" />
      {state.settings.paused ? (
        <button type="button" className="btn" onClick={() => void api.resume().catch((e) => say(errorText(e))).then(() => desk.reload())}>
          Backlith is off. Switch it on
        </button>
      ) : (
        <span className="status" data-state={going}>
          {going === "failed" ? "Not on your desktop yet" : going === "updating" ? "Updating your desktop" : "Your desktop is up to date"}
        </span>
      )}
      {undoable}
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
      <CalendarStage settings={openCalendar.item} week={shown} calendars={calendars} width={room.w} height={Math.max(320, room.h)} locale={locale} slot={draft && typed && typed.start && typed.end ? { date: typed.date, start: toMinute(typed.start), end: toMinute(typed.end) } : null} onSlot={onSlot} />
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

  const several = layout.items.filter((i) => i.item.kind === "iconZone").length > 1;
  const hint =
    openCalendar && connecting
      ? null
      : openCalendar
        ? `${timed ? "Drag down a day" : "Click a day"} to add an event, or click one of yours to change it.${ahead > 0 ? ` Your desktop shows ${weekly ? "this week" : "today first"}; these come up in their turn.` : ""}`
        : openBoard
          ? isList(openBoard.item)
            ? "Tick a card when it's done, and it goes. Click it to change it, or drag it up or down."
            : "Tick a card when it's done, click it to change it, or drag it to another column."
          : openZone
            ? several && desk.iconsFollow
              ? "Drag icons from one zone to another."
              : `Drag the zone to move it, or an edge to resize it.${desk.iconsFollow ? " Your icons come along." : ""}`
            : layout.items.length === 0
              ? "Nothing here yet. Add something on the left."
              : "Click anything to open it. Drag it to move it, or drag an edge to resize it.";

  const add_ = () => {
    show("desktop");
    // The list of what can be added is at the bottom of the sidebar then; bring it to the eye and the keyboard.
    setTimeout(() => document.querySelector<HTMLElement>(".kinds button")?.focus(), 0);
  };
  return frame(
    <Sidebar items={layout.items} view={here} selected={selected} onOpen={show} onAdd={add_}>
      {details}
    </Sidebar>,
    bar,
    scene,
    hint,
  );

  function dismiss() {
    setNote(null);
  }
}
