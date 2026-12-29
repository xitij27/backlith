// SPDX-License-Identifier: GPL-3.0-or-later
import { vi } from "vitest";
import type { Layout } from "../../generated/Layout";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { Desk } from "../desk";
import { fakeCore, plannerState, twoZones, withEvents } from "./fixture";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function setup(start: Partial<PlannerState> = {}, planned: PlannedEvent[] = [], extra = {}) {
  const core = fakeCore(start, planned, extra);
  const desk = new Desk(core.api);
  await core.api.onDrawing(desk.drawing);
  await core.api.onDrawn(desk.drawn);
  await desk.reload();
  return { core, desk, first: desk.layout! };
}
const settle = () => vi.advanceTimersByTimeAsync(600);
const withColor = (l: Layout, hex: string): Layout => ({ ...l, base: { kind: "color", hex } });
/** The first zone made one icon cell shorter: its icons have to move. */
const shorter = (l: Layout): Layout => ({ ...l, items: l.items.map((i) => (i.id === "zone-1" ? { ...i, rect: { ...i.rect, h: i.rect.h - 100 / 1032 } } : i)) });
const GYM: PlannedEvent = { title: "Gym", date: "2026-11-26", start: "18:00", end: "19:00" };

test("changes go onto the desktop by themselves once they pause, as one", async () => {
  const { core, desk, first } = await setup();
  desk.edit(withColor(first, "#111111"));
  await vi.advanceTimersByTimeAsync(400);
  desk.edit(withColor(first, "#222222"));
  await vi.advanceTimersByTimeAsync(400);
  expect(core.calls).toEqual([]);
  expect(desk.dirty).toBe(true);
  await settle();
  expect(core.calls).toEqual(["save"]);
  expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#222222" });
  expect([desk.status, desk.dirty]).toEqual(["shown", false]);
});

test("it counts as on the desktop once it is drawn, not once it is saved", async () => {
  const { core, desk, first } = await setup({}, [], { saveLayout: vi.fn(async () => {}) });
  desk.edit(withColor(first, "#111111"));
  await settle();
  expect(core.api.saveLayout).toHaveBeenCalled();
  expect(desk.status).toBe("updating");
  desk.drawn(null);
  expect(desk.status).toBe("shown");
  // Time going by redraws it too.
  desk.drawing();
  expect(desk.status).toBe("updating");
  // A change made meanwhile isn't in that picture.
  desk.edit(withColor(first, "#222222"));
  desk.drawn(null);
  expect(desk.status).toBe("updating");
});

test("undo and redo go one change at a time, and the letters of a name are one", async () => {
  const { core, desk, first } = await setup();
  desk.edit(withColor(first, "#111111"));
  for (const hex of ["#2", "#22", "#222222"]) desk.edit(withColor(first, hex), "colour");
  await desk.undo();
  expect(desk.layout!.base).toEqual({ kind: "color", hex: "#111111" });
  await desk.undo();
  expect(desk.layout).toEqual(first);
  expect(desk.canUndo).toBe(false);
  await desk.redo();
  await desk.redo();
  expect(desk.canRedo).toBe(false);
  await settle();
  expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#222222" });
  // After an undo, the same name typed on is a step of its own, and there is nothing left to redo.
  await desk.undo();
  desk.edit(withColor(first, "#333333"), "colour");
  expect(desk.canRedo).toBe(false);
  await desk.undo();
  expect(desk.layout!.base).toEqual({ kind: "color", hex: "#111111" });
});

test("icons go along with their zones, unless Windows or the user keeps them, or Backlith is off", async () => {
  const { core, desk, first } = await setup();
  desk.edit(shorter(first));
  await settle();
  expect(core.calls).toEqual(["save", "place icons"]);
  for (const kept of [{ iconsLeftAlone: true }, { autoArrange: true }, { alignToGrid: true }]) {
    const other = await setup(kept);
    expect(other.desk.iconsFollow).toBe(false);
    other.desk.edit(shorter(other.first));
    await settle();
    expect(other.core.calls).toEqual(["save"]);
    // Asked to, Backlith takes them over.
    expect(await other.desk.placeIcons()).toBe(true);
    expect(other.core.calls).toEqual(["save", "place icons"]);
    expect(other.desk.iconsFollow).toBe(true);
  }
  const off = await setup();
  off.core.state.settings.paused = true;
  await off.desk.reload();
  off.desk.edit(shorter(off.first));
  await settle();
  // Placing them would switch Backlith on again.
  expect(off.core.calls).toEqual(["save"]);
});

