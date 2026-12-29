// SPDX-License-Identifier: GPL-3.0-or-later
// A board: its name, and a column of cards for each step. With only one, it is
// a list of what's to do, which the board's name says well enough by itself.
import type { BoardSettings } from "../generated/BoardSettings";
import { oneLine } from "./calendar/parts";
import { boardFit, CARD_PX, fitCount } from "./fit";
import type { Box } from "./geometry";
import { heading, lines, overline, PAD, Panel } from "./Panel";
import { dim, theme } from "./theme";

const TITLE_PX = 34;
const HEAD_PX = 24;
const GAP = 12;

export function BoardBlock({ id, board, box }: { id: string; board: BoardSettings; box: Box }) {
  const count = Math.max(1, board.columns.length);
  const headPx = count > 1 ? HEAD_PX : 0;
  const { stacked, columnPx } = boardFit(box.width - 2 * PAD, box.height - 2 * PAD - TITLE_PX, count, GAP);
  return (
    <Panel name={`board-${id}`} box={box}>
      <div style={{ ...heading, ...oneLine, height: TITLE_PX }}>{board.name}</div>
      <div style={{ display: "grid", gridTemplateColumns: stacked ? "minmax(0, 1fr)" : `repeat(${count}, minmax(0, 1fr))`, gap: GAP }}>
        {board.columns.map((column, c) => {
          const { shown, more } = fitCount(columnPx - headPx, CARD_PX, column.cards.length);
          const done = count > 1 && c === count - 1;
          return (
            <div key={c} data-column={c} style={{ height: columnPx, minWidth: 0 }}>
              {headPx > 0 && (
                <div style={{ ...overline, height: headPx, display: "flex", gap: 6, whiteSpace: "nowrap", overflow: "hidden" }}>
                  {column.name}
                  {column.cards.length > 0 && <span style={{ color: theme.soft }}>{column.cards.length}</span>}
                </div>
              )}
              {column.cards.slice(0, shown).map((title, i) => (
                <div key={i} data-card={i} title={title} style={{ height: CARD_PX - 6, marginBottom: 6, boxSizing: "border-box", padding: "0 10px", display: "flex", alignItems: "center", borderRadius: 8, background: "rgba(255,255,255,0.07)", opacity: done ? dim(0.45) : 1 }}>
                  <span style={{ ...lines(2), fontSize: 12.5, lineHeight: 1.3 }}>{title}</span>
                </div>
              ))}
              {more > 0 && <div style={{ fontSize: 12, fontWeight: 600, color: theme.muted, padding: "2px 10px" }}>{`+${more} more`}</div>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
