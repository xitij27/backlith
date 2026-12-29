// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { BoardColumn } from "../../generated/BoardColumn";
import type { CalendarSource } from "../../generated/CalendarSource";
import type { DesktopIcon } from "../../generated/DesktopIcon";
import type { Layout } from "../../generated/Layout";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import type { RenderInput } from "../../generated/RenderInput";
import type { WeekView } from "../../generated/WeekView";
import mockup from "../../render/__tests__/mockup-week.json";
import { readCard } from "../../render/format";
import { addDays, countsByItself, daysBetween, happensOn, isAllDay, isMine, MY_EVENTS_FILE, toMinute } from "../events";

const input = mockup as unknown as RenderInput;

export const ICON_NAMES = ["Recycle Bin", "Projects", "Downloads", "Notes.txt", "Report.pdf", "Photos", "Terminal", "Music"];

export function icons(): DesktopIcon[] {
  return ICON_NAMES.map((n, i) => ({ id: `C:\\Users\\me\\Desktop\\${n}`, name: n, position: { x: 0, y: i * 100 } }));
}

/** A calendar and an icon zone, "Downloads", that fill the screen; the week of 23 to 29 November 2026. */
export function plannerState(layout: Layout = structuredClone(input.layout)): PlannerState {
  return {
    settings: { version: 1, layout, calendars: structuredClone(input.calendars), startAtSignIn: true, paused: false },
    icons: icons(),
    screen: input.screen,
    workArea: input.workArea,
    grid: { cellW: 100, cellH: 100, scale: 1 },
    week: structuredClone(input.week),
    events: [],
    coming: [],
    counted: [],
    sources: [],
    autoArrange: false,
    alignToGrid: false,
    firstRun: false,
    iconsLeftAlone: false,
  };
}

/** A layout with the calendar narrowed to x 200–1500 and a second, empty zone at x 1600–1900. */
export function twoZones(): Layout {
  const layout: Layout = structuredClone(input.layout);
  for (const item of layout.items) {
    if (item.item.kind === "calendar") item.rect = { x: 200 / 1920, y: 0, w: 1300 / 1920, h: 1 };
  }
  layout.items.push({ id: "zone-2", rect: { x: 1600 / 1920, y: 0, w: 300 / 1920, h: 328 / 1032 }, item: { kind: "iconZone", name: "Inbox", takesNewIcons: false, iconOrder: [] } });
  return layout;
}

export const columns = (todo: string[], doing: string[], done: string[]): BoardColumn[] => [
  { name: "To do", cards: todo },
  { name: "Doing", cards: doing },
  { name: "Done", cards: done },
];

/** `twoZones` with two boards as well, "Internship" and "House". */
export function withBoards(house = columns(["Laundry"], [], [])): Layout {
  const layout = twoZones();
  layout.items.push(
    { id: "work", rect: { x: 0.8, y: 412 / 1032, w: 0.2, h: 310 / 1032 }, item: { kind: "board", name: "Internship", columns: columns(["Report", "Email Sam"], ["Slides"], ["Contract"]) } },
    { id: "home", rect: { x: 0.8, y: 722 / 1032, w: 0.2, h: 310 / 1032 }, item: { kind: "board", name: "House", columns: house } },
  );
  return layout;
}

/** `state` with a calendar kept in Backlith's own format. */
export function withEvents(state: PlannerState, id: string, name: string, events: PlannedEvent[], timeZone?: string): PlannerState {
  state.settings.calendars.push({ id, name, color: "#8FD15A", enabled: true, kind: { kind: "schedule", file: id === "mine" ? MY_EVENTS_FILE : `${id}.json` } });
  state.events.push({ calendarId: id, ...(timeZone && { timeZone }), events });
  return state;
}

/** The fixture's week with the events of Backlith's own calendars drawn into it, as the core does. */
function drawnWeek({ week, events: lists, settings }: PlannerState): WeekView {
  const drawn = structuredClone(week);
  for (const { calendarId, events } of lists) {
    for (const [index, e] of events.entries()) {
      for (const day of drawn.days.filter((d) => happensOn(e, d.date))) {
        const event = { index, date: day.date };
        if (isAllDay(e)) day.allDay.push({ calendarId, title: e.title, color: e.color, event });
        else day.events.push({ calendarId, title: e.title, location: e.location ?? null, startMinute: toMinute(e.start), endMinute: toMinute(e.end), done: false, countsAsBusy: true, continuesFromPreviousDay: false, continuesToNextDay: false, color: e.color, event });
      }
    }
  }
  for (const { board, text, due } of dueCards(settings.layout)) drawn.days.find((d) => d.date === due)?.allDay.push({ calendarId: board, title: text });
  for (const day of drawn.days) day.events.sort((a, b) => a.startMinute - b.startMinute);
  return drawn;
}

