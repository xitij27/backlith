// SPDX-License-Identifier: GPL-3.0-or-later
// Up next, countdowns and notes in the planner.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { LayoutItem } from "../../generated/LayoutItem";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { Planner } from "../Planner";
import { fakeCore, open, plannerState, remove, rename, row, twoZones, withEvents } from "./fixture";

const CLIMBING: PlannedEvent = { title: "Climbing", date: "2026-11-26", start: "18:00", end: "19:00" };
const ESSAY: PlannedEvent = { title: "Essay", date: "2026-11-27", start: "17:00", end: "17:00" };
const EXAM: PlannedEvent = { title: "Exam", date: "2027-02-12", start: "09:00", end: "11:00", countdown: true, location: "Hall 1" };

/** The fixture's desktop with one more component in its free corner, and "My events" holding `planned`. */
function desktop(item: LayoutItem["item"] | null, planned: PlannedEvent[] = []): PlannerState {
  const layout = twoZones();
  if (item) layout.items.push({ id: "it", rect: { x: 0.8, y: 0.5, w: 0.2, h: 0.4 }, item });
  const state = plannerState(layout);
  return planned.length > 0 ? withEvents(state, "mine", "My events", planned) : state;
}
async function setup(state: PlannerState, opened?: string) {
  const core = fakeCore(state);
  render(<Planner api={core.api} locale="en-GB" />);
  if (opened) await open(opened);
  else await row("My desktop");
  return core;
}
const kinds = () => within(screen.getByRole("group", { name: "Add a component" }));
async function add(kind: string) {
  await open("Add a component");
  fireEvent.click(kinds().getByRole("button", { name: new RegExp(`^${kind}`) }));
}
const lines = () => [...document.querySelectorAll(".shown li > button:first-child")].map((b) => b.textContent!.trim());
const line = (name: string) => screen.getByRole("button", { name: new RegExp(`^(?!Remove|Don't).*${name}`) });
const box = () => screen.getByRole("dialog");
const field = (label: string) => within(box()).getByLabelText<HTMLInputElement>((text) => text.startsWith(label));
const enter = () => fireEvent.submit(field("Title").closest("form")!);
const saved = (core: ReturnType<typeof fakeCore>) => JSON.parse(JSON.stringify(core.events()));

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-11-25T13:40"), toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

