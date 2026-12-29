// SPDX-License-Identifier: GPL-3.0-or-later
import { collides, findFreeSpot, growToFit, largestFreeSpot, makeRoom, moveRect, newSize, placeIcons, resizeRect, snapMove, snapRect } from "../geometry";
import type { RectPx } from "../../generated/RectPx";
import { toFraction, toPx } from "../../render/geometry";
import { icons, plannerState } from "./fixture";

const WA = { x: 0, y: 0, w: 1920, h: 1032 };
const GRID = { cellW: 100, cellH: 100, scale: 1 };

test("snapRect matches the Rust rule", () => {
  // Each edge goes to its nearest grid line; the bottom at 350 is halfway and rounds to 400.
  expect(snapRect({ x: 130, y: 40, w: 290, h: 310 }, WA, GRID)).toEqual({ x: 100, y: 0, w: 300, h: 400 });
  expect(snapRect({ x: 1880, y: 1000, w: 20, h: 20 }, WA, GRID)).toEqual({ x: 1820, y: 932, w: 100, h: 100 });
});

test("touching edges do not collide", () => {
  expect(collides({ x: 0, y: 0, w: 100, h: 100 }, [{ x: 100, y: 0, w: 100, h: 100 }])).toBe(false);
  expect(collides({ x: 0, y: 0, w: 101, h: 100 }, [{ x: 100, y: 0, w: 100, h: 100 }])).toBe(true);
});

test("moveRect stays inside the bounds", () => {
  expect(moveRect({ x: 1800, y: 900, w: 200, h: 200 }, 500, 500, WA)).toEqual({ x: 1720, y: 832, w: 200, h: 200 });
  expect(moveRect({ x: 10, y: 10, w: 200, h: 200 }, -50, -50, WA)).toEqual({ x: 0, y: 0, w: 200, h: 200 });
});

test("resizeRect keeps a minimum size", () => {
  expect(resizeRect({ x: 0, y: 0, w: 300, h: 300 }, "se", 100, 50, { w: 100, h: 100 }, WA)).toEqual({ x: 0, y: 0, w: 400, h: 350 });
  expect(resizeRect({ x: 100, y: 100, w: 300, h: 300 }, "nw", 250, 250, { w: 100, h: 100 }, WA)).toEqual({ x: 300, y: 300, w: 100, h: 100 });
});

test("growToFit grows down first", () => {
  expect(growToFit({ x: 0, y: 0, w: 300, h: 328 }, 12, GRID, WA, [])).toEqual({ x: 0, y: 0, w: 300, h: 428 });
});

test("growToFit grows right when down is blocked", () => {
  const below = { x: 0, y: 328, w: 300, h: 704 };
  expect(growToFit({ x: 0, y: 0, w: 300, h: 328 }, 12, GRID, WA, [below])).toEqual({ x: 0, y: 0, w: 400, h: 328 });
});

test("growToFit returns null when boxed in", () => {
  const others = [{ x: 0, y: 328, w: 1920, h: 704 }, { x: 300, y: 0, w: 1620, h: 328 }];
  expect(growToFit({ x: 0, y: 0, w: 300, h: 328 }, 12, GRID, WA, others)).toBeNull();
});

test("placeIcons fills zones row by row and reports overflow", () => {
  const state = plannerState();
  const placed = placeIcons(state.settings.layout, icons(), WA, GRID);
  expect(placed.positions.get("C:\\Users\\me\\Desktop\\Recycle Bin")).toEqual({ x: 0, y: 28 });
  expect(placed.positions.get("C:\\Users\\me\\Desktop\\Projects")).toEqual({ x: 0, y: 128 });
  expect(placed.overflow.get("zone-1") ?? []).toEqual([]);
});

