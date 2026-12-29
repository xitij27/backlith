// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { addDays, daysBetween, shift, turn } from "../events";
import { Planner } from "../Planner";
import { doubleClick, drag, fakeCore, open, options, plannerState, withEvents } from "./fixture";

const CLIMBING: PlannedEvent = { title: "Climbing", date: "2026-11-26", start: "18:00", end: "19:00" };

/** The fixture with a "My events" calendar holding `planned`. */
function withMine(planned: PlannedEvent[], style: "timeGrid" | "dayStacks" = "timeGrid"): PlannerState {
  const state = withEvents(plannerState(), "mine", "My events", planned);
  for (const item of state.settings.layout.items) if (item.item.kind === "calendar") item.item.style = style;
  return state;
}

/** The open calendar, on the fixture's Wednesday. */
async function setup(planned: PlannedEvent[] = [], state = withMine(planned), extra: Parameters<typeof fakeCore>[2] = {}) {
  const core = fakeCore(state, [], extra);
  render(<Planner api={core.api} locale="en-GB" />);
  await open("Calendar");
  return core;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-11-25T13:40"), toFake: ["Date"] });
  // jsdom lays nothing out: columns with an hours axis get 100 CSS px each beside each other, and one per minute, starting at y 0.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const el = this as HTMLElement;
    const col = el.closest<HTMLElement>("[data-from]");
    if (!col) return new DOMRect(0, 0, 0, 0);
    const [start, end] = el === col ? [col.dataset.from, col.dataset.to] : [el.dataset.start ?? 0, el.dataset.end ?? 0];
    return new DOMRect([...col.parentElement!.children].indexOf(col) * 100, Number(start) - Number(col.dataset.from), 100, Number(end) - Number(start));
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const column = (date: string) => screen.getByTestId("calendar-stage").querySelector<HTMLElement>(`[data-date="${date}"]`)!;
/** A press at `from` minutes after the column's first hour (7 am), let go at `to`. */
const mark = (el: Element, from: number, to = from) => drag(el, [0, from], [0, to]);
/** Drags the event called `title` on `date` by `days` and `minutes`: from its middle, or by its lower edge. */
function carry(title: string, date: string, days: number, minutes: number, by: "middle" | "edge" = "middle") {
  const event = within(column(date)).getByText(title).closest("[data-calendar]")!;
  const { left, top, bottom } = event.getBoundingClientRect();
  const y = by === "edge" ? bottom - 1 : (top + bottom) / 2;
  drag(event, [left + 50, y], [left + 50 + days * 100, y + minutes]);
}
const box = () => screen.getByRole("dialog");
/** A label around a list of choices holds their names too, so only its start is compared. */
const field = (label: string) => within(box()).getByLabelText((text) => text.startsWith(label));
const set = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(within(box()).getByRole("button", { name }));
/** Enter in the title sends the form, as a browser does. */
const enter = () => fireEvent.submit(field("Title").closest("form")!);
const clickAway = () => fireEvent.pointerDown(document.body);
const saved = (core: ReturnType<typeof fakeCore>, calendar = "mine") => JSON.parse(JSON.stringify(core.events(calendar)));
const kind = (choice: string) => fireEvent.change(field("Kind"), { target: { value: choice } });
/** What the buttons say that ask which of its days a change is for. */
const which = () => within(within(box()).getByRole("group", { name: /which\?$/ })).getAllByRole("button").map((b) => b.textContent);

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

test("a double-click opens the box as a click does, and on its buttons it is one press", async () => {
  const core = await setup([CLIMBING]);
  const mine = within(column("2026-11-26")).getByText("Climbing");
  doubleClick(mine, 350, 690);
  expect(screen.getByRole("dialog", { name: "Change event" })).toBeInTheDocument();
  // While it is open, the first one beside it only closes it, and the second is the first one there.
  doubleClick(column("2026-11-24"), 150, 120);
  expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
  press("Close without saving");
  doubleClick(screen.getByRole("button", { name: "New event" }), 1190, 30);
  set("Title", "Gym");
  // Where the button was, the calendar comes to light: nothing is drawn there.
  doubleClick(within(box()).getByRole("button", { name: "Add" }), 150, 200);
  fireEvent.pointerDown(column("2026-11-24"), { clientX: 150, clientY: 200, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerUp(column("2026-11-24"), { clientX: 150, clientY: 200, pointerId: 1, pointerType: "mouse" });
  expect(await screen.findByText("Added “Gym”.")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(core.calls).toEqual(["events"]);
});

test("dragged, one of your events goes to that day and time, and Undo puts it back", async () => {
  const core = await setup([CLIMBING]);
  carry("Climbing", "2026-11-26", 1, -90);
  expect(await screen.findByText("Moved “Climbing” to Fri 27, 16:30.")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(saved(core)).toEqual([{ ...CLIMBING, date: "2026-11-27", start: "16:30", end: "17:30" }]);
  fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(saved(core)).toEqual([CLIMBING]));
});

test("by its lower edge it gets longer or shorter, on its own day", async () => {
  const film: PlannedEvent = { title: "Film", date: "2026-11-24", start: "20:00", end: "22:00" };
  const core = await setup([CLIMBING, film]);
  carry("Climbing", "2026-11-26", 2, 32, "edge");
  expect(await screen.findByText("“Climbing” now ends at 19:30.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ ...CLIMBING, end: "19:30" }, film]);
  // Never less than a step.
  carry("Film", "2026-11-24", 0, -500, "edge");
  await waitFor(() => expect(saved(core)[1]).toEqual({ ...film, end: "20:15" }));
});

test("while it is dragged, its new time shows there, and it is faint where it was until the calendar shows it moved", async () => {
  await setup([CLIMBING]);
  const event = within(column("2026-11-26")).getByText("Climbing").closest("[data-calendar]")!;
  fireEvent.pointerDown(event, { clientX: 350, clientY: 690, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(event, { clientX: 352, clientY: 691, pointerId: 1 });
  expect(event).not.toHaveAttribute("data-held");
  fireEvent.pointerMove(event, { clientX: 450, clientY: 630, pointerId: 1 });
  const stage = screen.getByTestId("calendar-stage");
  expect(within(stage).getByText("17:00 – 18:00").parentElement!.style.left).toBe("400px");
  expect(event).toHaveAttribute("data-held");
  fireEvent.pointerUp(event, { clientX: 450, clientY: 630, pointerId: 1 });
  expect(within(stage).getByText("17:00 – 18:00")).toBeInTheDocument();
  await waitFor(() => expect(within(stage).queryByText("17:00 – 18:00")).toBeNull());
  expect(stage.querySelector("[data-held]")).toBeNull();
});

test("one of many is dragged by itself, and the note offers to move them all", async () => {
  const gym: PlannedEvent = { title: "Gym", date: "2026-11-05", start: "18:00", end: "19:00", repeat: "weekly", until: "2026-12-17", remind: 10 };
  const core = await setup([gym]);
  carry("Gym", "2026-11-26", -1, 60);
  expect(await screen.findByText("Moved “Gym” to Wed 25, 19:00, only this one.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ ...gym, skip: ["2026-11-26"] }, { title: "Gym", date: "2026-11-25", start: "19:00", end: "20:00", remind: 10 }]);
  const all = { ...gym, date: "2026-11-04", until: "2026-12-16", start: "19:00", end: "20:00" };
  fireEvent.click(screen.getByRole("button", { name: "Move all" }));
  expect(await screen.findByText("Moved every “Gym”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([all]);
  // It is one step, not two: Undo goes back to before the drag.
  fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(saved(core)).toEqual([gym]));
});

test("one of many gets longer by itself too", async () => {
  const pills: PlannedEvent = { title: "Pills", date: "2026-11-02", start: "08:00", end: "08:30", repeat: "daily" };
  const core = await setup([pills]);
  carry("Pills", "2026-11-24", 0, 30, "edge");
  expect(await screen.findByText("“Pills” now ends at 09:00, only this one.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Change all" }));
  expect(await screen.findByText("Changed every “Pills”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([{ ...pills, end: "09:00" }]);
});

test("dragged past the end of the day it stops there, and an event until midnight keeps its hour", async () => {
  const late: PlannedEvent = { title: "Film", date: "2026-11-24", start: "23:00", end: "23:59" };
  const core = await setup([CLIMBING, late]);
  carry("Climbing", "2026-11-26", 0, 900);
  await waitFor(() => expect(saved(core)[0]).toEqual({ ...CLIMBING, start: "23:00", end: "23:59" }));
  carry("Film", "2026-11-24", -5, -120);
  await waitFor(() => expect(saved(core)[1]).toEqual({ ...late, start: "21:00", end: "22:00" }));
});

test("a drag that can't be saved goes back and says why, and one let go where it began changes nothing", async () => {
  const core = await setup([CLIMBING], undefined, { savePlannedEvents: vi.fn(async () => Promise.reject("The disk is full.")) });
  carry("Climbing", "2026-11-26", 1, 0);
  expect(await screen.findByText("The disk is full.")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId("calendar-stage").querySelector(".slot-ghost")).toBeNull());
  carry("Climbing", "2026-11-26", 0, 6);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(core.api.savePlannedEvents).toHaveBeenCalledTimes(1);
});

test("another calendar's event stays where it is: a drag over it draws a new one", async () => {
  await setup();
  carry("Standup", "2026-11-25", 0, 60);
  expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
});

test("an event that starts at another time keeps its length", async () => {
  await setup();
  mark(column("2026-11-24"), 120, 210); // 9:00 – 10:30
  const times = () => [field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value);
  set("Starts", "14:00");
  expect(times()).toEqual(["14:00", "15:30"]);
  // The day has no more than that left, but the length isn't forgotten.
  set("Starts", "23:15");
  expect(times()).toEqual(["23:15", "23:59"]);
  set("Starts", "");
  set("Starts", "08:00");
  expect(times()).toEqual(["08:00", "09:30"]);
  set("Ends", "10:00");
  set("Starts", "09:00");
  expect(times()).toEqual(["09:00", "11:00"]);
});

test("the box's cross closes it, and what was typed isn't saved", async () => {
  const core = await setup();
  mark(column("2026-11-24"), 120);
  set("Title", "Never mind");
  press("Close without saving");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(core.calls).toEqual([]);
});

test("clicking another calendar's event says whose it is, and offers to add one of your own there", async () => {
  await setup();
  mark(within(column("2026-11-25")).getByText("Standup"), 120);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("“Standup”, 09:00 – 09:30, is from Work · Outlook. Change it there.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add my own here" }));
  expect([field("Day"), field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-25", "09:00", "09:30"]);
});

test("an event from a file, or a chatbot's answer, has no other place to be changed", async () => {
  const state = withMine([]);
  state.settings.calendars.find((c) => c.id === "work")!.kind = { kind: "schedule", file: "work.json" };
  await setup([], state);
  mark(within(column("2026-11-25")).getByText("Standup"), 120);
  expect(screen.getByText(/is from Work · Outlook\. To change it, add that calendar again\.$/)).toBeInTheDocument();
});

test("a deadline has one time, when it is due", async () => {
  const core = await setup();
  mark(column("2026-11-27"), 600); // 17:00
  kind("due");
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
  // What it has of the lesser used ones is in sight, and only the rest behind the line.
  expect(field("Kind").closest("details")).toBeNull();
  expect(field("Repeats").closest("details")).not.toHaveAttribute("open");
  kind("timed");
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
  expect(within(box()).queryByLabelText("Until")).toBeNull();
  set("Repeats", "weekly:1");
  set("Until", "2027-02-27");
  set("Reminder", "0");
  enter();
  await waitFor(() => expect(saved(core)).toEqual([{ title: "Laundry", date: "2026-11-28", start: "10:00", end: "11:00", repeat: "weekly", until: "2027-02-27", remind: 0 }]));
});

test("clicking a repeat opens the event it belongs to, on the day it was clicked", async () => {
  const gym = (date: string): PlannedEvent => ({ title: "Gym", date, start: "18:00", end: "19:00", repeat: "weekly", remind: 10 });
  const [monday, wednesday] = [gym("2026-11-02"), gym("2026-11-04")];
  const core = await setup([monday, wednesday]);
  mark(within(column("2026-11-25")).getByText("Gym"), 660);
  press("Every Wed");
  expect([field("Day"), field("From")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-25", "2026-11-04"]);
  expect(field("Reminder")).toHaveDisplayValue("10 min before");
  // Turned into a one-off, nothing of the repeat is left behind.
  set("Repeats", "");
  press("Done");
  press("All of them");
  expect(await screen.findByText("Changed every “Gym”.")).toBeInTheDocument();
  expect(saved(core)).toEqual([monday, { title: "Gym", date: "2026-11-25", start: "18:00", end: "19:00", remind: 10 }]);
});

/** A timetable as a university gives it out. */
const LECTURE: PlannedEvent = { title: "Databases", date: "2026-10-19", start: "15:00", end: "16:30", repeat: "weekly", days: ["mon", "thu"], until: "2027-02-12", skip: ["2026-12-21/2027-01-03"], location: "Room A1" };
const EXAM: PlannedEvent = { title: "Exam", date: "2027-02-18", start: "09:00", end: "11:00" };

describe("an added timetable", () => {
  const timetable = () => withEvents(plannerState(), "uni", "Winter semester", [EXAM, LECTURE]);
  /** Opens Thursday's lecture. */
  const lecture = async (state = timetable()) => {
    const core = await setup([], state);
    mark(within(column("2026-11-26")).getByText("Databases"), 510);
    return core;
  };

  test("its events open with all they have, and what they don't have is behind one line", async () => {
    await lecture();
    expect([field("Title"), field("Day"), field("Starts"), field("Ends"), field("Place")].map((f) => (f as HTMLInputElement).value)).toEqual(["Databases", "2026-11-26", "15:00", "16:30", "Room A1"]);
    // How it repeats is a sentence, which opens to be changed.
    expect(within(box()).queryByLabelText("Until")).toBeNull();
    press("Every Mon and Thu until 12 Feb");
    expect([field("From"), field("Until")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-10-19", "2027-02-12"]);
    expect(field("Repeats")).toHaveDisplayValue("Every week");
    const on = within(box()).getByRole("group", { name: "On" });
    expect(within(on).getAllByRole("button", { pressed: true }).map((b) => b.textContent)).toEqual(["Monday", "Thursday"]);
    expect(within(box()).getByRole("group", { name: "Not on" })).toHaveTextContent("21 Dec – 3 Jan");
    const line = box().querySelector("details")!;
    expect(line).not.toHaveAttribute("open");
    expect(line.querySelector("summary")).toHaveTextContent("Reminder, colour, notes and more");
  });

  test("a change asks which it is for, and only this one leaves the others alone", async () => {
    const core = await lecture();
    set("Place", "Room B2");
    press("Done");
    expect(core.calls).toEqual([]);
    expect(which()).toEqual(["Only Thu 26", "Thu 26 and later", "All of them"]);
    expect(within(box()).getByRole("button", { name: "Only Thu 26" })).toHaveFocus();
    press("Only Thu 26");
    expect(await screen.findByText("Changed “Databases” on Thu 26 only.")).toBeInTheDocument();
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, skip: ["2026-12-21/2027-01-03", "2026-11-26"] }, { title: "Databases", date: "2026-11-26", start: "15:00", end: "16:30", location: "Room B2" }]);
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(saved(core, "uni")).toEqual([EXAM, LECTURE]));
  });

  test("this and later ones become a series of their own, and all of them stay one", async () => {
    const core = await lecture();
    set("Starts", "14:00");
    press("Done");
    press("Thu 26 and later");
    expect(await screen.findByText("Changed “Databases” from Thu 26 on.")).toBeInTheDocument();
    const { skip: _skip, ...before } = LECTURE;
    expect(saved(core, "uni")).toEqual([EXAM, { ...before, until: "2026-11-25" }, { ...LECTURE, date: "2026-11-26", start: "14:00", end: "15:30" }]);
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    await waitFor(() => expect(saved(core, "uni")).toEqual([EXAM, LECTURE]));
    await waitFor(() => {
      mark(within(column("2026-11-26")).getByText("Databases"), 510);
      expect(box()).toBeInTheDocument();
    });
    set("Day", "2026-11-27");
    press("Done");
    press("All of them");
    expect(await screen.findByText("Changed every “Databases”.")).toBeInTheDocument();
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, days: ["mon", "fri"] }]);
  });

  test("when it repeats can only be changed for more than one of them", async () => {
    const core = await lecture();
    press("Every Mon and Thu until 12 Feb");
    fireEvent.click(within(box()).getByRole("button", { name: "Thursday" }));
    fireEvent.click(within(box()).getByRole("button", { name: "Friday" }));
    fireEvent.click(within(box()).getByRole("button", { name: "Put 21 Dec – 3 Jan back" }));
    set("Until", "2027-02-19");
    press("Done");
    expect(which()).toEqual(["Thu 26 and later", "All of them"]);
    press("All of them");
    const { skip: _skip, ...rest } = LECTURE;
    await waitFor(() => expect(saved(core, "uni")).toEqual([EXAM, { ...rest, days: ["mon", "fri"], until: "2027-02-19" }]));
  });

  test("deleting asks too, and a click elsewhere is a no", async () => {
    const core = await lecture();
    press("Delete");
    expect(which()).toEqual(["Only Thu 26", "Thu 26 and later", "All of them"]);
    clickAway();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(core.calls).toEqual([]);
    mark(within(column("2026-11-26")).getByText("Databases"), 510);
    press("Delete");
    // Escape takes the question back first, and only then closes.
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(within(box()).getByRole("button", { name: "Delete" })).toBeInTheDocument();
    press("Delete");
    press("Only Thu 26");
    expect(await screen.findByText("Deleted “Databases” on Thu 26 only.")).toBeInTheDocument();
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, skip: ["2026-12-21/2027-01-03", "2026-11-26"] }]);
    expect(within(column("2026-11-26")).queryByText("Databases")).toBeNull();
  });

  test("left without an answer, it is for this one, and the note offers the rest", async () => {
    const core = await lecture();
    set("Place", "Room B2");
    clickAway();
    expect(which()).toHaveLength(3);
    clickAway();
    expect(await screen.findByText("Changed “Databases” on Thu 26 only.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Change all" }));
    expect(await screen.findByText("Changed every “Databases”.")).toBeInTheDocument();
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, location: "Room B2" }]);
  });

  test("opened and left as it was, nothing is asked or saved", async () => {
    const core = await lecture();
    clickAway();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(core.calls).toEqual([]);
  });

  test("an event can go from one calendar to another, and back with one Undo", async () => {
    const state = withEvents(timetable(), "mine", "My events", [CLIMBING]);
    const core = await setup([], state);
    mark(within(column("2026-11-26")).getByText("Climbing"), 660);
    set("Calendar", "uni");
    press("Done");
    await waitFor(() => expect(saved(core, "uni")).toEqual([EXAM, LECTURE, CLIMBING]));
    expect(saved(core)).toEqual([]);
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    await waitFor(() => expect([saved(core), saved(core, "uni")]).toEqual([[CLIMBING], [EXAM, LECTURE]]));
  });

  test("a whole timetable can have days off, and get them back", async () => {
    const state = timetable();
    // Those that are over aren't listed.
    state.events[0].events[1] = { ...LECTURE, skip: ["2026-11-02/2026-11-06"] };
    const core = await setup([], state);
    options();
    fireEvent.click(screen.getByRole("button", { name: "Winter semester" }));
    fireEvent.click(screen.getByText("Days off"));
    const off = () => [...document.querySelectorAll(".off li")].map((li) => li.firstChild!.textContent);
    expect(off()).toEqual([]);
    const first = screen.getByLabelText("First day");
    expect(screen.queryByRole("button", { name: "Add days off" })).toBeNull();
    fireEvent.change(first, { target: { value: "2026-11-26" } });
    fireEvent.change(screen.getByLabelText("Last day"), { target: { value: "2026-12-01" } });
    fireEvent.submit(first.closest("form")!);
    expect(await screen.findByText("“Winter semester” is off from 26 Nov to 1 Dec.")).toBeInTheDocument();
    // Still open, and ready for the next.
    expect(first).toHaveFocus();
    expect(first).toHaveValue("");
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, skip: ["2026-11-02/2026-11-06", "2026-11-26/2026-12-01"] }]);
    await waitFor(() => expect(off()).toEqual(["26 Nov – 1 Dec"]));
    expect(within(column("2026-11-26")).queryByText("Databases")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Put 26 Nov – 1 Dec back" }));
    expect(await screen.findByText("“Winter semester” is on again from 26 Nov to 1 Dec.")).toBeInTheDocument();
    expect(saved(core, "uni")).toEqual([EXAM, { ...LECTURE, skip: ["2026-11-02/2026-11-06"] }]);
  });

  test("each subject can have a colour, and one can be given another", async () => {
    const core = await setup([], timetable());
    options();
    fireEvent.click(screen.getByRole("button", { name: "Winter semester" }));
    fireEvent.click(screen.getByRole("button", { name: "A colour for each subject" }));
    expect(await screen.findByText("Each subject of “Winter semester” has its own colour now.")).toBeInTheDocument();
    expect(saved(core, "uni").map((e: PlannedEvent) => e.color)).toEqual(["#8FD15A", "#4FBF9F"]); // Its own first, and none of the other calendars'.
    await waitFor(() => expect(within(column("2026-11-26")).getByText("Databases").closest<HTMLElement>("[data-calendar]")!.style.background).toContain("79, 191, 159"));
    mark(within(column("2026-11-26")).getByText("Databases"), 510);
    // It has one, so it is in sight.
    const colours = within(box()).getByRole("group", { name: "Colour" });
    expect(within(colours).getByRole("button", { pressed: true })).toHaveAccessibleName("Teal");
    fireEvent.click(within(colours).getByRole("button", { name: "Pink" }));
    press("Done");
    press("All of them");
    await waitFor(() => expect(saved(core, "uni")[1].color).toBe("#E06C9F"));
    // The calendar's own colour is none of its own.
    mark(within(column("2026-11-26")).getByText("Databases"), 510);
    fireEvent.click(within(box()).getByRole("button", { name: "Green" }));
    press("Done");
    press("All of them");
    await waitFor(() => expect("color" in saved(core, "uni")[1]).toBe(false));
  });

  test("a new event with the name of another has its colour", async () => {
    const core = await setup([], withEvents(plannerState(), "mine", "My events", [{ ...CLIMBING, color: "#E06C9F" }]));
    mark(column("2026-11-24"), 120);
    set("Title", "climbing");
    enter();
    await waitFor(() => expect(saved(core)[1]).toEqual({ title: "climbing", color: "#E06C9F", date: "2026-11-24", start: "09:00", end: "10:00" }));
  });

  test("a new event can go into it straight away", async () => {
    const core = await setup([], timetable());
    mark(column("2026-11-24"), 120);
    set("Title", "Tutorial");
    // Its own are first, though there are none yet.
    expect([...(field("Calendar") as HTMLSelectElement).options].map((o) => o.text)).toEqual(["My events", "Winter semester"]);
    set("Calendar", "uni");
    enter();
    await waitFor(() => expect(saved(core, "uni")).toEqual([EXAM, LECTURE, { title: "Tutorial", date: "2026-11-24", start: "09:00", end: "10:00" }]));
    expect(saved(core)).toEqual([]);
  });

  test("in another time zone it keeps its calendar's times, and says so", async () => {
    // Made in Berlin and looked at from London: 15:00 there is 14:00 here.
    const state = withEvents(plannerState(), "uni", "Winter semester", [LECTURE], "Europe/Berlin");
    const core = await setup([], state);
    const week = await core.api.previewWeek();
    for (const day of week.days) for (const e of day.events) if (e.calendarId === "uni") [e.startMinute, e.endMinute] = [e.startMinute - 60, e.endMinute - 60];
    core.api.previewWeek.mockResolvedValue(week);
    fireEvent.click(screen.getByRole("button", { name: "Later week" }));
    await waitFor(() => expect(within(column("2026-11-26")).getByText("Databases").closest("[data-calendar]")).toHaveAttribute("data-start", "840"));
    mark(within(column("2026-11-26")).getByText("Databases"), 450);
    expect(field("Starts")).toHaveValue("15:00");
    expect(within(box()).getByText("Times are those of Europe/Berlin, as in the rest of this calendar.")).toBeInTheDocument();
    fireEvent.keyDown(field("Title"), { key: "Escape" });
    // Half an hour later here is half an hour later there.
    carry("Databases", "2026-11-26", 0, 30);
    await waitFor(() => expect(saved(core, "uni")[1]).toMatchObject({ date: "2026-11-26", start: "15:30", end: "17:00" }));
  });

  test("while the calendar shows an older state, no wrong event is opened", async () => {
    const core = await setup([], timetable());
    const old = await core.api.previewWeek();
    core.api.previewWeek.mockResolvedValue(old);
    // The exam goes, so the lecture is the first of the file now, but still drawn as the second.
    await core.api.savePlannedEvents("uni", [LECTURE]);
    await waitFor(() => expect(core.api.plannerState.mock.calls.length).toBeGreaterThan(1));
    mark(within(column("2026-11-26")).getByText("Databases"), 510);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("typed as the title, when an event is", () => {
  const start = async () => {
    const core = await setup();
    fireEvent.click(screen.getByRole("button", { name: "New event" }));
    return core;
  };
  const values = (...labels: string[]) => labels.map((l) => (field(l) as HTMLInputElement).value);

  test("shows in the fields at once, and is no longer part of the name once it is saved", async () => {
    const core = await start();
    expect(field("Title")).toHaveAttribute("placeholder", "e.g. Gym tomorrow 18:00");
    set("Title", "Gym tomorrow 18:00");
    expect(values("Title", "Day", "Starts", "Ends")).toEqual(["Gym tomorrow 18:00", "2026-11-26", "18:00", "19:00"]);
    expect(field("Day").closest(".row")).toHaveAttribute("data-said");
    // Typed on, it is read again from the start.
    set("Title", "Gym tomorrow 18:00 every week");
    expect(within(box()).getByRole("button", { name: "Every Thu" })).toBeInTheDocument();
    set("Title", "Gym");
    expect(values("Day", "Starts")).toEqual(["2026-11-25", "14:00"]);
    expect(within(box()).queryByRole("button", { name: "Every Thu" })).toBeNull();
    set("Title", "Gym Fri 7pm for 90 min @ Hall 2");
    enter();
    expect(await screen.findByText("Added “Gym”.")).toBeInTheDocument();
    expect(saved(core)).toEqual([{ title: "Gym", date: "2026-11-27", start: "19:00", end: "20:30", location: "Hall 2" }]);
  });

  test("what was read wrong can be put right, and isn't read again", async () => {
    const core = await start();
    set("Title", "Prepare talk Friday");
    expect(within(box()).queryByLabelText("Starts")).toBeNull(); // For the whole day.
    fireEvent.blur(field("Title"));
    expect(values("Title", "Day")).toEqual(["Prepare talk", "2026-11-27"]);
    act(() => field("Title").focus());
    set("Title", "Prepare talk Friday");
    set("Day", "2026-11-25");
    enter();
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Prepare talk Friday", date: "2026-11-25", start: "", end: "" }]));
  });

  test("a day leaves the time that was picked on the calendar, and other fields filled in stay", async () => {
    const core = await setup();
    mark(column("2026-11-24"), 120, 210); // 9:00 – 10:30
    set("Reminder", "10");
    act(() => field("Title").focus());
    set("Title", "Lab every Thu until 12 Feb");
    expect(values("Day", "Starts", "Ends")).toEqual(["2026-11-26", "09:00", "10:30"]);
    clickAway();
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Lab", date: "2026-11-26", start: "09:00", end: "10:30", repeat: "weekly", until: "2027-02-12", remind: 10 }]));
  });

  test("a deadline and a trip are read too, and the title of an event that is there already isn't", async () => {
    const core = await start();
    set("Title", "Essay due Fri 17:00");
    expect(screen.getByRole("dialog", { name: "New deadline" })).toBeInTheDocument();
    set("Title", "Rome 3-7 Jan");
    expect(values("First day", "Last day")).toEqual(["2027-01-03", "2027-01-07"]);
    set("Title", "Essay due Fri 17:00");
    enter();
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Essay", date: "2026-11-27", start: "17:00", end: "17:00" }]));
    await waitFor(() => {
      mark(within(column("2026-11-27")).getByText("Essay"), 600);
      expect(box()).toBeInTheDocument();
    });
    set("Title", "Essay tomorrow");
    press("Done");
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Essay tomorrow", date: "2026-11-27", start: "17:00", end: "17:00" }]));
  });

  test("typing on the open calendar begins a new event, but not where letters mean something else", async () => {
    await setup();
    // The letter itself arrives in the title: it has the focus by then, and the key isn't taken.
    expect(fireEvent.keyDown(window, { key: "D" })).toBe(true);
    expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
    expect(field("Title")).toHaveFocus();
    fireEvent.keyDown(field("Title"), { key: "Escape" });
    // Ctrl+N is no letter.
    expect(fireEvent.keyDown(window, { key: "n", ctrlKey: true })).toBe(false);
    fireEvent.keyDown(field("Title"), { key: "Escape" });
    options();
    fireEvent.keyDown(screen.getByLabelText(/^Style/), { key: "s" });
    for (const key of [" ", "Enter", "Tab", "-"]) fireEvent.keyDown(window, { key });
    fireEvent.keyDown(window, { key: "a", ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();
    await open("My desktop");
    fireEvent.keyDown(window, { key: "d" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("an all-day event", () => {
  const TRIP: PlannedEvent = { title: "Rome", date: "2026-11-24", start: "", end: "", repeat: "daily", until: "2026-11-26" };
  const head = (date: string) => screen.getByTestId("calendar-stage").querySelector<HTMLElement>(`[data-head="${date}"]`)!;

  test("is added over the hours, for a day or for several", async () => {
    const core = await setup();
    drag(head("2026-11-27"), [410, 5], [410, 5]);
    expect(within(box()).queryByLabelText("Starts")).toBeNull();
    expect([field("Day"), field("Last day")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-27", "2026-11-27"]);
    set("Title", "Conference");
    // While it is typed, a date is empty and then a very old one, and it is left alone.
    for (const onTheWay of ["", "0002-11-29"]) {
      set("Last day", onTheWay);
      expect(field("Last day")).toHaveValue(onTheWay);
    }
    set("Last day", "2026-11-29");
    enter();
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Conference", date: "2026-11-27", start: "", end: "", repeat: "daily", until: "2026-11-29" }]));
  });

  test("over several days is one thing: opened, moved and deleted as a whole", async () => {
    const core = await setup([TRIP]);
    drag(within(head("2026-11-26")).getByText("Rome"), [310, 5], [310, 5]);
    expect([field("First day"), field("Last day")].map((f) => (f as HTMLInputElement).value)).toEqual(["2026-11-24", "2026-11-26"]);
    set("First day", "2026-11-26");
    expect(field("Last day")).toHaveValue("2026-11-28");
    press("Done");
    expect(await screen.findByText("Changed “Rome”.")).toBeInTheDocument();
    expect(saved(core)).toEqual([{ ...TRIP, date: "2026-11-26", until: "2026-11-28" }]);
    drag(within(head("2026-11-27")).getByText("Rome"), [410, 5], [410, 5]);
    press("Delete");
    await waitFor(() => expect(saved(core)).toEqual([]));
  });

  test("becomes one with times, and the other way round", async () => {
    const core = await setup([{ title: "Rome", date: "2026-11-24", start: "", end: "" }]);
    drag(within(head("2026-11-24")).getByText("Rome"), [110, 5], [110, 5]);
    kind("timed");
    expect([field("Starts"), field("Ends")].map((f) => (f as HTMLInputElement).value)).toEqual(["09:00", "10:00"]);
    press("Done");
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Rome", date: "2026-11-24", start: "09:00", end: "10:00" }]));
    await waitFor(() => {
      mark(within(column("2026-11-24")).getByText("Rome"), 120);
      expect(box()).toBeInTheDocument();
    });
    kind("allDay");
    set("Reminder", "900");
    expect(field("Reminder")).toHaveDisplayValue("The day before");
    press("Done");
    await waitFor(() => expect(saved(core)).toEqual([{ title: "Rome", date: "2026-11-24", start: "", end: "", remind: 900 }]));
  });
});

test("notes, a place and every third week are kept as they are", async () => {
  const core = await setup();
  mark(column("2026-11-24"), 120);
  set("Title", "Seminar");
  set("Place", "  Room 3 ");
  set("Notes", "Bring the book");
  set("Repeats", "workdays");
  expect(field("Repeats")).toHaveDisplayValue("Monday to Friday");
  set("Repeats", "weekly:2");
  enter();
  const seminar = { title: "Seminar", date: "2026-11-24", start: "09:00", end: "10:00", location: "Room 3", notes: "Bring the book", repeat: "weekly", every: 2 };
  await waitFor(() => expect(saved(core)).toEqual([seminar]));
});

test("times move by minutes in their own calendar, also over midnight", () => {
  const e = (start: string, end: string): PlannedEvent => ({ title: "x", date: "2026-11-24", start, end });
  expect(shift(e("10:00", "11:00"), 90, 0)).toEqual({ start: "11:30", end: "12:30", days: 0 });
  expect(shift(e("10:00", "11:00"), 0, 30)).toEqual({ start: "10:00", end: "11:30", days: 0 });
  expect(shift(e("23:00", "23:59"), -60, 0)).toEqual({ start: "22:00", end: "23:00", days: 0 });
  expect(shift(e("23:30", "23:59"), 60, 0)).toEqual({ start: "00:30", end: "01:00", days: 1 });
  expect(shift(e("00:30", "01:00"), -60, 0)).toEqual({ start: "23:30", end: "23:59", days: -1 });
  expect(shift(e("17:00", "17:00"), 30, 0)).toEqual({ start: "17:30", end: "17:30", days: 0 });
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

/** The day the calendar was last drawn around, null for how it is on the desktop. */
const around = (core: ReturnType<typeof fakeCore>) => (core.api.previewWeek.mock.calls.at(-1) as unknown as [unknown, string | null])[1];
const turnTo = (name: string, detail = 1) => fireEvent.click(screen.getByRole("button", { name }), { detail });

test("any week can be looked at, while the desktop shows this one", async () => {
  const core = await setup();
  expect(screen.queryByRole("button", { name: "Today" })).toBeNull();
  turnTo("Later week");
  await waitFor(() => expect(around(core)).toBe("2026-12-02"));
  // Pressed quickly one after the other, each counts here.
  for (let i = 0; i < 3; i++) turnTo("Later week", i + 1);
  await waitFor(() => expect(around(core)).toBe("2026-12-23"));
  turnTo("Today");
  await waitFor(() => expect(around(core)).toBeNull());
  turnTo("Earlier week");
  await waitFor(() => expect(around(core)).toBe("2026-11-18"));
  // The arrow keys turn, too.
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  await waitFor(() => expect(around(core)).toBe("2026-11-25"));
  // The dates themselves lead to any day.
  expect(screen.getByRole("button", { name: "23 – 29 November" })).toHaveAttribute("title", "Go to a day");
  fireEvent.change(screen.getByLabelText("Go to a day"), { target: { value: "2027-04-14" } });
  await waitFor(() => expect(around(core)).toBe("2027-04-14"));
  // Back on the desktop it is this week again.
  await open("My desktop");
  await waitFor(() => expect(around(core)).toBeNull());
});

test("looking at the past, a new event is still for today", async () => {
  const state = withMine([]);
  const core = await setup([], state);
  const past = await core.api.previewWeek();
  core.api.previewWeek.mockResolvedValue({ ...past, days: past.days.map((d) => ({ ...d, date: addDays(d.date, -7), isToday: false, isPast: true })) });
  turnTo("Earlier week");
  await screen.findByText("16 – 22 November");
  fireEvent.keyDown(document.body, { key: "n" });
  expect(field("Day")).toHaveValue("2026-11-25");
});

test("at the weekend the calendar opens on the week to come", async () => {
  vi.setSystemTime(new Date("2026-11-28T10:00"));
  const core = await setup();
  await waitFor(() => expect(around(core)).toBe("2026-12-05"));
  turnTo("Today");
  await waitFor(() => expect(around(core)).toBeNull());
});

test("with another number of days, looking ahead goes by those days", async () => {
  const state = withMine([]);
  for (const item of state.settings.layout.items) if (item.item.kind === "calendar") item.item.week = { ...item.item.week, mode: "next7Days", days: 3 };
  state.week.days = state.week.days.slice(2, 5);
  const core = await setup([], state);
  expect(screen.getByText("25 – 27 November")).toBeInTheDocument();
  turnTo("Later days");
  await waitFor(() => expect(around(core)).toBe("2026-11-28"));
});

test("the next screen goes on where this one ends, and the one before ends where it begins", () => {
  const options = (days: number, showWeekend = true) => ({ mode: "next7Days" as const, days, showWeekend, fullDayMinutes: 480 });
  const there = (day: string, o: ReturnType<typeof options>) => [turn(day, o, -1), turn(day, o, 1)];
  expect(there("2026-11-25", options(1))).toEqual(["2026-11-24", "2026-11-26"]);
  expect(there("2026-11-25", options(28))).toEqual(["2026-10-28", "2026-12-23"]);
  // From a Wednesday, without weekends: Fri, Mon, Tue before, and Mon after Wed, Thu, Fri.
  expect(there("2026-11-25", options(3, false))).toEqual(["2026-11-20", "2026-11-30"]);
  // Around a Saturday that is hidden, it shows from Monday on.
  expect(there("2026-11-28", options(3, false))).toEqual(["2026-11-25", "2026-12-03"]);
  expect([turn("2026-11-25", { ...options(3), mode: "thisWeek" }, -1), turn("2026-11-25", { ...options(3), mode: "thisWeek" }, 1)]).toEqual(["2026-11-18", "2026-12-02"]);
});

test("days are counted by the calendar, also over a clock change", () => {
  expect(addDays("2026-10-24", 2)).toBe("2026-10-26");
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  expect([daysBetween("2026-10-24", "2026-10-26"), daysBetween("2027-03-29", "2027-03-27")]).toEqual([2, -2]);
});
