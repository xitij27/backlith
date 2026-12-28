// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import { Planner } from "../Planner";
import { openItem, plannerState, twoZones, itemRow } from "./fixture";

function fakeApi(extra: Partial<Record<keyof Api, unknown>> = {}) {
  return {
    plannerState: vi.fn(async () => plannerState()),
    updateSource: vi.fn(async () => {}),
    putIconsBack: vi.fn(async () => {}),
    restoreWallpaper: vi.fn(async () => {}),
    ...extra,
  } as unknown as Api;
}

const openMenu = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("unsaved layout changes survive a calendar source change", async () => {
  const api = fakeApi();
  render(<Planner api={api} locale="en-GB" />);
  // The calendars and the style are on one page: the calendar's.
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText("Show Work · Outlook"));
  await waitFor(() => expect(api.plannerState).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
});

test("the planner can put icons back and restore the old wallpaper", async () => {
  const api = fakeApi();
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("button", { name: "Restore" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Put my icons back" }));
  expect(await screen.findByText(/^Your icons are back where they were\. Backlith leaves them there until you open an icon zone and choose Place my icons/)).toBeInTheDocument();
  expect(api.putIconsBack).toHaveBeenCalled();
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Restore my old wallpaper" }));
  expect(await screen.findByText("Your old wallpaper is back.")).toBeInTheDocument();
});

test("a paused Backlith says so in the planner and can be resumed there", async () => {
  let paused = true;
  const api = fakeApi({
    plannerState: vi.fn(async () => ({ ...plannerState(), settings: { ...plannerState().settings, paused } })),
    resume: vi.fn(async () => {
      paused = false;
    }),
  });
  render(<Planner api={api} locale="en-GB" />);
  expect(await screen.findByText(/Backlith is paused, so it isn't changing your wallpaper/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Resume" }));
  expect(await screen.findByText("Backlith is running again. Your wallpaper will update in a moment.")).toBeInTheDocument();
  expect(api.resume).toHaveBeenCalled();
  expect(screen.queryByText(/Backlith is paused/)).toBeNull();
});

test("unapplied changes can be discarded", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByText("Not applied yet")).toBeNull();
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
});

test("a component opened from the list has the stage to itself, and its page opens at its top", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const row = await itemRow("Calendar");
  const pane = document.querySelector<HTMLElement>(".pane > .content")!;
  pane.scrollTop = 500;
  fireEvent.click(row);
  expect(pane.scrollTop).toBe(0);
  expect(screen.getByRole("heading", { name: "Calendar" })).toBeInTheDocument();
  expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
  expect(screen.queryByTestId("preview")).toBeNull();
  // An icon zone is about where icons sit on the screen, so there the screen stays.
  await openItem("Downloads");
  expect(screen.queryByTestId("calendar-stage")).toBeNull();
  expect(screen.getByTestId("frame-zone-1")).toBeInTheDocument();
});

test("closing with unapplied changes asks first", async () => {
  let onClose: () => boolean = () => false;
  const api = fakeApi({
    onCloseRequested: vi.fn(async (h: () => boolean) => ((onClose = h), () => {})),
    closeWindow: vi.fn(async () => {}),
  });
  render(<Planner api={api} locale="en-GB" />);
  await openItem("Calendar");
  await waitFor(() => expect(api.onCloseRequested).toHaveBeenCalled());
  expect(onClose()).toBe(false);
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  let kept = false;
  act(() => {
    kept = onClose();
  });
  expect(kept).toBe(true);
  expect(screen.getByRole("dialog", { name: "Apply your changes before closing?" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close without applying" }));
  expect(api.closeWindow).toHaveBeenCalled();
});

test("undo errors are shown", async () => {
  const api = fakeApi({ putIconsBack: vi.fn(async () => Promise.reject("Backlith hasn't changed anything yet, so there is nothing to put back.")) });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("button", { name: "Restore" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Put my icons back" }));
  expect(await screen.findByText("Backlith hasn't changed anything yet, so there is nothing to put back.")).toBeInTheDocument();
});

test("starting at sign-in is a ticked menu item that saves at once and reloads", async () => {
  const setStartAtSignIn = vi.fn(async () => {});
  const api = fakeApi({ setStartAtSignIn });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("button", { name: "Restore" });
  openMenu("More options");
  const item = screen.getByRole("menuitemcheckbox", { name: "Start Backlith when I sign in to Windows" });
  expect(item).toHaveAttribute("aria-checked", "true");
  fireEvent.click(item);
  expect(setStartAtSignIn).toHaveBeenCalledWith(false);
  await waitFor(() => expect(api.plannerState).toHaveBeenCalledTimes(2));
});

test("a press on the preview marks the component in the list, and a double-click opens it", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const zone = await screen.findByTestId("frame-zone-1");
  const press = (el: Element, to: number) => {
    fireEvent.pointerDown(el, { clientX: 10, clientY: 300, pointerId: 1, pointerType: "mouse", button: 0 });
    fireEvent.pointerMove(el, { clientX: 10, clientY: 300 + to, pointerId: 1, pointerType: "mouse" });
    fireEvent.pointerUp(el, { clientX: 10, clientY: 300 + to, pointerId: 1, pointerType: "mouse" });
  };
  press(zone, 80);
  expect(screen.getByRole("heading", { name: "Your components" })).toBeInTheDocument();
  expect(await itemRow("Downloads")).toHaveAttribute("aria-current", "true");
  // A click with a shaky hand is still a click, and moves nothing.
  const before = zone.getAttribute("style");
  press(zone, 2);
  expect(zone.getAttribute("style")).toBe(before);
  fireEvent.doubleClick(zone);
  expect(screen.getByRole("heading", { name: "Downloads" })).toBeInTheDocument();
  // Its page stays while it is dragged, and a press on another one goes back to the list, where that one is marked.
  press(screen.getByTestId("frame-zone-1"), 80);
  expect(screen.getByRole("heading", { name: "Downloads" })).toBeInTheDocument();
  press(screen.getByTestId("frame-calendar"), 0);
  expect(screen.getByRole("heading", { name: "Your components" })).toBeInTheDocument();
  expect(await itemRow("Calendar")).toHaveAttribute("aria-current", "true");
});

test("the first run leads through the steps and ends on Apply", async () => {
  const state = { ...plannerState(), firstRun: true, autoArrange: false, alignToGrid: false };
  const after = { ...state, firstRun: false };
  const plannerStateFn = vi.fn(async () => state);
  const api = fakeApi({
    plannerState: plannerStateFn,
    saveLayout: vi.fn(async () => plannerStateFn.mockImplementation(async () => after)),
    applyLayout: vi.fn(async () => ({ moved: 3, overflow: [] })),
  });
  render(<Planner api={api} locale="en-GB" />);
  expect(await screen.findByRole("heading", { name: "Set up Backlith" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Choose your components" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  for (const heading of ["Add your calendars", "Choose a style", "Choose a background"]) {
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(await screen.findByText(/^Your wallpaper is set and keeps itself up to date\..*Moved 3 icons\.$/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Your desktop" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Your components" })).toBeInTheDocument();
});

test("the setup can be skipped", async () => {
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => ({ ...plannerState(), firstRun: true })) })} locale="en-GB" />);
  // From the middle too, where the step shown is one only setup has.
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  fireEvent.click(screen.getByRole("button", { name: "Skip setup" }));
  expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Your components" })).toBeInTheDocument();
});

test("setup's Next adds a pasted link instead of losing it, and says Skip with nothing to add", async () => {
  const state = { ...plannerState(), firstRun: true, autoArrange: false, alignToGrid: false };
  state.settings.calendars = [];
  const addLink = vi.fn(async () => ({ id: "x", ok: true, message: null, eventCount: 3 }));
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state), addLink })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  expect(screen.getByRole("button", { name: "Skip for now" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Calendar link"), { target: { value: "https://calendar.google.com/calendar/ical/x/basic.ics" } });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() => expect(addLink).toHaveBeenCalledWith("Google calendar", expect.any(String), "https://calendar.google.com/calendar/ical/x/basic.ics"));
  expect(await screen.findByRole("heading", { name: "Choose a style" })).toBeInTheDocument();
});

test("discarding can be undone, and an overlapping drop says why it went back", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(await screen.findByText("Your changes are back.")).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Back to your components" }));
  // The Downloads zone dragged onto the calendar.
  const zone = screen.getByTestId("frame-zone-1");
  fireEvent.pointerDown(zone, { clientX: 10, clientY: 10, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(zone, { clientX: 400, clientY: 10, pointerId: 1, pointerType: "mouse" });
  fireEvent.pointerUp(zone, { clientX: 400, clientY: 10, pointerId: 1, pointerType: "mouse" });
  expect(screen.getByText(/^Components can't overlap, so it went back/)).toBeInTheDocument();
});

test("clicking an icon marks the zone it is in", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const icon = await screen.findByTestId("icon-Projects");
  fireEvent.pointerDown(icon, { clientX: 5, clientY: 5, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerUp(icon, { clientX: 5, clientY: 5, pointerId: 1, pointerType: "mouse" });
  expect(await itemRow("Downloads")).toHaveAttribute("aria-current", "true");
  // Icons cover their zone, so a double-click on one opens it too.
  fireEvent.doubleClick(icon);
  expect(screen.getByLabelText("Name")).toHaveValue("Downloads");
});

test("when Backlith pauses by itself, an open planner shows it", async () => {
  let paused = false;
  let tell: () => void = () => {};
  const api = fakeApi({
    plannerState: vi.fn(async () => ({ ...plannerState(), settings: { ...plannerState().settings, paused } })),
    onPausedChanged: vi.fn(async (h: () => void) => ((tell = h), () => {})),
  });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("button", { name: "Restore" });
  expect(screen.queryByText(/Backlith is paused/)).toBeNull();
  paused = true;
  await waitFor(() => expect(api.onPausedChanged).toHaveBeenCalled());
  act(() => tell());
  expect(await screen.findByText(/Backlith is paused/)).toBeInTheDocument();
});

test("components with unapplied changes are marked in the list, and so is the background", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const marked = async (name: string) => within(await itemRow(name)).queryByRole("img", { name: "not applied yet" }) !== null;
  const background = () => screen.getByRole("button", { name: /^Background/ });
  expect(await marked("Calendar")).toBe(false);
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect([await marked("Calendar"), await marked("Downloads")]).toEqual([true, false]);
  expect(within(background()).queryByRole("img")).toBeNull();
  fireEvent.click(background());
  fireEvent.input(screen.getByLabelText("Pick a colour"), { target: { value: "#203040" } });
  fireEvent.click(screen.getByRole("button", { name: "Back to your components" }));
  expect(within(background()).getByRole("img", { name: "not applied yet" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByRole("img", { name: "not applied yet" })).toBeNull();
});

test("restoring with no picture to put back says what happened", async () => {
  render(<Planner api={fakeApi({ restoreWallpaper: vi.fn(async () => false) })} locale="en-GB" />);
  await screen.findByRole("button", { name: "Restore" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Restore my old wallpaper" }));
  expect(await screen.findByText(/^Backlith had no picture to put back.*To use Spotlight again/)).toBeInTheDocument();
});

test("Ctrl+Z and Ctrl+Y step through layout edits, but not while typing", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.keyDown(window, { key: "y", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  await openItem("Downloads");
  fireEvent.keyDown(screen.getByLabelText("Name"), { key: "z", ctrlKey: true });
  await openItem("Calendar");
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
});

test("a focused block resizes and moves by arrow keys, one icon cell at a time", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const zone = await screen.findByTestId("frame-zone-1");
  const height = () => parseFloat(zone.style.height);
  const top = () => parseFloat(zone.style.top);
  const before = height();
  zone.focus();
  fireEvent.keyDown(zone, { key: "ArrowUp", shiftKey: true });
  expect(height()).toBeLessThan(before);
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
  const was = top();
  fireEvent.keyDown(zone, { key: "ArrowDown" });
  expect(top()).toBeGreaterThan(was);
});

test("once icons were left alone, Apply doesn't ask again, and the zone offers to place them", async () => {
  const applyWithoutMovingIcons = vi.fn(async () => {});
  const state = { ...plannerState(), iconsLeftAlone: true, alignToGrid: true };
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state), applyWithoutMovingIcons, saveLayout: vi.fn(async () => {}) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() => expect(applyWithoutMovingIcons).toHaveBeenCalled());
  await openItem("Downloads");
  fireEvent.click(screen.getByRole("button", { name: "Place my icons" }));
  expect(screen.getByRole("dialog", { name: "Let Backlith place your icons?" })).toBeInTheDocument();
});

test("before the first calendar, the preview shows a labelled sample week", async () => {
  const state = plannerState();
  state.settings.calendars = [];
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  expect(await screen.findByText(/^This is a sample week/)).toBeInTheDocument();
  expect(screen.getAllByText("Team stand-up").length).toBeGreaterThan(0);
});

test("Ctrl+Z works right after clicking a radio, and the bar has Undo and Redo buttons", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Calendar");
  const skyline = screen.getByRole("radio", { name: "Load skyline" });
  fireEvent.click(skyline);
  skyline.focus();
  fireEvent.keyDown(skyline, { key: "z", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Redo last change" }));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Undo last change" }));
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Undo last change" })).toBeDisabled();
});

test("the close prompt can apply and close", async () => {
  let onClose: () => boolean = () => false;
  const closeWindow = vi.fn(async () => {});
  const applyLayout = vi.fn(async () => ({ moved: 0, overflow: [] }));
  const api = fakeApi({
    plannerState: vi.fn(async () => ({ ...plannerState(), autoArrange: false, alignToGrid: false })),
    onCloseRequested: vi.fn(async (h: () => boolean) => ((onClose = h), () => {})),
    closeWindow,
    saveLayout: vi.fn(async () => {}),
    applyLayout,
  });
  render(<Planner api={api} locale="en-GB" />);
  await openItem("Calendar");
  await waitFor(() => expect(api.onCloseRequested).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  act(() => void onClose());
  fireEvent.click(screen.getByRole("button", { name: "Apply and close" }));
  await waitFor(() => expect(closeWindow).toHaveBeenCalled());
  expect(applyLayout).toHaveBeenCalled();
});

test("with icons left alone, changing the zones asks before applying", async () => {
  const state = { ...plannerState(), iconsLeftAlone: true };
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  const zone = await screen.findByTestId("frame-zone-1");
  zone.focus();
  fireEvent.keyDown(zone, { key: "ArrowUp", shiftKey: true });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(screen.getByRole("dialog", { name: "Let Backlith place your icons?" })).toBeInTheDocument();
});

test("a dialog gives focus back to what opened it", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const apply = await screen.findByRole("button", { name: "Apply" });
  apply.focus();
  fireEvent.click(apply);
  const dialog = screen.getByRole("dialog");
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(document.activeElement).toBe(apply);
});

test("finished setup steps can be clicked to go back", async () => {
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => ({ ...plannerState(), firstRun: true })) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.click(screen.getByRole("button", { name: "Back to Components" }));
  expect(screen.getByRole("heading", { name: "Choose your components" })).toBeInTheDocument();
});

test("Apply is the accent button only when there is something to apply", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const apply = await screen.findByRole("button", { name: "Apply" });
  expect(apply).not.toHaveClass("accent");
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.getByRole("button", { name: "Apply" })).toHaveClass("accent");
});

test("keyboard focus on a block selects it without switching the pane", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Downloads");
  const calendar = screen.getByTestId("frame-calendar");
  act(() => calendar.focus());
  expect(screen.getByRole("heading", { name: "Downloads" })).toBeInTheDocument();
  // Enter opens it, as a double-click does.
  fireEvent.keyDown(calendar, { key: "Enter" });
  expect(screen.getByRole("heading", { name: "Calendar" })).toBeInTheDocument();
});

test("skipping the calendars isn't the main button, and the link comes first", async () => {
  const state = { ...plannerState(), firstRun: true };
  state.settings.calendars = [];
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  expect(screen.getByRole("button", { name: "Skip for now" })).not.toHaveClass("accent");
  const link = screen.getByLabelText("Calendar link");
  const name = screen.getByLabelText("Name (optional)");
  expect(link.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText("Where do I find this link?").closest("details")).toHaveAttribute("open");
});

test("every component is a row of its own, the calendar like the rest", async () => {
  const state = plannerState();
  state.settings.layout.items.push({ id: "b", rect: { x: 0.06, y: 0.5, w: 0.04, h: 0.5 }, item: { kind: "board", name: "House", columns: [{ name: "To do", cards: ["Laundry", "Bins"] }] } });
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  await itemRow("Calendar");
  const rows = [...document.querySelectorAll(".item-row")].map((r) => [...r.querySelectorAll(".titled, .caption")].map((t) => t.textContent));
  expect(rows).toEqual([
    ["Calendar", "This week · 2 calendars"],
    ["House", "Board · 2 cards"],
    ["Downloads", "Icon zone · 8 icons"],
    ["Background", "A solid colour"],
  ]);
});

test("Back returns to the list, with keyboard focus on the component it came from", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const row = await itemRow("Downloads");
  row.focus();
  fireEvent.click(row);
  const back = screen.getByRole("button", { name: "Back to your components" });
  expect(back).toHaveFocus();
  fireEvent.click(back);
  expect(await itemRow("Downloads")).toHaveFocus();
});

