// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the command bar, the stage, and the pane. The pane lists
// the components on the desktop, and it is the only way around: on the list,
// the stage is the whole screen, to move and resize them; with a calendar or a
// board open, it is that one alone, to add events or cards. On first run the
// pane leads through setup steps that end on Apply.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { flushSync } from "react-dom";
import { api as realApi, type Api } from "../api";
import type { ApplyResult } from "../generated/ApplyResult";
import type { BoardColumn } from "../generated/BoardColumn";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { PlannerState } from "../generated/PlannerState";
import type { WeekView } from "../generated/WeekView";
import { toPx } from "../render/geometry";
import { ApplyBar, AutoArrangeDialog } from "./ApplyBar";
import { BoardStage } from "./BoardStage";
import { CalendarStage, type Slot } from "./CalendarStage";
import { Canvas } from "./Canvas";
import { CardDialog, type CardDraft } from "./CardDialog";
import { cardsOf, putCard, withCards, type CardSpot } from "./cards";
import { EventDialog, happensOn, isoDate, LAST_MINUTE, MY_EVENTS_FILE, toMinute, toTime, type Draft } from "./EventDialog";
import { collides } from "./geometry";
import type { SelectHow } from "./ItemFrame";
import { SidePanel, STEPS, type Page } from "./SidePanel";
import { calendarName, type LinkDraft } from "./SourcesPanel";
import { SAMPLE_CALENDAR, sampleWeek } from "./sample";
import { nextColor } from "./palette";
import { dayOfMonth, formatTime, rangeLabel, weekdayShort } from "../render/format";
import { Dialog, GLYPH, Icon, Note, Steps } from "./ui";
import { itemName } from "./kinds";

// The window's parts around the preview, in CSS px (fluent.css's shell).
const PANE_PX = 380;
const BAR_PX = 56;
const PAD_PX = 24;
const CAPTION_PX = 52; // the 12 px gap and a caption of up to two lines
const WEEKS_PX = 44; // the week stepper above the calendar, and its gap
/** How far ahead the calendar can look. */
const MAX_DAYS_AHEAD = 56;

function applyMessage(r: ApplyResult): string {
  const moved = r.moved === 0 ? "Your icons were already in place." : r.moved === 1 ? "Moved 1 icon." : `Moved ${r.moved} icons.`;
  const left = r.overflow.reduce((n, z) => n + z.iconIds.length, 0);
  return left === 0 ? moved : `${moved} ${left === 1 ? "1 icon didn't" : `${left} icons didn't`} fit and stayed where it was.`;
}

const errorText = (e: unknown) => (typeof e === "string" ? e : String(e));

/** A layout Apply would accept: no overlaps, and one zone for new icons if there are zones. */
export function layoutIsValid(layout: Layout, state: PlannerState): boolean {
  const rects = layout.items.map((i) => toPx(i.rect, state.workArea));
  if (rects.some((r, i) => collides(r, rects.filter((_, j) => j !== i)))) return false;
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");
  return zones.length === 0 || zones.filter((z) => z.item.kind === "iconZone" && z.item.takesNewIcons).length === 1;
}

/** Makes a change that moves the preview morph and cross-fade instead of jump. jsdom has no view transitions, so tests see the plain change. */
function smoothly(change: () => void) {
  if (document.startViewTransition) document.startViewTransition(() => flushSync(change));
  else change();
}

/** Many people double-click everything in Windows. The first click did it, and the second would press whatever came under the pointer, such as Remove. */
function ignoreSecondClick(e: ReactMouseEvent) {
  if (e.detail < 2 || !(e.target as Element).closest("button")) return;
  e.preventDefault();
  e.stopPropagation();
}

