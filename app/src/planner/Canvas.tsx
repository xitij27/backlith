// SPDX-License-Identifier: GPL-3.0-or-later
// The user's screen at small scale: the wallpaper as it is drawn, a frame over
// each component to open, move and resize it by, and the icons where they sit.
import { useState } from "react";
import type { Layout } from "../generated/Layout";
import type { PlannerState } from "../generated/PlannerState";
import type { PointPx } from "../generated/PointPx";
import type { RectPx } from "../generated/RectPx";
import type { RenderInput } from "../generated/RenderInput";
import { toFraction, toPx } from "../render/geometry";
import { Wallpaper } from "../render/Wallpaper";
import { collides, growToFit, labelPx, moveRect, placeIcons, resizeRect, snapMove, snapRect, type Handle } from "./geometry";
import { IconLayer } from "./IconLayer";
import { ItemFrame } from "./ItemFrame";
import { itemName } from "./kinds";
import { Taskbar } from "./Taskbar";

type Props = {
  state: PlannerState;
  layout: Layout;
  onChange: (layout: Layout) => void;
  viewScale: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onOpen?: (id: string) => void;
  onRemove?: (id: string) => void;
  locale?: string;
  /** Whether icons go along with their zones. If not, they show where Windows has them. */
  iconsFollow?: boolean;
  baseImageUrl?: string;
  /** A drop that landed on another component, and so went back. */
  onOverlap?: () => void;
};

