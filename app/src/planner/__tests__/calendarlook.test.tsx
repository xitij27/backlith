// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { CalendarToolSettings } from "../../generated/CalendarToolSettings";
import { CalendarLook } from "../CalendarLook";
import { pick, picked } from "./fixture";

const settings: CalendarToolSettings = { style: "timeGrid", week: { mode: "thisWeek", days: 7, showWeekend: true, fullDayMinutes: 480 }, calendarIds: [], showTitles: true, dayStartHour: 7, dayEndHour: 22 };

function setup(start: Partial<CalendarToolSettings> = {}) {
  const onChange = vi.fn<(s: CalendarToolSettings, key?: string) => void>();
  render(<CalendarLook settings={{ ...settings, ...start }} onChange={onChange} />);
  return onChange;
}

const list = (label: string) => screen.getByLabelText<HTMLSelectElement>((text) => text.startsWith(label));

test("the three styles are there to pick from", () => {
  const onChange = setup();
  expect([...list("Style").options].map((o) => o.text)).toEqual(["Time grid", "Day stacks", "Skyline"]);
  expect(picked("Style")).toBe("Time grid");
  pick("Style", "Skyline");
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, style: "skyline" });
});

test("it shows this week, or up to 31 days from today", () => {
  const onChange = setup();
  expect([...list("Days").options].map((o) => o.text)).toHaveLength(32);
  expect([...list("Days").options].slice(0, 3).map((o) => o.text)).toEqual(["This week", "Today", "2 days from today"]);
  expect(picked("Days")).toBe("This week");
  pick("Days", "28 days from today");
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, mode: "next7Days", days: 28 } }, undefined);
});

test("from a number of days it goes back to this week", () => {
  const onChange = setup({ week: { ...settings.week, mode: "next7Days", days: 3 } });
  expect(picked("Days")).toBe("3 days from today");
  pick("Days", "This week");
  expect(onChange).toHaveBeenLastCalledWith({ ...settings, week: { ...settings.week, mode: "thisWeek", days: 3 } }, undefined);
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
