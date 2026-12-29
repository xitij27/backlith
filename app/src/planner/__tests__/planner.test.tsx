// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PlannedEvent } from "../../generated/PlannedEvent";
import type { PlannerState } from "../../generated/PlannerState";
import { Planner } from "../Planner";
import { drag, fakeCore, open, options, pick, picked, plannerState, press, remove, rename, row, twoZones, withBoards } from "./fixture";

function setup(start: Partial<PlannerState> = {}, extra: Parameters<typeof fakeCore>[2] = {}, planned: PlannedEvent[] = []) {
  const core = fakeCore(start, planned, extra);
  render(<Planner api={core.api} locale="en-GB" />);
  return core;
}
const frame = (id: string) => screen.findByTestId(`frame-${id}`);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
/** What is open, as the sidebar marks it. */
const current = () => document.querySelector("[aria-current]")!.textContent;
const key = (name: string, on: Element | Window = window) => fireEvent.keyDown(on, { key: name, ctrlKey: true });
/** Opens the calendar and its options, where its style is. */
const calendarOptions = async () => (await open("Calendar"), options());
const add = async (kind: RegExp) => (await open("Add a component"), click(kind));

describe("getting around", () => {
  test("the sidebar always lists everything there is, and each is one click away", async () => {
    setup(plannerState(withBoards()));
    await row("My desktop");
    const rows = () => [...document.querySelectorAll(".nav-row .name")].map((r) => r.textContent);
    const all = ["My desktop", "Calendar", "Internship", "House", "Downloads", "Inbox", "Add a component", "Settings"];
    expect(rows()).toEqual(all);
    for (const [name, shows] of [["Calendar", () => screen.getByTestId("calendar-stage")], ["Internship", () => screen.getByDisplayValue("To do")], ["Downloads", () => screen.getByTestId("preview")], ["Add a component", () => screen.getByRole("button", { name: /^Board/ })], ["Settings", () => screen.getByText("Choose a picture")], ["My desktop", () => screen.getByTestId("preview")]] as const) {
      await open(name);
      expect(current()).toContain(name);
      expect(shows()).toBeInTheDocument();
      expect(rows()).toEqual(all);
    }
  });

  test("a click on a component on the preview opens it, and a drag only moves it", async () => {
    setup(plannerState(twoZones()));
    drag(await frame("zone-2"), [10, 10], [10, 200]);
    expect(current()).toContain("My desktop");
    // A click with a shaky hand is still a click, and moves nothing.
    const place = (await frame("calendar")).getAttribute("style");
    drag(await frame("calendar"), [10, 10], [12, 11]);
    expect(current()).toContain("Calendar");
    await open("My desktop");
    expect((await frame("calendar")).getAttribute("style")).toBe(place);
    // Icons cover their zone, so a click on one opens it too.
    press(screen.getByTestId("icon-Projects"));
    expect(current()).toContain("Downloads");
  });

  test("options stay out of sight until they are asked for, and close again on another component", async () => {
    setup(plannerState(withBoards()));
    await open("Calendar");
    const shown = () => screen.queryByLabelText((text) => text.startsWith("Style")) !== null;
    expect(shown()).toBe(false);
    options();
    expect(shown()).toBe(true);
    expect(button("Options")).toHaveAttribute("aria-expanded", "true");
    // Escape closes them first, and only then the calendar.
    fireEvent.keyDown(window, { key: "Escape" });
    expect([shown(), current()]).toEqual([false, expect.stringContaining("Calendar")]);
    options();
    // Nothing else has any to open.
    for (const other of ["Internship", "My desktop", "Downloads"]) {
      await open(other);
      expect([shown(), screen.queryByRole("button", { name: "Options" })]).toEqual([false, null]);
    }
  });

  test("back from the desktop, it goes by the size the icons have there now", async () => {
    const core = setup();
    await frame("calendar");
    const width = () => screen.getByTestId("icon-Photos").style.width;
    for (const [cellW, back] of [[76, () => fireEvent.focus(window)], [140, () => fireEvent.mouseEnter(document.documentElement)]] as const) {
      const before = width();
      core.state.grid = { cellW, cellH: 100, scale: 1 };
      back();
      await waitFor(() => expect(width()).not.toBe(before));
    }
  });

  test("Escape goes back to the desktop, and keyboard focus stays with what is open", async () => {
    setup();
    const calendar = await frame("calendar");
    act(() => calendar.focus());
    fireEvent.keyDown(calendar, { key: "Enter" });
    await waitFor(() => expect(button("Calendar")).toHaveFocus());
    // Gone with the calendar, the focus goes to what is open now.
    act(() => button("New event").focus());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(current()).toContain("My desktop");
    await waitFor(() => expect(button("My desktop")).toHaveFocus());
  });

  test("each view's options start at their top", async () => {
    setup();
    await calendarOptions();
    const region = () => screen.getByRole("region", { name: "Options" });
    region().scrollTop = 500;
    await open("Downloads");
    expect(region().scrollTop).toBe(0);
  });

  test("a double-click in the sidebar is one click: the second doesn't press what came under the pointer", async () => {
    setup(plannerState(twoZones()));
    fireEvent.click(await row("Inbox"), { detail: 1 });
    fireEvent.click(await row("Inbox"), { detail: 2 });
    expect(screen.queryByLabelText("Name")).toBeNull();
    await open("Add a component");
    const board = button(/^Board/);
    fireEvent.click(board, { detail: 1 });
    fireEvent.click(board, { detail: 2 });
    expect(document.querySelectorAll(".nav-row")).toHaveLength(7);
    fireEvent.click(button("Remove Downloads"), { detail: 1 });
    fireEvent.click(button("Remove Inbox"), { detail: 2 });
    expect(await row("Inbox")).toBeInTheDocument();
  });

  test("a component is renamed where it is listed: a click on the open one, or F2", async () => {
    const core = setup(plannerState(withBoards()));
    await open("Internship");
    await open("Internship");
    expect(screen.getByLabelText("Name")).toHaveFocus();
    rename("Job");
    expect(screen.getByLabelText("Board name")).toHaveValue("Job");
    // Done, the row has the focus again.
    await waitFor(() => expect(button("Job")).toHaveFocus());
    for (const [typed, end] of [["Nope", "Escape"], ["  ", "Enter"], ["  ", "blur"]]) {
      fireEvent.keyDown(button("Job"), { key: "F2" });
      rename(typed, end);
      expect(button("Job")).toBeInTheDocument();
    }
    await waitFor(() => expect(core.item("work")!.item).toMatchObject({ name: "Job" }));
    // There is one calendar, called that.
    await open("Calendar");
    await open("Calendar");
    expect(screen.queryByLabelText("Name")).toBeNull();
  });

  test("the browser's own menu comes only where text can be pasted", async () => {
    setup(plannerState(withBoards()));
    await open("Internship");
    // False: it was stopped.
    expect(fireEvent.contextMenu(button("House"))).toBe(false);
    expect(fireEvent.contextMenu(screen.getByLabelText("Board name"))).toBe(true);
  });
});

