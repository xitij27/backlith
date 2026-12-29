// SPDX-License-Identifier: GPL-3.0-or-later
// Cards on a board. In columns, the last one holds what's done. A board can also
// be one list of what's to do: then a card that is done goes.
import type { BoardColumn } from "../generated/BoardColumn";
import type { BoardSettings } from "../generated/BoardSettings";

/** A card's place on its board. */
export type CardSpot = { column: number; card: number };

/** The columns a board starts with. */
export const newColumns = (): BoardColumn[] => ["To do", "Doing", "Done"].map((name) => ({ name, cards: [] }));

export const isList = (board: BoardSettings) => board.columns.length === 1;
/** Whether a column holds what's done. */
export const isDone = (board: BoardSettings, column: number) => !isList(board) && column === board.columns.length - 1;

/** The board as one list of all that isn't done. What is done goes. */
export const asList = (board: BoardSettings): BoardSettings => ({ ...board, columns: [{ name: board.columns[0].name, cards: board.columns.flatMap((c, i) => (isDone(board, i) ? [] : c.cards)) }] });
/** A list as the first of three columns. */
export const asColumns = (board: BoardSettings): BoardSettings => ({ ...board, columns: [board.columns[0], ...newColumns().slice(1)] });
/** A new column, to be named. It goes before the last one, which stays the one for what's done. */
export const addColumn = (board: BoardSettings): BoardSettings => ({ ...board, columns: board.columns.toSpliced(-1, 0, { name: "New column", cards: [] }) });

const inColumn = (board: BoardSettings, column: number, change: (cards: string[]) => string[]): BoardSettings => ({
  ...board,
  columns: board.columns.map((c, i) => (i === column ? { ...c, cards: change(c.cards) } : c)),
});

/** Adds a card: last in its column, but first among those done, where the newest should show. */
export const addCard = (board: BoardSettings, column: number, text: string) => inColumn(board, column, (cards) => (isDone(board, column) ? [text, ...cards] : [...cards, text]));

/** Changes a card's text; without any text, the card goes. */
export const setCard = (board: BoardSettings, { column, card }: CardSpot, text: string) => inColumn(board, column, (cards) => (text === "" ? cards.toSpliced(card, 1) : cards.with(card, text)));

/** Moves a card. `to.card` counts the places as they are with the card still where it was. */
export function moveCard(board: BoardSettings, from: CardSpot, to: CardSpot): BoardSettings {
  const text = board.columns[from.column].cards[from.card];
  const at = from.column === to.column && to.card > from.card ? to.card - 1 : to.card;
  return inColumn(setCard(board, from, ""), to.column, (cards) => cards.toSpliced(at, 0, text));
}

/** Ticks a card off, to the top of what's done, or takes the tick back, to the end of the first column. Off a list, it goes. */
export function tickCard(board: BoardSettings, from: CardSpot): BoardSettings {
  if (isList(board)) return setCard(board, from, "");
  return moveCard(board, from, isDone(board, from.column) ? { column: 0, card: board.columns[0].cards.length } : { column: board.columns.length - 1, card: 0 });
}