test("Up next opens as a list of what is on and what comes, a click away from being changed", async () => {
  const core = await setup(desktop({ kind: "upNext" }, [CLIMBING]), "Up next");
  // The fixture's Wednesday at 13:40, in the middle of the project sync.
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Now", "Today", "Tomorrow", "Friday", "Saturday", "Sunday"]);
  expect(lines().slice(0, 5)).toEqual(["Until 15:00 Project sync", "15:30 – 17:00 Deep work", "19:00 – 21:00 Hackathon prep", "09:00 – 09:30 Standup", "14:00 – 15:00 Dentist"]);
  fireEvent.click(line("Climbing"));
  fireEvent.change(field("Place"), { target: { value: "Boulder hall" } });
  enter();
  expect(await screen.findByText("Changed “Climbing”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ ...CLIMBING, location: "Boulder hall" }]);
  await waitFor(() => expect(lines()).toContain("18:00 – 19:00 ClimbingBoulder hall"));
  // One that Backlith only reads can't be changed here, and says where it can.
  fireEvent.click(line("Dentist"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("“Dentist”, 14:00 – 15:00, is from Personal · Google. Change it there.");
});

test("a new event can be added from Up next, also by just typing", async () => {
  await setup(desktop({ kind: "upNext" }), "Up next");
  fireEvent.keyDown(document.body, { key: "d" });
  expect([field("Day").value, field("Starts").value]).toEqual(["2026-11-25", "14:00"]);
  fireEvent.keyDown(field("Title"), { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "New event" }));
  expect(field("Title")).toHaveFocus();
  fireEvent.keyDown(field("Title"), { key: "Escape" });
  fireEvent.keyDown(document.body, { key: "n", ctrlKey: true });
  expect(field("Title")).toHaveFocus();
});

test("a new countdown asks right away what to, and a name and a day are enough", async () => {
  const core = await setup(desktop(null));
  await add("Countdown");
  expect(field("Title")).toHaveFocus();
  // Nothing else is in the way.
  expect([...box().querySelectorAll("form > .row")].map((r) => r.firstElementChild!.textContent)).toEqual(["Day"]);
  fireEvent.change(field("Title"), { target: { value: "Rome" } });
  enter();
  expect(within(box()).getByRole("alert")).toHaveTextContent("Pick a day.");
  fireEvent.change(field("Title"), { target: { value: "Rome on 14 Feb" } });
  enter();
  expect(await screen.findByText("Added “Rome”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ title: "Rome", date: "2027-02-14", start: "", end: "", countdown: true }]);
  await waitFor(() => expect(lines()).toEqual(["81 days RomeSun, 14 Feb 2027"]));
  expect(screen.getByRole("button", { name: "Countdown" })).toHaveAttribute("aria-current", "page");
});

test("a countdown shows deadlines by itself, and the cross takes a date off it but not off the calendar", async () => {
  const core = await setup(desktop({ kind: "countdown" }, [CLIMBING, ESSAY, EXAM]), "Countdown");
  expect(lines()).toEqual(["2 days EssayFri 27 Nov, 17:00", "79 days ExamFri, 12 Feb 2027, 09:00"]);
  fireEvent.click(screen.getByRole("button", { name: "Don't count down to Essay" }));
  expect(await screen.findByText("“Essay” is off the countdown. It stays in your calendar.")).toBeInTheDocument();
  expect(saved(core)).toEqual([CLIMBING, { ...ESSAY, countdown: false }, EXAM]);
  await waitFor(() => expect(lines()).toHaveLength(1));
  fireEvent.click(screen.getByRole("button", { name: "Don't count down to Exam" }));
  await waitFor(() => expect(saved(core)[2]).toEqual({ title: "Exam", date: "2027-02-12", start: "09:00", end: "11:00", location: "Hall 1" }));
  fireEvent.click(within(await screen.findByRole("status")).getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(saved(core)[2]).toEqual(EXAM));
});

test("a card that is due counts too, and opens its board", async () => {
  const state = desktop({ kind: "countdown" }, [ESSAY]);
  state.settings.layout.items.push({ id: "home", rect: { x: 0.8, y: 0.9, w: 0.2, h: 0.1 }, item: { kind: "board", name: "House", columns: [{ name: "To do", cards: ["Rent (due 2026-12-01)"] }] } });
  await setup(state, "Countdown");
  expect(lines()).toEqual(["2 days EssayFri 27 Nov, 17:00", "6 days RentTue 1 Dec"]);
  // Its day is changed on its board, not here.
  expect(screen.queryByRole("button", { name: "Don't count down to Rent" })).toBeNull();
  fireEvent.click(line("Rent"));
  expect(await screen.findByLabelText("Board name")).toHaveValue("House");
});

test("the event box offers the countdown only when there is one on the desktop", async () => {
  await setup(desktop({ kind: "upNext" }, [CLIMBING]), "Up next");
  fireEvent.click(line("Climbing"));
  expect(within(box()).queryByRole("switch")).toBeNull();
});

test("an event is put on the countdown in its box, and a deadline is on it by itself", async () => {
  const core = await setup(desktop({ kind: "countdown" }, [ESSAY, CLIMBING]));
  await open("Calendar");
  fireEvent.click(screen.getByRole("button", { name: "Options" }));
  const openFromList = (name: string) => fireEvent.click(within(document.querySelector<HTMLElement>(".coming")!).getByRole("button", { name: new RegExp(`^${name}`) }));
  openFromList("Climbing");
  const counted = () => within(box()).getByRole<HTMLInputElement>("switch", { hidden: true });
  expect(counted()).not.toBeChecked();
  fireEvent.click(counted());
  enter();
  await waitFor(() => expect(saved(core)[1]).toEqual({ ...CLIMBING, countdown: true }));
  openFromList("Essay");
  expect(counted()).toBeChecked();
  // Off and on again, it is as it was.
  fireEvent.click(counted());
  fireEvent.click(counted());
  enter();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(saved(core)[0]).toEqual(ESSAY);
});

test("there is one Up next and one countdown: adding another opens the one there is", async () => {
  const core = await setup(desktop({ kind: "upNext" }));
  await add("Up next");
  expect(screen.getByRole("button", { name: "Up next" })).toHaveAttribute("aria-current", "page");
  expect(core.calls).toEqual([]);
  expect(screen.getAllByRole("button", { name: "Up next" })).toHaveLength(1);
});

test("a note is written on at once, and what is typed goes onto the desktop by itself", async () => {
  const core = await setup(desktop(null));
  await add("Note");
  expect(screen.getByLabelText("Text")).toHaveFocus();
  fireEvent.change(screen.getByLabelText("Text"), { target: { value: "Oat milk\nEggs" } });
  fireEvent.change(screen.getByLabelText("Heading"), { target: { value: "Shopping" } });
  fireEvent.keyDown(screen.getByLabelText("Heading"), { key: "Enter" });
  expect(screen.getByLabelText("Text")).toHaveFocus();
  // It is called what its heading says.
  expect(await row("Shopping")).toHaveAttribute("aria-current", "page");
  await waitFor(() => expect(core.state.settings.layout.items.at(-1)!.item).toEqual({ kind: "note", name: "Shopping", text: "Oat milk\nEggs" }));
  // Escape is done with it: there is nothing to save.
  fireEvent.keyDown(screen.getByLabelText("Text"), { key: "Escape" });
  expect(await row("My desktop")).toHaveAttribute("aria-current", "page");
});

test("a note without a heading goes by Note, which doesn't become its heading", async () => {
  const core = await setup(desktop({ kind: "note", name: "", text: "Sleep" }), "Note");
  fireEvent.click(await row("Note"));
  rename("Note");
  expect(core.calls).toEqual([]);
  expect(screen.getByLabelText("Heading")).toHaveValue("");
  fireEvent.click(await row("Note"));
  rename("Before the exam");
  expect(screen.getByLabelText("Heading")).toHaveValue("Before the exam");
});

test("taking a countdown off the desktop keeps its dates", async () => {
  const core = await setup(desktop({ kind: "countdown" }, [ESSAY]), "Countdown");
  remove("Countdown");
  expect(await screen.findByText("Removed “Countdown”. Its dates stay in your calendar.")).toBeInTheDocument();
  await waitFor(() => expect(core.state.settings.layout.items.some((i) => i.item.kind === "countdown")).toBe(false));
  expect(saved(core)).toEqual([ESSAY]);
});

test("without room for the calendar, Up next says what to do", async () => {
  const state = desktop({ kind: "upNext" });
  const { items } = state.settings.layout;
  // Nothing but Up next and an icon zone, which fill the screen.
  state.settings.layout.items = [
    { ...items.at(-1)!, rect: { x: 0, y: 0, w: 0.5, h: 1 } },
    { ...items.find((i) => i.item.kind === "iconZone")!, rect: { x: 0.5, y: 0, w: 0.5, h: 1 } },
  ];
  state.settings.calendars = [];
  state.week.days.forEach((d) => (d.events = []));
  await setup(state, "Up next");
  fireEvent.click(screen.getByRole("button", { name: "Connect a calendar" }));
  expect(await screen.findByText(/^Your desktop is full\./)).toBeInTheDocument();
});

test("without any calendar, Up next says where events come from", async () => {
  const state = desktop({ kind: "upNext" });
  state.settings.calendars = [];
  state.week.days.forEach((d) => (d.events = []));
  await setup(state, "Up next");
  fireEvent.click(screen.getByRole("button", { name: "Connect a calendar" }));
  expect(await screen.findByRole("heading", { name: "Where is your calendar?" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Calendar" })).toHaveAttribute("aria-current", "page");
});
