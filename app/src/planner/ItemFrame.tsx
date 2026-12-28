// SPDX-License-Identifier: GPL-3.0-or-later
// The outline drawn over a component on the preview: click it to open it, drag
// it to move it, drag an edge or a corner to resize it (see .handle in
// planner.css). By keyboard, a focused one opens with Enter, moves one icon
// cell per arrow key, is resized with Shift+arrow and removed with Delete.
import type { RectPx } from "../generated/RectPx";
import { HANDLES, type Handle } from "./geometry";
import { GLYPH, Icon } from "./ui";
import { usePointerDrag } from "./usePointerDrag";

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

type Props = {
  id: string;
  label: string;
  rect: RectPx;
  origin: { x: number; y: number };
  scale: number;
  selected: boolean;
  invalid: boolean;
  /** Marks it, as a press or the keyboard's focus reaches it. */
  onSelect: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onMove: (dx: number, dy: number) => void;
  onMoveEnd: (dx: number, dy: number) => void;
  onResize: (h: Handle, dx: number, dy: number) => void;
  onResizeEnd: (h: Handle, dx: number, dy: number) => void;
  /** Whether its tag runs to the left, as for one near the right edge of the screen. */
  towardsLeft: boolean;
  /** One icon cell, in screen pixels: how far an arrow key moves or resizes. */
  step: { w: number; h: number };
};

function HandleDot({ handle, scale, onResize, onResizeEnd, onOpen }: { handle: Handle } & Pick<Props, "scale" | "onResize" | "onResizeEnd" | "onOpen">) {
  const drag = usePointerDrag({ scale, onMove: (dx, dy) => onResize(handle, dx, dy), onEnd: (dx, dy) => onResizeEnd(handle, dx, dy), onClick: onOpen });
  const place = handlePlace[handle];
  return (
    <div aria-hidden="true" data-handle={handle} {...drag} className="handle" style={{ left: place.left, top: place.top, cursor: place.cursor }}>
      <span />
    </div>
  );
}

export function ItemFrame(props: Props) {
  const { id, label, rect, origin, scale, selected, invalid, towardsLeft, step } = props;
  const drag = usePointerDrag({ scale, onMove: props.onMove, onEnd: props.onMoveEnd, onClick: props.onOpen });
  return (
    <div
      data-testid={`frame-${id}`}
      role="button"
      aria-label={`${label}. Enter opens it. Arrow keys move it, with Shift they resize it, and Delete removes it.`}
      tabIndex={0}
      onFocus={props.onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter") return props.onOpen();
        if (e.key === "Delete") return props.onRemove();
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        const [dx, dy] = [d[0] * step.w, d[1] * step.h];
        if (e.shiftKey) props.onResizeEnd("se", dx, dy);
        else props.onMoveEnd(dx, dy);
      }}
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
      {/* On a narrow component it runs over the edge, towards the middle of the screen, where there is room. */}
      <span className="tag" style={towardsLeft ? { right: 8 } : { left: 8 }}>
        <Icon glyph={GLYPH.edit} />
        {label}
      </span>
      {HANDLES.map((h) => (
        <HandleDot key={h} handle={h} scale={scale} onResize={props.onResize} onResizeEnd={props.onResizeEnd} onOpen={props.onOpen} />
      ))}
    </div>
  );
}
