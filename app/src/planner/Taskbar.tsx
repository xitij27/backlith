// SPDX-License-Identifier: GPL-3.0-or-later
// The taskbar in the planner's preview, drawn to look like Windows 11's
// (Start, search and app icons in the middle, tray and clock at the end),
// so people who don't know the word still recognise it. It shows where the
// taskbar sits and that the layout stops before it.
import type { CSSProperties } from "react";

const ICON_COLORS = ["#F0B43C", "#3A96DD", "#5BB75B", "#C75BCB"];

export function Taskbar({ left, top, width, height }: { left: number; top: number; width: number; height: number }) {
  const across = width >= height; // along the bottom or top edge, not a side
  const t = Math.min(width, height); // the bar's thickness on screen
  const icon = Math.max(4, t * 0.5);
  const row: CSSProperties = { display: "flex", flexDirection: across ? "row" : "column", alignItems: "center", gap: icon * 0.45 };
  const square = (background: string): CSSProperties => ({ width: icon, height: icon, borderRadius: icon * 0.22, background, flex: "none" });
  return (
    <div
      data-testid="taskbar"
      role="img"
      aria-label="Taskbar"
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: across ? "row" : "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: across ? `0 ${icon * 0.6}px` : `${icon * 0.6}px 0`,
        background: "rgba(32, 34, 40, 0.94)",
        borderTop: across && top > 0 ? "1px solid rgba(255,255,255,0.14)" : undefined,
        color: "rgba(255,255,255,0.6)",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <span style={{ font: `600 ${Math.max(8, t * 0.24)}px Inter, sans-serif`, letterSpacing: "0.06em", textTransform: "uppercase", writingMode: across ? undefined : "vertical-rl", flex: "none" }}>
        Taskbar
      </span>
      <div style={row}>
        {/* Start: the four-pane Windows logo */}
        <div style={{ ...square("transparent"), display: "grid", gridTemplateColumns: "1fr 1fr", gap: icon * 0.08 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ background: "#4CC2FF", borderRadius: 1 }} />
          ))}
        </div>
        {across && <div style={{ width: icon * 4, height: icon * 0.75, borderRadius: icon, background: "rgba(255,255,255,0.12)", flex: "none" }} />}
        {ICON_COLORS.map((c) => (
          <div key={c} style={square(c)} />
        ))}
      </div>
      <div style={row}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: icon * 0.45, height: icon * 0.45, borderRadius: "50%", background: "rgba(255,255,255,0.45)", flex: "none" }} />
        ))}
        {/* The clock: two short lines, like time over date */}
        <div style={{ display: "flex", flexDirection: "column", gap: icon * 0.12, alignItems: "flex-end" }}>
          <div style={{ width: icon * 1.2, height: Math.max(1, icon * 0.16), background: "rgba(255,255,255,0.6)", borderRadius: 1 }} />
          <div style={{ width: icon * 1.6, height: Math.max(1, icon * 0.16), background: "rgba(255,255,255,0.4)", borderRadius: 1 }} />
        </div>
      </div>
    </div>
  );
}