// The default calendar runs to the taskbar (work area 1032 high, not a whole number of cells).
// Once moved, resizing had to be able to reach that edge again (author, 1.0 checklist).
test("resizing can reach the work area's edges, not only grid lines", () => {
  expect(snapRect({ x: 200, y: 0, w: 1000, h: 1032 }, WA, GRID)).toEqual({ x: 200, y: 0, w: 1000, h: 1032 });
  expect(snapRect({ x: 200, y: 100, w: 1000, h: 925 }, WA, GRID)).toEqual({ x: 200, y: 100, w: 1000, h: 932 });
  expect(snapRect({ x: 200, y: 100, w: 1712, h: 900 }, WA, GRID)).toEqual({ x: 200, y: 100, w: 1720, h: 900 });
});

test("moving keeps the size and can sit flush against an edge", () => {
  const flush = { x: 320, y: 0, w: 1600, h: 1032 };
  const left = snapMove({ ...flush, x: 290 }, WA, GRID);
  expect(left).toEqual({ x: 300, y: 0, w: 1600, h: 1032 });
  expect(snapMove({ ...left, x: 320 }, WA, GRID)).toEqual(flush);
});

describe("after the desktop's icons got another size", () => {
  // The calendar ends at 700, where a line was with cells of 100. Now they are 76 wide and 84 high.
  const NEW = { cellW: 76, cellH: 84, scale: 1 };
  const calendar = { x: 200, y: 0, w: 900, h: 700 };
  const board = { x: 200, y: 756, w: 400, h: 200 };
  const placed = [calendar, board];

  test("a component can still sit flush against one placed before", () => {
    expect(snapMove({ ...board, y: 690 }, WA, NEW, placed)).toEqual({ ...board, y: 700 });
    expect(snapRect({ ...board, y: 704, h: 252 }, WA, NEW, placed)).toEqual({ ...board, y: 700, h: 256 });
    // Beside it, by its right edge as well as by its left.
    expect(snapMove({ x: 1108, y: 0, w: 300, h: 200 }, WA, NEW, placed).x).toBe(1100);
    expect(snapMove({ x: 1920 - 300, y: 0, w: 300, h: 200 }, WA, NEW, placed).x).toBe(1620);
  });

  test("everywhere else it goes by the new grid", () => {
    expect(snapMove({ ...board, x: 1300, y: 330 }, WA, NEW, placed)).toEqual({ ...board, x: 17 * 76, y: 4 * 84 });
  });

  test("resizing one edge leaves the others where they are, also when it is smaller than a cell now", () => {
    expect(snapRect({ ...calendar, w: 990 }, WA, NEW, placed)).toEqual({ ...calendar, w: 16 * 76 - 200 });
    const narrow = { x: 1210, y: 0, w: 60, h: 300 };
    expect(snapRect({ ...narrow, h: 420 }, WA, NEW, [narrow])).toEqual({ ...narrow, h: 420 });
  });
});

test("a full layout gets room for a zone by narrowing the calendar, but not past 8 columns", () => {
  const full = plannerState().settings.layout;
  expect(findFreeSpot(full, WA, GRID, newSize("iconZone", GRID))).toBeNull();
  const { layout: roomy, spot } = makeRoom(full, WA, GRID, newSize("iconZone", GRID))!;
  expect(spot.x % GRID.cellW).toBe(0);
  expect(spot.w).toBeGreaterThanOrEqual(3 * GRID.cellW);
  expect(spot.x + spot.w).toBeLessThanOrEqual(WA.w);
  expect(collides(spot, roomy.items.map((i) => toPx(i.rect, WA)))).toBe(false);
  const narrow = structuredClone(full);
  for (const i of narrow.items) if (i.item.kind === "calendar") i.rect = { ...i.rect, w: 1000 / 1920 };
  expect(makeRoom(narrow, WA, GRID, newSize("iconZone", GRID))).toBeNull();
});

