// SPDX-License-Identifier: GPL-3.0-or-later
// Cards on the boards of a layout.
import type { BoardColumn } from "../generated/BoardColumn";
import type { Layout } from "../generated/Layout";

/** A place on a board. `card` is the place in the column, or null for its empty part. */
export type CardSpot = { board: string; column: number; card: number | null };

/** The place a board on the preview has at `el`, from the attributes BoardBlock.tsx draws. */
export function spotAt(el: Element | null): CardSpot | null {
  const column = el?.closest<HTMLElement>("[data-board]");
  if (!el || !column) return null;
  const card = el.closest<HTMLElement>("[data-card]");
  return { board: column.dataset.board!, column: Number(column.dataset.column), card: card ? Number(card.dataset.card) : null };
}

/** Each board's columns, by its item id. */
export function cardsOf(layout: Layout): Record<string, BoardColumn[]> {
  return Object.fromEntries(layout.items.flatMap((i) => (i.item.kind === "board" ? [[i.id, i.item.columns]] : [])));
}

/** `layout` with these columns on its boards; boards not in `cards` keep theirs. */
export function withCards(layout: Layout, cards: Record<string, BoardColumn[]>): Layout {
  return { ...layout, items: layout.items.map((i) => (i.item.kind === "board" && cards[i.id] ? { ...i, item: { ...i.item, columns: cards[i.id] } } : i)) };
}

/**
 * Adds, changes, moves or deletes a card: takes out the one at `from`, if any,
 * and puts `title` at `to`, if any. Without a place in the column it goes last,
 * or first in the last column, where the newest thing done should show.
 */
export function putCard(cards: Record<string, BoardColumn[]>, from: CardSpot | null, to: CardSpot | null, title: string): Record<string, BoardColumn[]> {
  const change = (all: Record<string, BoardColumn[]>, spot: CardSpot, edit: (list: string[], last: boolean) => string[]) => ({
    ...all,
    [spot.board]: all[spot.board].map((c, i, columns) => (i === spot.column ? { ...c, cards: edit(c.cards, i === columns.length - 1) } : c)),
  });
  const without = from ? change(cards, from, (list) => list.filter((_, i) => i !== from.card)) : cards;
  return to ? change(without, to, (list, last) => list.toSpliced(to.card ?? (last ? 0 : list.length), 0, title)) : without;
}