/** The cards that are due and not done. */
const dueCards = (layout: Layout) =>
  layout.items.flatMap(({ id, item }) =>
    item.kind !== "board" ? [] : item.columns.slice(0, Math.max(1, item.columns.length - 1)).flatMap((c) => c.cards.map((card) => ({ board: id, ...readCard(card) })).filter((c) => c.due !== "")),
  );

/** What Up next and Countdown show of that week, as the core works it out. */
function shownEvents(state: PlannerState, week: WeekView): Pick<PlannerState, "coming" | "counted"> {
  const now = week.days.findIndex((d) => d.isToday);
  const coming = week.days.slice(now).flatMap((day, inDays) =>
    day.events.filter((e) => inDays > 0 || e.endMinute > week.nowMinute).map((e) => ({ calendarId: e.calendarId, title: e.title, location: e.location, date: day.date, inDays, startMinute: e.startMinute, endMinute: e.endMinute, now: inDays === 0 && e.startMinute <= week.nowMinute, color: e.color, event: e.event })),
  );
  const today = week.days[now].date;
  const counted = state.events.flatMap(({ calendarId, events }) =>
    events.flatMap((e, index) => {
      if (!(e.countdown ?? countsByItself(e))) return [];
      for (let date = today, inDays = 0; inDays < 400; date = addDays(date, 1), inDays++) {
        if (!happensOn(e, date)) continue;
        const [startMinute, endMinute] = isAllDay(e) ? [null, null] : [toMinute(e.start), toMinute(e.end)];
        return [{ calendarId, title: e.title, location: e.location ?? null, date, inDays, startMinute, endMinute, now: false, color: e.color, event: { index, date } }];
      }
      return [];
    }),
  );
  const cards = dueCards(state.settings.layout).map(({ board, text, due }) => ({ calendarId: board, title: text, location: null, date: due, inDays: daysBetween(today, due), startMinute: null, endMinute: null, now: false }));
  return { coming, counted: [...counted, ...cards.filter((c) => c.inDays >= 0)].sort((a, b) => a.inDays - b.inDays) };
}

/** A stand-in for the core. It keeps what it is given, and draws the wallpaper at once; `calls` are its changes to the desktop, in order. `planned` is what "My events" holds. */
export function fakeCore(start: Partial<PlannerState> = {}, planned: PlannedEvent[] = [], extra: Partial<Record<keyof Api, unknown>> = {}) {
  const core = { state: { ...plannerState(), ...start }, calls: [] as string[] };
  if (planned.length > 0 && !core.state.settings.calendars.some(isMine)) withEvents(core.state, "mine", "My events", planned);
  const hear = { drawing: () => {}, drawn: (_problem: string | null) => {}, paused: () => {}, newEvent: () => {}, close: () => false as boolean };
  const listen = <K extends keyof typeof hear>(what: K) => vi.fn(async (handler: (typeof hear)[K]) => ((hear[what] = handler), () => {}));
  const set = (patch: Partial<PlannerState["settings"]>) => (core.state = { ...core.state, settings: { ...core.state.settings, ...patch } });
  const draw = () => {
    if (core.state.firstRun || core.state.settings.paused) return;
    hear.drawing();
    hear.drawn(null);
  };
  /** A change to the desktop, which is then drawn. */
  const change = <A extends unknown[]>(name: string, make: (...args: A) => void) =>
    vi.fn(async (...args: A) => {
      core.calls.push(name);
      make(...args);
      setTimeout(draw, 0);
    });
  const add = (source: CalendarSource) => (set({ calendars: [...core.state.settings.calendars, source] }), draw(), { id: source.id, ok: true, message: null, eventCount: 3 });
  const api = {
    plannerState: vi.fn(async () => ({ ...structuredClone(core.state), week: drawnWeek(core.state), ...shownEvents(core.state, drawnWeek(core.state)) })),
    saveLayout: change("save", (layout: Layout) => void set({ layout: structuredClone(layout) })),
    applyLayout: change("place icons", () => void (core.state = { ...core.state, firstRun: false, iconsLeftAlone: false, autoArrange: false, alignToGrid: false })),
    applyWithoutMovingIcons: change("leave icons", () => void (core.state = { ...core.state, firstRun: false, iconsLeftAlone: true })),
    savePlannedEvents: change("events", (calendar: string | null, events: PlannedEvent[]) => {
      if (calendar === null && !core.state.settings.calendars.some(isMine)) core.state = withEvents(structuredClone(core.state), "mine", "My events", []);
      const id = calendar ?? core.state.settings.calendars.find(isMine)!.id;
      core.state = { ...core.state, week: { ...core.state.week, eventsVersion: core.state.week.eventsVersion + 1 }, events: core.state.events.map((l) => (l.calendarId === id ? { ...l, events: structuredClone(events) } : l)) };
    }),
    previewWeek: vi.fn(async () => drawnWeek(core.state)),
    setStartAtSignIn: vi.fn(async (startAtSignIn: boolean) => void set({ startAtSignIn })),
    saveBasePicture: vi.fn(async () => "C:\\base\\picture-1.png"),
    recentPictures: vi.fn(async () => []),
    assetUrl: (path: string) => `asset:${path}`,
    putIconsBack: vi.fn(async () => void (core.state = { ...core.state, iconsLeftAlone: true })),
    restoreWallpaper: vi.fn(async () => (set({ paused: true }), true)),
    pause: vi.fn(async () => void set({ paused: true })),
    resume: vi.fn(async () => (set({ paused: false }), draw())),
    onPausedChanged: listen("paused"),
    onNewEvent: listen("newEvent"),
    onDrawing: listen("drawing"),
    onDrawn: listen("drawn"),
    onCloseRequested: listen("close"),
    closeWindow: vi.fn(async () => {}),
    openCalendarPage: vi.fn(async () => {}),
    addLink: vi.fn(async (name: string, color: string) => add({ id: `link-${name}`, name, color, enabled: true, kind: { kind: "link" } })),
    upload: vi.fn(async (fileName: string) => add({ id: "file", name: "Uni", color: "#E06C9F", enabled: true, kind: { kind: "icsFile", file: fileName } })),
    updateSource: vi.fn(async (id: string, name: string, color: string, enabled: boolean) => void set({ calendars: core.state.settings.calendars.map((c) => (c.id === id ? { ...c, name, color, enabled } : c)) })),
    removeSource: vi.fn(async (id: string) => void set({ calendars: core.state.settings.calendars.filter((c) => c.id !== id) })),
    llmPrompt: vi.fn(async () => "PROMPT"),
  };
  return Object.assign(core, { api: { ...api, ...extra } as unknown as Api & typeof api, hear, item: (id: string) => core.state.settings.layout.items.find((i) => i.id === id), events: (id = "mine") => core.state.events.find((l) => l.calendarId === id)?.events ?? [] });
}