describe("changing the desktop", () => {
  test("a change goes onto the desktop by itself, and the window says how far it is", async () => {
    const core = setup();
    await calendarOptions();
    // With nothing to say, it says nothing.
    expect(screen.queryByText(/^(Updating|On|Not on) your desktop/)).toBeNull();
    pick("Style", "Skyline");
    expect(screen.getByText("Updating your desktop")).toBeInTheDocument();
    expect(await screen.findByText("On your desktop")).toBeInTheDocument();
    expect(core.item("calendar")!.item).toMatchObject({ style: "skyline" });
  });

  test("a change that doesn't get there says why, and can be sent again", async () => {
    const core = setup();
    core.api.saveLayout.mockRejectedValueOnce("The disk is full.");
    await calendarOptions();
    pick("Style", "Skyline");
    expect(await screen.findByText("That isn't on your desktop yet: The disk is full.")).toBeInTheDocument();
    expect(screen.getByText("Not on your desktop yet")).toBeInTheDocument();
    expect(picked("Style")).toBe("Skyline");
    click("Try again");
    expect(await screen.findByText("On your desktop")).toBeInTheDocument();
    expect(screen.queryByText(/The disk is full/)).toBeNull();
  });

  test("Ctrl+Z and Ctrl+Y work from anywhere but a text field, which has its own", async () => {
    setup();
    await calendarOptions();
    expect(screen.queryByRole("button", { name: /^(Undo|Redo)$/ })).toBeNull();
    pick("Style", "Skyline");
    key("z", screen.getByLabelText((text) => text.startsWith("Style")));
    expect(picked("Style")).toBe("Time grid");
    key("y");
    expect(picked("Style")).toBe("Skyline");
    await open("Downloads");
    await open("Downloads");
    key("z", screen.getByLabelText("Name"));
    rename("", "Escape");
    // They are there only while there is something to take back, or to bring back.
    click("Undo");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(button("Redo")).toBeInTheDocument();
    await calendarOptions();
    expect(picked("Style")).toBe("Time grid");
  });

  test("a component dropped on another goes back, and says why", async () => {
    setup();
    const zone = await frame("zone-1");
    drag(zone, [10, 10], [400, 10]);
    expect(screen.getByText("It went back, as there is something else there. Make that smaller first.")).toBeInTheDocument();
    expect(zone.style.left).toBe("0px");
  });

  test("with the keyboard a component moves and is resized one icon cell at a time, and Delete removes it", async () => {
    setup();
    const zone = await frame("zone-1");
    const [top, height] = [parseFloat(zone.style.top), parseFloat(zone.style.height)];
    act(() => zone.focus());
    fireEvent.keyDown(zone, { key: "ArrowUp", shiftKey: true });
    expect(parseFloat(zone.style.height)).toBeLessThan(height);
    fireEvent.keyDown(zone, { key: "ArrowDown" });
    expect(parseFloat(zone.style.top)).toBeGreaterThan(top);
    fireEvent.keyDown(zone, { key: "Delete" });
    expect(screen.queryByTestId("frame-zone-1")).toBeNull();
    expect(screen.getByText("Removed “Downloads”. Its icons stay on your desktop.")).toBeInTheDocument();
    // What had the focus is gone; it doesn't start over at the top of the window.
    await waitFor(() => expect(button("My desktop")).toHaveFocus());
    const undo = within(screen.getByRole("status")).getByRole("button", { name: "Undo" });
    act(() => undo.focus());
    fireEvent.click(undo);
    await waitFor(() => expect(button("My desktop")).toHaveFocus());
  });

  test("the cross beside a name removes it, and what is open stays open unless it was that", async () => {
    const core = setup(plannerState(withBoards()));
    await open("Internship");
    remove("House");
    expect(screen.getByText("Removed “House” and its card.")).toBeInTheDocument();
    expect(screen.getByLabelText("Board name")).toHaveValue("Internship");
    fireEvent.keyDown(button("Inbox"), { key: "Delete" });
    expect(screen.getByText("Removed “Inbox”. Its icons stay on your desktop.")).toBeInTheDocument();
    remove("Internship");
    expect(screen.getByText("Removed “Internship” and its 4 cards.")).toBeInTheDocument();
    expect(current()).toContain("My desktop");
    await waitFor(() => expect(core.state.settings.layout.items.map((i) => i.item.kind).sort()).toEqual(["calendar", "iconZone"]));
    // What isn't a component has none.
    expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(2);
  });

  test("the calendar can be taken off and put back like any other component", async () => {
    setup();
    await open("Calendar");
    remove("Calendar");
    expect(screen.getByText("The calendar is off your desktop. Your events are kept.")).toBeInTheDocument();
    expect(current()).toContain("My desktop");
    expect(screen.queryByTestId("frame-calendar")).toBeNull();
    // Its note has an Undo of its own.
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
    expect(await frame("calendar")).toBeInTheDocument();
    expect(screen.queryByText(/^The calendar is off your desktop/)).toBeNull();
    key("y");
    await add(/^Calendar ?From/);
    expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
  });

  test("a note's Undo goes once something else was changed, as it would undo that", async () => {
    setup(plannerState(twoZones()));
    await row("Inbox");
    remove("Inbox");
    expect(screen.getByText(/^Removed “Inbox”/)).toBeInTheDocument();
    await calendarOptions();
    pick("Style", "Skyline");
    expect(screen.queryByText(/^Removed “Inbox”/)).toBeNull();
  });

  test("what was open and is then undone is no longer open", async () => {
    setup(plannerState(twoZones()));
    await add(/^Board/);
    expect(screen.getByLabelText("Board name")).toBeInTheDocument();
    key("z");
    expect(current()).toContain("My desktop");
    expect(screen.getByTestId("preview")).toBeInTheDocument();
  });

  test("a full desktop says how to make room", async () => {
    const layout = plannerState().settings.layout;
    layout.items = [{ id: "zone-1", rect: { x: 0, y: 0, w: 1, h: 1 }, item: { kind: "iconZone", name: "All", takesNewIcons: true, iconOrder: [] } }];
    setup(plannerState(layout));
    await add(/^Board/);
    expect(screen.getByText(/^Your desktop is full\. Make something smaller/)).toBeInTheDocument();
    expect(current()).toContain("Add a component");
    // Room made right there, there is nothing left to say.
    remove("All");
    expect(screen.queryByText(/^Your desktop is full/)).toBeNull();
    expect(current()).toContain("Add a component");
  });

  test("an empty desktop shows what can be added", async () => {
    const layout = plannerState().settings.layout;
    setup(plannerState({ ...layout, items: [] }));
    await row("My desktop");
    expect(button(/^Board/)).toBeInTheDocument();
  });
});

