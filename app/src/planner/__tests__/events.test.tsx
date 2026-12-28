// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { happensOn, MY_EVENTS_FILE } from "../EventDialog";
import { Planner } from "../Planner";
import { openItem, plannerState } from "./fixture";

const CLIMBING: PlannedEvent = { title: "Climbing", date: "2026-11-26", start: "18:00", end: "19:00" };

/** The fixture with a "My events" calendar holding `planned`, drawn in the week as the core would. */
function withMine(planned: PlannedEvent[], style: "timeGrid" | "dayStacks" = "timeGrid"): PlannerState {
  const state = plannerState();
  state.settings.calendars.push({ id: "mine", name: "My events", color: "#8FD15A", enabled: true, kind: { kind: "schedule", file: MY_EVENTS_FILE } });
  for (const item of state.settings.layout.items) if (item.item.kind === "calendar") item.item.style = style;
  for (const p of planned) {
    const [sh, sm] = p.start.split(":").map(Number);
    const [eh, em] = p.end.split(":").map(Number);
    state.week.days.find((d) => d.date === p.date)?.events.push({ calendarId: "mine", title: p.title, location: null, startMinute: sh * 60 + sm, endMinute: eh * 60 + em, done: false, countsAsBusy: true, continuesFromPreviousDay: false, continuesToNextDay: false });
  }
  return state;
}

function setup(planned: PlannedEvent[] = [], state = withMine(planned), extra: Partial<Record<keyof Api, unknown>> = {}) {
  const api = {
    plannerState: vi.fn(async () => state),
    plannedEvents: vi.fn(async () => planned),
    previewWeek: vi.fn(async () => state.week),
    savePlannedEvents: vi.fn(async () => {}),
    ...extra,
  } as unknown as Api;
  render(<Planner api={api} locale="en-GB" />);
  return api;
}

// jsdom lays nothing out: give each Time grid column 1 px per minute, from its first hour.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const col = this as HTMLElement;
    return col.dataset?.from ? new DOMRect(0, 0, 100, Number(col.dataset.to) - Number(col.dataset.from)) : new DOMRect(0, 0, 0, 0);
  });
});
afterEach(() => vi.restoreAllMocks());

const openCalendar = () => openItem("Calendar");
const column = (date: string) => screen.getByTestId("calendar-stage").querySelector(`[data-date="${date}"]`)!;
/** A press at `fromMinute` after the column's first hour (7 am), dragged to `toMinute`. */
function drag(el: Element, fromMinute: number, toMinute: number) {
  fireEvent.pointerDown(el, { clientY: fromMinute, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(el, { clientY: toMinute, pointerId: 1, pointerType: "mouse" });
  fireEvent.pointerUp(el, { clientY: toMinute, pointerId: 1, pointerType: "mouse" });
}

test("the calendar opens as large as the window allows, to add events on, and Back brings the screen back", async () => {
  setup();
  expect(await screen.findByTestId("frame-zone-1")).toBeInTheDocument();
  await openCalendar();
  expect(screen.queryByTestId("frame-zone-1")).toBeNull();
  // jsdom's window counts as 1280 px wide: less the pane and the padding.
  expect(screen.getByTestId("calendar-stage").style.width).toBe("852px");
  expect(screen.getByText(/^Drag down a day to add an event/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Back to your components" }));
  expect(screen.getByTestId("frame-zone-1")).toBeInTheDocument();
});

test("dragging down a day on the calendar picks the time, and Save adds the event", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  drag(column("2026-11-24"), 120, 210); // 9:00, dragged to 10:30: the event ends where the pointer let go
  const dialog = screen.getByRole("dialog", { name: "New event" });
  expect(within(dialog).getByLabelText("Day")).toHaveValue("2026-11-24");
  expect(within(dialog).getByLabelText("Starts")).toHaveValue("09:00");
  expect(within(dialog).getByLabelText("Ends")).toHaveValue("10:30");
  expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "  Deep work " } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([CLIMBING, { title: "Deep work", date: "2026-11-24", start: "09:00", end: "10:30" }]));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.plannerState).toHaveBeenCalledTimes(2);
});

