// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { happensOn, MY_EVENTS_FILE } from "../events";
import { Planner } from "../Planner";
import { drag, fakeCore, open, options, plannerState } from "./fixture";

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

/** The open calendar, on the fixture's Wednesday. */
async function setup(planned: PlannedEvent[] = [], state = withMine(planned), extra: Parameters<typeof fakeCore>[2] = {}) {
  const core = fakeCore(state, planned, extra);
  render(<Planner api={core.api} locale="en-GB" />);
  await open("Calendar");
  return core;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-11-25T13:40"), toFake: ["Date"] });
  // jsdom lays nothing out: columns with an hours axis get one CSS px per minute, starting at y 0.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const col = this as HTMLElement;
    return col.dataset?.from ? new DOMRect(0, 0, 100, Number(col.dataset.to) - Number(col.dataset.from)) : new DOMRect(0, 0, 0, 0);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const column = (date: string) => screen.getByTestId("calendar-stage").querySelector<HTMLElement>(`[data-date="${date}"]`)!;
/** A press at `from` minutes after the column's first hour (7 am), let go at `to`. */
const mark = (el: Element, from: number, to = from) => drag(el, [0, from], [0, to]);
const box = () => screen.getByRole("dialog");
/** A label around a list of choices holds their names too, so only its start is compared. */
const field = (label: string) => within(box()).getByLabelText((text) => text.startsWith(label));
const set = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(within(box()).getByRole("button", { name }));
/** Enter in the title sends the form, as a browser does. */
const enter = () => fireEvent.submit(field("Title").closest("form")!);
const clickAway = () => fireEvent.pointerDown(document.body);
const saved = (core: ReturnType<typeof fakeCore>) => JSON.parse(JSON.stringify(core.planned));

test("dragging down a day picks the time, and the title and Enter are all it takes", async () => {
  const core = await setup([CLIMBING]);
  mark(column("2026-11-24"), 120, 210); // 9:00, let go at 10:30
  expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
  expect(field("Title")).toHaveFocus();
  expect([field("Day"), field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-24", "09:00", "10:30"]);
  set("Title", "  Deep work ");
  enter();
  expect(await screen.findByText("Added “Deep work”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([CLIMBING, { title: "Deep work", date: "2026-11-24", start: "09:00", end: "10:30" }]);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a click gives an hour, and a day without hours 9 am", async () => {
  await setup();
  mark(column("2026-11-25"), 240); // 11:00
  // Nothing but the title, the day and the times is in the way.
  expect(box().querySelector("details")).not.toHaveAttribute("open");
  expect([field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["11:00", "12:00"]);
  act(() => fireEvent.keyDown(field("Title"), { key: "Escape" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  // Escape closes the box, not the calendar.
  expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
});

test("in a style without hours, a click on a day adds an event at 9 am", async () => {
  await setup([], withMine([], "dayStacks"));
  mark(column("2026-11-27"), 0);
  expect([field("Day"), field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-27", "09:00", "10:00"]);
});

test("New event starts at the next hour of today", async () => {
  await setup();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  expect([field("Day"), field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-25", "14:00", "15:00"]);
});

test("in the night, before the calendar's day has begun, New event is for 9 am", async () => {
  vi.setSystemTime(new Date("2026-11-25T00:40"));
  await setup();
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  expect([field("Day"), field("Starts")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-25", "09:00"]);
});

test("a click anywhere else keeps what was typed, and an untouched box just closes", async () => {
  const core = await setup([CLIMBING]);
  mark(column("2026-11-24"), 120);
  clickAway();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(core.calls).toEqual([]);
  mark(column("2026-11-24"), 120);
  set("Title", "Gym");
  clickAway();
  expect(await screen.findByText("Added “Gym”.")).toBeInTheDocument();
  expect(saved(core)).toHaveLength(2);
});

test("clicking one of your events changes or deletes it, and both can be undone", async () => {
  const core = await setup([CLIMBING]);
  const mine = () => within(column("2026-11-26")).getByText("Climbing");
  mark(mine(), 660);
  expect(screen.getByRole("dialog", { name: "Change event" })).toBeInTheDocument();
  set("Ends", "19:30");
  press("Done");
  expect(await screen.findByText("Changed “Climbing”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ ...CLIMBING, end: "19:30" }]);
  fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(saved(core)).toEqual([CLIMBING]));

  await waitFor(() => {
    mark(mine(), 660);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  press("Delete");
  expect(await screen.findByText("Deleted “Climbing”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([]);
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  await waitFor(() => expect(saved(core)).toEqual([CLIMBING]));
});

test("clicking another calendar's event says whose it is, and offers to add one of your own there", async () => {
  await setup();
  mark(within(column("2026-11-25")).getByText("Standup"), 120);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("“Standup”, 09:00 – 09:30, is from Work · Outlook. Change it there.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add my own here" }));
  expect([field("Day"), field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-25", "09:00", "09:30"]);
});

test("a deadline has one time, when it is due", async () => {
  const core = await setup();
  mark(column("2026-11-27"), 600); // 17:00
  fireEvent.click(field("It's a deadline"));
  expect(screen.getByRole("dialog", { name: "New deadline" })).toBeInTheDocument();
  expect(within(box()).queryByLabelText("Ends")).toBeNull();
  expect(field("Due")).toHaveValue("17:00");
  set("Due", "23:55");
  set("Title", "Essay");
  enter();
  await waitFor(() => expect(saved(core)).toEqual([{ title: "Essay", date: "2026-11-27", start: "23:55", end: "23:55" }]));
});

test("one of your deadlines opens as one, and can become an event", async () => {
  const essay: PlannedEvent = { title: "Essay", date: "2026-11-27", start: "17:00", end: "17:00" };
  const core = await setup([essay]);
  mark(within(column("2026-11-27")).getByText("Essay"), 600);
  expect(screen.getByRole("dialog", { name: "Change deadline" })).toBeInTheDocument();
  // What it has of the lesser used ones is open to see.
  expect(box().querySelector("details")).toHaveAttribute("open");
  fireEvent.click(field("It's a deadline"));
  expect(field("Ends")).toHaveValue("18:00");
  press("Done");
  await waitFor(() => expect(saved(core)).toEqual([{ ...essay, end: "18:00" }]));
});

test("what is missing is only called wrong once it is to be saved, and the core's own words show too", async () => {
  const core = await setup([], withMine([]), { savePlannedEvents: vi.fn(async () => Promise.reject("Event 1 (Gym): too long.")) });
  mark(column("2026-11-24"), 120);
  expect(within(box()).queryByRole("alert")).toBeNull();
  press("Add");
  expect(within(box()).getByRole("alert")).toHaveTextContent("Give it a name.");
  set("Title", "Gym");
  set("Ends", "08:00");
  expect(within(box()).getByRole("alert")).toHaveTextContent("It has to end after it starts, on the same day.");
  clickAway();
  expect(box()).toBeInTheDocument();
  expect(core.api.savePlannedEvents).not.toHaveBeenCalled();
  set("Ends", "11:00");
  press("Add");
  expect(await screen.findByText("Event 1 (Gym): too long.")).toBeInTheDocument();
  expect(field("Title")).toHaveValue("Gym");
});

test("an event can repeat until a day, and remind you", async () => {
  const core = await setup();
  mark(column("2026-11-28"), 180, 240); // Saturday, 10:00 – 11:00
  set("Title", "Laundry");
  expect(within(box()).queryByLabelText("Until (optional)")).toBeNull();
  set("Repeats", "weekly");
  expect(field("First day")).toHaveValue("2026-11-28");
  set("Until (optional)", "2027-02-27");
  set("Reminds you", "0");
  enter();
  await waitFor(() => expect(saved(core)).toEqual([{ title: "Laundry", date: "2026-11-28", start: "10:00", end: "11:00", repeat: "weekly", until: "2027-02-27", remind: 0 }]));
});

test("clicking a repeat opens the event it belongs to, not its twin on another weekday", async () => {
  const gym = (date: string): PlannedEvent => ({ title: "Gym", date, start: "18:00", end: "19:00", repeat: "weekly", remind: 10 });
  const [monday, wednesday] = [gym("2026-11-02"), gym("2026-11-04")];
  const core = await setup([monday, wednesday], withMine([{ ...wednesday, date: "2026-11-25" }]));
  mark(within(column("2026-11-25")).getByText("Gym"), 660);
  expect(field("First day")).toHaveValue("2026-11-04");
  expect(field("Reminds you")).toHaveDisplayValue("10 min before");
  expect(within(box()).getByText("This is for every repeat, not only this one.")).toBeInTheDocument();
  expect(within(box()).getByRole("button", { name: "Delete every repeat" })).toBeInTheDocument();
  // Turned into a one-off, nothing of the repeat is left behind.
  set("Repeats", "");
  press("Done");
  await waitFor(() => expect(saved(core)[1]).toEqual({ title: "Gym", date: "2026-11-04", start: "18:00", end: "19:00", remind: 10 }));
});

test("your coming events are listed beside the calendar, repeating ones as long as they go on", async () => {
  await setup([
    { title: "Dentist", date: "2026-12-05", start: "08:30", end: "09:00" },
    { title: "Rent", date: "2025-01-31", start: "12:00", end: "12:00", repeat: "monthly" },
    { title: "Old course", date: "2025-01-07", start: "10:00", end: "11:00", repeat: "weekly", until: "2025-06-24" },
    { title: "Yesterday", date: "2026-11-24", start: "10:00", end: "11:00" },
  ]);
  options();
  fireEvent.click(screen.getByText("Your coming events (2)"));
  expect(screen.getByRole("button", { name: /^Rent.*day 31 of every month, due 12:00$/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^Dentist/ }));
  expect(field("Title")).toHaveValue("Dentist");
  expect(field("Day")).toHaveValue("2026-12-05");
});

test("the coming weeks can be looked at, while the desktop shows this one", async () => {
  const core = await setup();
  const week = () => core.api.previewWeek.mock.calls.at(-1) as unknown as [unknown, number];
  expect(screen.queryByRole("button", { name: "Earlier week" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Later week" }));
  await waitFor(() => expect(week()[1]).toBe(1));
  expect(screen.getByRole("button", { name: "Earlier week" })).toBeInTheDocument();
  for (let i = 0; i < 7; i++) fireEvent.click(screen.getByRole("button", { name: "Later week" }));
  // Eight weeks are fetched ahead.
  expect(screen.getByRole("button", { name: "Later week" })).toBeDisabled();
  // Back on the desktop it is this week again.
  await open("My desktop");
  await waitFor(() => expect(week()[1]).toBe(0));
});

test("at the weekend the calendar opens on the week to come", async () => {
  vi.setSystemTime(new Date("2026-11-28T10:00"));
  const core = await setup();
  await waitFor(() => expect((core.api.previewWeek.mock.calls.at(-1) as unknown as [unknown, number])[1]).toBe(1));
  expect(screen.getByRole("button", { name: "Earlier week" })).toBeInTheDocument();
});

test("with another number of days, looking ahead goes by those days", async () => {
  const state = withMine([]);
  for (const item of state.settings.layout.items) if (item.item.kind === "calendar") item.item.week = { ...item.item.week, mode: "next7Days", days: 3 };
  state.week.days = state.week.days.slice(2, 5);
  await setup([], state);
  expect(screen.getByText("25 – 27 November")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Later days" }));
  expect(screen.getByRole("button", { name: "Earlier days" })).toBeInTheDocument();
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
