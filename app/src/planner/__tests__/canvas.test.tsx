// SPDX-License-Identifier: GPL-3.0-or-later
import { iconGlyph } from "../IconLayer";
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { Layout } from "../../generated/Layout";
import { Canvas } from "../Canvas";
import { drag, plannerState, twoZones } from "./fixture";

function zoneRect(layout: Layout, id: string) {
  return layout.items.find((i) => i.id === id)!.rect;
}

function setup(layout?: Layout) {
  const state = plannerState(layout);
  const onChange = vi.fn<(l: Layout) => void>();
  render(<Canvas state={state} layout={state.settings.layout} onChange={onChange} viewScale={1} locale="en-GB" />);
  return { state, onChange };
}

test("dragging a zone by pointer moves it on the grid", () => {
  const { onChange } = setup();
  drag(screen.getByTestId("frame-zone-1"), [50, 500], [180, 540]);
  expect(onChange).toHaveBeenCalledTimes(1);
  const r = zoneRect(onChange.mock.calls[0][0], "zone-1");
  expect(r.x).toBeCloseTo(100 / 1920);
  expect(r.y).toBeCloseTo(0);
});

test("a click moves nothing, not even a zone off the icon grid", () => {
  // As after Windows' icon spacing changed: x 130 is between two columns.
  const layout = plannerState().settings.layout;
  layout.items = [{ ...layout.items.find((i) => i.id === "zone-1")!, rect: { x: 130 / 1920, y: 0, w: 100 / 1920, h: 1 } }];
  const { onChange } = setup(layout);
  const frame = screen.getByTestId("frame-zone-1");
  drag(frame, [150, 500], [152, 501]);
  expect(onChange).not.toHaveBeenCalled();
  expect(frame.style.left).toBe("130px");
});

test("after another icon size, a component goes flush under one that is between the new lines", () => {
  const start = plannerState();
  const [calendar, zone] = [start.settings.layout.items.find((i) => i.item.kind === "calendar")!, start.settings.layout.items.find((i) => i.id === "zone-1")!];
  const px = (x: number, y: number, w: number, h: number) => ({ x: x / 1920, y: y / 1032, w: w / 1920, h: h / 1032 });
  const layout = { ...start.settings.layout, items: [{ ...calendar, rect: px(200, 0, 900, 700) }, { ...zone, rect: px(200, 756, 400, 200) }] };
  const onChange = vi.fn<(l: Layout) => void>();
  render(<Canvas state={{ ...start, grid: { cellW: 76, cellH: 84, scale: 1 } }} layout={layout} onChange={onChange} viewScale={1} locale="en-GB" />);
  drag(screen.getByTestId("frame-zone-1"), [300, 800], [300, 745]);
  const r = zoneRect(onChange.mock.calls[0][0], "zone-1");
  expect([r.x * 1920, r.y * 1032, r.w * 1920, r.h * 1032].map(Math.round)).toEqual([200, 700, 400, 200]);
});

test("an edge resizes a component that isn't selected yet", () => {
  const { onChange } = setup();
  drag(screen.getByTestId("frame-zone-1").querySelector("[data-handle='s']")!, [50, 1032], [50, 740]);
  const r = zoneRect(onChange.mock.calls[0][0], "zone-1");
  expect([r.x, r.y, Math.round(r.h * 1032)]).toEqual([0, 0, 700]);
});

test("a drop onto another item snaps back", () => {
  const { onChange } = setup();
  const frame = screen.getByTestId("frame-zone-1");
  drag(frame, [50, 500], [1050, 500]);
  expect(onChange).not.toHaveBeenCalled();
  expect(frame.style.left).toBe("0px");
});

test("touch works like the mouse", () => {
  const { onChange } = setup();
  drag(screen.getByTestId("frame-zone-1"), [50, 500], [180, 540], "touch");
  expect(zoneRect(onChange.mock.calls[0][0], "zone-1").x).toBeCloseTo(100 / 1920);
});

