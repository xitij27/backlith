// SPDX-License-Identifier: GPL-3.0-or-later
import type { Layout } from "../../generated/Layout";
import { toPx } from "../../render/geometry";
import { collides, findFreeSpot, newSize } from "../geometry";
import { itemName, KINDS, withNew, without } from "../kinds";
import { plannerState, twoZones, withBoards } from "./fixture";

const state = plannerState();
const full = () => plannerState().settings.layout;
const px = (l: Layout, id: string) => toPx(l.items.find((i) => i.id === id)!.rect, state.workArea);
const zones = (l: Layout) => l.items.flatMap((i) => (i.item.kind === "iconZone" ? [i.item] : []));

test("a free spot is looked for on the icon grid", () => {
  const size = newSize("iconZone", state.grid);
  expect(findFreeSpot(twoZones(), state.workArea, state.grid, size)).toEqual({ x: 1500, y: 400, w: 300, h: 632 });
  expect(findFreeSpot(full(), state.workArea, state.grid, size)).toBeNull();
});

test("a new component goes into free space", () => {
  const made = withNew("iconZone", twoZones(), state)!;
  expect(made.narrowed).toBe(false);
  expect(px(made.layout, made.id)).toMatchObject({ x: 1500, y: 400 });
});

test("on a full desktop the calendar makes room, and nothing overlaps", () => {
  for (const { kind } of KINDS.filter((k) => k.kind !== "calendar")) {
    const made = withNew(kind, full(), state)!;
    expect(made.narrowed).toBe(true);
    expect(px(made.layout, "calendar").w).toBeLessThan(px(full(), "calendar").w);
    const rects = made.layout.items.map((i) => px(made.layout, i.id));
    rects.forEach((r, i) => expect(collides(r, rects.toSpliced(i, 1))).toBe(false));
  }
});

test("without room anywhere there is no new one", () => {
  const layout = full();
  layout.items = [
    { ...layout.items.find((i) => i.item.kind === "calendar")!, rect: { x: 0, y: 0, w: 1000 / 1920, h: 1 } },
    { ...layout.items.find((i) => i.item.kind === "iconZone")!, rect: { x: 1000 / 1920, y: 0, w: 920 / 1920, h: 1 } },
  ];
  expect(withNew("iconZone", layout, state)).toBeNull();
});

test("a new component is ready to use: a board with its columns, a calendar in all the free space, and names not in use yet", () => {
  const { layout, id } = withNew("board", full(), state)!;
  const board = layout.items.find((i) => i.id === id)!;
  expect(board.item).toEqual({ kind: "board", name: "New board", columns: [{ name: "To do", cards: [] }, { name: "Doing", cards: [] }, { name: "Done", cards: [] }] });
  expect(withNew("board", layout, state)!.layout.items.map(itemName)).toEqual(expect.arrayContaining(["New board", "New board 2"]));

  const note = withNew("note", full(), state)!;
  expect(note.layout.items.find((i) => i.id === note.id)!.item).toEqual({ kind: "note", name: "", text: "" });

  const bare = without(full(), full().items.find((i) => i.item.kind === "calendar")!);
  const calendar = withNew("calendar", bare, state)!;
  const zone = px(bare, "zone-1");
  expect(px(calendar.layout, calendar.id)).toEqual({ x: zone.w, y: 0, w: 1920 - zone.w, h: 1032 });
});

test("new icons go to exactly one zone, also after zones come and go", () => {
  const more = withNew("iconZone", twoZones(), state)!.layout;
  expect(zones(more).filter((z) => z.takesNewIcons).map((z) => z.name)).toEqual(["Downloads"]);
  const less = without(more, more.items.find((i) => i.id === "zone-1")!);
  expect(zones(less).filter((z) => z.takesNewIcons).map((z) => z.name)).toEqual(["Inbox"]);
  const none = without(full(), full().items.find((i) => i.id === "zone-1")!);
  const first = withNew("iconZone", none, state)!;
  expect(zones(first.layout).map((z) => z.takesNewIcons)).toEqual([true]);
});

test("removing one leaves the others as they are", () => {
  const layout = withBoards();
  const gone = layout.items.find((i) => i.id === "home")!;
  expect(without(layout, gone).items).toEqual(layout.items.filter((i) => i.id !== "home"));
});
