// SPDX-License-Identifier: GPL-3.0-or-later
// A board, opened to work on. It looks as it does on the wallpaper, but
// everything on it can be changed where it is: type its name, a column's name
// or a card in place, tick a card off, or drag it to where it belongs. By
// keyboard, Alt and the arrow keys move a card. Columns can be added and deleted,
// but not the last one, which holds what's done. As one list it has no column
// names, and a card that is ticked off goes. The button beside its name turns
// it into one, or back into columns. A card that ends in "by Friday" is due then.
import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import type { BoardSettings } from "../generated/BoardSettings";
import { dueLabel, isoDate, readCard } from "../render/format";
import { addCard, addColumn, asColumns, asList, isDone, isList, moveCard, setCard, tickCard, type CardSpot } from "./cards";
import { readDue } from "./typed";
import { Cross, GLYPH, Icon, isTyping, PickDay } from "./ui";
import { CLICK_PX } from "./usePointerDrag";

/** How near the edge of the board a card in hand scrolls it. */
const EDGE_PX = 40;

/** What is on each line of a pasted list, without the marks before it. */
const listed = (text: string) => text.split(/\r?\n/).map((line) => line.replace(/^\s*(?:[•▪◦☐☑✓]\s*|(?:[-–—*]|\[[ x]?\]|\d+[.)])\s+)*/i, "").trim()).filter(Boolean);

/** A card being typed, and the day it is due. Enter or leaving it saves; Escape doesn't. A new one stays open after Enter, for the next. `byKey` tells that the focus is still here. */
function CardText({ card, label, locale, onSave, onPasteList, onDone }: { card: string; label: string; locale?: string; onSave: (card: string) => void; /** More than one line was pasted into a new card. */ onPasteList?: (cards: string[]) => void; onDone: (byKey: boolean) => void }) {
  const was = readCard(card);
  const [value, setValue] = useState(was.text);
  const [picked, setPicked] = useState(was.due);
  const typed = readDue(value.trim(), isoDate(new Date()));
  const due = typed.due || picked;
  /** Escape takes the field away, which also leaves it: that must not save. */
  const over = useRef(false);
  const written = (text: string, day: string) => (text && day ? `${text} (due ${day})` : text);
  const save = () => {
    const next = written(typed.text, due);
    if (next !== card) onSave(next);
  };
  return (
    <div
      className="card-edit"
      onKeyDown={(e) => {
        // On keyboards for Japanese, for example, Enter also picks a word.
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter" && e.target instanceof HTMLTextAreaElement) {
          e.preventDefault();
          save();
          if (card === "" && typed.text !== "") return setValue("");
        } else if (e.key === "Escape") e.stopPropagation();
        else return;
        over.current = true;
        onDone(true);
      }}
      onBlur={(e) => {
        if (over.current || e.currentTarget.contains(e.relatedTarget)) return;
        save();
        onDone(false);
      }}
    >
      <textarea
        className="card-text"
        aria-label={label}
        placeholder="e.g. Report by Friday"
        rows={1}
        autoFocus
        value={value}
        onFocus={(e) => e.target.setSelectionRange(value.length, value.length)}
        onChange={(e) => setValue(e.target.value.replace(/\n/g, " "))}
        onPaste={(e) => {
          const lines = listed(e.clipboardData.getData("text"));
          if (!onPasteList || value !== "" || lines.length < 2) return;
          e.preventDefault();
          onPasteList(lines.map((line) => readDue(line, isoDate(new Date()))).map(({ text, due: day }) => written(text, day)));
        }}
      />
      {/* A new one gets its day by typing it, and says so as soon as that is understood. */}
      {(card !== "" || typed.due) && (
        <span className="due" data-said={!!typed.due || undefined}>
          <PickDay day={due} label="Due date" onPick={(day) => (setValue(typed.text), setPicked(day))}>
            {due ? `Due ${dueLabel(due, locale).when}` : "Due date"}
          </PickDay>
        </span>
      )}
    </div>
  );
}