describe("icon zones", () => {
  test("a new one is named first", async () => {
    const core = setup();
    await add(/^Icon zone/);
    expect(screen.getByText("Added an icon zone. The calendar made room for it.")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveFocus();
    rename("Games");
    expect(await row("Games")).toHaveAttribute("aria-current", "page");
    // The icons of the zone that got narrower, or of a new one, move along.
    await waitFor(() => expect(core.calls).toEqual(["save", "place icons"]));
  });

  test("new icons go to one zone only, and icons can be moved without dragging", async () => {
    const core = setup(plannerState(twoZones()));
    await open("Downloads");
    expect(screen.getByText("New icons go into this zone.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Move Projects to"), { target: { value: "zone-2" } });
    expect(screen.queryByLabelText("Move Projects to")).toBeNull();
    await open("Inbox");
    expect(screen.getByLabelText("Move Projects to")).toBeInTheDocument();
    click("Put new icons here");
    await waitFor(() => expect(core.item("zone-2")!.item).toMatchObject({ takesNewIcons: true, iconOrder: ["C:\\Users\\me\\Desktop\\Projects"] }));
    expect(core.item("zone-1")!.item).toMatchObject({ takesNewIcons: false });
  });

  test("while Windows keeps the icons, they show where they really are, and the zone offers to place them", async () => {
    const core = setup({ ...plannerState(twoZones()), iconsLeftAlone: true });
    const notes = await screen.findByTestId("icon-Notes.txt");
    const real = notes.style.top;
    await open("Inbox");
    expect(screen.queryByLabelText("Move Projects to")).toBeNull();
    drag(notes, [10, 10], [500, 10]);
    expect(notes.style.top).toBe(real);
    click("Place my icons here");
    await waitFor(() => expect(core.calls).toContain("place icons"));
    // Now under the zone's label.
    await waitFor(() => expect(parseFloat(screen.getByTestId("icon-Notes.txt").style.top)).toBeGreaterThan(parseFloat(real)));
  });
});

describe("the background", () => {
  test("it can be a picture from this PC, one used before, or a colour", async () => {
    const core = setup({}, { recentPictures: vi.fn(async () => ["C:\\b\\new.png", "C:\\b\\older.jpg"]) });
    await open("Settings");
    fireEvent.click(await screen.findByRole("button", { name: "Use older.jpg" }));
    expect(button("Use older.jpg")).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByLabelText("Choose a picture"), { target: { files: [new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "Holiday.PNG", { type: "image/png" })] } });
    expect(await screen.findByRole("button", { name: "Use picture-1.png" })).toHaveAttribute("aria-pressed", "true");
    expect(core.api.saveBasePicture).toHaveBeenCalledWith(expect.any(Uint8Array), "png");
    await waitFor(() => expect(core.state.settings.layout.base).toEqual({ kind: "image", path: "C:\\base\\picture-1.png" }));
    fireEvent.input(screen.getByLabelText("Use a colour instead"), { target: { value: "#203040" } });
    await waitFor(() => expect(core.state.settings.layout.base).toEqual({ kind: "color", hex: "#203040" }));
  });

  test("a file that is no picture says so", async () => {
    setup({}, { saveBasePicture: vi.fn(async () => Promise.reject("That file isn't a picture.")) });
    await open("Settings");
    fireEvent.change(screen.getByLabelText("Choose a picture"), { target: { files: [new File(["x"], "notes.png")] } });
    expect(await screen.findByText("That file isn't a picture.")).toBeInTheDocument();
  });
});

