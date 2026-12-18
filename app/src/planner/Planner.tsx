// SPDX-License-Identifier: GPL-3.0-or-later
// The planner window: the command bar, the screen preview, and the pane.
// On first run the pane's tabs become setup steps that end on Apply.
// After setup, the preview has two modes: Arrange (move and resize the
// blocks) and Add events (drag on the calendar to add your own events).
import { useCallback, useEffect, useRef, useState } from "react";
import { api as realApi, type Api } from "../api";
import type { ApplyResult } from "../generated/ApplyResult";
import type { Layout } from "../generated/Layout";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { PlannerState } from "../generated/PlannerState";
import type { WeekView } from "../generated/WeekView";
import { toPx } from "../render/geometry";
import { ApplyBar, AutoArrangeDialog } from "./ApplyBar";
import { Canvas, type Slot } from "./Canvas";
import { EventDialog, isoDate, LAST_MINUTE, MY_EVENTS_FILE, toMinute, toTime, type Draft } from "./EventDialog";
import { collides } from "./geometry";
import { SidePanel, TABS, type Tab } from "./SidePanel";
import { dayOfMonth, formatTime, weekdayShort } from "../render/format";
import { Dialog, GLYPH, Icon, Menu, Note, Selector, Steps } from "./ui";

// The window's parts around the preview, in CSS px (fluent.css's shell).
const PANE_PX = 380;
const BAR_PX = 56;
const PAD_PX = 24;
const CAPTION_PX = 52; // the 12 px gap and a caption of up to two lines
const MODES_PX = 44; // the mode switch above the preview, and its gap
/** How many of your coming events the "Your events" menu lists. */
const MENU_EVENTS = 15;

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

