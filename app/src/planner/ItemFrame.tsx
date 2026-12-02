// SPDX-License-Identifier: GPL-3.0-or-later
// The outline drawn over a tool or zone: drag its body to move it, its
// handles to resize it. Handles are 44 CSS px to hit by touch.
import type { RectPx } from "../generated/RectPx";
import { HANDLES, type Handle } from "./geometry";
import { usePointerDrag } from "./usePointerDrag";

const HIT = 44;

const handlePlace: Record<Handle, { left: string; top: string; cursor: string }> = {
  n: { left: "50%", top: "0%", cursor: "ns-resize" },
  s: { left: "50%", top: "100%", cursor: "ns-resize" },
  e: { left: "100%", top: "50%", cursor: "ew-resize" },
  w: { left: "0%", top: "50%", cursor: "ew-resize" },
  ne: { left: "100%", top: "0%", cursor: "nesw-resize" },
  sw: { left: "0%", top: "100%", cursor: "nesw-resize" },
  nw: { left: "0%", top: "0%", cursor: "nwse-resize" },
  se: { left: "100%", top: "100%", cursor: "nwse-resize" },
};

function HandleDot({ handle, scale, onResize, onResizeEnd }: { handle: Handle; scale: number; onResize: (h: Handle, dx: number, dy: number) => void; onResizeEnd: (h: Handle, dx: number, dy: number) => void }) {
  const drag = usePointerDrag({ scale, onMove: (dx, dy) => onResize(handle, dx, dy), onEnd: (dx, dy) => onResizeEnd(handle, dx, dy) });
  const place = handlePlace[handle];
  return (
    <div
      aria-hidden="true"
      data-handle={handle}
      {...drag}
      className="handle"
      style={{ left: place.left, top: place.top, width: HIT, height: HIT, cursor: place.cursor }}
    >
      <span />
    </div>
  );
}

export function ItemFrame(props: {
  id: string;
  label: string;
  rect: RectPx;
  origin: { x: number; y: number };
  scale: number;
  selected: boolean;
  invalid: boolean;
  onSelect: () => void;
  onMove: (dx: number, dy: number) => void;
  onMoveEnd: (dx: number, dy: number) => void;
  onResize: (h: Handle, dx: number, dy: number) => void;
  onResizeEnd: (h: Handle, dx: number, dy: number) => void;
}) {
  const { id, label, rect, origin, scale, selected, invalid } = props;
  const drag = usePointerDrag({ scale, onMove: props.onMove, onEnd: props.onMoveEnd });
  return (
    <div
      data-testid={`frame-${id}`}
      role="group"
      aria-label={label}
      onPointerDownCapture={props.onSelect}
      {...drag}
      className="frame"
      data-selected={selected || undefined}
      data-invalid={invalid || undefined}
      style={{
        left: `${(rect.x - origin.x) * scale}px`,
        top: `${(rect.y - origin.y) * scale}px`,
        width: `${rect.w * scale}px`,
        height: `${rect.h * scale}px`,
      }}
    >
      <span className="tag">{label}</span>
      {selected && HANDLES.map((h) => <HandleDot key={h} handle={h} scale={scale} onResize={props.onResize} onResizeEnd={props.onResizeEnd} />)}
    </div>
  );
}
