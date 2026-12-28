// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { Layout } from "../../generated/Layout";
import { findFreeSpot } from "../geometry";
import { layoutIsValid } from "../Planner";
import { SidePanel } from "../SidePanel";
import { plannerState, twoZones } from "./fixture";

const WA = { x: 0, y: 0, w: 1920, h: 1032 };
const GRID = { cellW: 100, cellH: 100, scale: 1 };

function setup(layout: Layout, selectedId: string | null = null) {
  const state = plannerState(layout);
  const setLayout = vi.fn<(l: Layout) => void>();
  render(<SidePanel tab="layout" api={{} as Api} state={state} layout={layout} selectedId={selectedId} onSelect={() => {}} setLayout={setLayout} reload={async () => {}} />);
  return setLayout;
}
const zone = (l: Layout, id: string) => l.items.find((i) => i.id === id)!;

test("findFreeSpot scans the grid for room", () => {
  expect(findFreeSpot(twoZones(), WA, GRID)).toEqual({ x: 1500, y: 400, w: 300, h: 328 });
  expect(findFreeSpot(plannerState().settings.layout, WA, GRID)).toBeNull();
});

test("adding an icon zone puts it in free space", () => {
  const setLayout = setup(twoZones());
  fireEvent.click(screen.getByRole("button", { name: "Add icon zone" }));
  const added = setLayout.mock.calls[0][0].items.at(-1)!;
  expect(added.item.kind).toBe("iconZone");
  expect(added.rect.x * 1920).toBeCloseTo(1500);
  expect(added.rect.y * 1032).toBeCloseTo(400);
});

test("a full screen makes room for a new zone by narrowing the calendar", () => {
  const layout = plannerState().settings.layout;
  const setLayout = setup(layout);
  fireEvent.click(screen.getByRole("button", { name: "Add icon zone" }));
  const next = setLayout.mock.calls[0][0] as Layout;
  const width = (l: Layout) => l.items.find((i) => i.item.kind === "calendar")!.rect.w;
  expect(width(next)).toBeLessThan(width(layout));
  expect(next.items.filter((i) => i.item.kind === "iconZone")).toHaveLength(2);
  expect(screen.getByText(/The calendar was made narrower to fit the new zone/)).toBeInTheDocument();
});

test("no room at all says how to make some", () => {
  const layout = plannerState().settings.layout;
  layout.items = [
    { id: "cal", rect: { x: 0, y: 0, w: 1000 / 1920, h: 1 }, item: layout.items.find((i) => i.item.kind === "calendar")!.item },
    { id: "zone-1", rect: { x: 1000 / 1920, y: 0, w: 920 / 1920, h: 1 }, item: { kind: "iconZone", name: "All", takesNewIcons: true, iconOrder: [] } },
  ];
  const setLayout = setup(layout);
  fireEvent.click(screen.getByRole("button", { name: "Add icon zone" }));
  expect(screen.getByText(/Drag an edge of the calendar inward on the preview to make room/)).toBeInTheDocument();
  expect(setLayout).not.toHaveBeenCalled();
});

test("adding a board makes room for it, with the three columns", () => {
  const setLayout = setup(plannerState().settings.layout);
  fireEvent.click(screen.getByRole("button", { name: "Add board" }));
  const next = setLayout.mock.calls[0][0];
  const added = next.items.at(-1)!;
  expect(added.item).toEqual({ kind: "board", name: "Board 1", columns: [{ name: "To do", cards: [] }, { name: "Doing", cards: [] }, { name: "Done", cards: [] }] });
  expect(layoutIsValid(next, plannerState())).toBe(true);
  expect(screen.getByText(/The calendar was made narrower to fit the new board/)).toBeInTheDocument();
});

test("a board can be renamed and removed, and says to apply it before adding cards", () => {
  const layout = twoZones();
  layout.items.push({ id: "board-a", rect: { x: 0.8, y: 0.5, w: 0.2, h: 0.5 }, item: { kind: "board", name: "House", columns: [] } });
  const setLayout = setup(layout);
  // `setup` gives the same layout as the saved one, so this board is on the wallpaper already.
  expect(screen.getByText("Add and move cards with Edit boards, above the preview.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Board name"), { target: { value: "Studies" } });
  const renamed = zone(setLayout.mock.calls[0][0], "board-a").item;
  expect(renamed.kind === "board" && renamed.name).toBe("Studies");
  fireEvent.click(screen.getByRole("button", { name: "Remove House" }));
  expect(setLayout.mock.lastCall![0].items.some((i) => i.id === "board-a")).toBe(false);
});

test("renaming a zone", () => {
  const setLayout = setup(plannerState().settings.layout, "zone-1");
  fireEvent.change(screen.getByLabelText("Zone name"), { target: { value: "Work files" } });
  const z = zone(setLayout.mock.calls[0][0], "zone-1").item;
  expect(z.kind === "iconZone" && z.name).toBe("Work files");
});

