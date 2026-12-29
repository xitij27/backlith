// SPDX-License-Identifier: GPL-3.0-or-later
// Up next, Countdown and notes on the wallpaper.
import { render, screen } from "@testing-library/react";
import type { BoardSettings } from "../../generated/BoardSettings";
import type { ComingEvent } from "../../generated/ComingEvent";
import type { LayoutItem } from "../../generated/LayoutItem";
import type { RenderInput } from "../../generated/RenderInput";
import { BoardBlock } from "../BoardBlock";
import { Wallpaper } from "../Wallpaper";
import fixture from "./mockup-week.json";

/** `now`: until that minute. Without minutes, it lasts all day. */
const event = (title: string, inDays: number, start: number | null = null, end = start, extra: Partial<ComingEvent> = {}): ComingEvent => ({ calendarId: "work", title, location: null, date: `2026-11-${25 + inDays}`, inDays, startMinute: start, endMinute: end, now: false, ...extra });
const NOW = { now: true };

/** What a tool of `w` by `h` CSS px says, line by line. */
function said(item: LayoutItem["item"], events: ComingEvent[], w = 300, h = 300, more: LayoutItem[] = []) {
  const area = { x: 0, y: 0, w, h };
  const input = { ...structuredClone(fixture as unknown as RenderInput), layout: { version: 1, base: { kind: "color" as const, hex: "#000000" }, items: [{ id: "it", rect: { x: 0, y: 0, w: 1, h: 1 }, item }, ...more] }, coming: events, counted: events, screen: area, workArea: area, scale: 1 };
  const { unmount } = render(<Wallpaper input={input} locale="en-GB" />);
  const texts: string[] = [];
  const walk = document.createTreeWalker(screen.getByTestId({ upNext: "up-next", countdown: "countdown", board: "board-it" }[item.kind as "upNext"] ?? "note-it"), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode.textContent!);
  unmount();
  return texts.join(" | ");
}

const LECTURE = event("Lecture", 0, 600, 700, { ...NOW, location: "Room A1" });
const TUTORIAL = event("Tutorial", 0, 780, 870, { location: "Room B2" });

test("Up next tells what is on, what comes next, and what follows on which day", () => {
  expect(said({ kind: "upNext" }, [LECTURE, TUTORIAL, event("Essay", 0, 1020), event("Stand-up", 1, 540, 570), event("Lab", 2, 660, 750), event("Party", 2, 1200, 1300)])).toBe(
    "Now | Lecture | Until 11:40 | Room A1 | Next | Tutorial | 13:00 – 14:30 | Room B2 | Due 17:00 | Essay | Tomorrow | 09:00 | Stand-up | Friday | 11:00 | Lab | 20:00 | Party",
  );
});

test("with nothing left today, Up next is about the next day there is something", () => {
  expect(said({ kind: "upNext" }, [event("Stand-up", 1, 540, 570), event("1:1", 1, 840, 900, { location: "https://meet.example/abc" }), event("Lab", 2, 660, 750)])).toBe("Tomorrow | Stand-up | 09:00 – 09:30 | 14:00 | 1:1 | Friday | 11:00 | Lab");
  expect(said({ kind: "upNext" }, [])).toBe("Nothing in the next 7 days");
});

test("within something long, Up next shows what began last, and the long one after it", () => {
  const work = event("Internship", 0, 540, 1020, NOW);
  expect(said({ kind: "upNext" }, [work, event("Stand-up", 0, 555, 570, NOW), TUTORIAL])).toBe("Now | Stand-up | Until 09:30 | Next | Tutorial | 13:00 – 14:30 | Room B2 | Now | Internship");
});

