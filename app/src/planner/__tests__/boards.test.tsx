// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { BoardColumn } from "../../generated/BoardColumn";
import type { PlannerState } from "../../generated/PlannerState";
import { cardsOf, withCards } from "../cards";
import { Planner } from "../Planner";
import { plannerState, twoZones } from "./fixture";

const columns = (todo: string[], doing: string[], done: string[]): BoardColumn[] => [
  { name: "To do", cards: todo },
  { name: "Doing", cards: doing },
  { name: "Done", cards: done },
];

/** The fixture with two boards on its wallpaper, and an API that saves cards as the core does. */
function setup(home = columns(["Laundry"], [], [])) {
  const layout = twoZones();
  layout.items.push(
    { id: "work", rect: { x: 0.8, y: 0.4, w: 0.2, h: 0.3 }, item: { kind: "board", name: "Internship", columns: columns(["Report", "Email Sam"], ["Slides"], ["Contract"]) } },
    { id: "home", rect: { x: 0.8, y: 0.7, w: 0.2, h: 0.3 }, item: { kind: "board", name: "House", columns: home } },
  );
  let state: PlannerState = plannerState(layout);
  const api = {
    plannerState: vi.fn(async () => structuredClone(state)),
    saveCards: vi.fn(async (cards: Record<string, BoardColumn[]>) => {
      state = { ...state, settings: { ...state.settings, layout: withCards(state.settings.layout, cards) } };
    }),
  };
  render(<Planner api={api as unknown as Api} locale="en-GB" />);
  return { api, saved: () => cardsOf(state.settings.layout) };
}

const editBoards = async () => fireEvent.click(await screen.findByRole("button", { name: "Edit boards" }));
const place = (board: string, column: number) => document.querySelector<HTMLElement>(`[data-board="${board}"][data-column="${column}"]`)!;
/** Presses `from` and lets go over `to`. jsdom lays nothing out, so what is under the pointer is given. */
function drag(from: Element, to: Element | null) {
  document.elementFromPoint = () => to;
  fireEvent.pointerDown(from, { pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(from, { pointerId: 1, pointerType: "mouse", clientX: 20 });
  fireEvent.pointerUp(from, { pointerId: 1, pointerType: "mouse", clientX: 20 });
}

test("without a board there is no Edit boards", async () => {
  render(<Planner api={{ plannerState: vi.fn(async () => plannerState()) } as unknown as Api} locale="en-GB" />);
  await screen.findByRole("button", { name: "Add events" });
  expect(screen.queryByRole("button", { name: "Edit boards" })).toBeNull();
});

test("clicking a column's empty part adds a card there, saved at once without an Apply", async () => {
  const { saved } = setup();
  await editBoards();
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

test("a card is dragged to another column, before the card it's dropped on, or onto another board", async () => {
  const { saved } = setup();
  await editBoards();
  drag(within(place("work", 0)).getByText("Email Sam"), within(place("work", 1)).getByText("Slides"));
  expect(await screen.findByText("Moved “Email Sam” to Doing.")).toBeInTheDocument();
  expect(saved().work).toEqual(columns(["Report"], ["Email Sam", "Slides"], ["Contract"]));
  // Dropped on Done's empty part, the newest thing done shows first.
  drag(within(place("work", 1)).getByText("Slides"), place("work", 2));
  await waitFor(() => expect(saved().work).toEqual(columns(["Report"], ["Email Sam"], ["Slides", "Contract"])));
  drag(within(place("home", 0)).getByText("Laundry"), place("work", 0));
  await waitFor(() => expect(saved()).toEqual({ work: columns(["Report", "Laundry"], ["Email Sam"], ["Slides", "Contract"]), home: columns([], [], []) }));
  // Let go off the boards, a card stays where it was.
  drag(within(place("work", 0)).getByText("Report"), document.body);
  expect(saved().work[0].cards).toEqual(["Report", "Laundry"]);
});

test("clicking a card changes, moves or deletes it, and each can be undone", async () => {
  const { saved } = setup();
  await editBoards();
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
  await editBoards();
  fireEvent.click(screen.getByRole("button", { name: "Your cards" }));
  expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Report · Internship, To do", "Email Sam · Internship, To do", "Slides · Internship, Doing", "Contract · Internship, Done", "Laundry · House, To do"]);
  fireEvent.click(screen.getByRole("menuitem", { name: /^Slides/ }));
  expect(screen.getByLabelText("Card")).toHaveValue("Slides");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(screen.getByRole("button", { name: "New card" }));
  expect(screen.getByRole("dialog", { name: "New card" })).toBeInTheDocument();
});

test("undoing or discarding layout changes never brings old cards back", async () => {
  const { saved } = setup();
  // A layout change first, so there is a layout from before the card to step back to.
  fireEvent.keyDown(await screen.findByTestId("frame-zone-1"), { key: "ArrowUp", shiftKey: true });
  await editBoards();
  drag(within(place("work", 1)).getByText("Slides"), place("work", 2));
  await waitFor(() => expect(saved().work[2].cards).toEqual(["Slides", "Contract"]));
  fireEvent.click(screen.getByRole("button", { name: "Layout & settings" }));
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(within(place("work", 2)).getByText("Slides")).toBeInTheDocument();
  expect(screen.queryByText("Not applied yet")).toBeNull();
  fireEvent.keyDown(window, { key: "y", ctrlKey: true });
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(within(place("work", 2)).getByText("Slides")).toBeInTheDocument();
});

test("a board takes cards once it is applied, and until then says so", async () => {
  setup();
  fireEvent.click(await screen.findByRole("tab", { name: "Layout" }));
  fireEvent.click(screen.getByRole("button", { name: "Add board" }));
  const names = screen.getAllByLabelText("Board name");
  expect(names).toHaveLength(3);
  expect(names[2]).toHaveFocus();
  expect(screen.getByText(/^Press Apply to put it on your wallpaper/)).toBeInTheDocument();
  await editBoards();
  // Its cards would be lost if the board were then discarded.
  expect(new Set([...document.querySelectorAll<HTMLElement>("[data-board]")].map((c) => c.dataset.board))).toEqual(new Set(["work", "home"]));
  expect(screen.getByText(/Your new board comes here once you press Apply/)).toBeInTheDocument();
});

test("Edit boards shows every card, also those the wallpaper has no room for", async () => {
  setup(columns(Array.from({ length: 20 }, (_, i) => `Card ${i + 1}`), [], []));
  expect(await screen.findByText(/^\+\d+ more$/)).toBeInTheDocument();
  await editBoards();
  expect(place("home", 0).querySelectorAll("[data-card]")).toHaveLength(20);
  expect(screen.queryByText(/more$/)).toBeNull();
});

test("a refused save says why and keeps the cards as they were", async () => {
  const { api, saved } = setup();
  api.saveCards.mockRejectedValueOnce("could not read or write the file: the disk is full");
  await editBoards();
  drag(within(place("work", 0)).getByText("Report"), place("work", 2));
  expect(await screen.findByText(/the disk is full/)).toBeInTheDocument();
  expect(saved().work[0].cards).toContain("Report");
  expect(within(place("work", 0)).getByText("Report")).toBeInTheDocument();
  // Text just typed isn't thrown away with it.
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
