// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import type { CalendarToolSettings } from "../../generated/CalendarToolSettings";
import { CalendarSettings } from "../CalendarSettings";

const settings: CalendarToolSettings = { style: "timeGrid", week: { mode: "thisWeek", days: 7, showWeekend: true, fullDayMinutes: 480 }, calendarIds: [], showTitles: true, dayStartHour: 7, dayEndHour: 22 };

test("style choices", () => {
  render(<CalendarSettings settings={settings} onChange={() => {}} />);
  const options = within(screen.getByRole("radiogroup", { name: "Style" })).getAllByRole("radio").map((o) => o.closest("label")!.textContent);
  expect(options).toEqual(["Time grid", "Day stacks", "Load skyline"]);
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
});

test("the days shown are this week, or any number from today", () => {
  const onChange = vi.fn();
  const { rerender } = render(<CalendarSettings settings={settings} onChange={onChange} />);
  const days = screen.getByLabelText("Days shown");
  const options = within(days).getAllByRole("option").map((o) => o.textContent);
  expect(options).toHaveLength(32);
  expect(options.slice(0, 3)).toEqual(["This week (Mon–Sun)", "Today", "Next 2 days"]);
  expect(days).toHaveDisplayValue("This week (Mon–Sun)");
  fireEvent.change(days, { target: { value: "28" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, mode: "next7Days", days: 28 } });
  // Settings from before 1.4.0 had only this other choice.
  rerender(<CalendarSettings settings={{ ...settings, week: { ...settings.week, mode: "next7Days" } }} onChange={onChange} />);
  expect(days).toHaveDisplayValue("Next 7 days");
  fireEvent.change(days, { target: { value: "week" } });
  expect(onChange).toHaveBeenLastCalledWith(settings);
});

test("week choices", () => {
  render(<CalendarSettings settings={settings} onChange={() => {}} />);
  expect(screen.getByLabelText("Show the weekend")).toBeChecked();
  const fullDay = screen.getByLabelText("Full day (hours)") as HTMLInputElement;
  expect(fullDay.value).toBe("8");
  expect(fullDay.min).toBe("1");
  expect(fullDay.max).toBe("16");
  expect(screen.getByLabelText("Show event titles")).toBeChecked();
});

test("changes reach the layout", () => {
  const onChange = vi.fn();
  render(<CalendarSettings settings={settings} onChange={onChange} />);
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, style: "skyline" });
  fireEvent.change(screen.getByLabelText("Full day (hours)"), { target: { value: "6" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, fullDayMinutes: 360 } });
  fireEvent.click(screen.getByLabelText("Show event titles"));
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, showTitles: false });
});

test("the day's hours can only start before they end", () => {
  const onChange = vi.fn();
  render(<CalendarSettings settings={{ ...settings, dayStartHour: 9, dayEndHour: 12 }} onChange={onChange} />);
  const values = (name: string) => within(screen.getByLabelText(name)).getAllByRole("option").map((o) => Number((o as HTMLOptionElement).value));
  expect(Math.max(...values("Day starts"))).toBe(11);
  expect(values("Day ends")).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  expect(within(screen.getByLabelText("Day ends")).getByRole("option", { name: "Midnight" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Day starts"), { target: { value: "5" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, dayStartHour: 5, dayEndHour: 12 });
});

test("the Time grid's hours are offered only for the Time grid", () => {
  const { rerender } = render(<CalendarSettings settings={settings} onChange={() => {}} />);
  expect(screen.getByLabelText("Day starts")).toBeInTheDocument();
  rerender(<CalendarSettings settings={{ ...settings, style: "dayStacks" }} onChange={() => {}} />);
  expect(screen.queryByLabelText("Day starts")).toBeNull();
});