// The 100 px grid gives the same places as boards_get_the_places_the_planner_would_give_them in crates/backlith-core/src/layout.rs.
test("three boards fit under each other beside the calendar on a 1080p screen", () => {
  let layout = plannerState().settings.layout;
  // The author's desktop has 76 px wide cells; the fixture's are 100 px.
  for (const grid of [GRID, { cellW: 76, cellH: 77, scale: 1 }]) {
    layout = plannerState().settings.layout;
    for (const id of ["a", "b", "c"]) {
      const free = findFreeSpot(layout, WA, grid, newSize("board", grid));
      const { layout: roomy, spot } = free ? { layout, spot: free } : makeRoom(layout, WA, grid, newSize("board", grid))!;
      const rect = { x: spot.x / WA.w, y: spot.y / WA.h, w: spot.w / WA.w, h: spot.h / WA.h };
      layout = { ...roomy, items: [...roomy.items, { id, rect, item: { kind: "board", name: id, columns: [] } }] };
    }
    const boards = layout.items.filter((i) => i.item.kind === "board").map((i) => toPx(i.rect, WA));
    expect(boards.every((b, i) => b.w >= 440 && b.h >= 300 && !collides(b, boards.filter((_, j) => j !== i)))).toBe(true);
    // Both edges line up, and the right one is the screen's.
    expect(new Set(boards.map((b) => b.x)).size).toBe(1);
    expect(boards.map((b) => b.x + b.w)).toEqual([WA.w, WA.w, WA.w]);
    // The last one takes the 132 px left under it, too low for another.
    if (grid === GRID) expect(boards).toEqual([[0, 300], [300, 300], [600, 432]].map(([y, h]) => ({ x: 1400, y, w: 520, h })));
  }
});

// The same as in boards_get_the_places_the_planner_would_give_them in crates/backlith-core/src/layout.rs.
test("what is new is as large on every way onto the desktop", () => {
  expect((["board", "upNext", "countdown", "note"] as const).map((kind) => newSize(kind, GRID))).toEqual([[500, 300], [300, 300], [300, 200], [300, 200]].map(([w, h]) => ({ w, h })));
});

/** A layout holding only these rectangles, as boards. */
const holding = (...rects: RectPx[]) => ({ ...plannerState().settings.layout, items: rects.map((r, i) => ({ id: `b${i}`, rect: toFraction(r, WA), item: { kind: "board" as const, name: "", columns: [] } })) });

test("a new widget fills a gap too low for another one, but leaves room for one that fits", () => {
  // Under a calendar 500 px tall there are 532 px: one 300 px board, and a strip nothing fits in.
  const calendar = { x: 200, y: 0, w: 1720, h: 500 };
  const zone = { x: 0, y: 0, w: 200, h: 1032 };
  expect(findFreeSpot(holding(zone, calendar), WA, GRID, newSize("board", GRID))).toEqual({ x: 200, y: 500, w: 500, h: 532 });
  // It stops at the next widget below, not at the taskbar.
  expect(findFreeSpot(holding(zone, calendar, { x: 600, y: 900, w: 100, h: 132 }), WA, GRID, newSize("board", GRID))).toEqual({ x: 200, y: 500, w: 500, h: 400 });
  // With 732 px, a second board still fits under the first.
  expect(findFreeSpot(holding(zone, { ...calendar, h: 300 }), WA, GRID, newSize("board", GRID))).toEqual({ x: 200, y: 300, w: 500, h: 300 });
});

test("a calendar added to the desktop takes the largest free place", () => {
  expect(largestFreeSpot(holding(), WA, GRID)).toEqual(WA);
  const zone = { x: 0, y: 0, w: 200, h: 1032 };
  expect(largestFreeSpot(holding(zone), WA, GRID)).toEqual({ x: 200, y: 0, w: 1720, h: 1032 });
  // Boards in a row at the bottom: the place above all of them, not the gap between two.
  const boards = [200, 1400].map((x) => ({ x, y: 600, w: 520, h: 432 }));
  expect(largestFreeSpot(holding(zone, ...boards), WA, GRID)).toEqual({ x: 200, y: 0, w: 1720, h: 600 });
  // Nowhere 8 columns wide and as tall as a board.
  expect(largestFreeSpot(holding(zone, { x: 900, y: 0, w: 1020, h: 1032 }), WA, GRID)).toBeNull();
  expect(largestFreeSpot(holding({ x: 0, y: 200, w: 1920, h: 832 }), WA, GRID)).toBeNull();
});
