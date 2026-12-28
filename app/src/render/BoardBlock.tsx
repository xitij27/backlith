// SPDX-License-Identifier: GPL-3.0-or-later
// A Kanban board: its name, and a column of cards for each step. The planner
// reads the data attributes to tell which column or card was pressed.
import type { HTMLAttributes } from "react";
import type { BoardSettings } from "../generated/BoardSettings";
import { boardFit, CARD_PX, fitCount } from "./fit";
import type { Box } from "./geometry";
import { dim, theme } from "./theme";

const PAD = 16;
const TITLE_PX = 34;
const HEAD_PX = 24;
const GAP = 12;

/** The height that shows every card, with an empty place under the longest column. */
export function boardHeight(board: BoardSettings): number {
  return 2 * PAD + TITLE_PX + HEAD_PX + (Math.max(0, ...board.columns.map((c) => c.cards.length)) + 1) * CARD_PX;
}

/** `cardProps` go on every card: the planner makes them buttons, where a board is edited. */
export function BoardBlock({ id, board, box, cardProps }: { id: string; board: BoardSettings; box: Box; cardProps?: HTMLAttributes<HTMLDivElement> }) {
  const count = Math.max(1, board.columns.length);
  const { stacked, columnPx } = boardFit(box.width - 2 * PAD, box.height - 2 * PAD - TITLE_PX, count, GAP);
  return (
    <div
      data-testid={`board-${id}`}
      style={{ position: "absolute", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, boxSizing: "border-box", padding: PAD, borderRadius: 20, background: theme.panel, border: `1px solid ${theme.panelBorder}`, overflow: "hidden" }}
    >
      <div style={{ height: TITLE_PX, fontFamily: theme.display, fontSize: 20, fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{board.name}</div>
      <div style={{ display: "grid", gridTemplateColumns: stacked ? "minmax(0, 1fr)" : `repeat(${count}, minmax(0, 1fr))`, gap: GAP }}>
        {board.columns.map((column, c) => {
          const { shown, more } = fitCount(columnPx - HEAD_PX, CARD_PX, column.cards.length);
          const done = c === board.columns.length - 1;
          return (
            <div key={c} data-board={id} data-column={c} style={{ height: columnPx, minWidth: 0 }}>
              <div style={{ height: HEAD_PX, display: "flex", gap: 6, fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", color: theme.muted }}>
                {column.name}
                {column.cards.length > 0 && <span style={{ color: theme.soft }}>{column.cards.length}</span>}
              </div>
              {column.cards.slice(0, shown).map((title, i) => (
                <div key={i} data-card={i} title={title} {...cardProps} style={{ height: CARD_PX - 6, marginBottom: 6, boxSizing: "border-box", padding: "0 10px", display: "flex", alignItems: "center", borderRadius: 8, background: "rgba(255,255,255,0.07)", opacity: done ? dim(0.45) : 1 }}>
                  <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere", fontSize: 12.5, lineHeight: 1.3 }}>{title}</span>
                </div>
              ))}
              {more > 0 && <div style={{ fontSize: 12, fontWeight: 600, color: theme.muted, padding: "2px 10px" }}>{`+${more} more`}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
