// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { BoardColumn } from "../../generated/BoardColumn";
import type { Layout } from "../../generated/Layout";
import type { PlannerState } from "../../generated/PlannerState";
import { cardsOf, withCards } from "../cards";
import { Planner } from "../Planner";
import { itemRow, openItem, plannerState, twoZones } from "./fixture";

const columns = (todo: string[], doing: string[], done: string[]): BoardColumn[] => [
  { name: "To do", cards: todo },
  { name: "Doing", cards: doing },
  { name: "Done", cards: done },
];

/** The fixture with two boards on its wallpaper, and an API that saves cards and layouts as the core does. */
function setup(home = columns(["Laundry"], [], [])) {
  const layout = twoZones();
  layout.items.push(
    { id: "work", rect: { x: 0.8, y: 412 / 1032, w: 0.2, h: 310 / 1032 }, item: { kind: "board", name: "Internship", columns: columns(["Report", "Email Sam"], ["Slides"], ["Contract"]) } },
    { id: "home", rect: { x: 0.8, y: 722 / 1032, w: 0.2, h: 310 / 1032 }, item: { kind: "board", name: "House", columns: home } },
  );
  let state: PlannerState = plannerState(layout);
  const api = {
    plannerState: vi.fn(async () => structuredClone(state)),
    saveCards: vi.fn(async (cards: Record<string, BoardColumn[]>) => {
      state = { ...state, settings: { ...state.settings, layout: withCards(state.settings.layout, cards) } };
    }),
    saveLayout: vi.fn(async (layout: Layout) => {
      state = { ...state, settings: { ...state.settings, layout } };
    }),
    applyLayout: vi.fn(async () => ({ moved: 0, overflow: [] })),
  };
  render(<Planner api={api as unknown as Api} locale="en-GB" />);
  return { api, saved: () => cardsOf(state.settings.layout) };
}