test("new icons go to one zone only", () => {
  const setLayout = setup(twoZones(), "zone-2");
  fireEvent.click(screen.getByRole("button", { name: "Put new icons here" }));
  const next = setLayout.mock.calls[0][0];
  const z1 = zone(next, "zone-1").item;
  const z2 = zone(next, "zone-2").item;
  expect(z1.kind === "iconZone" && z1.takesNewIcons).toBe(false);
  expect(z2.kind === "iconZone" && z2.takesNewIcons).toBe(true);
});

test("removing the new-icons zone hands its job to another zone", () => {
  const setLayout = setup(twoZones(), "zone-1");
  fireEvent.click(screen.getByRole("button", { name: "Remove zone" }));
  const next = setLayout.mock.calls[0][0];
  expect(next.items.some((i) => i.id === "zone-1")).toBe(false);
  const z2 = zone(next, "zone-2").item;
  expect(z2.kind === "iconZone" && z2.takesNewIcons).toBe(true);
});

test("the background can be a solid colour or a chosen picture", async () => {
  const state = plannerState();
  const setLayout = vi.fn<(l: Layout) => void>();
  const saveBasePicture = vi.fn(async () => "C:\\Users\\me\\AppData\\Roaming\\Backlith\\base\\picture-1.png");
  render(<SidePanel tab="background" api={{ saveBasePicture } as unknown as Api} state={state} layout={state.settings.layout} selectedId={null} onSelect={() => {}} setLayout={setLayout} reload={async () => {}} />);
  fireEvent.input(screen.getByLabelText("Pick a colour"), { target: { value: "#203040" } });
  expect(setLayout.mock.calls.at(-1)![0].base).toEqual({ kind: "color", hex: "#203040" });
  const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "Holiday.PNG", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Choose picture…"), { target: { files: [file] } });
  await vi.waitFor(() => expect(setLayout.mock.calls.at(-1)![0].base).toEqual({ kind: "image", path: "C:\\Users\\me\\AppData\\Roaming\\Backlith\\base\\picture-1.png" }));
  expect(saveBasePicture).toHaveBeenCalledWith(expect.any(Uint8Array), "png");
});

test("the background in use is the checked choice, and switching back keeps the last picture", () => {
  const state = plannerState();
  const layout = { ...state.settings.layout, base: { kind: "image" as const, path: "C:\\pics\\beach.png" } };
  const setLayout = vi.fn<(l: Layout) => void>();
  const { rerender } = render(<SidePanel tab="background" api={{ assetUrl: (p: string) => p } as unknown as Api} state={state} layout={layout} selectedId={null} onSelect={() => {}} setLayout={setLayout} reload={async () => {}} />);
  expect(screen.getByRole("radio", { name: "Picture" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Solid colour" })).not.toBeChecked();
  expect(screen.getByText("In use: beach.png")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Solid colour" }));
  const asColor = setLayout.mock.calls.at(-1)![0];
  expect(asColor.base).toEqual({ kind: "color", hex: "#0D1117" });
  rerender(<SidePanel tab="background" api={{ assetUrl: (p: string) => p } as unknown as Api} state={state} layout={asColor} selectedId={null} onSelect={() => {}} setLayout={setLayout} reload={async () => {}} />);
  expect(screen.getByRole("radio", { name: "Solid colour" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Picture" }));
  expect(setLayout.mock.calls.at(-1)![0].base).toEqual({ kind: "image", path: "C:\\pics\\beach.png" });
});

test("the last pictures can be picked again", async () => {
  const state = plannerState();
  const setLayout = vi.fn<(l: Layout) => void>();
  const recentPictures = vi.fn(async () => ["C:\\b\\new.png", "C:\\b\\older.jpg", "C:\\b\\TranscodedWallpaper"]);
  const layout = { ...state.settings.layout, base: { kind: "image" as const, path: "C:\\b\\older.jpg" } };
  render(<SidePanel tab="background" api={{ recentPictures, assetUrl: (p: string) => p } as unknown as Api} state={state} layout={layout} selectedId={null} onSelect={() => {}} setLayout={setLayout} reload={async () => {}} />);
  expect(await screen.findByRole("button", { name: "Use older.jpg" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Use new.png" })).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(screen.getByRole("button", { name: "Use TranscodedWallpaper" }));
  expect(setLayout.mock.calls.at(-1)![0].base).toEqual({ kind: "image", path: "C:\\b\\TranscodedWallpaper" });
});

test("an icon can be moved to another zone without dragging", () => {
  const setLayout = setup(twoZones(), "zone-1");
  const select = screen.getByLabelText("Move Projects to");
  fireEvent.change(select, { target: { value: "zone-2" } });
  const next = setLayout.mock.calls[0][0] as Layout;
  const order = (id: string) => (zone(next, id).item.kind === "iconZone" ? (zone(next, id).item as { iconOrder: string[] }).iconOrder : []);
  expect(order("zone-2")).toContain("C:\\Users\\me\\Desktop\\Projects");
  expect(order("zone-1")).not.toContain("C:\\Users\\me\\Desktop\\Projects");
});