export function Canvas(props: Props) {
  const { state, layout, onChange, viewScale: k, locale, iconsFollow = true } = props;
  const { workArea: wa, grid, screen } = state;
  const [live, setLive] = useState<{ id: string; rect: RectPx } | null>(null);
  const [noRoom, setNoRoom] = useState<string | null>(null);

  const items = layout.items.map((i) => ({ item: i, rect: toPx(i.rect, wa) }));
  const placed = items.map((i) => i.rect);
  const placement = placeIcons(layout, state.icons, wa, grid);
  const input: RenderInput = { layout, week: state.week, coming: state.coming, counted: state.counted, calendars: state.settings.calendars, screen, workArea: wa, scale: grid.scale };
  const minSize = { w: grid.cellW, h: grid.cellH };
  // What the work area leaves out of the screen: the taskbar, on whichever edge it sits.
  const taskbar = [
    { x: screen.x, y: screen.y, w: screen.w, h: wa.y - screen.y },
    { x: screen.x, y: wa.y + wa.h, w: screen.w, h: screen.y + screen.h - (wa.y + wa.h) },
    { x: screen.x, y: wa.y, w: wa.x - screen.x, h: wa.h },
    { x: wa.x + wa.w, y: wa.y, w: screen.x + screen.w - (wa.x + wa.w), h: wa.h },
  ].filter((r) => r.w > 0 && r.h > 0);

  const others = (id: string) => items.filter((o) => o.item.id !== id).map((o) => o.rect);
  const withRect = (id: string, r: RectPx): Layout => ({ ...layout, items: layout.items.map((i) => (i.id === id ? { ...i, rect: toFraction(r, wa) } : i)) });
  /** Commits a new rectangle, or snaps back if it would land on another item. */
  const commit = (id: string, r: RectPx, from: RectPx) => {
    if (r.x === from.x && r.y === from.y && r.w === from.w && r.h === from.h) return;
    if (collides(r, others(id))) return props.onOverlap?.();
    onChange(withRect(id, r));
  };

  /** The end of a press. Without a drag (0, 0) nothing moves, not even a component off the icon grid, as after a change of Windows' icon spacing. */
  const drop = (dx: number, dy: number, change: () => void) => {
    setLive(null);
    if (dx !== 0 || dy !== 0) change();
  };

  const zoneAt = (p: PointPx) => items.find(({ item, rect }) => item.item.kind === "iconZone" && p.x >= rect.x && p.x < rect.x + rect.w && p.y >= rect.y && p.y < rect.y + rect.h);
  // Icons cover their zone, so a click on one opens it.
  const openZoneAt = (p: PointPx) => {
    const zone = zoneAt(p);
    if (zone) props.onOpen?.(zone.item.id);
  };

  const dropIcon = (iconId: string, center: PointPx) => {
    const target = zoneAt(center);
    if (!target) return;
    const cols = Math.max(1, Math.floor(target.rect.w / grid.cellW));
    const col = Math.min(cols - 1, Math.max(0, Math.floor((center.x - target.rect.x) / grid.cellW)));
    const row = Math.max(0, Math.floor((center.y - target.rect.y - labelPx(grid)) / grid.cellH));
    const lists = new Map([...placement.lists].map(([z, ids]) => [z, ids.filter((x) => x !== iconId)]));
    const list = lists.get(target.item.id) ?? [];
    list.splice(Math.min(list.length, row * cols + col), 0, iconId);
    lists.set(target.item.id, list);
    onChange({
      ...layout,
      items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, iconOrder: lists.get(i.id) ?? [] } } : i)),
    });
  };

  return (
    <div className="slab screen" style={{ width: screen.w * k, height: screen.h * k }}>
      <div aria-hidden="true" data-testid="preview" style={{ position: "absolute", left: 0, top: 0, transform: `scale(${k * grid.scale})`, transformOrigin: "0 0", pointerEvents: "none" }}>
        <Wallpaper input={input} baseImageUrl={layout.base.kind === "image" ? props.baseImageUrl : undefined} locale={locale} />
      </div>
      {taskbar.map((r) => (
        <Taskbar key={`${r.x},${r.y}`} left={(r.x - screen.x) * k} top={(r.y - screen.y) * k} width={r.w * k} height={r.h * k} />
      ))}
      {items.map(({ item, rect }) => {
        const shown = live?.id === item.id ? live.rect : rect;
        return (
          <ItemFrame
            key={item.id}
            id={item.id}
            label={itemName(item)}
            rect={shown}
            origin={screen}
            scale={k}
            selected={props.selectedId === item.id}
            invalid={live?.id === item.id && collides(live.rect, others(item.id))}
            onSelect={() => props.onSelect?.(item.id)}
            onOpen={() => props.onOpen?.(item.id)}
            onRemove={() => props.onRemove?.(item.id)}
            onMove={(dx, dy) => setLive({ id: item.id, rect: snapMove(moveRect(rect, dx, dy, wa), wa, grid, placed) })}
            onMoveEnd={(dx, dy) => drop(dx, dy, () => commit(item.id, snapMove(moveRect(rect, dx, dy, wa), wa, grid, placed), rect))}
            onResize={(h: Handle, dx, dy) => setLive({ id: item.id, rect: snapRect(resizeRect(rect, h, dx, dy, minSize, wa), wa, grid, placed) })}
            onResizeEnd={(h: Handle, dx, dy) => drop(dx, dy, () => commit(item.id, snapRect(resizeRect(rect, h, dx, dy, minSize, wa), wa, grid, placed), rect))}
            towardsLeft={rect.x + rect.w / 2 > screen.x + screen.w / 2}
            step={{ w: grid.cellW, h: grid.cellH }}
          />
        );
      })}
      <IconLayer icons={state.icons} positions={iconsFollow ? placement.positions : new Map()} grid={grid} origin={screen} scale={k} onDrop={iconsFollow ? dropIcon : undefined} onTap={openZoneAt} />
      {items.map(({ item, rect }) => {
        const extra = placement.overflow.get(item.id)?.length ?? 0;
        if (item.item.kind !== "iconZone" || extra === 0 || !iconsFollow) return null;
        const total = (placement.lists.get(item.id)?.length ?? 0);
        const grow = () => {
          const r = growToFit(rect, total, grid, wa, others(item.id));
          if (r) {
            setNoRoom(null);
            onChange(withRect(item.id, r));
          } else {
            setNoRoom(item.id);
          }
        };
        return (
          <div key={`over-${item.id}`} className="overflow" style={{ left: (rect.x - screen.x) * k, top: (rect.y + rect.h - screen.y) * k + 4 }}>
            <span>{extra === 1 ? "1 icon doesn't fit" : `${extra} icons don't fit`}</span>
            <button type="button" className="btn main" onClick={grow}>
              Make bigger
            </button>
            {noRoom === item.id && <span className="bad">There's no room around it.</span>}
          </div>
        );
      })}
    </div>
  );
}