const place = (board: string, column: number) => document.querySelector<HTMLElement>(`[data-board="${board}"][data-column="${column}"]`)!;
/** Presses `from` and lets go over `to`. jsdom lays nothing out, so what is under the pointer is given. */
function drag(from: Element, to: Element | null) {
  document.elementFromPoint = () => to;
  fireEvent.pointerDown(from, { pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(from, { pointerId: 1, pointerType: "mouse", clientX: 20 });
  fireEvent.pointerUp(from, { pointerId: 1, pointerType: "mouse", clientX: 20 });
}

test("clicking a column's empty part adds a card there, saved at once without an Apply", async () => {
  const { saved } = setup();
  await openItem("House");
  drag(place("home", 1), place("home", 1));
  const dialog = screen.getByRole("dialog", { name: "New card" });
  expect(within(dialog).getByLabelText("Column")).toHaveDisplayValue("House · Doing");
  fireEvent.change(within(dialog).getByLabelText("Card"), { target: { value: " Vacuum " } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Added “Vacuum” to House.")).toBeInTheDocument();
  expect(saved().home).toEqual(columns(["Laundry"], ["Vacuum"], []));
  expect(within(place("home", 1)).getByText("Vacuum")).toBeInTheDocument();
  expect(screen.queryByText("Not applied yet")).toBeNull();
});

test("a card is dragged to another column, before the card it's dropped on", async () => {
  const { saved } = setup();
  await openItem("Internship");
  drag(within(place("work", 0)).getByText("Email Sam"), within(place("work", 1)).getByText("Slides"));
  expect(await screen.findByText("Moved “Email Sam” to Doing.")).toBeInTheDocument();
  expect(saved().work).toEqual(columns(["Report"], ["Email Sam", "Slides"], ["Contract"]));
  // Dropped on Done's empty part, the newest thing done shows first.
  drag(within(place("work", 1)).getByText("Slides"), place("work", 2));
  await waitFor(() => expect(saved().work).toEqual(columns(["Report"], ["Email Sam"], ["Slides", "Contract"])));
  // Let go off the board, a card stays where it was.
  drag(within(place("work", 0)).getByText("Report"), document.body);
  expect(saved().work[0].cards).toEqual(["Report"]);
});

test("clicking a card changes it, moves it to another board or deletes it, and each can be undone", async () => {
  const { saved } = setup();
  await openItem("Internship");
  const open = () => {
    const card = within(place("work", 0)).getByText("Report");
    drag(card, card);
    return screen.getByRole("dialog", { name: "Edit card" });
  };
  fireEvent.change(within(open()).getByLabelText("Column"), { target: { value: "home/0" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(saved().home[0].cards).toEqual(["Laundry", "Report"]));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() => expect(saved().home[0].cards).toEqual(["Laundry"]));
  await waitFor(() => expect(within(place("work", 0)).getByText("Report")).toBeInTheDocument());

  fireEvent.click(within(open()).getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Deleted “Report”.")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  await waitFor(() => expect(saved().work[0].cards).toEqual(["Report", "Email Sam"]));
});

test("every card can be reached without the pointer", async () => {
  setup();
  await openItem("Internship");
  for (const name of ["Report", "Email Sam", "Slides", "Contract"]) expect(screen.getByRole("button", { name })).toHaveAttribute("tabindex", "0");
  fireEvent.keyDown(screen.getByRole("button", { name: "Slides" }), { key: "Enter" });
  expect(screen.getByLabelText("Card")).toHaveValue("Slides");
  expect(screen.getByLabelText("Column")).toHaveDisplayValue("Internship · Doing");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(screen.getByRole("button", { name: "New card" }));
  expect(screen.getByRole("dialog", { name: "New card" })).toBeInTheDocument();
  expect(screen.getByLabelText("Column")).toHaveDisplayValue("Internship · To do");
});

test("on the wallpaper itself a card is only a picture", async () => {
  setup();
  await screen.findByTestId("preview");
  expect(document.querySelector("[data-card]")).not.toBeNull();
  expect(document.querySelector("[data-card][tabindex], [data-card][role]")).toBeNull();
});

test("undoing or discarding layout changes never brings old cards back", async () => {
  const { saved } = setup();
  // A layout change first, so there is a layout from before the card to step back to.
  fireEvent.keyDown(await screen.findByTestId("frame-zone-1"), { key: "ArrowUp", shiftKey: true });
  await openItem("Internship");
  drag(within(place("work", 1)).getByText("Slides"), place("work", 2));
  await waitFor(() => expect(saved().work[2].cards).toEqual(["Slides", "Contract"]));
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Dismiss" }));
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(within(place("work", 2)).getByText("Slides")).toBeInTheDocument();
  expect(screen.queryByText("Not applied yet")).toBeNull();
  fireEvent.keyDown(window, { key: "y", ctrlKey: true });
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(within(place("work", 2)).getByText("Slides")).toBeInTheDocument();
});

test("a new board takes cards at once, and they go on the wallpaper with it", async () => {
  const { api, saved } = setup();
  fireEvent.click(await screen.findByRole("button", { name: /^Add Board/ }));
  expect(screen.getByText(/^Added Board 3\./)).toBeInTheDocument();
  await openItem("Board 3");
  // Its name is the first thing to type.
  expect(screen.getByLabelText("Name")).toHaveFocus();
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Studies" } });
  const addCard = (title: string) => {
    fireEvent.click(screen.getByRole("button", { name: "New card" }));
    // Not onto a saved board, nor a saved board's cards onto this one: a card would be lost if this board is then discarded.
    expect(within(screen.getByLabelText("Column")).getAllByRole("option").map((o) => o.textContent)).toEqual(["Studies · To do", "Studies · Doing", "Studies · Done"]);
    fireEvent.change(screen.getByLabelText("Card"), { target: { value: title } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
  };
  addCard("Read chapter 4");
  addCard("Essay");
  // Come back from there, the list no longer says it was added.
  await openItem("Studies");
  expect(screen.queryByText(/^Added /)).toBeNull();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(screen.queryByRole("button", { name: "Essay" })).toBeNull();
  expect(screen.getByRole("button", { name: "Read chapter 4" })).toBeInTheDocument();
  expect(screen.getByText(/The board goes on your wallpaper when you apply/)).toBeInTheDocument();
  expect(api.saveCards).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  fireEvent.click(screen.getByRole("button", { name: "Place my icons" }));
  expect(await screen.findByText(/Your wallpaper follows straight away/)).toBeInTheDocument();
  expect(Object.values(saved()).at(-1)).toEqual(columns(["Read chapter 4"], [], []));
  // From now on its cards are saved at once, and can be moved to other boards.
  fireEvent.click(screen.getByRole("button", { name: "New card" }));
  expect(within(screen.getByLabelText("Column")).getAllByRole("option")).toHaveLength(9);
});

test("a saved board's cards change without touching those of a board not applied yet", async () => {
  const { saved } = setup();
  fireEvent.click(await screen.findByRole("button", { name: /^Add Board/ }));
  await openItem("Board 3");
  fireEvent.click(screen.getByRole("button", { name: "New card" }));
  fireEvent.change(screen.getByLabelText("Card"), { target: { value: "Essay" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await openItem("House");
  drag(within(place("home", 0)).getByText("Laundry"), place("home", 2));
  await waitFor(() => expect(saved().home).toEqual(columns([], [], ["Laundry"])));
  fireEvent.click(await screen.findByRole("button", { name: "Dismiss" }));
  // Undo steps back through the new board's own edits: the card, then the board. The saved move stays.
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(await itemRow("Board 3")).toHaveTextContent("no cards yet");
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(screen.queryByRole("button", { name: /^Board 3/ })).toBeNull();
  await openItem("House");
  expect(within(place("home", 2)).getByText("Laundry")).toBeInTheDocument();
});

test("removing a board says its cards go with it, and Undo brings both back", async () => {
  setup();
  await openItem("Internship");
  expect(screen.getByText("Its 4 cards go with it.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  expect(screen.getByText("Removed “Internship”.")).toBeInTheDocument();
  expect(screen.queryByTestId("board-work")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(await screen.findByText("Put “Internship” back.")).toBeInTheDocument();
  expect(within(place("work", 0)).getByText("Email Sam")).toBeInTheDocument();
  expect(screen.queryByText("Not applied yet")).toBeNull();
});

test("an open board shows every card, also those the wallpaper has no room for", async () => {
  setup(columns(Array.from({ length: 20 }, (_, i) => `Card ${i + 1}`), [], []));
  expect(await screen.findByText(/^\+\d+ more$/)).toBeInTheDocument();
  await openItem("House");
  expect(place("home", 0).querySelectorAll("[data-card]")).toHaveLength(20);
  expect(screen.queryByText(/more$/)).toBeNull();
});

test("a refused save says why and keeps the cards as they were", async () => {
  const { api, saved } = setup();
  api.saveCards.mockRejectedValueOnce("could not read or write the file: the disk is full");
  await openItem("Internship");
  drag(within(place("work", 0)).getByText("Report"), place("work", 2));
  expect(await screen.findByText(/the disk is full/)).toBeInTheDocument();
  expect(saved().work[0].cards).toContain("Report");
  expect(within(place("work", 0)).getByText("Report")).toBeInTheDocument();
  // Text just typed isn't thrown away with it.
  await openItem("House");
  api.saveCards.mockRejectedValueOnce("could not read or write the file: the disk is full");
  drag(place("home", 1), place("home", 1));
  fireEvent.change(screen.getByLabelText("Card"), { target: { value: "Vacuum" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.saveCards).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  expect(screen.getByLabelText("Card")).toHaveValue("Vacuum");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Added “Vacuum” to House.")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
});
