// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the command bar, the screen preview, and the pane.
// On first run the pane's tabs become setup steps that end on Apply.
// After setup, the preview has modes: Layout & settings (move and resize the
// blocks, with the settings pane), Add events (drag on the calendar to add your own events)
// and, once a board is on the wallpaper, Edit boards (add, change and drag cards).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api as realApi, type Api } from "../api";
import type { ApplyResult } from "../generated/ApplyResult";
import type { BoardColumn } from "../generated/BoardColumn";
import type { Layout } from "../generated/Layout";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { PlannerState } from "../generated/PlannerState";
import type { WeekView } from "../generated/WeekView";
import { toPx } from "../render/geometry";
import { ApplyBar, AutoArrangeDialog } from "./ApplyBar";
import { BoardsStage } from "./BoardsStage";
import { Canvas, type Slot } from "./Canvas";
import { CardDialog, type CardDraft } from "./CardDialog";
import { cardsOf, putCard, withCards, type CardSpot } from "./cards";
import { EventDialog, happensOn, isoDate, LAST_MINUTE, MY_EVENTS_FILE, toMinute, toTime, type Draft } from "./EventDialog";
import { collides } from "./geometry";
import { SidePanel, TABS, type Tab } from "./SidePanel";
import { calendarName, type LinkDraft } from "./SourcesPanel";
import { SAMPLE_CALENDAR, sampleWeek } from "./sample";
import { nextColor } from "./palette";
import { dayOfMonth, formatTime, rangeLabel, weekdayShort } from "../render/format";
import { Dialog, GLYPH, Icon, Menu, Note, Selector, Steps } from "./ui";

// The window's parts around the preview, in CSS px (fluent.css's shell).
const PANE_PX = 380;
const BAR_PX = 56;
const PAD_PX = 24;
const CAPTION_PX = 52; // the 12 px gap and a caption of up to two lines
const MODES_PX = 44; // the mode switch above the preview, and its gap
/** How many of your coming events the "Your events" menu lists. */
const MENU_EVENTS = 15;
/** How far ahead Add events can look. */
const MAX_DAYS_AHEAD = 56;