/** `isNew`: just added, so its name is the first thing to type, and then its first card. */
export function BoardEditor({ board, isNew, locale, onChange }: { board: BoardSettings; isNew: boolean; locale?: string; /** `said` tells of cards that went, to offer them back. */ onChange: (board: BoardSettings, key?: string, said?: string) => void }) {
  const list = isList(board);
  const root = useRef<HTMLDivElement>(null);
  /** The card being typed over, or with `card` null, the column a new one is typed into. */
  const [typing, setTyping] = useState<{ column: number; card: number | null } | null>(null);
  const [held, setHeld] = useState<{ from: CardSpot; to: CardSpot | null; x: number; y: number; w: number; h: number } | null>(null);
  const press = useRef<{ from: CardSpot; x: number; y: number; id: number; dx: number; dy: number; w: number; h: number } | null>(null);
  /** What takes the focus next: a card moved by keyboard where it lands, one that was typed, or the one in the place of a card that went. Without any, the button to add one. */
  const follow = useRef<CardSpot | null>(null);
  /** The column just added, whose name is the next thing to type. */
  const toName = useRef<number | null>(null);

  useEffect(() => {
    if (toName.current === null) return;
    const field = root.current?.querySelector<HTMLInputElement>(`[data-column="${toName.current}"] .column-name`);
    toName.current = null;
    field?.focus();
    field?.select();
  });

  useEffect(() => {
    if (!follow.current) return;
    const { column, card } = follow.current;
    follow.current = null;
    const into = root.current?.querySelector(`[data-column="${column}"]`);
    (into?.querySelector<HTMLElement>(`[data-card="${card}"] .card-face`) ?? into?.querySelector<HTMLElement>(".add-card"))?.focus();
  });

  // Typing begins a card: its field has the focus before the letter arrives.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => isTyping(e) && setTyping({ column: 0, card: null });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** The place under the pointer: the column it is over, before the first card whose middle is below it. */
  const placeAt = (x: number, y: number): CardSpot | null => {
    // Columns that are scrolled out of sight lie under what is beside the board.
    const inSight = root.current!.querySelector(".columns")!.getBoundingClientRect();
    if (x < inSight.left || x > inSight.right) return null;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-column]") ?? []) {
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right) continue;
      const column = Number(el.dataset.column);
      const below = [...el.querySelectorAll<HTMLElement>("[data-card]")].find((c) => {
        const at = c.getBoundingClientRect();
        return y < at.top + at.height / 2;
      });
      return { column, card: below ? Number(below.dataset.card) : board.columns[column].cards.length };
    }
    return null;
  };
  const stopTyping = (byKey: boolean, spot: CardSpot) => {
    if (byKey) follow.current = spot;
    setTyping(null);
  };
  /** Let go beside itself, or off the board, a card stays where it is. */
  const stays = (from: CardSpot, to: CardSpot | null) => !to || (to.column === from.column && (to.card === from.card || to.card === from.card + 1));
  const drag = (from: CardSpot) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if ((e.pointerType === "mouse" && e.button !== 0) || (e.target as Element).closest(".tick, .card-x, textarea")) return;
      const r = e.currentTarget.getBoundingClientRect();
      press.current = { from, x: e.clientX, y: e.clientY, id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const p = press.current;
      if (p?.id !== e.pointerId || (!held && Math.hypot(e.clientX - p.x, e.clientY - p.y) < CLICK_PX)) return;
      if (!held) e.currentTarget.setPointerCapture?.(e.pointerId);
      // Towards columns out of sight, it takes the board along.
      const all = root.current!.querySelector(".columns")!;
      const { left, right } = all.getBoundingClientRect();
      if (e.clientX > right - EDGE_PX) all.scrollLeft += EDGE_PX / 2;
      else if (e.clientX < left + EDGE_PX) all.scrollLeft -= EDGE_PX / 2;
      setHeld({ from: p.from, to: placeAt(e.clientX, e.clientY), x: e.clientX - p.dx, y: e.clientY - p.dy, w: p.w, h: p.h });
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if (press.current?.id !== e.pointerId) return;
      press.current = null;
      if (!held) return;
      setHeld(null);
      if (!stays(held.from, held.to)) onChange(moveCard(board, held.from, held.to!));
    },
    onPointerCancel() {
      press.current = null;
      setHeld(null);
    },
  });

  const moveByKey = (e: KeyboardEvent, from: CardSpot) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!e.altKey || !by) return;
    e.preventDefault();
    const column = from.column + by[0];
    if (!board.columns[column]) return;
    const length = board.columns[column].cards.length;
    const card = by[0] ? Math.min(from.card, length) : from.card + by[1];
    if (card < 0 || (!by[0] && card >= length)) return;
    follow.current = { column, card };
    onChange(moveCard(board, from, { column, card: by[1] > 0 ? card + 1 : card }));
  };

  /** From columns to one list of what's to do, or back. */
  const turn = () => {
    const done = list ? 0 : board.columns.at(-1)!.cards.length;
    onChange(list ? asColumns(board) : asList(board), undefined, done === 0 ? undefined : `“${board.name.trim() || "Board"}” is one list now, without ${done === 1 ? "the card that is done" : `the ${done} cards that are done`}.`);
  };

  const newColumn = () => {
    toName.current = board.columns.length - 1;
    onChange(addColumn(board));
  };
  /** Its cards go with it. */
  const deleteColumn = (c: number) => {
    const { name, cards } = board.columns[c];
    follow.current = { column: c, card: -1 };
    onChange({ ...board, columns: board.columns.toSpliced(c, 1) }, undefined, `Deleted “${name.trim() || "Column"}”${cards.length === 0 ? "" : cards.length === 1 ? " and its card" : ` and its ${cards.length} cards`}.`);
  };

  // The cards make room where the one in hand will go. It is out of the list meanwhile, so that nothing else moves.
  const target = held && (stays(held.from, held.to) ? held.from : held.to);
  const gap = (column: number, card: number) => target?.column === column && target.card === card && <li className="gap" aria-hidden="true" style={{ height: held!.h }} />;
  return (
    <div className="board" ref={root} data-list={list || undefined} data-dragging={held ? true : undefined}>
      <div className="board-head">
        <input
          className="board-name"
          aria-label="Board name"
          value={board.name}
          placeholder="Board"
          autoFocus={isNew}
          onFocus={(e) => isNew && e.target.select()}
          onChange={(e) => onChange({ ...board, name: e.target.value }, "name")}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.currentTarget.blur();
            if (board.columns.every((c) => c.cards.length === 0)) setTyping({ column: 0, card: null });
          }}
        />
        {!list && (
          <button type="button" className="btn quiet" onClick={newColumn}>
            Add a column
          </button>
        )}
        <button type="button" className="btn quiet" onClick={turn}>
          {list ? "Use columns" : "Make it one list"}
        </button>
      </div>
      <div className="columns">
        {board.columns.map((column, c) => {
          const done = isDone(board, c);
          const remove = (spot: CardSpot) => onChange(setCard(board, spot, ""), undefined, `Deleted “${readCard(column.cards[spot.card]).text}”.`);
          return (
            <section key={c} className="column" data-column={c} data-done={done || undefined} aria-label={list ? "Cards" : column.name}>
              {!list && (
                <div className="column-head">
                  <input
                    className="column-name"
                    aria-label="Column name"
                    title={done ? "Cards you tick off go here" : undefined}
                    value={column.name}
                    onChange={(e) => onChange({ ...board, columns: board.columns.map((k, i) => (i === c ? { ...k, name: e.target.value } : k)) }, `column ${c}`)}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  />
                  {/* The last one is where done cards go, and one column alone would be a list. */}
                  {!done && board.columns.length > 2 && <Cross label={`Delete the column ${column.name}`} title="Delete this column" onClick={() => deleteColumn(c)} />}
                </div>
              )}
              <ul>
                {column.cards.map((card, i) => {
                  const spot = { column: c, card: i };
                  const { text, due } = readCard(card);
                  const day = due && !done ? dueLabel(due, locale) : null;
                  // Pressed by keyboard, a button's click counts none.
                  const handOn = (e: MouseEvent) => e.detail === 0 && (follow.current = { column: c, card: Math.min(i, column.cards.length - 2) });
                  return (
                    <Fragment key={i}>
                      {gap(c, i)}
                      <li className="card" data-card={i} data-held={(held?.from.column === c && held.from.card === i) || undefined} {...drag(spot)}>
                        <button type="button" className="tick" role="checkbox" aria-checked={done} aria-label={text} title={done ? "Not done after all" : "Done"} onClick={(e) => (handOn(e), onChange(tickCard(board, spot), undefined, list ? `Done: “${text}”.` : undefined))}>
                          <Icon glyph={GLYPH.check} />
                        </button>
                        {typing?.column === c && typing.card === i ? (
                          <CardText card={card} label="Card" locale={locale} onSave={(next) => (next === "" ? remove(spot) : onChange(setCard(board, spot, next)))} onDone={(byKey) => stopTyping(byKey, spot)} />
                        ) : (
                          <button type="button" className="card-face" title="Click to change it, or drag it" onClick={() => setTyping(spot)} onKeyDown={(e) => moveByKey(e, spot)}>
                            {text}
                            {day && (
                              <span className="caption" data-late={day.late || undefined}>
                                {day.when}
                              </span>
                            )}
                          </button>
                        )}
                        <button type="button" className="card-x" aria-label={`Delete ${text}`} title="Delete" onClick={(e) => (handOn(e), remove(spot))}>
                          <Icon glyph={GLYPH.cancel} />
                        </button>
                      </li>
                    </Fragment>
                  );
                })}
                {gap(c, column.cards.length)}
              </ul>
              {typing?.column === c && typing.card === null ? (
                <div className="card">
                  <span className="tick" aria-hidden="true" />
                  <CardText card="" label={list ? "New card" : `New card in ${column.name}`} locale={locale} onSave={(text) => onChange(addCard(board, c, text))} onPasteList={(cards) => onChange(cards.reduce((b, text) => addCard(b, c, text), board), undefined, `Added ${cards.length} cards.`)} onDone={(byKey) => stopTyping(byKey, { column: c, card: -1 })} />
                </div>
              ) : (
                <button type="button" className="add-card" onClick={() => setTyping({ column: c, card: null })}>
                  <Icon glyph={GLYPH.add} />
                  Add a card
                </button>
              )}
            </section>
          );
        })}
      </div>
      {held && (
        <div className="card in-hand" aria-hidden="true" style={{ left: held.x, top: held.y, width: held.w }}>
          <span className="tick" />
          <span className="card-face">{readCard(board.columns[held.from.column].cards[held.from.card]).text}</span>
        </div>
      )}
    </div>
  );
}
