// SPDX-License-Identifier: GPL-3.0-or-later
import { render, screen, within } from "@testing-library/react";
import type { CalendarStyle } from "../../generated/CalendarStyle";
import type { CalendarToolSettings } from "../../generated/CalendarToolSettings";
import type { RenderInput } from "../../generated/RenderInput";
import type { WeekView } from "../../generated/WeekView";
import { CalendarBlock } from "../calendar/CalendarBlock";
import { DAY_STACK_HEAD_PX, DayStacks, ITEM_PX } from "../calendar/DayStacks";
import { boardFit, eventText, fitCount, labelFontPx, lanes, hoursFontPx, skylineFillPx, visibleHours } from "../fit";
import { formatHours, formatSpan, formatTime } from "../format";
import { Wallpaper } from "../Wallpaper";
import fixture from "./mockup-week.json";

const mockup = fixture as unknown as RenderInput;

function withCalendar(style: CalendarStyle, extra: Partial<CalendarToolSettings> = {}): RenderInput {
  const input: RenderInput = structuredClone(mockup);
  for (const item of input.layout.items) {
    if (item.item.kind === "calendar") Object.assign(item.item, { style, ...extra });
  }
  return input;
}

const eventCount = mockup.week.days.reduce((n, d) => n + d.events.length, 0);

test("formatHours", () => {
  expect(formatHours(270)).toBe("4h 30m");
  expect(formatHours(480)).toBe("8h");
  expect(formatHours(0)).toBe("0h");
});

test("from when to when is said as short as people say it", () => {
  const said = (from: number, to: number, locale = "en-US") => formatSpan(from, to, locale).replaceAll("\u00a0", " ");
  expect(said(540, 630, "en-GB")).toBe("09:00 – 10:30");
  expect(said(540, 1020)).toBe("9 AM – 5 PM");
  expect(said(540, 630)).toBe("9 – 10:30 AM");
  expect(said(690, 720)).toBe("11:30 AM – 12 PM");
  expect(said(1320, 1440)).toBe("10 PM – 12 AM");
  expect(said(540, 1020, "en-AU")).toBe("9 am – 5 pm");
});

test("formatTime follows the locale", () => {
  expect(formatTime(570, "en-GB")).toBe("09:30");
  // Its AM stays with it: a time is never broken in two. A whole hour is said without its minutes, but not by a 24-hour clock.
  expect(formatTime(570, "en-US")).toBe("9:30\u00a0AM");
  expect(formatTime(540, "en-US")).toBe("9\u00a0AM");
  expect(formatTime(540, "en-GB")).toBe("09:00");
});

test("time grid has a column per day and one now line", () => {
  render(<Wallpaper input={withCalendar("timeGrid")} locale="en-GB" />);
  const columns = screen.getAllByTestId("day-column");
  expect(columns).toHaveLength(7);
  const lines = screen.getAllByTestId("now-line");
  expect(lines).toHaveLength(1);
  expect(columns[2]).toContainElement(lines[0]);
});

test("the grid follows the day's chosen hours", () => {
  expect(visibleHours(mockup.week, 5, 23)).toEqual([5, 23]);
  expect(visibleHours(mockup.week, 10, 18)).toEqual([9, 22]); // events at 9:00 and until 22:00 still fit
  render(<Wallpaper input={withCalendar("timeGrid", { dayStartHour: 5, dayEndHour: 24 })} locale="en-GB" />);
  expect(screen.getByText("05:00")).toBeInTheDocument();
});

test("no now line outside the hours shown", () => {
  const input = withCalendar("timeGrid");
  input.week.nowMinute = 6 * 60; // before the grid's 7 am
  render(<Wallpaper input={input} locale="en-GB" />);
  expect(screen.queryByTestId("now-line")).toBeNull();
});

test("visibleHours widens for an early event", () => {
  expect(visibleHours(mockup.week, 7, 22)).toEqual([7, 22]);
  const early: WeekView = structuredClone(mockup.week);
  early.days[3].events[0].startMinute = 360;
  expect(visibleHours(early, 7, 22)).toEqual([6, 22]);
});

test("hidden titles show Busy only", () => {
  render(<Wallpaper input={withCalendar("timeGrid", { showTitles: false })} locale="en-GB" />);
  expect(screen.queryByText("Standup")).toBeNull();
  expect(screen.queryByText("Hackathon prep")).toBeNull();
  expect(screen.getAllByText("Busy")).toHaveLength(eventCount);
});

