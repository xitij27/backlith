// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { BoardColumn } from "../../generated/BoardColumn";
import { asColumns, asList } from "../cards";
import { Planner } from "../Planner";
import { columns, drag, fakeCore, open, plannerState, withBoards } from "./fixture";

/** The planner with two boards on the desktop, one of them open. */
async function setup(name: string, house?: BoardColumn[]) {
  const core = fakeCore(plannerState(withBoards(house)));
  render(<Planner api={core.api} locale="en-GB" />);
  await open(name);
  const saved = (id: string) => {
    const item = core.item(id)?.item;
    return item?.kind === "board" ? item.columns : undefined;
  };
  return { core, saved };
}
const column = (name: string) => screen.getByRole("region", { name });
/** The cards of a column as they are on screen, from the top down. */
const cards = (name: string) => [...column(name).querySelectorAll("[data-card]")].map((c) => within(c as HTMLElement).getByRole("checkbox").getAttribute("aria-label"));
const add = (to: string) => fireEvent.click(within(column(to)).getByRole("button", { name: "Add a card" }));
/** Types into the field that has the focus, and ends with a key. */
function type(text: string, end = "Enter") {
  const field = document.activeElement!;
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyDown(field, { key: end });
}

test("cards are typed one after the other, and go onto the desktop by themselves", async () => {
  const { core, saved } = await setup("House");
  add("Doing");
  expect(screen.getByLabelText("New card in Doing")).toHaveFocus();
  type("  Vacuum ");
  // The field is empty and ready for the next one.
  expect(screen.getByLabelText("New card in Doing")).toHaveValue("");
  type("Windows");
  type("Not this one", "Escape");
  expect(cards("Doing")).toEqual(["Vacuum", "Windows"]);
  expect(within(column("Doing")).getByRole("button", { name: "Add a card" })).toHaveFocus();
  await waitFor(() => expect(saved("home")).toEqual(columns(["Laundry"], ["Vacuum", "Windows"], [])));
  expect(core.calls).toEqual(["save"]);
});

test("a pasted list becomes a card for each line, and one Undo takes them all back", async () => {
  const { saved } = await setup("House");
  add("To do");
  const pasted = "- Oat milk\r\n• 2 eggs\n\n1. Bread\n[ ] 3.5 kg flour\n[x] - Salt\n";
  fireEvent.paste(document.activeElement!, { clipboardData: { getData: () => pasted } });
  expect(cards("To do")).toEqual(["Laundry", "Oat milk", "2 eggs", "Bread", "3.5 kg flour", "Salt"]);
  expect(screen.getByLabelText("New card in To do")).toHaveFocus();
  await waitFor(() => expect(saved("home")![0].cards).toHaveLength(6));
  fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
  expect(cards("To do")).toEqual(["Laundry"]);
});

test("typing on an open board begins a card in its first column", async () => {
  await setup("House");
  fireEvent.keyDown(document.body, { key: "v" });
  expect(screen.getByLabelText("New card in To do")).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  fireEvent.keyDown(screen.getByLabelText("Board name"), { key: "v" });
  expect(screen.queryByLabelText("New card in To do")).toBeNull();
});

test("a right click on a card opens it as a click does", async () => {
  await setup("House");
  fireEvent.contextMenu(screen.getByRole("button", { name: "Laundry" }));
  expect(screen.getByLabelText("Card")).toHaveValue("Laundry");
});