function applyMessage(r: ApplyResult): string {
  const moved = r.moved === 0 ? "Everything was already in place." : r.moved === 1 ? "Moved 1 icon." : `Moved ${r.moved} icons.`;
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

/** The scale that fits a `viewW` x `viewH` part of the screen into the stage. */
function useViewScale(viewW: number | undefined, viewH: number | undefined, paneShown: boolean, noticeH: number): number {
  const compute = useCallback(() => {
    if (!viewW || !viewH) return 1;
    // clientWidth/Height leave out scrollbars, so the preview never causes one.
    const root = typeof document === "undefined" ? null : document.documentElement;
    const w = (root?.clientWidth || 1280) - (paneShown ? PANE_PX : 0) - 2 * PAD_PX;
    const h = (root?.clientHeight || 800) - BAR_PX - 2 * PAD_PX - CAPTION_PX - MODES_PX - noticeH;
    return Math.max(0.1, Math.min(w / viewW, h / viewH));
  }, [viewW, viewH, paneShown, noticeH]);
  const [scale, setScale] = useState(compute);
  // A layout effect, so the new scale lands in the same flush as the new view (see `smoothly`).
  useLayoutEffect(() => {
    setScale(compute());
    const onResize = () => setScale(compute());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [compute]);
  return scale;
}

export function Planner({ api = realApi, locale }: { api?: Api; locale?: string }) {
  const [state, setState] = useState<PlannerState | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("calendars");
  const [skipped, setSkipped] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewWeek, setPreviewWeek] = useState<WeekView | null>(null);
  const [mode, setMode] = useState<"arrange" | "events" | "boards">("arrange");
  /** Add events can look at later days, this many screens on; the wallpaper always shows its own. */
  const [ahead, setAhead] = useState(0);
  /** The settings pane can step aside for a bigger preview. It shows unless the user hid it, a choice kept across visits. */
  const [paneHidden, setPaneHiddenState] = useState(() => typeof localStorage !== "undefined" && localStorage.getItem("backlith.paneHidden") === "1");
  const setPaneHidden = (hidden: boolean) => {
    setPaneHiddenState(hidden);
    try {
      localStorage.setItem("backlith.paneHidden", hidden ? "1" : "0");
    } catch {
      // Storage refused: the choice lasts for this visit only.
    }
  };
  /** Close the window once the Apply that the close prompt started has finished, even through the icon question. */
  const [closeAfterApply, setCloseAfterApply] = useState(false);
  const [planned, setPlanned] = useState<PlannedEvent[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cardDraft, setCardDraft] = useState<CardDraft | null>(null);
  /** A note with one action, in the notice row: Undo after deleting an event or discarding, "Add an event here" after clicking another calendar's event. */
  const [offer, setOffer] = useState<{ text: string; label: string; run: () => Promise<string>; focus?: boolean } | null>(null);
  const [linkDraft, setLinkDraft] = useState<LinkDraft>({ name: "", url: "" });
  const [noticeH, setNoticeH] = useState(0);
  const notice = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const saved = useRef<Layout | null>(null);
  /** Layout edits for Ctrl+Z and Ctrl+Y, newest last. */
  const past = useRef<Layout[]>([]);
  const future = useRef<Layout[]>([]);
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
  // In Add events the preview zooms to the calendar, the only thing to aim at; in Edit boards the boards take
  // its place. The settings pane steps aside, so they get the whole window.
  const setupNow = !!state && state.firstRun && !skipped;
  /** The boards on the saved layout: cards are saved at once, so a board has to be applied before it can hold any. */
  const boards = (layout?.items ?? []).flatMap((i) => (i.item.kind === "board" && state?.settings.layout.items.some((s) => s.id === i.id) ? [{ id: i.id, board: i.item }] : []));
  const addingEvents = !!state && !setupNow && mode === "events";
  const editingBoards = !!state && !setupNow && mode === "boards" && boards.length > 0;
  const arranging = !addingEvents && !editingBoards;
  const calendarRect = layout?.items.find((i) => i.item.kind === "calendar")?.rect;
  const focus = addingEvents && calendarRect && state ? toPx(calendarRect, state.workArea) : undefined;
  const view = focus ?? state?.screen;
  const paneShown = setupNow || (arranging && !paneHidden);
  const viewScale = useViewScale(view?.w, view?.h, paneShown, noticeH);

  // Notes above the workspace take height from the preview, so it shrinks instead of being pushed out of the window.
  useEffect(() => {
    const el = notice.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setNoticeH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [state === null]);

  // Each tab and step starts at its top, not where the last one was scrolled to.
  useEffect(() => {
    if (pane.current) pane.current.scrollTop = 0;
  }, [tab]);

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
  const shownAhead = mode === "events" ? ahead : 0;
  const calendarItem = layout?.items.find((i) => i.item.kind === "calendar")?.item;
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
  const step = TABS.findIndex((t) => t.id === tab);
  const canApply = layoutIsValid(layout, state);

  const pending = saved.current !== null && JSON.stringify(layout) !== JSON.stringify(saved.current);
  // Which tabs hold unapplied changes, marked on the tabs so nobody has to remember what waits for Apply.
  const before = saved.current;
  const calendarOf = (l: Layout) => JSON.stringify(l.items.find((i) => i.item.kind === "calendar")?.item);
  const blocksOf = (l: Layout) => JSON.stringify(l.items.map((i) => (i.item.kind === "calendar" ? { id: i.id, rect: i.rect } : i)));
  const unapplied = new Set<Tab>(
    before
      ? [
          ...(calendarOf(layout) !== calendarOf(before) ? (["style"] as const) : []),
          ...(blocksOf(layout) !== blocksOf(before) ? (["layout"] as const) : []),
          ...(JSON.stringify(layout.base) !== JSON.stringify(before.base) ? (["background"] as const) : []),
        ]
      : [],
  );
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
  const finish = (result: string) =>
    setOffer({
      text: `Your wallpaper is set and keeps itself up to date. Open Backlith from the Start menu to change it or to add your own events. ${result}`,
      label: "Close planner",
      focus: true,
      run: async () => (await api.closeWindow?.(), ""),
    });
  const apply = async () => {
    const first = state.firstRun;
    let result = "";
    const ok = await run(async () => {
      await api.saveLayout(layout);
      result = applyMessage(await api.applyLayout());
      return first ? "" : result;
    });
    if (ok && first) finish(result);
    return ok;
  };
  // Sets the wallpaper, but leaves the icons and Windows' icon settings as they are.
  const saveOnly = async () => {
    const first = state.firstRun;
    const result = "Your icons were not moved, so they may cover your calendar.";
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
      if (tab === "calendars" && linkDraft.url.trim()) {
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
      setTab(TABS[step + 1].id);
    })();
  const discard = () => {
    const before = layout;
    if (saved.current) edit(saved.current);
    setOffer({ text: "Discarded your unapplied changes.", label: "Undo", run: async () => (setLayout(before), "Your changes are back.") });
  };
  // "Leave my icons" is remembered: later applies set the wallpaper without asking again.
  // But changed zones mean the user is arranging icons again: ask then.
  const needsAsking = state.iconsLeftAlone ? unapplied.has("layout") : state.autoArrange || state.alignToGrid;
  const askThenApply = () => (needsAsking ? setAsking(true) : void (state.iconsLeftAlone ? saveOnly() : apply()));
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
    if (await (state.iconsLeftAlone ? saveOnly() : apply())) await api.closeWindow?.();
  };
  /** Every layout edit goes through here, so Ctrl+Z can take it back. */
  const edit = (next: Layout) => {
    past.current = [...past.current.slice(-49), layout];
    future.current = [];
    setLayout(next);
    // An error about the last edit (such as an overlap) is out of date once the next one lands.
    setError(null);
  };

  keys.current = (e: KeyboardEvent) => {
    // Text fields have their own undo; radios, switches and lists don't, so Ctrl+Z still undoes the last edit there.
    const typing = e.target instanceof Element && e.target.closest("input:not([type=radio]):not([type=checkbox]):not([type=color]), textarea, [role=dialog]");
    if (!(e.ctrlKey || e.metaKey) || typing) return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    // In Add events and Edit boards the last thing done is an event or a card, not a hidden layout change: Ctrl+Z takes that back.
    if (!arranging) {
      if (key === "z" && !e.shiftKey && offer?.label === "Undo") {
        e.preventDefault();
        void run(offer.run);
      }
      return;
    }
    if (step1(key === "y" || (key === "z" && e.shiftKey))) e.preventDefault();
  };
  /** One step back through layout edits, or forward with `redo`; false when there is none. */
  function step1(redo: boolean): boolean {
    const from = redo ? future : past;
    const to = redo ? past : future;
    const next = from.current.at(-1);
    if (!next) return false;
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, layout!];
    setLayout(next);
    return true;
  }

  // Skipping step 1 is allowed, but it isn't the thing to do: not the accent button.
  const skipping = setup && step === 0 && state.settings.calendars.length === 0 && !linkDraft.url.trim();
  // Before the first calendar, the preview shows a sample week so the styles can be judged.
  const showSample = state.settings.calendars.length === 0 && !addingEvents;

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
  const coming = planned.map((event, index) => ({ event, index })).filter(({ event }) => (event.repeat ? !event.until || event.until >= since : event.date >= since)).slice(0, MENU_EVENTS);
  const dayText = (e: PlannedEvent) =>
    e.repeat === "daily" ? "every day" : e.repeat === "weekly" ? `every ${weekdayShort(e.date, locale)}` : e.repeat === "monthly" ? `day ${dayOfMonth(e.date)} of every month` : `${weekdayShort(e.date, locale)} ${dayOfMonth(e.date)}`;

  /** Cards are data, like events: they are saved at once, not with Apply. */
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
    const before = cardsOf(layout);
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

  const select = (id: string, how: "pointer" | "focus" = "pointer") => {
    setSelectedId(id);
    // Moving keyboard focus must not change the pane under the user (WCAG 3.2.1).
    if (how === "focus") return;
    // Selecting a block opens its settings, except during setup, where the steps lead.
    // Not from the Layout tab: there a drag is arranging, and the instructions should stay.
    if (!setup && tab !== "layout") setTab(layout.items.find((i) => i.id === id)?.item.kind === "calendar" ? "style" : "layout");
  };
  /** Add events opens on next week at the weekend, when most of a Monday-to-Sunday week is past. */
  const openEvents = () => {
    const weekend = [0, 6].includes(new Date().getDay());
    smoothly(() => {
      setAhead(weekend && calendarItem?.kind === "calendar" && calendarItem.week.mode === "thisWeek" ? 1 : 0);
      setMode("events");
    });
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
        canUndo={arranging && past.current.length > 0}
        canRedo={arranging && future.current.length > 0}
        onUndo={() => void step1(false)}
        onRedo={() => void step1(true)}
        onSkipSetup={() => setSkipped(true)}
        onPutIconsBack={() => void run(async () => (await api.putIconsBack(), "Your icons are back where they were. Backlith leaves them there until you choose Place my icons on the Layout tab."))}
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
            Backlith is paused, so it isn't changing your wallpaper or moving your icons. Resume, or press Apply, to bring your calendar back.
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
      <main className={`workspace${paneShown ? "" : " no-pane"}`}>
        <div className="stage">
          {!setup && (
            <div className="modes">
              <div className="segmented" role="group" aria-label="What the preview does">
                <button type="button" className="btn" aria-pressed={arranging} onClick={() => smoothly(() => setMode("arrange"))} title="Arrange the calendar, boards and icon zones, and change your calendars, style and background">
                  Layout & settings
                </button>
                <button type="button" className="btn" aria-pressed={addingEvents} onClick={openEvents} title="Add your own events by dragging on the calendar">
                  Add events
                </button>
                {boards.length > 0 && (
                  <button type="button" className="btn" aria-pressed={editingBoards} onClick={() => smoothly(() => setMode("boards"))} title="Add cards to your boards, and move them along">
                    Edit boards
                  </button>
                )}
              </div>
              {arranging && (
                <button type="button" className="btn subtle" aria-pressed={!paneHidden} onClick={() => smoothly(() => setPaneHidden(!paneHidden))} title="Show or hide the settings beside the preview">
                  {paneHidden ? "Show settings" : "Hide settings"}
                </button>
              )}
              {addingEvents && (
                <>
                  <div className="cluster" role="group" aria-label={weekly ? "Which week" : "Which days"} style={{ gap: 2 }}>
                    <button type="button" className="btn subtle square" aria-label={weekly ? "Earlier week" : "Earlier days"} disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}>
                      <Icon glyph={GLYPH.chevronLeft} />
                    </button>
                    <span className="caption" aria-live="polite" style={{ minWidth: 76, textAlign: "center", whiteSpace: "nowrap" }}>
                      {`${!weekly ? "" : ahead === 0 ? "This week · " : ahead === 1 ? "Next week · " : `In ${ahead} weeks · `}${rangeLabel(weekStart, weekEnd, locale)}`}
                    </span>
                    <button type="button" className="btn subtle square" aria-label={weekly ? "Later week" : "Later days"} disabled={(ahead + 1) * (weekly ? 7 : shownDays.length) > MAX_DAYS_AHEAD} onClick={() => setAhead(ahead + 1)}>
                      <Icon glyph={GLYPH.chevronRight} />
                    </button>
                  </div>
                  <button type="button" className="btn" onClick={() => newEvent(ahead > 0 ? weekStart : today)}>
                    <Icon glyph={GLYPH.add} />
                    New event
                  </button>
                  {coming.length > 0 && (
                    <Menu
                      label="Your events"
                      glyph={GLYPH.calendar}
                      items={coming.map(({ event, index }) => ({
                        label: `${event.title} · ${dayText(event)}, ${event.start === event.end ? "due " : ""}${formatTime(toMinute(event.start), locale)}`,
                        onSelect: () => setDraft({ index, event }),
                      }))}
                    />
                  )}
                </>
              )}
              {editingBoards && (
                <>
                  <button type="button" className="btn" onClick={() => setCardDraft({ from: null, to: { board: boards[0].id, column: 0, card: null }, title: "" })}>
                    <Icon glyph={GLYPH.add} />
                    New card
                  </button>
                  {boards.some((b) => b.board.columns.some((c) => c.cards.length > 0)) && (
                    <Menu
                      label="Your cards"
                      glyph={GLYPH.board}
                      items={boards.flatMap(({ id, board }) =>
                        board.columns.flatMap((c, column) =>
                          c.cards.map((title, card) => ({ label: `${title} · ${board.name}, ${c.name}`, onSelect: () => setCardDraft({ from: { board: id, column, card }, to: { board: id, column, card }, title }) })),
                        ),
                      )}
                    />
                  )}
                </>
              )}
            </div>
          )}
          {editingBoards ? (
            <BoardsStage boards={boards} onCard={onCard} />
          ) : (
            <Canvas
              state={showSample ? { ...state, week: sampleWeek(previewWeek ?? state.week, calendarItem?.kind === "calendar" ? calendarItem.week.fullDayMinutes : 480), settings: { ...state.settings, calendars: [SAMPLE_CALENDAR] } } : previewWeek ? { ...state, week: previewWeek } : state}
              layout={layout}
              baseImageUrl={layout.base.kind === "image" ? api.assetUrl?.(layout.base.path) : undefined}
              onChange={edit}
              viewScale={viewScale}
              selectedId={selectedId}
              onSelect={select}
              locale={locale}
              mode={addingEvents ? "events" : "arrange"}
              onSlot={onSlot}
              focus={focus}
              onOverlap={() => setError("Blocks can't overlap, so it went back. Make the other block smaller first to make room.")}
            />
          )}
          {addingEvents ? (
            <>
              <p className="caption">
                {timed ? "Drag down a day to add an event" : "Click a day to add an event"}; click one of yours to change it.{" "}
                {ahead === 0 ? "Your settings are under Layout & settings." : weekly ? "Your wallpaper shows this week; these events appear on it when their week comes." : "Your wallpaper starts with today; these events appear on it when their day comes."}
              </p>
              {mine && !mine.enabled && <Note tone="error">“My events” is switched off on the Calendars tab, so your events don't show and don't remind you.</Note>}
            </>
          ) : editingBoards ? (
            <p className="caption">
              Click a column to add a card, or a card to change it. Drag a card to move it. Your wallpaper follows straight away.
              {layout.items.filter((i) => i.item.kind === "board").length > boards.length && " Your new board comes here once you press Apply."}
            </p>
          ) : showSample ? (
            <p className="caption">This is a sample week. Your own events show here once you add a calendar; until then your wallpaper's week is empty.</p>
          ) : setup && tab !== "layout" ? (
            <p className="caption">This is your screen. It changes as you choose, and your desktop changes when you apply.</p>
          ) : (
            <p className="caption">Drag the blocks to move them, and their edges to resize them. Nothing on your desktop changes until you apply.</p>
          )}
        </div>
        <aside className="pane" hidden={!paneShown}>
          <header>{setup ? <Steps steps={TABS} current={step} onStep={(i) => setTab(TABS[i].id)} /> : <Selector label="Planner sections" tabs={TABS} value={tab} onChange={setTab} marked={unapplied} markLabel="not applied yet" />}</header>
          <div className="content" ref={pane} id="pane-content" role={setup ? undefined : "tabpanel"} aria-labelledby={setup ? undefined : `tab-${tab}`}>
            <SidePanel tab={tab} api={api} state={state} layout={layout} selectedId={selectedId} onSelect={setSelectedId} setLayout={edit} reload={reload} linkDraft={linkDraft} setLinkDraft={setLinkDraft} onPlaceIcons={() => setAsking(true)} />
          </div>
          {setup && (
            <footer>
              <button type="button" className="btn" disabled={step === 0} onClick={() => setTab(TABS[step - 1].id)}>
                Back
              </button>
              {step < TABS.length - 1 ? (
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
          paused={state.settings.paused}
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
      {cardDraft && (
        <CardDialog key={JSON.stringify(cardDraft)} draft={cardDraft} boards={boards} busy={busy} onSave={(title, to) => void changeCard(cardDraft.from, to, title)} onDelete={() => void changeCard(cardDraft.from, null, cardDraft.title)} onClose={() => setCardDraft(null)} />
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