test("day stacks show free gaps", () => {
  render(<Wallpaper input={withCalendar("dayStacks")} locale="en-GB" />);
  const wednesday = screen.getAllByTestId("day-card")[2];
  expect(within(wednesday).getByText("2h free")).toBeInTheDocument();
  expect(within(wednesday).getByText("Hackathon prep")).toBeInTheDocument();
});

test("day stacks cut off with +N more", () => {
  expect(fitCount(300, 64, 8)).toEqual({ shown: 3, more: 5 });
  expect(fitCount(600, 64, 8)).toEqual({ shown: 8, more: 0 });
  const settings = (withCalendar("dayStacks").layout.items.find((i) => i.item.kind === "calendar")!.item) as CalendarToolSettings;
  const colors = new Map(mockup.calendars.map((c) => [c.id, c.color]));
  render(<DayStacks week={mockup.week} settings={settings} colors={colors} height={500} dayPx={190} locale="en-GB" />);
  const wednesday = screen.getAllByTestId("day-card")[2];
  const items = mockup.week.days[2].events.length + mockup.week.days[2].freeGaps.length;
  const { more } = fitCount(500 - DAY_STACK_HEAD_PX, ITEM_PX, items);
  expect(more).toBeGreaterThan(0);
  expect(within(wednesday).getByText(`+${more} more`)).toBeInTheDocument();
});

test("how full a day is stays on one line in a narrow day", () => {
  expect([245, 199, 134, 40].map((dayPx) => hoursFontPx(dayPx, 44))).toEqual([44, 36, 20, 14]);
});

test("skyline fill follows booked time", () => {
  expect(skylineFillPx(480, 480, 856, 1)).toBe(445);
  expect(skylineFillPx(60, 480, 856, 1)).toBe(88);
});

test("packed day is marked", () => {
  render(<Wallpaper input={withCalendar("skyline")} locale="en-GB" />);
  const wednesday = screen.getAllByTestId("day-column")[2];
  expect(within(wednesday).getByText("Packed")).toBeInTheDocument();
  expect(within(wednesday).getByText("8h")).toBeInTheDocument();
});

test("zones draw their labels at their rects", () => {
  render(<Wallpaper input={mockup} locale="en-GB" />);
  const zone = screen.getByTestId("zone-zone-1");
  expect(within(zone).getByText("Downloads")).toBeInTheDocument();
  expect(zone.style.left).toBe("0px");
  expect(zone.style.top).toBe("0px");
  expect(zone.style.width).toBe("100px");
  expect(zone.style.height).toBe("1032px");
});

test("long titles never spill out of their block", () => {
  render(<Wallpaper input={withCalendar("timeGrid")} locale="en-GB" />);
  for (const title of screen.getAllByTestId("event-title")) expect(title.style.overflow).toBe("hidden");
});

test("the base colour fills the screen", () => {
  render(<Wallpaper input={mockup} locale="en-GB" />);
  const root = screen.getByTestId("wallpaper");
  expect(root.style.width).toBe("1920px");
  expect(root.style.height).toBe("1080px");
  expect(root.style.background).toContain("rgb(13, 17, 23)");
});

test("hidden titles hide all-day titles too", () => {
  const input = withCalendar("timeGrid", { showTitles: false });
  input.week.days[3].allDay = [{ calendarId: "personal", title: "Holiday" }];
  render(<Wallpaper input={input} locale="en-GB" />);
  expect(screen.queryByText("Holiday")).toBeNull();
  expect(screen.getByText("All day")).toBeInTheDocument();
});

test("over the hours, each all-day event has a line of its own, and a day with too many says how many more", () => {
  const input = withCalendar("timeGrid");
  const chips = (...titles: string[]) => {
    input.week.days[3].allDay = titles.map((title) => ({ calendarId: "uni", title }));
    const { container, unmount } = render(<Wallpaper input={input} locale="en-GB" />);
    const head = container.querySelector<HTMLElement>(`[data-head="${input.week.days[3].date}"]`)!;
    const found = [[...head.lastElementChild!.children].map((c) => c.textContent).join(", "), head.parentElement!.style.height];
    unmount();
    return found;
  };
  // The room for them comes from the hours, and only when a day needs it.
  expect(chips("Holiday")).toEqual(["Holiday", "92px"]);
  expect(chips("New Year's Day", "Report", "Slides")).toEqual(["New Year's Day, Report, Slides", "134px"]);
  expect(chips("New Year's Day", "Report", "Slides", "Fees")).toEqual(["New Year's Day, Report, +2", "134px"]);
});