describe("a card that is due", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-11-25T13:40"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());
  const face = (text: string) => screen.getAllByRole("button").find((b) => b.className === "card-face" && b.textContent!.startsWith(text))!;

  test("says so by how it is typed, and that is told while it is", async () => {
    const { saved } = await setup("House");
    add("To do");
    fireEvent.change(document.activeElement!, { target: { value: "Pay the rent by" } });
    expect(screen.queryByText(/^Due/)).toBeNull();
    fireEvent.change(document.activeElement!, { target: { value: "Pay the rent by Friday" } });
    expect(screen.getByText("Due Fri")).toBeInTheDocument();
    type("Pay the rent by Friday");
    expect(face("Pay the rent")).toHaveTextContent("Pay the rentFri");
    await waitFor(() => expect(saved("home")![0].cards).toEqual(["Laundry", "Pay the rent (due 2026-11-27)"]));
  });

  test("gets another day, or none, when it is changed", async () => {
    const { saved } = await setup("House", columns(["Taxes (due 2026-11-24)", "Bins"], [], []));
    expect(face("Taxes").querySelector("[data-late]")).toHaveTextContent("Yesterday");
    fireEvent.click(face("Taxes"));
    expect(screen.getByLabelText("Card")).toHaveValue("Taxes");
    fireEvent.change(screen.getByLabelText("Due date"), { target: { value: "2026-12-18" } });
    expect(screen.getByRole("button", { name: "Due 18 Dec" })).toBeInTheDocument();
    // What is typed counts more than what it had.
    type("Taxes by tomorrow");
    await waitFor(() => expect(saved("home")![0].cards[0]).toBe("Taxes (due 2026-11-26)"));
    fireEvent.click(face("Taxes"));
    fireEvent.change(screen.getByLabelText("Due date"), { target: { value: "" } });
    fireEvent.keyDown(screen.getByLabelText("Card"), { key: "Enter" });
    await waitFor(() => expect(saved("home")![0].cards[0]).toBe("Taxes"));
  });

  test("keeps its day when its text changes, and nothing changes by looking at it", async () => {
    const { core, saved } = await setup("House", columns(["Taxes (due 2026-12-18)"], [], []));
    fireEvent.click(face("Taxes"));
    type("Taxes");
    expect(core.calls).toEqual([]);
    fireEvent.click(face("Taxes"));
    type("Tax return");
    await waitFor(() => expect(saved("home")![0].cards).toEqual(["Tax return (due 2026-12-18)"]));
  });

  test("is told by its text alone when it goes, and has no day once it is done", async () => {
    await setup("House", columns(["Taxes (due 2026-12-18)"], [], []));
    fireEvent.click(screen.getByRole("checkbox", { name: "Taxes" }));
    expect(face("Taxes")).toHaveTextContent(/^Taxes$/);
    fireEvent.click(screen.getByRole("button", { name: "Delete Taxes" }));
    expect(screen.getByText("Deleted “Taxes”.")).toBeInTheDocument();
  });

  test("shows on the calendar, where a click opens its board", async () => {
    await setup("House", columns(["Taxes (due 2026-11-27)"], [], []));
    await open("Calendar");
    drag(await within(screen.getByTestId("calendar-stage")).findByText("Taxes"), [0, 0], [0, 0]);
    expect(await screen.findByLabelText("Board name")).toHaveValue("House");
  });
});

test("a card left while it is typed is kept, and an empty one isn't", async () => {
  await setup("House");
  add("To do");
  fireEvent.change(document.activeElement!, { target: { value: "Vacuum" } });
  fireEvent.blur(document.activeElement!);
  expect(cards("To do")).toEqual(["Laundry", "Vacuum"]);
  add("To do");
  fireEvent.blur(document.activeElement!);
  add("To do");
  type("");
  expect(cards("To do")).toEqual(["Laundry", "Vacuum"]);
  expect(screen.queryByLabelText(/^New card/)).toBeNull();
});

test("ticking a card puts it on top of what's done, and ticking again takes it back", async () => {
  await setup("Internship");
  fireEvent.click(screen.getByRole("checkbox", { name: "Report" }));
  expect([cards("To do"), cards("Done")]).toEqual([["Email Sam"], ["Report", "Contract"]]);
  expect(screen.getByRole("checkbox", { name: "Report" })).toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Report" }));
  expect([cards("To do"), cards("Done")]).toEqual([["Email Sam", "Report"], ["Contract"]]);
  expect(screen.getByRole("checkbox", { name: "Report" })).not.toBeChecked();
});