describe("a file dropped on the window", () => {
  const drop = (name: string, on: Element = document.body) => {
    const file = Object.assign(new File(["x"], name), { arrayBuffer: async () => new ArrayBuffer(1) });
    fireEvent.drop(on, { dataTransfer: { files: [file], types: ["Files"] } });
  };

  test("is added when it is a calendar, wherever it lands", async () => {
    const core = setup();
    await row("My desktop");
    drop("semester.ics");
    expect(await screen.findByText("Added it to your calendar: 3 events in the next 8 weeks.")).toBeInTheDocument();
    expect(core.api.upload).toHaveBeenCalledTimes(1);
    expect(current()).toContain("Calendar");
  });

  test("becomes the background when it is a picture, and Undo takes it back", async () => {
    const core = setup();
    await row("My desktop");
    drop("Beach.JPG");
    expect(await screen.findByText("That picture is your background now.")).toBeInTheDocument();
    expect(core.api.saveBasePicture).toHaveBeenCalledWith(expect.any(Uint8Array), "jpg");
    await waitFor(() => expect(core.state.settings.layout.base).toEqual({ kind: "image", path: "C:\\base\\picture-1.png" }));
    key("z");
    await waitFor(() => expect(core.state.settings.layout.base.kind).toBe("color"));
  });

  test("leads to the chatbot when it is a PDF, and anything else is told what fits", async () => {
    setup();
    await row("My desktop");
    drop("notes.docx");
    expect(screen.getByText("Backlith takes a calendar file (.ics), or a picture for the background.")).toBeInTheDocument();
    drop("timetable.pdf");
    expect(await screen.findByRole("heading", { name: "Let an AI chatbot read it" })).toBeInTheDocument();
  });

  test("does nothing before the first start is done", async () => {
    const core = setup({ firstRun: true });
    await screen.findByRole("button", { name: "Put it on my desktop" });
    drop("semester.ics");
    expect(core.api.upload).not.toHaveBeenCalled();
  });
});