test("the calendar can be taken off the desktop, and Undo or the gallery puts it back", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await openItem("Calendar");
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.getByText("Your calendars and events are kept, and events still remind you.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  expect(screen.getByRole("heading", { name: "Your components" })).toBeInTheDocument();
  expect(screen.queryByTestId("frame-calendar")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(await screen.findByText("Put the calendar back.")).toBeInTheDocument();
  await openItem("Calendar");
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  // That Undo took its step: the next one is the style's, and Redo goes forward through both.
  const press = (key: string) => fireEvent.keyDown(window, { key, ctrlKey: true });
  press("z");
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  press("y");
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  press("y");
  expect(screen.queryByTestId("calendar-stage")).toBeNull();
  press("z");

  // From the gallery it takes all the free space, from the zone's edge on, and looks as it does on the wallpaper now.
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  fireEvent.click(screen.getByRole("button", { name: /^Add Calendar/ }));
  expect(screen.getByText(/^Added Calendar\. Click it above to edit it/)).toBeInTheDocument();
  expect(await itemRow("Calendar")).toHaveAttribute("aria-current", "true");
  expect(screen.getByRole("button", { name: /^Calendar.*On your desktop/ })).toBeDisabled();
  const frame = document.querySelector<HTMLElement>("[data-testid^='frame-calendar']")!;
  expect(frame.style.left).toBe(screen.getByTestId("frame-zone-1").style.width);
  await openItem("Calendar");
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
});

test("removing the zone for new icons hands its job on, and undoing that gives it back alone", async () => {
  const state = { ...plannerState(twoZones()), autoArrange: false, alignToGrid: false };
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  await openItem("Downloads");
  expect(screen.getByText(/^New icons on your desktop go into this zone\./)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  await openItem("Inbox");
  expect(screen.getByText(/^New icons on your desktop go into this zone\./)).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(await screen.findByText("Put “Downloads” back.")).toBeInTheDocument();
  // Two zones taking new icons would be a layout Apply refuses.
  expect(screen.getByRole("button", { name: "Put new icons here" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
});

test("without an icon zone, Apply doesn't ask about icons and leaves them alone", async () => {
  const applyLayout = vi.fn();
  const applyWithoutMovingIcons = vi.fn(async () => {});
  render(<Planner api={fakeApi({ applyLayout, applyWithoutMovingIcons, saveLayout: vi.fn(async () => {}) })} locale="en-GB" />);
  await openItem("Downloads");
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  // The fixture's Windows has Auto arrange on, which Apply would ask to turn off for a zone.
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(await screen.findByText(/^Your wallpaper is up to date\. Your icons were not moved/)).toBeInTheDocument();
  expect(applyWithoutMovingIcons).toHaveBeenCalled();
  expect(applyLayout).not.toHaveBeenCalled();
});

test("setup without a calendar goes straight on to the background", async () => {
  const state = { ...plannerState(), firstRun: true };
  state.settings.calendars = [];
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  const steps = () => within(screen.getByRole("list", { name: "Setup steps" })).getAllByRole("listitem").map((s) => s.textContent!.slice(1));
  await screen.findByRole("heading", { name: "Set up Backlith" });
  expect(steps()).toEqual(["Components", "Calendars", "Style", "Background"]);
  fireEvent.click(screen.getByRole("button", { name: /^Calendar.* · / }));
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }));
  expect(steps()).toEqual(["Components", "Background"]);
  expect(screen.queryByText(/^This is a sample week/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByRole("heading", { name: "Choose a background" })).toBeInTheDocument();
  // Undone here, the calendar's steps are back between the two.
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(await screen.findByText("Put the calendar back.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByRole("heading", { name: "Choose a style" })).toBeInTheDocument();
});

test("a double-click in the sidebar is one click: the second doesn't press what came under the pointer", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.click(await itemRow("Downloads"), { detail: 1 });
  fireEvent.click(screen.getByRole("button", { name: "Remove from desktop" }), { detail: 2 });
  expect(screen.getByRole("heading", { name: "Downloads" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Back to your components" }), { detail: 1 });
  const add = screen.getByRole("button", { name: /^Add Board/ });
  fireEvent.click(add, { detail: 1 });
  fireEvent.click(add, { detail: 2 });
  expect(screen.getAllByRole("button", { name: /Board · no cards yet$/ })).toHaveLength(1);
});
