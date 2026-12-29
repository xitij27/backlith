// SPDX-License-Identifier: GPL-3.0-or-later
// What the small tools stand on, and what they share.
import type { CSSProperties, ReactNode } from "react";
import type { Box } from "./geometry";
import { theme } from "./theme";

/** Around what is on it. */
export const PAD = 16;

export function Panel({ name, box, children }: { name: string; box: Box; children: ReactNode }) {
  return (
    <div
      data-testid={name}
      style={{ position: "absolute", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, boxSizing: "border-box", padding: PAD, borderRadius: 20, background: theme.panel, border: `1px solid ${theme.panelBorder}`, overflow: "hidden" }}
    >
      {children}
    </div>
  );
}

/** The name of a board, a note or what comes next. */
export const heading = { fontFamily: theme.display, fontSize: 20, fontWeight: 600, lineHeight: 1.2 } as const;
/** A small word over something, such as a column's name or a day. */
export const overline = { fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: theme.muted } as const;
/** Text of up to so many lines, the last one ending in an ellipsis. */
export const lines = (n: number): CSSProperties => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: n, overflow: "hidden", overflowWrap: "anywhere" });
/** For things under each other, each with `whole`: one that doesn't fit wraps into a second column, which is out of sight, so none is cut in two. */
export const asManyAsFit = { display: "flex", flexFlow: "column wrap", columnGap: 8, height: "100%", overflow: "hidden" } as const;
export const whole = { flex: "none", width: "100%", minWidth: 0 } as const;

/** What a tool says when there is nothing to show on it. */
export const Nothing = ({ children }: { children: ReactNode }) => <div style={{ fontSize: 14, lineHeight: 1.4, color: theme.muted }}>{children}</div>;
