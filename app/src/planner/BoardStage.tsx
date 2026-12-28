// SPDX-License-Identifier: GPL-3.0-or-later
// A board opened from the list, in place of the screen: as the wallpaper draws
// it, but at full size and tall enough for all of its cards. A click on a card
// or a column's empty part, and a card dragged elsewhere, go to `onCard`. By
// keyboard, Enter on a card is a click on it.
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { BoardSettings } from "../generated/BoardSettings";
import { BoardBlock, boardHeight } from "../render/BoardBlock";
import { inherited, theme } from "../render/theme";
import { spotAt, type CardSpot } from "./cards";

/** Wider than this, a board's three columns only get emptier. */
const MAX_WIDTH = 760;

export function BoardStage({ id, board, room, onCard }: { id: string; board: BoardSettings; /** The width there is for it, in CSS px. */ room: number; onCard: (from: CardSpot, to: CardSpot) => void }) {
  const [held, setHeld] = useState<{ id: number; from: CardSpot; title: string; x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as Element;
    const from = spotAt(target);
    if (!from) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHeld({ id: e.pointerId, from, title: target.closest("[data-card]")?.textContent ?? "", x: e.clientX, y: e.clientY });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (held?.id === e.pointerId) setHeld({ ...held, x: e.clientX, y: e.clientY });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (held?.id !== e.pointerId) return;
    setHeld(null);
    // The pointer is captured, so the event doesn't say what is under it.
    const to = spotAt(document.elementFromPoint(e.clientX, e.clientY));
    if (to) onCard(held.from, to);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const spot = spotAt(e.target as Element);
    if ((e.key !== "Enter" && e.key !== " ") || !spot) return;
    e.preventDefault();
    onCard(spot, spot);
  };
  const width = Math.min(MAX_WIDTH, room);
  const height = Math.max(300, boardHeight(board));
  return (
    <div className="screen board" style={{ width, height, borderRadius: 20, background: theme.ground, ...inherited }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setHeld(null)} onKeyDown={key}>
      <BoardBlock id={id} board={board} box={{ left: 0, top: 0, width, height }} cardProps={{ role: "button", tabIndex: 0 }} />
      {held?.title && (
        <div className="held-card" style={{ left: held.x, top: held.y }}>
          {held.title}
        </div>
      )}
    </div>
  );
}
