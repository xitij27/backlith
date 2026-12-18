// SPDX-License-Identifier: GPL-3.0-or-later
// The desktop icons, drawn as labelled outlines where they will sit.
// Drag one into a zone to move it there.
import { useState } from "react";
import type { DesktopIcon } from "../generated/DesktopIcon";
import type { IconGrid } from "../generated/IconGrid";
import type { PointPx } from "../generated/PointPx";
import { usePointerDrag } from "./usePointerDrag";

/** The Segoe Fluent Icons glyph for a desktop item: shell items (`::{GUID}`), folders, shortcuts and files. */
export function iconGlyph(icon: DesktopIcon): number {
  const id = icon.id.toLowerCase();
  // By the shell's GUID, not the name, which Windows translates.
  if (id.includes("645ff040-5081-101b-9f08-00aa002f954e")) return 0xe74d; // Recycle Bin
  if (id.includes("20d04fe0-3aea-1069-a2d8-08002b30309d")) return 0xe7f4; // This PC
  if (id.startsWith("::")) return 0xe8b7; // other shell folders
  const ext = id.match(/\.([a-z0-9-]+)$/)?.[1];
  if (!ext) return 0xe8b7; // folder
  return ["lnk", "url", "exe", "appref-ms"].includes(ext) ? 0xecaa : 0xe8a5; // app, document
}

function Icon({ icon, at, grid, origin, scale, onDrop, onTap }: { icon: DesktopIcon; at: PointPx; grid: IconGrid; origin: { x: number; y: number }; scale: number; onDrop: (id: string, center: PointPx) => void; onTap?: (center: PointPx) => void }) {
  const [offset, setOffset] = useState<[number, number] | null>(null);
  const drag = usePointerDrag({
    scale,
    onMove: (dx, dy) => setOffset([dx, dy]),
    onEnd: (dx, dy) => {
      setOffset(null);
      if (dx !== 0 || dy !== 0) onDrop(icon.id, { x: at.x + dx + grid.cellW / 2, y: at.y + dy + grid.cellH / 2 });
      // A click without a drag means the zone under it: icons cover their zone's frame.
      else onTap?.({ x: at.x + grid.cellW / 2, y: at.y + grid.cellH / 2 });
    },
  });
  const [dx, dy] = offset ?? [0, 0];
  return (
    <div
      data-testid={`icon-${icon.name}`}
      title={icon.name}
      className="desk-icon"
      data-dragging={offset ? true : undefined}
      {...drag}
      style={{
        left: `${(at.x + dx - origin.x) * scale}px`,
        top: `${(at.y + dy - origin.y) * scale}px`,
        width: `${grid.cellW * scale}px`,
        height: `${grid.cellH * scale}px`,
        zIndex: offset ? 3 : 2,
      }}
    >
      <span className="glyph icon" aria-hidden="true" style={{ fontSize: Math.max(8, grid.cellW * scale * 0.3) }}>
        {String.fromCharCode(iconGlyph(icon))}
      </span>
      <span className="name">{icon.name}</span>
    </div>
  );
}

export function IconLayer(props: { icons: DesktopIcon[]; positions: Map<string, PointPx>; grid: IconGrid; origin: { x: number; y: number }; scale: number; onDrop: (id: string, center: PointPx) => void; onTap?: (center: PointPx) => void }) {
  return (
    <>
      {props.icons.map((icon) => (
        <Icon key={icon.id} icon={icon} at={props.positions.get(icon.id) ?? icon.position} grid={props.grid} origin={props.origin} scale={props.scale} onDrop={props.onDrop} onTap={props.onTap} />
      ))}
    </>
  );
}