test("a click without dragging gives half an hour", async () => {
  setup();
  await openCalendar();
  drag(column("2026-11-25"), 240, 240); // 11:00, an empty slot
  expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
  expect(screen.getByLabelText("Starts")).toHaveValue("11:00");
  expect(screen.getByLabelText("Ends")).toHaveValue("11:30");
});

test("clicking another calendar's event says whose it is, and offers to add one at its time", async () => {
  setup();
  await openCalendar();
  drag(within(column("2026-11-25") as HTMLElement).getByText("Standup"), 120, 120);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText(/^“Standup” is from Work · Outlook, 09:00 – 09:30\. Backlith only shows it/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add an event here" }));
  expect(await screen.findByRole("dialog", { name: "New event" })).toBeInTheDocument();
  expect(screen.getByLabelText("Starts")).toHaveValue("09:00");
  expect(screen.getByLabelText("Ends")).toHaveValue("09:30");
});

test("clicking one of your events opens it to change or delete", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  const mine = within(column("2026-11-26") as HTMLElement).getByText("Climbing");
  drag(mine, 660, 660);
  const dialog = screen.getByRole("dialog", { name: "Edit event" });
  fireEvent.change(within(dialog).getByLabelText("Ends"), { target: { value: "19:30" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([{ ...CLIMBING, end: "19:30" }]));

  drag(within(column("2026-11-26") as HTMLElement).getByText("Climbing"), 660, 660);
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenLastCalledWith([]));
  // A delete can be taken back.
  expect(await screen.findByText("Deleted “Climbing”.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenLastCalledWith([CLIMBING]));
});

test("Tab stays inside the event box", async () => {
  setup();
  await openCalendar();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  const cancel = screen.getByRole("button", { name: "Cancel" });
  cancel.focus();
  fireEvent.keyDown(cancel, { key: "Tab" });
  // Back to the box's first control: the Event / Deadline switch.
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Event" }));
});

test("the Deadline switch turns the new event into a deadline with one Due time", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  drag(column("2026-11-27"), 600, 600); // 17:00
  const dialog = screen.getByRole("dialog", { name: "New event" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Deadline" }));
  expect(screen.getByRole("dialog", { name: "New deadline" })).toBeInTheDocument();
  expect(within(dialog).queryByLabelText("Ends")).toBeNull();
  expect(within(dialog).getByLabelText("Due")).toHaveValue("17:00");
  fireEvent.change(within(dialog).getByLabelText("Due"), { target: { value: "23:55" } });
  fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Essay" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([CLIMBING, { title: "Essay", date: "2026-11-27", start: "23:55", end: "23:55" }]));
});

test("clicking one of your deadlines opens it as a deadline, and it can become an event again", async () => {
  const essay: PlannedEvent = { title: "Essay", date: "2026-11-27", start: "17:00", end: "17:00" };
  const api = setup([essay]);
  await openCalendar();
  drag(within(column("2026-11-27") as HTMLElement).getByText("Essay"), 600, 600);
  const dialog = screen.getByRole("dialog", { name: "Edit deadline" });
  expect(within(dialog).getByLabelText("Due")).toHaveValue("17:00");
  fireEvent.click(within(dialog).getByRole("button", { name: "Event" }));
  expect(within(dialog).getByLabelText("Ends")).toHaveValue("18:00");
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([{ ...essay, end: "18:00" }]));
});

test("in a style without hours, the caption says to click a day", async () => {
  setup([], withMine([], "dayStacks"));
  await openCalendar();
  expect(screen.getByText(/^Click a day to add an event/)).toBeInTheDocument();
});

test("in a style without hours, clicking a day opens it at 9 am", async () => {
  setup([], withMine([], "dayStacks"));
  await openCalendar();
  drag(column("2026-11-27"), 0, 0);
  expect(screen.getByLabelText("Day")).toHaveValue("2026-11-27");
  expect(screen.getByLabelText("Starts")).toHaveValue("09:00");
  expect(screen.getByLabelText("Ends")).toHaveValue("10:00");
});

test("your coming events are listed on the calendar's page, to open without the pointer", async () => {
  const later = (title: string): PlannedEvent => ({ title, date: "2099-01-05", start: "08:30", end: "09:00" });
  setup([CLIMBING, later("Dentist"), later("Bank"), later("Haircut")]);
  await openCalendar();
  // The shown week's events are listed even when past, so every one on the stage can be reached by keyboard.
  expect(screen.getByRole("button", { name: /^Climbing/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Haircut/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Show all 4" }));
  fireEvent.click(screen.getByRole("button", { name: /^Haircut/ }));
  expect(screen.getByRole("dialog", { name: "Edit event" })).toBeInTheDocument();
  expect(screen.getByLabelText("Title")).toHaveValue("Haircut");
});

test("an end before the start can't be saved, and the core's errors show", async () => {
  setup([], withMine([]), { savePlannedEvents: vi.fn(async () => Promise.reject("Event 1 (Gym): `title` is missing.")) });
  await openCalendar();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Gym" } });
  fireEvent.change(screen.getByLabelText("Starts"), { target: { value: "10:00" } });
  fireEvent.change(screen.getByLabelText("Ends"), { target: { value: "08:00" } });
  expect(screen.getByText("The event must end after it starts, on the same day.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Ends"), { target: { value: "11:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Event 1 (Gym): `title` is missing.")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

test("the calendar can look at the coming weeks", async () => {
  const api = setup();
  await openCalendar();
  const ahead = () => (api.previewWeek as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[1];
  const start = screen.getByText(/^(This|Next) week · /).textContent!;
  fireEvent.click(screen.getByRole("button", { name: "Later week" }));
  expect(screen.getByText(start.startsWith("This") ? /^Next week · / : /^In 2 weeks · /)).toBeInTheDocument();
  await waitFor(() => expect(ahead()).toBe(start.startsWith("This") ? 1 : 2));
  expect(screen.getByText(/these events appear on it when their week comes/)).toBeInTheDocument();
});

test("saving an event says so, with Undo", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  drag(column("2026-11-24"), 120, 120);
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Gym" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Saved “Gym”.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenLastCalledWith([CLIMBING]));
});

test("Ctrl+Z takes back the last thing done: the event just saved, then the style before it", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Gym" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Saved “Gym”.")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenLastCalledWith([CLIMBING]));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  await waitFor(() => expect(screen.queryByText("Saved “Gym”.")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "Undo last change" }));
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Undo last change" })).toBeDisabled();
});

test("an event saved before the last edit is no longer what Undo takes back", async () => {
  const api = setup([CLIMBING]);
  await openCalendar();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Gym" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Saved “Gym”.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.queryByText("Saved “Gym”.")).toBeNull();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  expect(api.savePlannedEvents).toHaveBeenCalledTimes(1);
});

test("an event can repeat until a day, and remind you", async () => {
  const api = setup();
  await openCalendar();
  drag(column("2026-11-28"), 180, 240); // Saturday, 10:00 – 11:00
  const dialog = screen.getByRole("dialog", { name: "New event" });
  fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Laundry" } });
  expect(within(dialog).queryByLabelText("Until (optional)")).toBeNull();
  fireEvent.change(within(dialog).getByLabelText("Repeats"), { target: { value: "weekly" } });
  expect(within(dialog).getByLabelText("First day")).toHaveValue("2026-11-28");
  fireEvent.change(within(dialog).getByLabelText("Until (optional)"), { target: { value: "2027-02-27" } });
  fireEvent.change(within(dialog).getByLabelText("Remind me"), { target: { value: "0" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([{ title: "Laundry", date: "2026-11-28", start: "10:00", end: "11:00", repeat: "weekly", until: "2027-02-27", remind: 0 }]));
});

test("clicking a repeat opens the event it belongs to, not its twin on another weekday", async () => {
  const gym = (date: string): PlannedEvent => ({ title: "Gym", date, start: "18:00", end: "19:00", repeat: "weekly", remind: 10 });
  const [monday, wednesday] = [gym("2026-11-02"), gym("2026-11-04")];
  const state = withMine([{ ...wednesday, date: "2026-11-25" }]);
  const api = setup([monday, wednesday], state);
  await openCalendar();
  drag(within(column("2026-11-25") as HTMLElement).getByText("Gym"), 660, 660);
  const dialog = screen.getByRole("dialog", { name: "Edit event" });
  expect(within(dialog).getByLabelText("First day")).toHaveValue("2026-11-04");
  expect(within(dialog).getByLabelText("Remind me")).toHaveDisplayValue("10 minutes before");
  expect(within(dialog).getByText(/changes every repeat/)).toBeInTheDocument();
  // Turned into a one-off, nothing of the repeat is left behind.
  fireEvent.change(within(dialog).getByLabelText("Repeats"), { target: { value: "" } });
  expect(within(dialog).getByRole("button", { name: "Delete every repeat" })).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalled());
  expect(JSON.parse(JSON.stringify((api.savePlannedEvents as ReturnType<typeof vi.fn>).mock.lastCall![0][1]))).toEqual({ title: "Gym", date: "2026-11-04", start: "18:00", end: "19:00", remind: 10 });
});

// The same cases as repeats_every_day_week_or_month_from_its_date in crates/backlith-core/tests/schedule.rs.
test("a repeat falls on the same days as in the core", () => {
  const on = (date: string, repeat: PlannedEvent["repeat"], days: string[], until?: string) => days.filter((d) => happensOn({ title: "Laundry", date, start: "18:00", end: "19:00", repeat, until }, d));
  expect(on("2026-11-25", "daily", ["2026-11-24", "2026-11-25", "2026-11-27"])).toEqual(["2026-11-25", "2026-11-27"]);
  expect(on("2026-11-04", "weekly", ["2026-11-25", "2026-11-26", "2026-12-02"])).toEqual(["2026-11-25", "2026-12-02"]);
  expect(on("2026-01-31", "monthly", ["2027-01-31", "2027-02-27", "2027-02-28", "2027-04-30"])).toEqual(["2027-01-31", "2027-02-28", "2027-04-30"]);
  expect(on("2026-11-25", "daily", ["2026-11-26", "2026-11-27"], "2026-11-26")).toEqual(["2026-11-26"]);
  expect(on("2026-11-25", undefined, ["2026-11-25", "2026-11-26"])).toEqual(["2026-11-25"]);
});

test("a repeating event stays listed after its first day, with how it repeats", async () => {
  setup([{ title: "Rent", date: "2025-01-31", start: "12:00", end: "12:00", repeat: "monthly" }, { title: "Old course", date: "2025-01-07", start: "10:00", end: "11:00", repeat: "weekly", until: "2025-06-24" }]);
  await openCalendar();
  expect(screen.getByRole("button", { name: /^Rent.*day 31 of every month, due 12:00$/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Old course/ })).toBeNull();
});

test("with another number of days, looking ahead goes by those days", async () => {
  const state = withMine([]);
  for (const item of state.settings.layout.items) if (item.item.kind === "calendar") item.item.week = { ...item.item.week, mode: "next7Days", days: 3 };
  state.week.days = state.week.days.slice(2, 5);
  setup([], state);
  await openCalendar();
  expect(screen.getByText("25 – 27 November")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Later days" }));
  expect(screen.getByText(/Your wallpaper starts with today/)).toBeInTheDocument();
});

test("before the first Apply, an event says when it will show", async () => {
  setup([], { ...withMine([]), firstRun: true });
  fireEvent.click(await screen.findByRole("button", { name: /^Calendar.* · / }));
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  expect(screen.getByText(/^It shows on your wallpaper once you apply, in the “My events” calendar/)).toBeInTheDocument();
});