/** The room there is for the stage's picture, in CSS px, under notes `noticeH` tall. */
function useRoom(noticeH: number): { w: number; h: number } {
  const compute = useCallback(() => {
    // clientWidth/Height leave out scrollbars, so the picture never causes one.
    const root = typeof document === "undefined" ? null : document.documentElement;
    return { w: (root?.clientWidth || 1280) - PANE_PX - 2 * PAD_PX, h: (root?.clientHeight || 800) - BAR_PX - 2 * PAD_PX - CAPTION_PX - noticeH };
  }, [noticeH]);
  const [room, setRoom] = useState(compute);
  useLayoutEffect(() => {
    setRoom(compute());
    const onResize = () => setRoom(compute());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [compute]);
  return room;
}

export function Planner({ api = realApi, locale }: { api?: Api; locale?: string }) {
  const [state, setState] = useState<PlannerState | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wanted, setPage] = useState<Page>("components");
  /** The component whose own page the pane shows, over the list of them. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewWeek, setPreviewWeek] = useState<WeekView | null>(null);
  /** The open calendar can look at later days, this many screens on; the wallpaper always shows its own. */
  const [ahead, setAhead] = useState(0);
  /** Close the window once the Apply that the close prompt started has finished, even through the icon question. */
  const [closeAfterApply, setCloseAfterApply] = useState(false);
  const [planned, setPlanned] = useState<PlannedEvent[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cardDraft, setCardDraft] = useState<CardDraft | null>(null);
  /** A note with one action, in the notice row: Undo for the last thing done, "Add an event here" after clicking another calendar's event. */
  const [offer, setOffer] = useState<{ text: string; label: string; run: () => Promise<string>; focus?: boolean } | null>(null);
  const [linkDraft, setLinkDraft] = useState<LinkDraft>({ name: "", url: "" });
  const [noticeH, setNoticeH] = useState(0);
  const notice = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const saved = useRef<Layout | null>(null);
  /** Layout edits for Ctrl+Z and Ctrl+Y, newest last, and the layout between them. */
  const past = useRef<Layout[]>([]);
  const future = useRef<Layout[]>([]);
  const present = useRef(layout);
  present.current = layout;
  const pane = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);

  const reload = useCallback(async () => {
    try {
      const s = await api.plannerState();
      setState(s);
      // Keep edits that haven't been applied: only take the saved layout
      // when the one on screen is still the last one loaded.
      setLayout((current) => (current && saved.current && JSON.stringify(current) !== JSON.stringify(saved.current) ? current : s.settings.layout));
      saved.current = s.settings.layout;
    } catch (e) {
      setError(String(e));
    }
  }, [api]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const setupNow = !!state && state.firstRun && !skipped;
  /** The boards on the saved layout, whose cards are saved at once. */
  const boards = (layout?.items ?? []).flatMap((i) => (i.item.kind === "board" && state?.settings.layout.items.some((s) => s.id === i.id) ? [{ id: i.id, board: i.item }] : []));
  const calendarItem = layout?.items.find((i) => i.item.kind === "calendar")?.item;
  const steps = STEPS.filter((s) => (setupNow && calendarItem) || (s.id !== "calendars" && s.id !== "style"));
  // The calendar's steps go with the calendar (Ctrl+Z can take it away) and with the setup: then the list shows.
  const page = steps.some((s) => s.id === wanted) ? wanted : "components";
  // Undone or discarded, a component is gone from the layout, and the list shows instead of its page.
  const open = page === "components" ? layout?.items.find((i) => i.id === openId) : undefined;
  const calendarOpen = open?.item.kind === "calendar";
  const room = useRoom(noticeH);

  // Notes above the workspace take height from the preview, so it shrinks instead of being pushed out of the window.
  useEffect(() => {
    const el = notice.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setNoticeH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [state === null]);

  // Each page and step starts at its top, not where the last one was scrolled to. A button pressed in the
  // pane is gone with its page, so keyboard focus goes to Back, or on the list to the component come back from.
  useEffect(() => {
    if (!pane.current) return;
    pane.current.scrollTop = 0;
    if (document.activeElement === document.body) pane.current.parentElement?.querySelector<HTMLElement>("header > button, [aria-current='true']")?.focus();
  }, [page, openId]);

  // Backlith can pause by itself (the wallpaper was changed outside it) or from the tray: show it at once.
  useEffect(() => {
    if (typeof api.onPausedChanged !== "function") return;
    let live = true;
    let unlisten: (() => void) | undefined;
    api.onPausedChanged(() => void reload()).then(
      (u) => (live ? (unlisten = u) : u()),
      () => {},
    );
    return () => {
      live = false;
      unlisten?.();
    };
  }, [api, reload]);

  // Ctrl+Z and Ctrl+Y step through layout edits, except while typing or in a dialog.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Closing with unapplied changes asks first, as they would be lost.
  useEffect(() => {
    if (typeof api.onCloseRequested !== "function") return;
    let live = true;
    let unlisten: (() => void) | undefined;
    api
      .onCloseRequested(() => {
        if (!pendingRef.current) return false;
        setClosing(true);
        return true;
      })
      .then(
        (u) => (live ? (unlisten = u) : u()),
        () => {},
      );
    return () => {
      live = false;
      unlisten?.();
    };
  }, [api]);

  // The week depends on the calendar's settings; preview it without saving.
  const shownAhead = calendarOpen ? ahead : 0;
  const calendarKey = calendarItem ? JSON.stringify(calendarItem) : "";
  useEffect(() => {
    if (!calendarItem || calendarItem.kind !== "calendar" || typeof api.previewWeek !== "function") return;
    let live = true;
    const { kind: _kind, ...settings } = calendarItem;
    api.previewWeek(settings, shownAhead).then((w) => live && setPreviewWeek(w), () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarKey, api, state, shownAhead]);

  // Your own events, again after every reload (a save reloads).
  useEffect(() => {
    if (typeof api.plannedEvents !== "function") return;
    let live = true;
    api.plannedEvents().then((list) => live && setPlanned(list), () => {});
    return () => {
      live = false;
    };
  }, [api, state]);

  if (!state || !layout) {
    return (
      <div className="shell">
        <p className="hint" role={error ? "alert" : "status"} style={{ padding: PAD_PX, color: error ? "var(--critical)" : undefined }}>
          {error ?? "Loading…"}
        </p>
      </div>
    );
  }

  // The first run, until the first Apply or until the user skips it.
  const setup = state.firstRun && !skipped;
  const step = steps.findIndex((s) => s.id === page);
  /** Shows a page of the pane: with an id, that component's own. */
  const show = (to: Page, id?: string) => {
    setPage(to);
    setOpenId(id ?? null);
    if (id) setSelectedId(id);
    // The calendar opens on next week at the weekend, when most of a Monday-to-Sunday week is past.
    if (id) setAhead([0, 6].includes(new Date().getDay()) && calendarItem?.kind === "calendar" && calendarItem.week.mode === "thisWeek" ? 1 : 0);
  };
  const back = () => smoothly(() => show(open || !setup ? "components" : steps[step - 1].id));
  const canApply = layoutIsValid(layout, state);

  const pending = saved.current !== null && JSON.stringify(layout) !== JSON.stringify(saved.current);
  // What holds unapplied changes, marked in the list so nobody has to remember what waits for Apply.
  const before = saved.current;
  const applied = new Set(before?.items.map((i) => JSON.stringify(i)));
  const unapplied = new Set(layout.items.filter((i) => !applied.has(JSON.stringify(i))).map((i) => i.id));
  if (JSON.stringify(layout.base) !== JSON.stringify(before?.base)) unapplied.add("background");
  pendingRef.current = pending;
  const shownDays = (previewWeek ?? state.week).days;
  /** Whether the calendar has an hours axis to drag on: the Time grid, up to a week. */
  const timed = (calendarItem?.kind !== "calendar" || calendarItem.style === "timeGrid") && shownDays.length <= 7;
  /** Whether one screen of the calendar is a week, so it can be called one. */
  const weekly = calendarItem?.kind !== "calendar" || calendarItem.week.mode === "thisWeek" || (calendarItem.week.days === 7 && calendarItem.week.showWeekend);

  /** Runs an action with its result or error in the notice row; resolves to whether it worked. */
  const run = async (work: () => Promise<string>): Promise<boolean> => {
    setAsking(false);
    setBusy(true);
    setError(null);
    setMessage(null);
    setOffer(null);
    try {
      setMessage(await work());
      await reload();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  /** The end of setup: what happened, where Backlith lives, what else it can do, and a way to finish. */
  const finish = (result: string) => {
    show("components");
    setOffer({
      text: `Your wallpaper is set and keeps itself up to date. Open Backlith from the Start menu to change it or add to it. ${result}`,
      label: "Close planner",
      focus: true,
      run: async () => (await api.closeWindow?.(), ""),
    });
  };
  const apply = async () => {
    const first = state.firstRun;
    let result = "";
    const ok = await run(async () => {
      await api.saveLayout(layout);
      result = applyMessage(await api.applyLayout());
      return first ? "" : `Your wallpaper is up to date. ${result}`;
    });
    if (ok && first) finish(result);
    return ok;
  };
  // Sets the wallpaper, but leaves the icons and Windows' icon settings as they are.
  const saveOnly = async () => {
    const first = state.firstRun;
    const result = "Your icons were not moved, so they may cover your components.";
    const ok = await run(async () => {
      await api.saveLayout(layout);
      await api.applyWithoutMovingIcons();
      return first ? "" : `Your wallpaper is up to date. ${result}`;
    });
    if (ok && first) finish(result);
    return ok;
  };
  /** Setup's Next: a link typed but not added is added first, instead of being lost. */
  const next = () =>
    void (async () => {
      if (page === "calendars" && linkDraft.url.trim()) {
        setBusy(true);
        setError(null);
        try {
          const name = calendarName(linkDraft.name, linkDraft.url);
          const status = await api.addLink(name, nextColor(state.settings.calendars.map((c) => c.color)), linkDraft.url.trim());
          setLinkDraft({ name: "", url: "" });
          setMessage(`Added ${name}: ${status.eventCount === 1 ? "1 event" : `${status.eventCount} events`} in the next 8 weeks.`);
          await reload();
        } catch (e) {
          setError(`Couldn't add that calendar: ${errorText(e)}`);
          return;
        } finally {
          setBusy(false);
        }
      }
      show(steps[step + 1].id);
    })();
  const discard = () => {
    if (saved.current) edit(saved.current);
    setOffer({ text: "Discarded your unapplied changes.", label: "Undo", run: async () => (step1(false), "Your changes are back.") });
  };
  // "Leave my icons" is remembered: later applies set the wallpaper without asking again.
  // But changed zones mean the user is arranging icons again: ask then. Without a zone, icons are none of Backlith's business.
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");
  const needsAsking = zones.length > 0 && (state.iconsLeftAlone ? zones.some((z) => unapplied.has(z.id)) : state.autoArrange || state.alignToGrid);
  const applyNow = () => (state.iconsLeftAlone || zones.length === 0 ? saveOnly() : apply());
  const askThenApply = () => (needsAsking ? setAsking(true) : void applyNow());
  /** The close prompt's "Apply and close": the normal Apply, then close, unless Apply needs a question first. */
  const closeIfAsked = (ok: boolean) => {
    if (ok && closeAfterApply) void api.closeWindow?.();
    setCloseAfterApply(false);
  };
  const applyAndClose = async () => {
    setClosing(false);
    if (needsAsking) {
      setCloseAfterApply(true);
      return setAsking(true);
    }
    if (await applyNow()) await api.closeWindow?.();
  };
  /** Every layout edit goes through here, so Ctrl+Z can take it back. */
  const edit = (next: Layout) => {
    past.current = [...past.current.slice(-49), layout];
    future.current = [];
    setLayout(next);
    // An error about the last edit (such as an overlap) is out of date once the next one lands, and so is taking back what came before it.
    setError(null);
    setOffer(null);
  };

  keys.current = (e: KeyboardEvent) => {
    // Text fields have their own undo; radios, switches and lists don't, so Ctrl+Z still undoes the last edit there.
    const typing = e.target instanceof Element && e.target.closest("input:not([type=radio]):not([type=checkbox]):not([type=color]), textarea, [role=dialog]");
    if (!(e.ctrlKey || e.metaKey) || typing) return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    const redo = key === "y" || e.shiftKey;
    if (!(redo ? canRedo : canUndo)) return;
    e.preventDefault();
    if (redo) step1(true);
    else undo();
  };
  /** One step back through layout edits, or forward with `redo`. Only refs, as an Undo on offer calls it renders later. */
  const step1 = (redo: boolean) => {
    const from = redo ? future : past;
    const to = redo ? past : future;
    const next = from.current.at(-1);
    if (!next || !present.current) return;
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, present.current];
    setLayout(next);
  };
  // An Undo on offer is for the last thing done, such as an event saved: that goes before any layout edit.
  const canUndo = offer?.label === "Undo" || past.current.length > 0;
  const canRedo = future.current.length > 0;
  const undo = () => (offer?.label === "Undo" ? void run(offer.run) : step1(false));

  // Adding no calendar is allowed, but it isn't the thing to do: not the accent button.
  const skipping = page === "calendars" && state.settings.calendars.length === 0 && !linkDraft.url.trim();
  // Before the first calendar, the preview shows a sample week so the styles can be judged.
  const showSample = !!calendarItem && state.settings.calendars.length === 0;

  const mine = state.settings.calendars.find((c) => c.kind.kind === "schedule" && c.kind.file === MY_EVENTS_FILE);
  const today = isoDate(new Date());
  /** A new event on `date`: the next hour today, 9 am on other days, unless the press gave times. */
  const newEvent = (date: string, start: number | null = null, end: number | null = null) => {
    const from = start ?? (date === today ? Math.min(22, new Date().getHours() + 1) : 9) * 60;
    setDraft({ index: null, event: { title: "", date, start: toTime(from), end: toTime(end ?? Math.min(LAST_MINUTE, from + 60)) } });
  };
  const onSlot = (slot: Slot) => {
    const hit = slot.hit;
    if (hit && mine && hit.calendarId === mine.id) {
      const index = planned.findIndex((e) => happensOn(e, slot.date) && e.title === hit.title && toMinute(e.start) === hit.start && toMinute(e.end) === hit.end);
      if (index >= 0) return setDraft({ index, event: planned[index] });
    }
    if (hit) {
      // Another calendar's event: say whose it is, rather than opening a blank "New event" over it.
      const from = state.settings.calendars.find((c) => c.id === hit.calendarId)?.name ?? "another calendar";
      setMessage(null);
      setOffer({
        text: `“${hit.title}” is from ${from}, ${hit.start === hit.end ? `due ${formatTime(hit.start, locale)}` : `${formatTime(hit.start, locale)} – ${formatTime(hit.end % 1440, locale)}`}. Backlith only shows it; change it where it came from.`,
        label: "Add an event here",
        // At another calendar's deadline, the new event gets the usual hour rather than becoming a deadline too.
        run: async () => (newEvent(slot.date, hit.start, hit.end > hit.start ? Math.min(LAST_MINUTE, hit.end) : null), ""),
      });
      return;
    }
    newEvent(slot.date, slot.start, slot.end);
  };
  // The shown week's events and the coming ones, so every event on the preview can be reached without a pointer.
  const weekStart = shownDays[0]?.date ?? today;
  const weekEnd = shownDays.at(-1)?.date ?? weekStart;
  const since = weekStart < today ? weekStart : today;
  const coming = planned.map((event, index) => ({ event, index })).filter(({ event }) => (event.repeat ? !event.until || event.until >= since : event.date >= since));
  const dayText = (e: PlannedEvent) =>
    e.repeat === "daily" ? "every day" : e.repeat === "weekly" ? `every ${weekdayShort(e.date, locale)}` : e.repeat === "monthly" ? `day ${dayOfMonth(e.date)} of every month` : `${weekdayShort(e.date, locale)} ${dayOfMonth(e.date)}`;

  /** Cards on the wallpaper are data, like events: they are saved at once, not with Apply. */
  const saveCards = async (cards: Record<string, BoardColumn[]>) => {
    await api.saveCards(cards);
    // Ctrl+Z and Discard step back through layouts, which must not bring old cards back with them.
    const put = (l: Layout) => withCards(l, cards);
    if (saved.current) saved.current = put(saved.current);
    past.current = past.current.map(put);
    future.current = future.current.map(put);
    setLayout((l) => l && put(l));
  };
  const changeCard = async (from: CardSpot | null, to: CardSpot | null, title: string) => {
    if (!boards.some((b) => b.id === (from ?? to)?.board)) {
      // A new board's cards wait for Apply with it: saved, they'd have no board to be on.
      edit(withCards(layout, putCard(cardsOf(layout), from, to, title)));
      return setCardDraft(null);
    }
    const before = Object.fromEntries(boards.map((b) => [b.id, b.board.columns]));
    const moved = to && (from?.board !== to.board || from.column !== to.column);
    const where = to && boards.find((b) => b.id === to.board)?.board;
    const said = !to ? `Deleted “${title}”.` : !from ? `Added “${title}” to ${where?.name}.` : moved ? `Moved “${title}” to ${where?.columns[to.column].name}.` : `Saved “${title}”.`;
    const ok = await run(async () => (await saveCards(putCard(before, from, to, title)), ""));
    if (!ok) return;
    setCardDraft(null);
    setOffer({ text: said, label: "Undo", run: async () => (await saveCards(before), "Took that back.") });
  };
  /** A press on a board, let go at `to`: a click opens a card, or a new one in a column's empty part; a drag moves the card. */
  const onCard = (from: CardSpot, to: CardSpot) => {
    if (from.card === null) return setCardDraft({ from: null, to: from, title: "" });
    const title = cardsOf(layout)[from.board][from.column].cards[from.card];
    if (from.board === to.board && from.column === to.column && from.card === to.card) return setCardDraft({ from, to: from, title });
    void changeCard(from, to, title);
  };

  const select = (id: string, how: SelectHow) => {
    setSelectedId(id);
    // During setup the steps lead. Keyboard focus passing by must not change the pane under the user (WCAG 3.2.1).
    if (page !== "components" && setup) return;
    if (how === "open") smoothly(() => show("components", id));
    // The list marks the component pressed, so it can be opened from there.
    else if (how === "press" && id !== open?.id) show("components");
  };
  /** Takes a component off the desktop. If new icons went there, they go to the next zone. */
  const remove = (gone: LayoutItem) => {
    const name = gone.item.kind === "calendar" ? "the calendar" : `“${itemName(gone)}”`;
    const heir = gone.item.kind === "iconZone" && gone.item.takesNewIcons ? zones.find((z) => z.id !== gone.id)?.id : undefined;
    edit({ ...layout, items: layout.items.filter((i) => i.id !== gone.id).map((i) => (i.id === heir && i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: true } } : i)) });
    setMessage(null);
    setOffer({ text: `Removed ${name}.`, label: "Undo", run: async () => (step1(false), `Put ${name} back.`) });
  };
  const resume = () => void run(async () => (await api.resume(), "Backlith is running again. Your wallpaper will update in a moment."));

  return (
    <div className="shell">
      <ApplyBar
        setup={setup}
        canApply={canApply}
        busy={busy}
        pending={pending}
        paused={state.settings.paused}
        startAtSignIn={state.settings.startAtSignIn}
        onApply={askThenApply}
        onDiscard={discard}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={() => step1(true)}
        onSkipSetup={() => setSkipped(true)}
        onPutIconsBack={() => void run(async () => (await api.putIconsBack(), "Your icons are back where they were. Backlith leaves them there until you open an icon zone and choose Place my icons."))}
        onRestoreWallpaper={() =>
          void run(async () =>
            (await api.restoreWallpaper()) === false
              ? "Backlith had no picture to put back, which happens when your old background was a solid colour or Windows Spotlight, so Windows' plain background is showing. To use Spotlight again, choose it in Windows Settings › Personalization › Background."
              : "Your old wallpaper is back.",
          )
        }
        onStartAtSignIn={(on) => void run(async () => (await api.setStartAtSignIn(on), on ? "Backlith will start when you sign in to Windows." : "Backlith won't start when you sign in. Start it from the Start menu."))}
      />
      <div className="notice stack" style={{ gap: 8 }} ref={notice}>
        {state.settings.paused && (
          <Note
            tone="info"
            action={
              <button type="button" className="btn" onClick={resume} disabled={busy}>
                Resume
              </button>
            }
          >
            Backlith is paused, so it isn't changing your wallpaper or moving your icons. Resume, or press Apply, to bring your components back.
          </Note>
        )}
        {offer && (
          <Note
            tone="info"
            onDismiss={() => setOffer(null)}
            action={
              <button type="button" className="btn" autoFocus={offer.focus} onClick={() => void run(offer.run)}>
                {offer.label}
              </button>
            }
          >
            {offer.text}
          </Note>
        )}
        {(error || message) && (
          <Note
            tone={error ? "error" : "good"}
            onDismiss={() => {
              setError(null);
              setMessage(null);
            }}
          >
            {error ?? message}
          </Note>
        )}
      </div>
      <main className="workspace">
        <div className="stage">
          {open?.item.kind === "calendar" ? (
            <>
              <div className="cluster" role="group" aria-label={weekly ? "Which week" : "Which days"} style={{ gap: 2 }}>
                <button type="button" className="btn subtle square" aria-label={weekly ? "Earlier week" : "Earlier days"} disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}>
                  <Icon glyph={GLYPH.chevronLeft} />
                </button>
                <span aria-live="polite" style={{ minWidth: 200, textAlign: "center", whiteSpace: "nowrap" }}>
                  {`${!weekly ? "" : ahead === 0 ? "This week · " : ahead === 1 ? "Next week · " : `In ${ahead} weeks · `}${rangeLabel(weekStart, weekEnd, locale)}`}
                </span>
                <button type="button" className="btn subtle square" aria-label={weekly ? "Later week" : "Later days"} disabled={(ahead + 1) * (weekly ? 7 : shownDays.length) > MAX_DAYS_AHEAD} onClick={() => setAhead(ahead + 1)}>
                  <Icon glyph={GLYPH.chevronRight} />
                </button>
              </div>
              <CalendarStage settings={open.item} week={previewWeek ?? state.week} calendars={state.settings.calendars} width={room.w} height={Math.max(320, room.h - WEEKS_PX)} locale={locale} onSlot={onSlot} />
              <p className="caption">
                {timed ? "Drag down a day to add an event" : "Click a day to add an event"}; click one of yours to change it.
                {ahead > 0 && (weekly ? " Your wallpaper shows this week; these events appear on it when their week comes." : " Your wallpaper starts with today; these events appear on it when their day comes.")}
              </p>
            </>
          ) : open?.item.kind === "board" ? (
            <>
              <BoardStage id={open.id} board={open.item} room={room.w} onCard={onCard} />
              <p className="caption">
                Click a card to change it, or drag it to move it.
                {boards.some((b) => b.id === open.id) ? " Your wallpaper follows straight away." : " The board goes on your wallpaper when you apply."}
              </p>
            </>
          ) : (
            <>
              <Canvas
                state={showSample ? { ...state, week: sampleWeek(previewWeek ?? state.week, calendarItem?.kind === "calendar" ? calendarItem.week.fullDayMinutes : 480), settings: { ...state.settings, calendars: [SAMPLE_CALENDAR] } } : previewWeek ? { ...state, week: previewWeek } : state}
                layout={layout}
                baseImageUrl={layout.base.kind === "image" ? api.assetUrl?.(layout.base.path) : undefined}
                onChange={edit}
                viewScale={Math.max(0.1, Math.min(room.w / state.screen.w, room.h / state.screen.h))}
                selectedId={selectedId}
                onSelect={select}
                locale={locale}
                onOverlap={() => setError("Components can't overlap, so it went back. Make the other one smaller first to make room.")}
              />
              {showSample ? (
                <p className="caption">This is a sample week. Your own events show here once you add a calendar; until then your wallpaper's week is empty.</p>
              ) : setup && page !== "components" ? (
                <p className="caption">This is your screen. It changes as you choose, and your desktop changes when you apply.</p>
              ) : (
                <p className="caption">Drag a component to move it, and its edges to resize it. Nothing on your desktop changes until you apply.</p>
              )}
            </>
          )}
        </div>
        <aside className="pane" aria-label="Components">
          <header>
            {setup ? (
              <Steps steps={steps} current={step} onStep={(i) => show(steps[i].id)} />
            ) : (
              <>
                {(open || page === "background") && (
                  <button type="button" className="btn subtle square" aria-label="Back to your components" title="Back to your components" onClick={back}>
                    <Icon glyph={GLYPH.back} />
                  </button>
                )}
                <h2 className="subtitle">{open ? itemName(open) : page === "background" ? "Background" : "Your components"}</h2>
              </>
            )}
          </header>
          <div className="content" ref={pane} onClickCapture={ignoreSecondClick}>
            <SidePanel
              page={page}
              open={open}
              setup={setup}
              api={api}
              state={state}
              layout={layout}
              selectedId={selectedId}
              unapplied={unapplied}
              setLayout={edit}
              onSelect={setSelectedId}
              onShow={(to, id) => smoothly(() => show(to, id))}
              onRemove={remove}
              events={coming.map(({ event, index }) => ({ title: event.title, when: `${dayText(event)}, ${event.start === event.end ? "due " : ""}${formatTime(toMinute(event.start), locale)}`, onOpen: () => setDraft({ index, event }) }))}
              onNewEvent={() => newEvent(ahead > 0 ? weekStart : today)}
              onNewCard={() => open && setCardDraft({ from: null, to: { board: open.id, column: 0, card: null }, title: "" })}
              onPlaceIcons={() => setAsking(true)}
              reload={reload}
              linkDraft={linkDraft}
              setLinkDraft={setLinkDraft}
            />
          </div>
          {setup && (
            <footer>
              <button type="button" className="btn" disabled={step === 0 && !open} onClick={back}>
                Back
              </button>
              {step < steps.length - 1 ? (
                <button type="button" className={`btn${skipping ? "" : " accent"}`} disabled={busy} onClick={next}>
                  {busy ? "Adding…" : skipping ? "Skip for now" : "Next"}
                </button>
              ) : (
                <button type="button" className="btn accent" disabled={!canApply || busy} onClick={askThenApply}>
                  {busy ? "Applying…" : "Apply"}
                </button>
              )}
            </footer>
          )}
        </aside>
      </main>
      {draft && (
        <EventDialog
          key={JSON.stringify(draft)}
          api={api}
          events={planned}
          draft={draft}
          onClose={() => setDraft(null)}
          reload={reload}
          shows={state.settings.paused ? "once you resume Backlith" : !state.firstRun && state.settings.layout.items.some((i) => i.item.kind === "calendar") ? "straight away" : "once you apply"}
          onDeleted={(before, title) => {
            setMessage(null);
            setOffer({ text: `Deleted “${title}”.`, label: "Undo", run: async () => (await api.savePlannedEvents(before), `“${title}” is back.`) });
          }}
          onSaved={(before, title) => {
            setMessage(null);
            setOffer({ text: `Saved “${title}”.`, label: "Undo", run: async () => (await api.savePlannedEvents(before), `Took back the change to “${title}”.`) });
          }}
        />
      )}
      {cardDraft && open?.item.kind === "board" && (
        // A new board's cards stay on it until it is applied: moved off a saved board onto one that's then discarded, a card would be lost.
        <CardDialog key={JSON.stringify(cardDraft)} draft={cardDraft} boards={boards.some((b) => b.id === open.id) ? boards : [{ id: open.id, board: open.item }]} busy={busy} onSave={(title, to) => void changeCard(cardDraft.from, to, title)} onDelete={() => void changeCard(cardDraft.from, null, cardDraft.title)} onClose={() => setCardDraft(null)} />
      )}
      {closing && (
        <Dialog
          title="Apply your changes before closing?"
          onCancel={() => setClosing(false)}
          buttons={
            <>
              <button type="button" className="btn accent" autoFocus onClick={() => void applyAndClose()}>
                Apply and close
              </button>
              <button type="button" className="btn" onClick={() => void api.closeWindow()}>
                Close without applying
              </button>
              <button type="button" className="btn" onClick={() => setClosing(false)}>
                Keep editing
              </button>
            </>
          }
        >
          <p>Your changes aren't on your wallpaper yet.</p>
        </Dialog>
      )}
      {asking && <AutoArrangeDialog autoArrange={state.autoArrange} alignToGrid={state.alignToGrid} onContinue={() => void apply().then(closeIfAsked)} onSaveOnly={() => void saveOnly().then(closeIfAsked)} onCancel={() => (setAsking(false), setCloseAfterApply(false))} />}
    </div>
  );
}