test("a change that can't be saved stays on screen, says why, and can be tried again", async () => {
  const { core, desk, first } = await setup();
  core.api.saveLayout.mockRejectedValueOnce("The disk is full.");
  desk.edit(withColor(first, "#111111"));
  await settle();
  expect([desk.status, desk.problem, desk.dirty]).toEqual(["failed", "The disk is full.", true]);
  expect(desk.layout!.base).toEqual({ kind: "color", hex: "#111111" });
  expect(await desk.flush()).toBe(true);
  await settle();
  expect([desk.status, desk.problem, desk.dirty]).toEqual(["shown", null, false]);
});

test("icons that couldn't be moved are moved by the next try", async () => {
  const { core, desk, first } = await setup();
  core.api.applyLayout.mockRejectedValueOnce("The desktop doesn't answer.");
  desk.edit(shorter(first));
  await settle();
  expect([desk.status, desk.problem]).toEqual(["failed", "The desktop doesn't answer."]);
  expect(core.calls).toEqual(["save"]);
  await desk.flush();
  expect(core.calls).toEqual(["save", "save", "place icons"]);
});

test("a wallpaper that can't be drawn is told, and trying again draws it once more", async () => {
  const { core, desk } = await setup();
  desk.drawn("drawing the picture took longer than 30 s");
  expect([desk.status, desk.problem]).toEqual(["failed", "drawing the picture took longer than 30 s"]);
  await desk.flush();
  await settle();
  expect(core.calls).toEqual(["save"]);
  expect([desk.status, desk.problem]).toEqual(["shown", null]);
});

test("a change made while the last one is being saved goes after it, and stays on screen", async () => {
  const { core, desk, first } = await setup();
  let saved = () => {};
  core.api.saveLayout.mockImplementationOnce(() => new Promise<void>((done) => (saved = done)));
  desk.edit(withColor(first, "#111111"));
  await settle();
  desk.edit(withColor(first, "#222222"));
  await settle();
  expect(core.api.saveLayout).toHaveBeenCalledTimes(1);
  saved();
  await settle();
  expect(core.api.saveLayout).toHaveBeenCalledTimes(2);
  expect(desk.layout!.base).toEqual({ kind: "color", hex: "#222222" });
  expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#222222" });
  expect(desk.dirty).toBe(false);
});

test("the core's own order of fields isn't a change to save again", async () => {
  const { core, desk, first } = await setup();
  const saveLayout = vi.fn(async (l: Layout) => {
    if (saveLayout.mock.calls.length > 5) throw new Error("saved again and again");
    core.state.settings.layout = { items: l.items.map(({ item, rect, id }) => ({ item, rect, id })), base: l.base, version: l.version };
    desk.drawn(null);
  });
  core.api.saveLayout = saveLayout as never;
  desk.edit(withColor(first, "#111111"));
  await settle();
  await settle();
  expect(saveLayout).toHaveBeenCalledTimes(1);
  expect(desk.dirty).toBe(false);
});

test("events are saved at once, and are undone in turn with everything else", async () => {
  const { core, desk, first } = await setup({}, [GYM]);
  const both = [GYM, { ...GYM, title: "Swim" }];
  await desk.saveEvents([{ calendar: "mine", events: both }]);
  expect(core.events()).toEqual(both);
  // Without an id it is "My events" too, as it is before there is any.
  expect([desk.eventsOf("mine"), desk.eventsOf(null)]).toEqual([both, both]);
  desk.edit(withColor(first, "#111111"));
  await desk.undo();
  expect(desk.eventsOf("mine")).toEqual(both);
  await desk.undo();
  expect(core.events()).toEqual([GYM]);
  expect(desk.eventsOf("mine")).toEqual([GYM]);
  await desk.redo();
  expect(core.events()).toEqual(both);
});