describe("Backlith itself", () => {
  test("it can be switched off, and on again from anywhere", async () => {
    const core = setup();
    await open("Settings");
    fireEvent.click(screen.getByLabelText("Show on my desktop"));
    expect(await screen.findByRole("button", { name: "Backlith is off. Switch it on" })).toBeInTheDocument();
    expect(core.api.pause).toHaveBeenCalled();
    await open("Calendar");
    click("Backlith is off. Switch it on");
    await waitFor(() => expect(screen.queryByText(/^Backlith is off/)).toBeNull());
    expect(core.api.resume).toHaveBeenCalled();
  });

  test("when it goes off by itself, an open planner shows it", async () => {
    const core = setup();
    await row("My desktop");
    core.state.settings.paused = true;
    act(() => core.hear.paused());
    expect(await screen.findByRole("button", { name: "Backlith is off. Switch it on" })).toBeInTheDocument();
  });

  test("icons and the old wallpaper can be put back", async () => {
    setup();
    await open("Settings");
    click("Put my icons back");
    expect(await screen.findByText(/^Your icons are back where they were before Backlith/)).toBeInTheDocument();
    click("Put my old wallpaper back");
    expect(await screen.findByText(/^Your old wallpaper is back, and Backlith is off/)).toBeInTheDocument();
  });

  test("with no old picture, or nothing to put back, it says so", async () => {
    setup({}, { restoreWallpaper: vi.fn(async () => false), putIconsBack: vi.fn(async () => Promise.reject("Backlith hasn't changed anything yet, so there is nothing to put back.")) });
    await open("Settings");
    click("Put my old wallpaper back");
    expect(await screen.findByText(/^There was no old picture to put back.*For Spotlight/)).toBeInTheDocument();
    click("Put my icons back");
    expect(await screen.findByText(/there is nothing to put back/)).toBeInTheDocument();
  });

  test("a new event from the tray opens with its box, also in a window that is open, but not over what is being typed", async () => {
    location.hash = "#new-event";
    const core = setup({}, {}, [{ title: "Climbing", date: "2099-11-26", start: "18:00", end: "19:00", repeat: "yearly" }]);
    expect(await screen.findByRole("dialog", { name: "New event" })).toBeInTheDocument();
    expect(current()).toContain("Calendar");
    expect(screen.getByLabelText("Title")).toHaveFocus();
    fireEvent.keyDown(screen.getByLabelText("Title"), { key: "Escape" });
    location.hash = "";
    await open("My desktop");
    act(() => core.hear.newEvent());
    expect(await screen.findByLabelText("Title")).toHaveValue("");
    fireEvent.keyDown(screen.getByLabelText("Title"), { key: "Escape" });
    core.state.events[0].events[0].date = "2020-11-26";
    act(() => core.hear.drawn(null));
    options();
    fireEvent.click(await screen.findByRole("button", { name: /^Climbing/ }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Bouldering" } });
    act(() => core.hear.newEvent());
    expect(screen.getByLabelText("Title")).toHaveValue("Bouldering");
  });

  test("starting with Windows is switched at once", async () => {
    const core = setup();
    await open("Settings");
    expect(screen.getByLabelText(/^Start with Windows/)).toBeChecked();
    fireEvent.click(screen.getByLabelText(/^Start with Windows/));
    await waitFor(() => expect(screen.getByLabelText(/^Start with Windows/)).not.toBeChecked());
    expect(core.api.setStartAtSignIn).toHaveBeenCalledWith(false);
  });

  test("closing waits until the last change is saved", async () => {
    const core = setup();
    await calendarOptions();
    expect(core.hear.close()).toBe(false);
    pick("Style", "Skyline");
    expect(core.hear.close()).toBe(true);
    await waitFor(() => expect(core.api.closeWindow).toHaveBeenCalled());
    expect(core.item("calendar")!.item).toMatchObject({ style: "skyline" });
  });

  test("if the last change can't be saved, the window stays to say so, and closes the next time", async () => {
    const core = setup();
    await calendarOptions();
    core.api.saveLayout.mockRejectedValue("The disk is full.");
    pick("Style", "Skyline");
    act(() => void core.hear.close());
    expect(await screen.findByText(/The disk is full/)).toBeInTheDocument();
    expect(core.api.closeWindow).not.toHaveBeenCalled();
    expect(core.hear.close()).toBe(false);
  });
});

describe("the first start", () => {
  const fresh = () => {
    const state = { ...plannerState(), firstRun: true };
    state.settings.calendars = [];
    return state;
  };

  test("is one question and one button, and then asks where the calendar is", async () => {
    const core = setup(fresh());
    expect(await screen.findByRole("heading", { name: "What would you like on your desktop?" })).toBeInTheDocument();
    // Three things to choose from. What needs events first can be added later.
    expect(screen.getAllByRole("switch").map((s) => s.closest("label")!.querySelector("span")!.firstChild!.textContent)).toEqual(["Calendar", "Board", "Icon zone"]);
    // An example, so that it doesn't look empty, and it is said to be one.
    expect(screen.getAllByText("Team stand-up").length).toBeGreaterThan(0);
    expect(screen.getByText("Your screen, with made-up events")).toBeInTheDocument();
    expect(core.calls).toEqual([]);
    click("Put it on my desktop");
    expect(await screen.findByRole("heading", { name: "Where is your calendar?" })).toBeInTheDocument();
    expect(core.calls).toEqual(["save", "place icons"]);
    expect(current()).toContain("Calendar");
  });

  test("what is chosen shows at once, and is all that goes onto the desktop", async () => {
    const core = setup(fresh());
    fireEvent.click(await screen.findByRole("switch", { name: /^Board/ }));
    expect(await frame(core.state.settings.layout.items[0].id)).toBeInTheDocument();
    expect(screen.getAllByTestId(/^frame-board/)).toHaveLength(1);
    fireEvent.click(screen.getByRole("switch", { name: /^Calendar/ }));
    fireEvent.click(screen.getByRole("switch", { name: /^Icon zone/ }));
    expect(screen.queryByText(/made-up events/)).toBeNull();
    click("Put it on my desktop");
    // No zone, so the icons are left alone; no calendar, so the board opens.
    expect(await screen.findByLabelText("Board name")).toBeInTheDocument();
    expect(core.calls).toEqual(["save", "leave icons"]);
    expect(core.state.settings.layout.items.map((i) => i.item.kind)).toEqual(["board"]);
  });

  test("if Windows arranges the icons, it says that Backlith will", async () => {
    setup({ ...fresh(), autoArrange: true });
    expect(await screen.findByText(/^For the icon zone, Backlith moves your icons and turns off Windows' own arranging/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: /^Icon zone/ }));
    expect(screen.queryByText(/^For the icon zone/)).toBeNull();
  });

  test("if it fails, it says why and can be tried again", async () => {
    const core = setup(fresh());
    core.api.saveLayout.mockRejectedValueOnce("The disk is full.");
    fireEvent.click(await screen.findByRole("button", { name: "Put it on my desktop" }));
    expect(await screen.findByText("The disk is full.")).toBeInTheDocument();
    click("Put it on my desktop");
    expect(await screen.findByRole("heading", { name: "Where is your calendar?" })).toBeInTheDocument();
  });
});

test("a planner that can't start says why", async () => {
  setup({}, { plannerState: vi.fn(async () => Promise.reject("The settings file can't be read.")) });
  expect(await screen.findByRole("alert")).toHaveTextContent("The settings file can't be read.");
});