test("on one line for them, a narrow day shows one all-day event that can be read rather than two that can't", () => {
  const chips = (w: number, ...titles: string[]) => {
    const input = withCalendar("dayStacks");
    const calendar = input.layout.items.find((i) => i.item.kind === "calendar")!;
    calendar.rect = { ...calendar.rect, w };
    input.week.days[3].allDay = titles.map((title) => ({ calendarId: "uni", title }));
    const { container, unmount } = render(<Wallpaper input={input} locale="en-GB" />);
    const found = [...container.querySelector('[data-title="Report"]')!.parentElement!.children].map((c) => c.textContent).join(", ");
    unmount();
    return found;
  };
  expect(chips(0.9, "Report", "New Year's Day", "Slides")).toBe("Report, New Year's Day, +1");
  expect(chips(0.5, "Report", "New Year's Day", "Slides")).toBe("Report, +2");
  expect(chips(0.5, "Report", "New Year's Day")).toBe("Report, New Year's Day");
});

test("lanes split overlapping events", () => {
  const ev = (startMinute: number, endMinute: number) => ({ startMinute, endMinute });
  expect(lanes([ev(600, 660), ev(630, 720), ev(780, 840)])).toEqual([
    { lane: 0, of: 2 },
    { lane: 1, of: 2 },
    { lane: 0, of: 1 },
  ]);
  expect(lanes([ev(600, 660), ev(660, 720)])).toEqual([
    { lane: 0, of: 1 },
    { lane: 0, of: 1 },
  ]);
});

test("overlapping events sit side by side in the time grid", () => {
  const input = withCalendar("timeGrid");
  const thursday = input.week.days[3];
  thursday.events.push({ ...thursday.events[1], title: "Overlap", startMinute: 850, endMinute: 920 });
  render(<Wallpaper input={input} locale="en-GB" />);
  expect(screen.getByText("Dentist").closest("[data-lane]")).toHaveAttribute("data-lane", "0/2");
  expect(screen.getByText("Overlap").closest("[data-lane]")).toHaveAttribute("data-lane", "1/2");
  expect(screen.getAllByText("Standup")[3].closest("[data-lane]")).toHaveAttribute("data-lane", "0/1");
});

// At 150% the picture is 1280×720 CSS px, so blocks shrink but text didn't (spike 4).
test("an event shows only what fits its height", () => {
  expect(eventText(60)).toMatchObject({ lines: 2, fontPx: 12.5 });
  expect(eventText(38)).toMatchObject({ lines: 1, fontPx: 12.5 }); // used to show a clipped time line
  expect(eventText(15)).toMatchObject({ lines: 1 });
  expect(eventText(15).fontPx).toBeLessThan(12.5);
  expect(eventText(15).fontPx * 1.2 + eventText(15).padY * 2).toBeLessThanOrEqual(15);
  expect(eventText(6)).toMatchObject({ lines: 0 });
});

test("a tall event's title wraps over the lines its height has room for", () => {
  expect(eventText(44)).toMatchObject({ titleLines: 1, timeLines: 1 });
  expect(eventText(90)).toMatchObject({ titleLines: 2, timeLines: 2 });
  // Two for the time in a narrow column, and one for the place.
  expect(eventText(122)).toMatchObject({ titleLines: 4, timeLines: 3 });
  for (const h of [44, 60, 90, 435]) {
    const f = eventText(h);
    expect(f.titleLines * 16.25 + f.timeLines * 15 + 2 * f.padY).toBeLessThanOrEqual(h);
  }
});

test("an event says where it is beside its time, unless that is only a link or titles are hidden", () => {
  const at = (style: CalendarStyle, location: string, extra = {}) => {
    const input = withCalendar(style, extra);
    // Wednesday's lecture, an hour and a half long.
    const lecture = input.week.days[2].events.find((e) => e.title === "Lecture · Databases")!;
    lecture.location = location;
    const { container, unmount } = render(<Wallpaper input={input} locale="en-GB" />);
    const block = container.querySelector<HTMLElement>('[data-start="600"][data-end="690"]')!.textContent;
    unmount();
    return block;
  };
  for (const style of ["timeGrid", "dayStacks"] as const) {
    expect(at(style, " Room A1,\n2nd floor ")).toContain("10:00 – 11:30Room A1, 2nd floor");
    expect(at(style, "https://teams.example.com/l/meetup-join/19%3a")).not.toContain("http");
    expect(at(style, "Room A1", { showTitles: false })).not.toContain("Room");
  }
});