test("the first event of all makes a calendar, and undoing it leaves that empty", async () => {
  const { core, desk } = await setup();
  await desk.saveEvents([{ calendar: null, events: [GYM] }]);
  expect(core.events()).toEqual([GYM]);
  await desk.undo();
  expect(core.events()).toEqual([]);
  await desk.redo();
  expect(core.events()).toEqual([GYM]);
});

test("an event going to another calendar is one step, and never in both nor in neither", async () => {
  const lab: PlannedEvent = { ...GYM, title: "Lab" };
  const { core, desk } = await setup(withEvents(withEvents(plannerState(), "mine", "My events", [GYM]), "uni", "Uni", [lab]));
  const toUni = [
    { calendar: "uni", events: [lab, GYM] },
    { calendar: "mine", events: [] },
  ];
  await desk.saveEvents(toUni);
  expect([core.events(), core.events("uni")]).toEqual([[], [lab, GYM]]);
  await desk.undo();
  expect([core.events(), core.events("uni")]).toEqual([[GYM], [lab]]);
  // The second half fails, so the first is taken back.
  const save = core.api.savePlannedEvents.getMockImplementation()!;
  core.api.savePlannedEvents.mockImplementationOnce(save).mockRejectedValueOnce("The disk is full.");
  await expect(desk.saveEvents(toUni)).rejects.toBe("The disk is full.");
  expect([core.events(), core.events("uni")]).toEqual([[GYM], [lab]]);
});

test("events the core refuses change nothing, and leave no step to undo", async () => {
  const { core, desk } = await setup({}, [GYM]);
  core.api.savePlannedEvents.mockRejectedValueOnce("Event 1: `title` is missing.");
  await expect(desk.saveEvents([{ calendar: "mine", events: [{ ...GYM, title: "" }] }])).rejects.toBe("Event 1: `title` is missing.");
  expect(desk.eventsOf("mine")).toEqual([GYM]);
  expect(desk.canUndo).toBe(false);
  expect(desk.status).toBe("shown");
});

test("nothing touches the desktop before the welcome is through, and icons only move for a zone", async () => {
  const { core, desk, first } = await setup({ firstRun: true });
  desk.edit(withColor(first, "#111111"));
  await settle();
  expect(await desk.flush()).toBe(true);
  expect(core.calls).toEqual([]);
  expect(await desk.begin()).toBe(true);
  expect(core.calls).toEqual(["save", "place icons"]);
  expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#111111" });
  expect([desk.state!.firstRun, desk.canUndo, desk.dirty]).toEqual([false, false, false]);

  const other = await setup({ firstRun: true });
  other.desk.edit({ ...other.first, items: other.first.items.filter((i) => i.item.kind !== "iconZone") });
  await other.desk.begin();
  expect(other.core.calls).toEqual(["save", "leave icons"]);
});

test("a first start that fails stays the first start", async () => {
  const { core, desk } = await setup({ firstRun: true });
  core.api.saveLayout.mockRejectedValueOnce("The disk is full.");
  expect(await desk.begin()).toBe(false);
  expect([desk.status, desk.problem, desk.state!.firstRun]).toEqual(["failed", "The disk is full.", true]);
  expect(await desk.begin()).toBe(true);
});

test("a planner that can't reach the core says so", async () => {
  const { desk } = await setup({}, [], { plannerState: vi.fn(async () => Promise.reject("no such command")) });
  expect([desk.state, desk.problem]).toEqual([null, "no such command"]);
});

test("what changes on the desktop by itself shows here too", async () => {
  const { core, desk } = await setup();
  core.state.week.nowMinute += 5;
  core.state.settings.calendars = [];
  core.hear.drawing();
  core.hear.drawn(null);
  await settle();
  expect(desk.state!.week.nowMinute).toBe(core.state.week.nowMinute);
  expect(desk.state!.settings.calendars).toEqual([]);
});

test("asking the core again keeps what isn't saved yet", async () => {
  const { core, desk } = await setup({ settings: { ...fakeCore().state.settings, layout: twoZones() } });
  desk.edit(withColor(desk.layout!, "#111111"));
  core.state.settings.calendars = [];
  await desk.reload();
  expect(desk.state!.settings.calendars).toEqual([]);
  expect(desk.layout!.base).toEqual({ kind: "color", hex: "#111111" });
  await settle();
  expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#111111" });
});
