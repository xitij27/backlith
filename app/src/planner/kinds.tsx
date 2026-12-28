// SPDX-License-Identifier: GPL-3.0-or-later
// The kinds of component there are, each with its name, its glyph and a small
// drawing of it as the wallpaper shows it. The pane lists them all as equals:
// a new kind of tool gets its line here.
import type { ReactElement } from "react";
import type { LayoutItem } from "../generated/LayoutItem";
import { GROUND, LINE, TimeGridDrawing } from "./CalendarSettings";
import { GLYPH } from "./ui";

export type Kind = LayoutItem["item"]["kind"];

function BoardDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      {[3, 1, 2].map((cards, c) => (
        // The last column is done, so it is dimmed, as on the wallpaper.
        <g key={c} opacity={c === 2 ? 0.5 : 1}>
          <rect x={7 + c * 36.5} y="8" width="15" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
          {Array.from({ length: cards }, (_, i) => (
            <g key={i}>
              <rect x={7 + c * 36.5} y={17 + i * 16} width="33" height="13" rx="2" fill={LINE} />
              <rect x={11 + c * 36.5} y={22 + i * 16} width={i % 2 ? 17 : 23} height="3" rx="1" fill="rgba(255,255,255,0.6)" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

function ZoneDrawing() {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <rect width="120" height="72" fill={GROUND} />
      <rect x="22" y="6" width="76" height="60" rx="5" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
      <rect x="29" y="12" width="20" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={`translate(${31 + (i % 3) * 22} ${21 + Math.floor(i / 3) * 22})`}>
          <rect x="1" width="12" height="11" rx="2.5" fill="rgba(255,255,255,0.6)" />
          <rect y="14" width="14" height="2.4" rx="1" fill="rgba(255,255,255,0.3)" />
        </g>
      ))}
    </svg>
  );
}

export const KINDS: { kind: Kind; label: string; about: string; glyph: number; drawing: () => ReactElement }[] = [
  { kind: "calendar", label: "Calendar", about: "Your days at a glance", glyph: GLYPH.calendar, drawing: TimeGridDrawing },
  { kind: "board", label: "Board", about: "What's to do, doing and done", glyph: GLYPH.board, drawing: BoardDrawing },
  { kind: "iconZone", label: "Icon zone", about: "Keeps your icons tidy", glyph: GLYPH.zone, drawing: ZoneDrawing },
];

/** What a component is called: its own name, or its kind's when it has none. */
export function itemName({ item }: LayoutItem): string {
  return (item.kind !== "calendar" && item.name.trim()) || KINDS.find((k) => k.kind === item.kind)!.label;
}