test("a drawn event says which one of its calendar's own file it is", () => {
  const input = withCalendar("timeGrid");
  const day = input.week.days[3];
  day.events[0].event = { index: 4, date: "2026-11-26" };
  day.allDay = [{ calendarId: "uni", title: "Holiday", event: { index: 0, date: "2026-11-26" } }];
  const { container } = render(<Wallpaper input={input} locale="en-GB" />);
  expect([...container.querySelectorAll("[data-event]")].map((e) => [e.getAttribute("data-title"), e.getAttribute("data-event")])).toEqual([
    ["Holiday", "0 2026-11-26"],
    [day.events[0].title, "4 2026-11-26"],
  ]);
});

test("a zone label shrinks to fit a narrow zone", () => {
  expect(labelFontPx(300, "Downloads")).toBe(12);
  const narrow = labelFontPx(67, "Downloads"); // a 100 px zone at 150%
  expect(narrow).toBeLessThan(12);
  expect(narrow).toBeGreaterThanOrEqual(8);
});

test("a deadline is a line with its due time in the time grid, and takes no lane", () => {
  const input = withCalendar("timeGrid");
  const thursday = input.week.days[3];
  // Dentist is 14:00 – 15:00; a deadline during it must not halve its width.
  thursday.events.push({ ...thursday.events[1], title: "Essay", startMinute: 870, endMinute: 870 });
  render(<Wallpaper input={input} locale="en-GB" />);
  const mark = screen.getByTestId("deadline");
  expect(within(mark).getByText("Essay")).toBeInTheDocument();
  expect(within(mark).getByText("Due 14:30")).toBeInTheDocument();
  expect(screen.getByText("Dentist").closest("[data-lane]")).toHaveAttribute("data-lane", "0/1");
});

test("a deadline reads Due in day stacks and skyline, and Deadline with titles hidden", () => {
  for (const style of ["dayStacks", "skyline"] as const) {
    const input = withCalendar(style);
    input.week.days[3].events.push({ ...input.week.days[3].events[1], title: "Essay", startMinute: 1020, endMinute: 1020 });
    const { unmount } = render(<Wallpaper input={input} locale="en-GB" />);
    expect(screen.getByText("Due 17:00")).toBeInTheDocument();
    unmount();
  }
  const hidden = withCalendar("timeGrid", { showTitles: false });
  hidden.week.days[3].events.push({ ...hidden.week.days[3].events[1], title: "Essay", startMinute: 1020, endMinute: 1020 });
  render(<Wallpaper input={hidden} locale="en-GB" />);
  expect(screen.queryByText("Essay")).toBeNull();
  expect(screen.getByText("Deadline")).toBeInTheDocument();
});

/** The mockup with its week repeated to `n` days, from its Monday. */
function withDays(n: number, style: CalendarStyle): RenderInput {
  const input = withCalendar(style);
  const days = input.week.days;
  input.week.days = Array.from({ length: n }, (_, i) => ({ ...days[i % 7], date: `2026-11-${String(i + 1).padStart(2, "0")}`, isToday: i === 0 }));
  return input;
}

test("more than seven days are rows of weeks in any style, and fewer are the style's own columns", () => {
  for (const style of ["timeGrid", "dayStacks", "skyline"] as const) {
    const { unmount } = render(<Wallpaper input={withDays(28, style)} locale="en-GB" />);
    const cells = screen.getAllByTestId("day-cell");
    expect(cells).toHaveLength(28);
    expect(cells[0].parentElement!.style.gridTemplateColumns).toContain("repeat(7,");
    // The planner finds the day and the event under a click by these.
    expect(cells[2]).toHaveAttribute("data-date", "2026-11-03");
    expect(within(cells[2]).getByText("Hackathon prep").closest("[data-calendar]")).toHaveAttribute("data-start", String(19 * 60));
    unmount();
  }
  render(<Wallpaper input={withDays(1, "timeGrid")} locale="en-GB" />);
  expect(screen.getAllByTestId("day-column")).toHaveLength(1);
  expect(screen.queryByTestId("day-cell")).toBeNull();
});

