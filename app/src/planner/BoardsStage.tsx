// SPDX-License-Identifier: GPL-3.0-or-later
// "Edit boards" in place of the screen preview: each board as the wallpaper
// draws it, but at full size and tall enough for all of its cards. A click on
// a card or a column's empty part, and a card dragged elsewhere, go to `onCard`.
import { useState, type PointerEvent } from "react";
import type { BoardSettings } from "../generated/BoardSettings";
import { BoardBlock, boardHeight } from "../render/BoardBlock";
import { theme } from "../render/theme";
import { spotAt, type CardSpot } from "./cards";

export function BoardsStage({ boards, onCard }: { boards: { id: string; board: BoardSettings }[]; onCard: (from: CardSpot, to: CardSpot) => void }) {
  const [held, setHeld] = useState<{ id: number; from: CardSpot; title: string; x: number; y: number } | null>(null);
  // Three fit beside each other in the window's usual size.
  const width = boards.length > 2 ? 400 : 560;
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
  return (
    <div className="boards" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setHeld(null)}>
      {boards.map(({ id, board }) => {
        const height = Math.max(300, boardHeight(board));
        return (
          <div key={id} style={{ position: "relative", width, height, borderRadius: 20, background: theme.ground, color: theme.text, fontFamily: theme.body }}>
            <BoardBlock id={id} board={board} box={{ left: 0, top: 0, width, height }} />
          </div>
        );
      })}
      {held?.title && (
        <div className="held-card" style={{ left: held.x, top: held.y }}>
          {held.title}
        </div>
      )}
    </div>
  );
}
