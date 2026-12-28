// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { CalendarToolSettings } from "../../generated/CalendarToolSettings";
import { CalendarLook } from "../CalendarLook";

const settings: CalendarToolSettings = { style: "timeGrid", week: { mode: "thisWeek", days: 7, showWeekend: true, fullDayMinutes: 480 }, calendarIds: [], showTitles: true, dayStartHour: 7, dayEndHour: 22 };

function setup(start: Partial<CalendarToolSettings> = {}) {
  const onChange = vi.fn<(s: CalendarToolSettings, key?: string) => void>();
  render(<CalendarLook settings={{ ...settings, ...start }} onChange={onChange} />);
  return onChange;
}

test("the three styles are there to pick from", () => {
  const onChange = setup();
  expect(within(screen.getByRole("radiogroup", { name: "Style" })).getAllByRole("radio").map((r) => r.closest("label")!.textContent)).toEqual(["Time grid", "Day stacks", "Skyline"]);
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Skyline" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, style: "skyline" });
});

test("it shows this week, or from today on", () => {
  const onChange = setup();
  expect(screen.getByRole("button", { name: "This week" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByLabelText("Days shown")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "From today" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, mode: "next7Days" } }, undefined);
});

test("from today on, the number of days is stepped or typed, from 1 to 31", () => {
  const week = { ...settings.week, mode: "next7Days" as const, days: 31 };
  const onChange = setup({ week });
  const days = (n: number) => ({ ...settings, week: { ...week, days: n } });
  expect(screen.getByRole("button", { name: "More days" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Fewer days" }));
  // As one step to undo, however many presses it takes.
  expect(onChange).toHaveBeenLastCalledWith(days(30), "days");
  fireEvent.change(screen.getByLabelText("Days shown"), { target: { value: "28" } });
  expect(onChange).toHaveBeenLastCalledWith(days(28), "days");
  for (const value of ["0", "32", ""]) fireEvent.change(screen.getByLabelText("Days shown"), { target: { value } });
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/^More than 7 days are drawn as rows of weeks/)).toBeInTheDocument();
});

test("the rest is under More options", () => {
  const onChange = setup();
  fireEvent.click(screen.getByLabelText("Show weekends"));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, showWeekend: false } }, undefined);
  fireEvent.click(screen.getByLabelText(/^Show what events are/));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, showTitles: false });
  fireEvent.change(screen.getByLabelText(/^Hours that fill a day/), { target: { value: "6" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, fullDayMinutes: 360 } }, "full day");
  fireEvent.change(screen.getByLabelText(/^Hours that fill a day/), { target: { value: "17" } });
  expect(onChange).toHaveBeenCalledTimes(3);
});

test("the time grid's day can only start before it ends", () => {
  const onChange = setup({ dayStartHour: 9, dayEndHour: 12 });
  const values = (name: string) => within(screen.getByLabelText(name)).getAllByRole("option").map((o) => Number((o as HTMLOptionElement).value));
  expect(Math.max(...values("Day starts"))).toBe(11);
  expect(values("Day ends")).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  expect(within(screen.getByLabelText("Day ends")).getByRole("option", { name: "Midnight" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Day starts"), { target: { value: "5" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, dayStartHour: 5, dayEndHour: 12 });
});

test("a style without hours has none to set", () => {
  setup({ style: "dayStacks" });
  expect(screen.queryByLabelText("Day starts")).toBeNull();
});