test("dragging an icon into another zone updates icon_order", () => {
  const { onChange } = setup(twoZones());
  drag(screen.getByTestId("icon-Photos"), [50, 28 + 5 * 100 + 50], [1650, 78]);
  const next = onChange.mock.calls[0][0];
  const zone2 = next.items.find((i) => i.id === "zone-2")!.item;
  const zone1 = next.items.find((i) => i.id === "zone-1")!.item;
  expect(zone2.kind === "iconZone" && zone2.iconOrder).toEqual(["C:\\Users\\me\\Desktop\\Photos"]);
  expect(zone1.kind === "iconZone" && zone1.iconOrder).not.toContain("C:\\Users\\me\\Desktop\\Photos");
});

test("an overfull zone shows its count and Make bigger", () => {
  const layout = plannerState().settings.layout;
  layout.items.find((i) => i.id === "zone-1")!.rect.h = 328 / 1032;
  const { onChange } = setup(layout);
  expect(screen.getByText("5 icons don't fit")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Make bigger" }));
  const r = zoneRect(onChange.mock.calls[0][0], "zone-1");
  expect(r.h * 1032).toBeCloseTo(828);
});

test("the taskbar shows where the work area ends", () => {
  setup();
  const bar = screen.getByRole("img", { name: "Taskbar" });
  expect(bar).toHaveTextContent("Taskbar");
  // The fixture's screen is 1080 high and its work area 1032.
  expect(bar.style.top).toBe("1032px");
  expect(bar.style.height).toBe("48px");
  expect(bar.style.width).toBe("1920px");
});

test("a taskbar on the left is drawn on the left", () => {
  const state = plannerState();
  const onChange = vi.fn<(l: Layout) => void>();
  render(<Canvas state={{ ...state, workArea: { x: 60, y: 0, w: 1860, h: 1080 } }} layout={state.settings.layout} onChange={onChange} viewScale={0.5} locale="en-GB" />);
  const bar = screen.getByTestId("taskbar");
  expect([bar.style.left, bar.style.top, bar.style.width, bar.style.height]).toEqual(["0px", "0px", "30px", "540px"]);
});

test("the preview shows the base picture", () => {
  const state = plannerState();
  const layout = { ...state.settings.layout, base: { kind: "image" as const, path: "C:\\pic.png" } };
  render(<Canvas state={state} layout={layout} onChange={vi.fn()} viewScale={0.5} baseImageUrl="http://asset.localhost/C%3A%5Cpic.png" locale="en-GB" />);
  expect(document.querySelector('img[src="http://asset.localhost/C%3A%5Cpic.png"]')).not.toBeNull();
});

test("desktop icons are drawn with Windows' glyph for their kind", () => {
  const glyph = (id: string, name = "x") => iconGlyph({ id, name, position: { x: 0, y: 0 } });
  expect(glyph("::{645FF040-5081-101B-9F08-00AA002F954E}", "Papierkorb")).toBe(0xe74d);
  expect(glyph("::{F02C1A0D-BE21-4350-88B0-7367FC96EF3C}", "Network")).toBe(0xe8b7);
  expect(glyph("::{20D04FE0-3AEA-1069-A2D8-08002B30309D}", "This PC")).toBe(0xe7f4);
  expect(glyph("C:\\Users\\me\\Desktop\\Projects")).toBe(0xe8b7);
  expect(glyph("C:\\Users\\Public\\Desktop\\Steam.lnk")).toBe(0xecaa);
  expect(glyph("C:\\Users\\me\\Desktop\\Report.PDF")).toBe(0xea90);
  expect(glyph("C:\\Users\\me\\Desktop\\Notes.txt")).toBe(0xe8a5);
  expect(glyph("C:\\Users\\me\\Desktop\\Holiday.jpg")).toBe(0xeb9f);
  // Shortcuts get a kind from well-known app names.
  expect(glyph("C:\\Users\\Public\\Desktop\\Steam.lnk", "Steam")).toBe(0xe7fc);
  expect(glyph("C:\\Users\\me\\Desktop\\Discord.lnk", "Discord")).toBe(0xe8bd);
  expect(glyph("C:\\Users\\me\\Desktop\\Microsoft Edge.lnk", "Microsoft Edge")).toBe(0xe774);
  expect(glyph("C:\\Users\\me\\Desktop\\Obsidian.lnk", "Obsidian")).toBe(0xecaa);
  expect(glyph("C:\\Users\\me\\Desktop\\Wiki.url", "Wiki")).toBe(0xe774);
});