test("a click on a card changes its text where it is", async () => {
  await setup("Internship");
  fireEvent.click(screen.getByRole("button", { name: "Slides" }));
  expect(screen.getByLabelText("Card")).toHaveValue("Slides");
  type("Slides for Thursday");
  expect(cards("Doing")).toEqual(["Slides for Thursday"]);
  expect(screen.getByRole("button", { name: "Slides for Thursday" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Slides for Thursday" }));
  type("Something else", "Escape");
  expect(cards("Doing")).toEqual(["Slides for Thursday"]);
});

test("a deleted card can be brought back", async () => {
  await setup("Internship");
  fireEvent.click(screen.getByRole("button", { name: "Delete Report" }));
  expect(cards("To do")).toEqual(["Email Sam"]);
  fireEvent.click(within(screen.getByText("Deleted “Report”.").closest("div")!).getByRole("button", { name: "Undo" }));
  expect(cards("To do")).toEqual(["Report", "Email Sam"]);
  // Without any text left, a card goes too.
  fireEvent.click(screen.getByRole("button", { name: "Report" }));
  type("");
  expect(cards("To do")).toEqual(["Email Sam"]);
  expect(screen.getByText("Deleted “Report”.")).toBeInTheDocument();
});

describe("dragging", () => {
  /** jsdom lays nothing out: columns are given 100 px of width each, and cards 50 of height. `inSight` is how many px of the columns show. */
  let inSight = 300;
  beforeEach(() => {
    inSight = 300;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.matches(".columns")) return new DOMRect(0, 0, inSight, 500);
      const c = Number(this.closest<HTMLElement>("[data-column]")?.dataset.column ?? 0) * 100;
      const card = (this as HTMLElement).dataset.card;
      return card === undefined ? new DOMRect(c, 0, 100, 500) : new DOMRect(c, 50 * Number(card), 100, 50);
    });
  });
  afterEach(() => void vi.restoreAllMocks());
  const drop = (name: string, x: number, y: number) => drag(screen.getByRole("button", { name }).closest("[data-card]")!, [10, 10], [x, y]);

  test("a card goes where it is let go: before the card whose upper half that is, or last", async () => {
    await setup("Internship");
    drop("Email Sam", 150, 20);
    expect([cards("To do"), cards("Doing")]).toEqual([["Report"], ["Email Sam", "Slides"]]);
    drop("Report", 150, 60);
    expect(cards("Doing")).toEqual(["Email Sam", "Report", "Slides"]);
    drop("Email Sam", 150, 300);
    expect(cards("Doing")).toEqual(["Report", "Slides", "Email Sam"]);
  });

  test("one after the other can be dragged from the same place", async () => {
    await setup("Internship");
    const at = (x: number, y: number) => ({ pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y });
    for (const name of ["Report", "Email Sam"]) {
      const card = screen.getByRole("button", { name }).closest("[data-card]")!;
      fireEvent.pointerDown(card, at(10, 10));
      fireEvent.pointerMove(card, at(150, 300));
      fireEvent.pointerUp(card, at(150, 300));
    }
    expect([cards("To do"), cards("Doing")]).toEqual([[], ["Slides", "Report", "Email Sam"]]);
  });

  test("off the board, beside itself or after a shaky click, it stays where it was", async () => {
    await setup("Internship");
    for (const [x, y] of [[900, 20], [20, 60], [12, 11]]) drop("Report", x, y);
    expect(cards("To do")).toEqual(["Report", "Email Sam"]);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  test("towards columns out of sight it takes the board along, and is never let go on one of them", async () => {
    await setup("Internship");
    inSight = 200;
    drop("Report", 250, 20);
    expect([cards("To do"), cards("Done")]).toEqual([["Report", "Email Sam"], ["Contract"]]);
    expect(document.querySelector(".columns")!.scrollLeft).toBeGreaterThan(0);
  });
});

test("Alt and the arrow keys move a card, which keeps the focus", async () => {
  await setup("Internship");
  const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name, altKey: true });
  screen.getByRole("button", { name: "Report" }).focus();
  key("ArrowUp");
  key("ArrowLeft");
  expect(cards("To do")).toEqual(["Report", "Email Sam"]);
  key("ArrowDown");
  expect(cards("To do")).toEqual(["Email Sam", "Report"]);
  key("ArrowRight");
  expect(cards("Doing")).toEqual(["Slides", "Report"]);
  expect(screen.getByRole("button", { name: "Report" })).toHaveFocus();
});

