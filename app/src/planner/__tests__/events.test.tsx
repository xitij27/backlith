// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import { addDays, EventPlanner, MY_EVENTS_FILE, mondayOf } from "../EventPlanner";
import { plannerState } from "./fixture";

const HOUR_PX = 48;
const CLIMBING: PlannedEvent = { title: "Climbing", date: "2026-11-26", start: "18:00", end: "19:00" };

function setup(planned: PlannedEvent[] = [], overrides: Partial<Record<keyof Api, unknown>> = {}) {
  const state = plannerState();
  state.settings.calendars.push({ id: "mine", name: "My events", color: "#8FD15A", enabled: true, kind: { kind: "schedule", file: MY_EVENTS_FILE } });
  // The core's week holds the planner's own events too; the grid must not draw them twice.
  const week = structuredClone(state.week);
  week.days.find((d) => d.date === "2026-11-26")!.events.push({ calendarId: "mine", title: "Climbing", location: null, startMinute: 1080, endMinute: 1140, done: false, countsAsBusy: true, continuesFromPreviousDay: false, continuesToNextDay: false });
  const api = {
    eventsWeek: vi.fn(async () => week),
    plannedEvents: vi.fn(async () => planned),
    savePlannedEvents: vi.fn(async () => {}),
    ...overrides,
  } as unknown as Api;
  const reload = vi.fn(async () => {});
  render(<EventPlanner api={api} state={state} reload={reload} locale="en-GB" />);
  return { api, reload };
}

async function day(date: string) {
  await screen.findAllByText("Standup");
  return screen.getAllByTestId("plan-day").find((d) => d.dataset.date === date)!;
}

function drag(el: Element, fromHour: number, toHour: number) {
  fireEvent.pointerDown(el, { clientY: fromHour * HOUR_PX, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(el, { clientY: toHour * HOUR_PX, pointerId: 1, pointerType: "mouse" });
  fireEvent.pointerUp(el, { clientY: toHour * HOUR_PX, pointerId: 1, pointerType: "mouse" });
}

test("dragging down a day picks the time, and Save adds the event", async () => {
  const { api, reload } = setup([CLIMBING]);
  drag(await day("2026-11-24"), 9, 10.5);
  const dialog = screen.getByRole("dialog", { name: "New event" });
  expect(within(dialog).getByLabelText("Starts")).toHaveValue("09:00");
  expect(within(dialog).getByLabelText("Ends")).toHaveValue("10:45");
  expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "  Deep work " } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([CLIMBING, { title: "Deep work", date: "2026-11-24", start: "09:00", end: "10:45" }]));
  expect(reload).toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("a click without dragging gives half an hour", async () => {
  setup();
  drag(await day("2026-11-25"), 14, 14);
  expect(screen.getByLabelText("Starts")).toHaveValue("14:00");
  expect(screen.getByLabelText("Ends")).toHaveValue("14:30");
});

test("your events are drawn once, and can be changed or deleted", async () => {
  const { api } = setup([CLIMBING]);
  await day("2026-11-26");
  expect(await screen.findAllByRole("button", { name: /^Climbing,/ })).toHaveLength(1);
  expect(screen.getAllByText("Climbing")).toHaveLength(1);
  // Other calendars' events are shown, but aren't buttons.
  expect(screen.queryByRole("button", { name: /Standup/ })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /^Climbing,/ }));
  const dialog = screen.getByRole("dialog", { name: "Edit event" });
  fireEvent.change(within(dialog).getByLabelText("Ends"), { target: { value: "19:30" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenCalledWith([{ ...CLIMBING, end: "19:30" }]));

  fireEvent.click(screen.getByRole("button", { name: /^Climbing,/ }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(api.savePlannedEvents).toHaveBeenLastCalledWith([]));
});

test("an end before the start can't be saved, and the core's errors show", async () => {
  setup([], { savePlannedEvents: vi.fn(async () => Promise.reject("Event 1 (Gym): `title` is missing.")) });
  drag(await day("2026-11-24"), 9, 9);
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Gym" } });
  fireEvent.change(screen.getByLabelText("Ends"), { target: { value: "08:00" } });
  expect(screen.getByText("The event must end after it starts, on the same day.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Ends"), { target: { value: "10:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Event 1 (Gym): `title` is missing.")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

test("the week arrows ask for the week before and after", async () => {
  const { api } = setup();
  await day("2026-11-24");
  const monday = mondayOf(new Date());
  expect(api.eventsWeek).toHaveBeenLastCalledWith(monday);
  fireEvent.click(screen.getByRole("button", { name: "Next week" }));
  await waitFor(() => expect(api.eventsWeek).toHaveBeenLastCalledWith(addDays(monday, 7)));
  fireEvent.click(screen.getByRole("button", { name: "Previous week" }));
  fireEvent.click(screen.getByRole("button", { name: "Previous week" }));
  await waitFor(() => expect(api.eventsWeek).toHaveBeenLastCalledWith(addDays(monday, -7)));
});

test("dates step across months and a daylight-saving change", () => {
  expect(addDays("2026-10-24", 7)).toBe("2026-10-31");
  expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  expect(mondayOf(new Date(2026, 11, 20, 23, 30))).toBe("2026-12-14");
  expect(mondayOf(new Date(2026, 11, 14, 0, 5))).toBe("2026-12-14");
});