test("Up next says until when, with the day once that isn't clear", () => {
  expect(said({ kind: "upNext" }, [event("Night shift", 0, 1320, 1440 + 360, NOW)])).toBe("Now | Night shift | Until 06:00");
  expect(said({ kind: "upNext" }, [event("Party", 0, 1200, 1440, NOW)])).toBe("Now | Party | Until 00:00");
  expect(said({ kind: "upNext" }, [event("Conference", 0, 0, 2 * 1440 + 1080, NOW)])).toBe("Now | Conference | Until Friday 18:00");
  expect(said({ kind: "upNext" }, [event("Retreat", 0, 0, 3 * 1440, NOW)])).toBe("Now | Retreat | Until Friday");
});

test("a low Up next has room for what comes next first, and for more the wider it is", () => {
  const events = [LECTURE, TUTORIAL, event("Essay", 0, 1020)];
  expect(said({ kind: "upNext" }, events, 220, 100)).toBe("Next | Tutorial | 13:00 – 14:30 | Room B2");
  expect(said({ kind: "upNext" }, events, 600, 100)).toBe("Now | Lecture | Until 11:40 | Room A1 | Next | Tutorial | 13:00 – 14:30 | Room B2");
  expect(said({ kind: "upNext" }, events, 900, 100)).toMatch(/Due 17:00 \| Essay$/);
});

test("Countdown tells the days left to the nearest date, and to the others", () => {
  expect(said({ kind: "countdown" }, [event("Essay", 3, 1020), event("Exam", 4, 540, 660), event("Rome", 5)])).toBe("3 | days | Essay | Sat 28 Nov, 17:00 | Exam | 4 days | Rome | 5 days");
  expect(said({ kind: "countdown" }, [event("Essay", 0, 1020), event("Rome", 1)])).toBe("Today | Essay | Wed 25 Nov, 17:00 | Rome | 1 day");
  expect(said({ kind: "countdown" }, [])).toBe("Nothing to count down to yet");
});

test("what events are is told nowhere when the calendar hides it", () => {
  const calendar = (fixture as unknown as RenderInput).layout.items.find((i) => i.item.kind === "calendar")!;
  const hiding = [{ ...calendar, item: { ...calendar.item, showTitles: false } as LayoutItem["item"] }];
  expect(said({ kind: "upNext" }, [LECTURE, TUTORIAL, event("Essay", 0, 1020)], 300, 300, hiding)).toBe("Now | Busy | Until 11:40 | Next | Busy | 13:00 – 14:30 | Due 17:00 | Deadline");
  expect(said({ kind: "countdown" }, [event("Essay", 3, 1020), event("Rome", 5)], 300, 300, hiding)).toBe("3 | days | Sat 28 Nov | Mon 30 Nov | 5 days");
});

test("a board shows when a card is due, and that one is late, but not of those that are done", () => {
  vi.useFakeTimers({ now: new Date("2026-11-25T13:40"), toFake: ["Date"] });
  const cards = ["Report (due 2026-11-25)", "Rent (due 2026-11-20)", "Taxes (due 2026-12-24)", "Email"];
  const board: LayoutItem["item"] = { kind: "board", name: "House", columns: [{ name: "To do", cards }, { name: "Done", cards: ["Bins (due 2026-11-20)"] }] };
  expect(said(board, [])).toBe("House | To do | 4 | Report | Today | Rent | 20 Nov | Taxes | 24 Dec | Email | Done | 1 | Bins");
  render(<BoardBlock id="it" board={board as BoardSettings} box={{ left: 0, top: 0, width: 300, height: 300 }} locale="en-GB" />);
  expect(screen.getByText("20 Nov").style.color).not.toBe(screen.getByText("24 Dec").style.color);
  vi.useRealTimers();
});

test("a note shows its heading and its text", () => {
  expect(said({ kind: "note", name: "Shopping", text: "Oat milk\nEggs" }, [])).toBe("Shopping | Oat milk\nEggs");
  expect(said({ kind: "note", name: "  ", text: "Sleep" }, [])).toBe("Sleep");
  expect(said({ kind: "note", name: "", text: " " }, [])).toBe("An empty note");
});