let presses = 0;
/** What a real press does: down, a move, and up. Each is a little beside the last, or two in a row would be a double-click. */
export function drag(el: Element, from: [number, number], to: [number, number], pointerType = "mouse") {
  const aside = (presses++ % 2) * 5;
  fireEvent.pointerDown(el, { clientX: from[0] + aside, clientY: from[1], pointerId: 1, pointerType, button: 0 });
  fireEvent.pointerMove(el, { clientX: to[0] + aside, clientY: to[1], pointerId: 1, pointerType });
  fireEvent.pointerUp(el, { clientX: to[0] + aside, clientY: to[1], pointerId: 1, pointerType });
}
/** A double-click: both presses, in the same place. */
export function doubleClick(el: Element, x = 40, y = 40) {
  for (const detail of [1, 2]) {
    fireEvent.pointerDown(el, { clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", button: 0 });
    fireEvent.pointerUp(el, { clientX: x, clientY: y, pointerId: 1, pointerType: "mouse" });
    if (el.isConnected) fireEvent.click(el, { detail });
  }
}
export const press = (el: Element) => drag(el, [10, 10], [10, 10]);

/** The row in the sidebar, once the planner has loaded. */
export const row = (name: string) => screen.findByRole("button", { name });
export const open = async (name: string) => fireEvent.click(await row(name));
/** Presses the cross beside a component's or a calendar's name. */
export const remove = (name: string) => fireEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));
/** Types over a name where it stands. */
export function rename(to: string, end = "Enter") {
  const field = screen.getByLabelText("Name");
  act(() => field.focus());
  fireEvent.change(field, { target: { value: to } });
  if (end === "blur") fireEvent.blur(field);
  else fireEvent.keyDown(field, { key: end });
}
/** Opens the options of the calendar that is open. */
export const options = () => fireEvent.click(screen.getByRole("button", { name: "Options" }));
/** Picks from a list by what it says. */
export function pick(label: string, choice: string) {
  const list = screen.getByLabelText<HTMLSelectElement>((text) => text.startsWith(label));
  fireEvent.change(list, { target: { value: [...list.options].find((o) => o.text === choice)!.value } });
}
export const picked = (label: string) => screen.getByLabelText<HTMLSelectElement>((text) => text.startsWith(label)).selectedOptions[0].text;