test("ticked off or deleted by keyboard, a card hands the focus to the one that takes its place", async () => {
  await setup("Internship");
  // Enter or Space on a button is a click that counts none.
  fireEvent.click(screen.getByRole("button", { name: "Delete Email Sam" }), { detail: 0 });
  expect(screen.getByRole("button", { name: "Report" })).toHaveFocus();
  fireEvent.click(screen.getByRole("checkbox", { name: "Report" }), { detail: 0 });
  expect(within(column("To do")).getByRole("button", { name: "Add a card" })).toHaveFocus();
});

test("the board and its columns are renamed where their names are", async () => {
  const { saved, core } = await setup("House");
  fireEvent.change(screen.getByLabelText("Board name"), { target: { value: "Flat" } });
  expect(screen.getByRole("button", { name: "Flat" })).toBeInTheDocument();
  fireEvent.change(screen.getAllByLabelText("Column name")[1], { target: { value: "This week" } });
  await waitFor(() => expect(saved("home")!.map((c) => c.name)).toEqual(["To do", "This week", "Done"]));
  expect(core.item("home")!.item).toMatchObject({ name: "Flat" });
});

describe("columns", () => {
  const names = () => screen.getAllByLabelText("Column name").map((n) => (n as HTMLInputElement).value);
  const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  test("a new one goes before the last, which stays the one for what's done, and is named at once", async () => {
    const { saved } = await setup("Internship");
    press("Add a column");
    expect(names()).toEqual(["To do", "Doing", "New column", "Done"]);
    const field = screen.getByDisplayValue<HTMLInputElement>("New column");
    expect(field).toHaveFocus();
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, "New column".length]);
    type("Waiting");
    add("Waiting");
    type("Signature");
    fireEvent.click(screen.getByRole("checkbox", { name: "Report" }));
    await waitFor(() =>
      expect(saved("work")).toEqual([
        { name: "To do", cards: ["Email Sam"] },
        { name: "Doing", cards: ["Slides"] },
        { name: "Waiting", cards: ["Signature"] },
        { name: "Done", cards: ["Report", "Contract"] },
      ]),
    );
  });

  test("a deleted one goes with its cards, and Undo brings both back", async () => {
    const { saved } = await setup("Internship");
    press("Delete the column To do");
    expect(names()).toEqual(["Doing", "Done"]);
    expect(within(column("Doing")).getByRole("button", { name: "Add a card" })).toHaveFocus();
    await waitFor(() => expect(saved("work")).toHaveLength(2));
    expect(screen.getByText("Deleted “To do” and its 2 cards.")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
    expect([names(), cards("To do")]).toEqual([["To do", "Doing", "Done"], ["Report", "Email Sam"]]);
    press("Delete the column Doing");
    expect(screen.getByText("Deleted “Doing” and its card.")).toBeInTheDocument();
  });

  test("the last one stays, and so do the last two", async () => {
    await setup("House");
    expect(screen.queryByRole("button", { name: "Delete the column Done" })).toBeNull();
    press("Delete the column Doing");
    expect(screen.getByText("Deleted “Doing”.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Delete the column/ })).toBeNull();
  });

  test("one list has none to add to", async () => {
    await setup("House");
    press("Make it one list");
    expect(screen.queryByRole("button", { name: "Add a column" })).toBeNull();
  });
});

test("a new board is named first, and then gets its first card", async () => {
  const { core } = await setup("House");
  fireEvent.click(await screen.findByRole("button", { name: "Add a component" }));
  fireEvent.click(screen.getByRole("button", { name: /^Board/ }));
  expect(screen.getByText(/^Added a board\./)).toBeInTheDocument();
  expect(screen.getByLabelText("Board name")).toHaveFocus();
  type("Studies");
  expect(screen.getByLabelText("New card in To do")).toHaveFocus();
  type("Read chapter 4");
  await waitFor(() => expect(core.state.settings.layout.items.at(-1)!.item).toEqual({ kind: "board", name: "Studies", columns: columns(["Read chapter 4"], [], []) }));
});

test("an open board shows every card, also those the wallpaper has no room for", async () => {
  await setup("My desktop", columns(Array.from({ length: 20 }, (_, i) => `Card ${i + 1}`), [], []));
  expect(screen.getByText(/^\+\d+ more$/)).toBeInTheDocument();
  await open("House");
  expect(cards("To do")).toHaveLength(20);
  expect(screen.queryByText(/more$/)).toBeNull();
});

describe("as one list", () => {
  const look = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  test("a board keeps what's to do, without a heading, and Undo brings the rest back", async () => {
    const { saved } = await setup("Internship");
    look("Make it one list");
    expect(screen.queryByLabelText("Column name")).toBeNull();
    expect(screen.queryByDisplayValue("To do")).toBeNull();
    expect(cards("Cards")).toEqual(["Report", "Email Sam", "Slides"]);
    await waitFor(() => expect(saved("work")).toEqual([{ name: "To do", cards: ["Report", "Email Sam", "Slides"] }]));
    expect(screen.getByText("“Internship” is one list now, without the card that is done.")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
    expect([cards("To do"), cards("Doing"), cards("Done")]).toEqual([["Report", "Email Sam"], ["Slides"], ["Contract"]]);
  });

  test("a card that is ticked off goes, and can come back", async () => {
    await setup("Internship");
    look("Make it one list");
    fireEvent.click(screen.getByRole("checkbox", { name: "Report" }));
    expect(cards("Cards")).toEqual(["Email Sam", "Slides"]);
    fireEvent.click(within(screen.getByText("Done: “Report”.").closest("div")!).getByRole("button", { name: "Undo" }));
    expect(cards("Cards")).toEqual(["Report", "Email Sam", "Slides"]);
  });

  test("a double-click ticks off one card, not the next one too", async () => {
    await setup("Internship");
    look("Make it one list");
    // The next card moves up into its row, so the second click lands on that.
    fireEvent.click(screen.getByRole("checkbox", { name: "Report" }), { detail: 1 });
    fireEvent.click(screen.getByRole("checkbox", { name: "Email Sam" }), { detail: 2 });
    expect(cards("Cards")).toEqual(["Email Sam", "Slides"]);
  });

  test("cards are added at its end", async () => {
    await setup("House");
    look("Make it one list");
    // Nothing was done, so nothing is lost and there is nothing to say.
    expect(screen.queryByText(/is one list now/)).toBeNull();
    add("Cards");
    expect(screen.getByLabelText("New card")).toHaveFocus();
    type("Vacuum");
    expect(cards("Cards")).toEqual(["Laundry", "Vacuum"]);
  });

  test("back in columns, its cards are what's to do", async () => {
    const { saved } = await setup("House", columns(["Laundry"], ["Vacuum"], []));
    look("Make it one list");
    look("Use columns");
    await waitFor(() => expect(saved("home")).toEqual(columns(["Laundry", "Vacuum"], [], [])));
    const board = { name: "House", columns: columns(["Laundry"], ["Vacuum"], ["Rent"]) };
    expect(asColumns(asList(board)).columns).toEqual(columns(["Laundry", "Vacuum"], [], []));
  });
});
