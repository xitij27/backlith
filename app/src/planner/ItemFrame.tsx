// SPDX-License-Identifier: GPL-3.0-or-later
// The outline drawn over a tool or zone: drag its body to move it, its
// handles to resize it. Handles are 44 CSS px to hit by touch. By keyboard,
// a focused frame moves one icon cell per arrow key, and Shift+arrow resizes it.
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
  /** How the block was chosen: a pointer press, or keyboard focus arriving on it. */
  onSelect: (how: "pointer" | "focus") => void;
  onMove: (dx: number, dy: number) => void;
  onMoveEnd: (dx: number, dy: number) => void;
  onResize: (h: Handle, dx: number, dy: number) => void;
  onResizeEnd: (h: Handle, dx: number, dy: number) => void;
  /** One icon cell, in screen pixels: how far an arrow key moves or resizes. */
  step: { w: number; h: number };
}) {
  const { id, label, rect, origin, scale, selected, invalid } = props;
  const drag = usePointerDrag({ scale, onMove: props.onMove, onEnd: props.onMoveEnd });
  return (
    <div
      data-testid={`frame-${id}`}
      role="group"
      aria-label={`${label}. Arrow keys move it; Shift and arrow keys resize it.`}
      tabIndex={0}
      onFocus={() => props.onSelect("focus")}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        const [dx, dy] = [d[0] * props.step.w, d[1] * props.step.h];
        if (e.shiftKey) props.onResizeEnd("se", dx, dy);
        else props.onMoveEnd(dx, dy);
      }}
      onPointerDownCapture={() => props.onSelect("pointer")}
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