test("drawn plainly for the planner, the Time grid leaves out how full the days are and every second hour", () => {
  const settings = mockup.layout.items.flatMap((i) => (i.item.kind === "calendar" ? [i.item] : []))[0];
  const box = { left: 0, top: 0, width: 1400, height: 900 };
  const { rerender } = render(<CalendarBlock settings={{ ...settings, style: "timeGrid" }} week={mockup.week} calendars={mockup.calendars} box={box} locale="en-GB" />);
  const hours = () => screen.getAllByText(/^\d\d:00$/).map((h) => h.textContent);
  expect(screen.getAllByText(/ · (Light|Steady|Busy|Packed)$/).length).toBe(7);
  expect(hours().slice(0, 3)).toEqual(["07:00", "08:00", "09:00"]);
  rerender(<CalendarBlock settings={{ ...settings, style: "timeGrid" }} week={mockup.week} calendars={mockup.calendars} box={box} locale="en-GB" plain />);
  expect(screen.queryByText(/ · (Light|Steady|Busy|Packed)$/)).toBeNull();
  expect(hours().slice(0, 3)).toEqual(["08:00", "10:00", "12:00"]);
});

test("a month's cells cut off with +N more", () => {
  render(<Wallpaper input={withDays(31, "timeGrid")} locale="en-GB" />);
  // Five rows leave each cell room for four lines; Wednesday has six events.
  expect(within(screen.getAllByTestId("day-cell")[2]).getByText(/^\+\d more$/)).toBeInTheDocument();
});

/** The mockup with its calendar replaced by a board of `cards` in "To do" and one card done. */
function withBoard(cards: string[], h = 300 / 1032): RenderInput {
  const input: RenderInput = structuredClone(mockup);
  input.layout.items = [{ id: "b", rect: { x: 0.5, y: 0, w: 500 / 1920, h }, item: { kind: "board", name: "Internship", columns: [{ name: "To do", cards }, { name: "Doing", cards: [] }, { name: "Done", cards: ["Contract"] }] } }];
  return input;
}

test("a board shows its name, its columns and as many cards as fit", () => {
  render(<Wallpaper input={withBoard(["a", "b", "c", "d", "e", "f"])} locale="en-GB" />);
  const board = screen.getByTestId("board-b");
  expect(within(board).getByText("Internship")).toBeInTheDocument();
  const [todo, doing, done] = [...board.querySelectorAll<HTMLElement>("[data-column]")];
  // 300 px: 210 left for cards of 48, so three and a line for the rest.
  expect([...todo.querySelectorAll("[data-card]")].map((c) => c.textContent)).toEqual(["a", "b", "c"]);
  expect(within(todo).getByText("+3 more")).toBeInTheDocument();
  expect(within(todo).getByText("6")).toBeInTheDocument();
  expect(doing.querySelector("[data-card]")).toBeNull();
  // What's done is dimmed, like past events.
  expect(done.querySelector<HTMLElement>("[data-card]")!.style.opacity).toBe("var(--dim, 0.45)");
});

test("a board of one column is a list: its name is the only heading, and nothing on it counts as done", () => {
  const input = withBoard([], 316 / 1032);
  input.layout.items[0].item = { kind: "board", name: "Internship", columns: [{ name: "To do", cards: ["a", "b", "c", "d", "e", "f"] }] };
  render(<Wallpaper input={input} locale="en-GB" />);
  const board = screen.getByTestId("board-b");
  expect(within(board).queryByText("To do")).toBeNull();
  // 316 px: 250 left, so four and a line for the rest. Under a heading it would be three.
  const cards = [...board.querySelectorAll<HTMLElement>("[data-card]")];
  expect(cards.map((c) => c.textContent)).toEqual(["a", "b", "c", "d"]);
  expect(within(board).getByText("+2 more")).toBeInTheDocument();
  expect(cards.map((c) => c.style.opacity)).toEqual(cards.map(() => "1"));
});

test("a narrow, tall board stacks its columns", () => {
  expect(boardFit(468, 218, 3, 12)).toEqual({ stacked: false, columnPx: 218 });
  expect(boardFit(200, 900, 3, 12)).toEqual({ stacked: true, columnPx: 292 });
  // Too short to stack: narrow columns still show more than one card each would.
  expect(boardFit(200, 250, 3, 12)).toEqual({ stacked: false, columnPx: 250 });
});