/** The scale that fits a `viewW` x `viewH` part of the screen into the stage. */
function useViewScale(viewW: number | undefined, viewH: number | undefined, paneShown: boolean): number {
  const compute = useCallback(() => {
    if (!viewW || !viewH) return 1;
    // clientWidth/Height leave out scrollbars, so the preview never causes one.
    const root = typeof document === "undefined" ? null : document.documentElement;
    const w = (root?.clientWidth || 1280) - (paneShown ? PANE_PX : 0) - 2 * PAD_PX;
    const h = (root?.clientHeight || 800) - BAR_PX - 2 * PAD_PX - CAPTION_PX - MODES_PX;
    return Math.max(0.1, Math.min(w / viewW, h / viewH));
  }, [viewW, viewH, paneShown]);
  const [scale, setScale] = useState(compute);
  useEffect(() => {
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
  const [mode, setMode] = useState<"arrange" | "events">("arrange");
  const [planned, setPlanned] = useState<PlannedEvent[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** An action that takes back the last one, offered in the notice row (deleting an event). */
  const [undo, setUndo] = useState<{ text: string; run: () => Promise<void> } | null>(null);
  const [closing, setClosing] = useState(false);
  const saved = useRef<Layout | null>(null);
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
  // In Add events the preview zooms to the calendar, the only thing to aim at,
  // and the settings pane steps aside so the calendar gets the whole window.
  const addingEvents = !!state && !(state.firstRun && !skipped) && mode === "events";
  const calendarRect = layout?.items.find((i) => i.item.kind === "calendar")?.rect;
  const focus = addingEvents && calendarRect && state ? toPx(calendarRect, state.workArea) : undefined;
  const view = focus ?? state?.screen;
  const viewScale = useViewScale(view?.w, view?.h, !addingEvents);

  // Each tab and step starts at its top, not where the last one was scrolled to.
  useEffect(() => {
    if (pane.current) pane.current.scrollTop = 0;
  }, [tab]);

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
  const calendarItem = layout?.items.find((i) => i.item.kind === "calendar")?.item;
  const calendarKey = calendarItem ? JSON.stringify(calendarItem) : "";
  useEffect(() => {
    if (!calendarItem || calendarItem.kind !== "calendar" || typeof api.previewWeek !== "function") return;
    let live = true;
    const { kind: _kind, ...settings } = calendarItem;
    api.previewWeek(settings).then((w) => live && setPreviewWeek(w), () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarKey, api, state]);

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
  pendingRef.current = pending;
  const style = calendarItem?.kind === "calendar" ? calendarItem.style : "timeGrid";

  const run = async (work: () => Promise<string>) => {
    setAsking(false);
    setBusy(true);
    setError(null);
    setMessage(null);
    setUndo(null);
    try {
      setMessage(await work());
      await reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const apply = () =>
    run(async () => {
      const first = state.firstRun;
      await api.saveLayout(layout);
      const result = applyMessage(await api.applyLayout());
      // The end of setup says what happened and how to come back; the icon count comes second.
      return first
        ? `Your new wallpaper is set, and Backlith keeps it up to date. To change it later, open Backlith from its icon by the clock (it may be under the ^ arrow). To add your own events, switch the preview to Add events. ${result}`
        : result;
    });
  const saveOnly = () =>
    run(async () => {
      await api.saveLayout(layout);
      return "Saved. Your icons were not moved, so they may cover your tools.";
    });
  const askThenApply = () => (state.autoArrange || state.alignToGrid ? setAsking(true) : void apply());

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
      const index = planned.findIndex((e) => e.date === slot.date && e.title === hit.title && toMinute(e.start) === hit.start && toMinute(e.end) === hit.end);
      if (index >= 0) return setDraft({ index, event: planned[index] });
    }
    newEvent(slot.date, slot.start, slot.end);
  };
  const coming = planned.map((event, index) => ({ event, index })).filter(({ event }) => event.date >= today).slice(0, MENU_EVENTS);

  const select = (id: string) => {
    setSelectedId(id);
    // Selecting a block opens its settings, except during setup, where the steps lead.
    if (!setup) setTab(layout.items.find((i) => i.id === id)?.item.kind === "calendar" ? "style" : "layout");
  };
  const resume = () => void run(async () => (await api.resume(), "Backlith is running again. Your wallpaper will update in a moment."));

  return (
    <div className="shell">
      <ApplyBar
        setup={setup}
        canApply={canApply}
        busy={busy}
        pending={pending}
        startAtSignIn={state.settings.startAtSignIn}
        onApply={askThenApply}
        onDiscard={() => saved.current && setLayout(saved.current)}
        onSkipSetup={() => setSkipped(true)}
        onPutIconsBack={() => void run(async () => (await api.putIconsBack(), "Your icons are back where they were."))}
        onRestoreWallpaper={() => void run(async () => (await api.restoreWallpaper(), "Your old wallpaper is back."))}
        onStartAtSignIn={(on) => void run(async () => (await api.setStartAtSignIn(on), on ? "Backlith will start when you sign in to Windows." : "Backlith won't start when you sign in. Start it from the Start menu."))}
      />
      <div className="notice stack" style={{ gap: 8 }}>
        {state.settings.paused && (
          <Note
            tone="info"
            action={
              <button type="button" className="btn" onClick={resume} disabled={busy}>
                Resume
              </button>
            }
          >
            Backlith is paused, so it isn't changing your wallpaper or moving your icons.
          </Note>
        )}
        {undo && (
          <Note
            tone="good"
            onDismiss={() => setUndo(null)}
            action={
              <button type="button" className="btn" onClick={() => void run(async () => (await undo.run(), "Put back."))}>
                Undo
              </button>
            }
          >
            {undo.text}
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
      <main className={`workspace${addingEvents ? " no-pane" : ""}`}>
        <div className="stage">
          {!setup && (
            <div className="modes">
              <div className="segmented" role="group" aria-label="What the preview does">
                <button type="button" className="btn" aria-pressed={mode === "arrange"} onClick={() => setMode("arrange")} title="Move and resize the calendar and the icon zones">
                  Arrange
                </button>
                <button type="button" className="btn" aria-pressed={mode === "events"} onClick={() => setMode("events")} title="Add your own events by dragging on the calendar">
                  Add events
                </button>
              </div>
              {addingEvents && (
                <>
                  <button type="button" className="btn" onClick={() => newEvent(today)}>
                    <Icon glyph={GLYPH.add} />
                    New event
                  </button>
                  {coming.length > 0 && (
                    <Menu
                      label="Your events"
                      glyph={GLYPH.calendar}
                      items={coming.map(({ event, index }) => ({
                        label: `${event.title} · ${weekdayShort(event.date, locale)} ${dayOfMonth(event.date)}, ${formatTime(toMinute(event.start), locale)}`,
                        onSelect: () => setDraft({ index, event }),
                      }))}
                    />
                  )}
                </>
              )}
            </div>
          )}
          <Canvas
            state={previewWeek ? { ...state, week: previewWeek } : state}
            layout={layout}
            baseImageUrl={layout.base.kind === "image" ? api.assetUrl?.(layout.base.path) : undefined}
            onChange={setLayout}
            viewScale={viewScale}
            selectedId={selectedId}
            onSelect={select}
            locale={locale}
            mode={addingEvents ? "events" : "arrange"}
            onSlot={onSlot}
            focus={focus}
          />
          {addingEvents ? (
            <>
              <p className="caption">
                {style === "timeGrid" ? "Drag down a day on the calendar to add an event" : "Click a day on the calendar to add an event"}, or click one of your events to change it. Your events show on the wallpaper straight away. Switch back to Arrange for your settings.
              </p>
              {mine && !mine.enabled && <Note tone="error">“My events” is switched off on the Calendars tab, so your events don't show.</Note>}
            </>
          ) : (
            <p className="caption">Drag the blocks to move them, and their edges to resize them. Nothing on your desktop changes until you apply.</p>
          )}
        </div>
        <aside className="pane" hidden={addingEvents}>
          <header>{setup ? <Steps steps={TABS} current={step} /> : <Selector label="Planner sections" tabs={TABS} value={tab} onChange={setTab} />}</header>
          <div className="content" ref={pane} id="pane-content" role={setup ? undefined : "tabpanel"} aria-labelledby={setup ? undefined : `tab-${tab}`}>
            <SidePanel tab={tab} api={api} state={state} layout={layout} selectedId={selectedId} onSelect={setSelectedId} setLayout={setLayout} reload={reload} />
          </div>
          {setup && (
            <footer>
              <button type="button" className="btn" disabled={step === 0} onClick={() => setTab(TABS[step - 1].id)}>
                Back
              </button>
              {step < TABS.length - 1 ? (
                <button type="button" className="btn accent" onClick={() => setTab(TABS[step + 1].id)}>
                  Next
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
          onDeleted={(before, title) => {
            setMessage(null);
            setUndo({ text: `Deleted “${title}”.`, run: () => api.savePlannedEvents(before) });
          }}
        />
      )}
      {closing && (
        <Dialog
          title="Close without applying?"
          onCancel={() => setClosing(false)}
          buttons={
            <>
              <button type="button" className="btn accent" autoFocus onClick={() => setClosing(false)}>
                Keep editing
              </button>
              <button type="button" className="btn" onClick={() => void api.closeWindow()}>
                Close without applying
              </button>
            </>
          }
        >
          <p>Your changes aren't on your wallpaper yet. To use them, keep editing and press Apply.</p>
        </Dialog>
      )}
      {asking && <AutoArrangeDialog autoArrange={state.autoArrange} alignToGrid={state.alignToGrid} onContinue={() => void apply()} onSaveOnly={() => void saveOnly()} onCancel={() => setAsking(false)} />}
    </div>
  );
}
