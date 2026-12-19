// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import { Planner } from "../Planner";
import { plannerState } from "./fixture";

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
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.getByText("Not applied yet")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Calendars" }));
  fireEvent.click(screen.getByLabelText("Show Work · Outlook"));
  await waitFor(() => expect(api.plannerState).toHaveBeenCalledTimes(2));
  // The tab says it holds an unapplied change.
  fireEvent.click(screen.getByRole("tab", { name: "Style not applied yet" }));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
});

test("the planner can put icons back and restore the old wallpaper", async () => {
  const api = fakeApi();
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Put my icons back" }));
  expect(await screen.findByText(/^Your icons are back where they were\. Backlith leaves them there until you choose Place my icons/)).toBeInTheDocument();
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
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByText("Not applied yet")).toBeNull();
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
});

test("each tab opens at its top, and Add events puts the settings pane away until Layout & settings", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  const pane = document.getElementById("pane-content")!;
  pane.scrollTop = 500;
  fireEvent.click(screen.getByRole("tab", { name: "Style" }));
  expect(pane.scrollTop).toBe(0);
  fireEvent.click(screen.getByRole("button", { name: "Add events" }));
  expect(screen.queryByRole("tablist", { name: "Planner sections" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Layout & settings" }));
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("closing with unapplied changes asks first", async () => {
  let onClose: () => boolean = () => false;
  const api = fakeApi({
    onCloseRequested: vi.fn(async (h: () => boolean) => ((onClose = h), () => {})),
    closeWindow: vi.fn(async () => {}),
  });
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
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
  await screen.findByRole("tab", { name: "Style" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Put my icons back" }));
  expect(await screen.findByText("Backlith hasn't changed anything yet, so there is nothing to put back.")).toBeInTheDocument();
});

test("starting at sign-in is a ticked menu item that saves at once and reloads", async () => {
  const setStartAtSignIn = vi.fn(async () => {});
  const api = fakeApi({ setStartAtSignIn });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  openMenu("More options");
  const item = screen.getByRole("menuitemcheckbox", { name: "Start Backlith when I sign in to Windows" });
  expect(item).toHaveAttribute("aria-checked", "true");
  fireEvent.click(item);
  expect(setStartAtSignIn).toHaveBeenCalledWith(false);
  await waitFor(() => expect(api.plannerState).toHaveBeenCalledTimes(2));
});

test("selecting a block on the preview opens its settings", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.pointerDown(await screen.findByTestId("frame-zone-1"));
  expect(screen.getByRole("tab", { name: "Layout" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByLabelText("Zone name")).toHaveValue("Downloads");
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
  expect(screen.getByRole("heading", { name: "Add your calendars" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  for (const heading of ["Choose a style", "Arrange your screen", "Choose a background"]) {
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(await screen.findByText(/^Your wallpaper is set and keeps itself up to date\..*Moved 3 icons\.$/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Your desktop" })).toBeInTheDocument();
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("the setup can be skipped", async () => {
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => ({ ...plannerState(), firstRun: true })) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Skip setup" }));
  expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("setup's Next adds a pasted link instead of losing it, and says Skip with nothing to add", async () => {
  const state = { ...plannerState(), firstRun: true, autoArrange: false, alignToGrid: false };
  state.settings.calendars = [];
  const addLink = vi.fn(async () => ({ id: "x", ok: true, message: null, eventCount: 3 }));
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state), addLink })} locale="en-GB" />);
  expect(await screen.findByRole("button", { name: "Skip for now" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Calendar link"), { target: { value: "https://calendar.google.com/calendar/ical/x/basic.ics" } });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() => expect(addLink).toHaveBeenCalledWith("Google calendar", expect.any(String), "https://calendar.google.com/calendar/ical/x/basic.ics"));
  expect(await screen.findByRole("heading", { name: "Choose a style" })).toBeInTheDocument();
});

test("discarding can be undone, and an overlapping drop says why it went back", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(await screen.findByText("Your changes are back.")).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  // The Downloads zone dragged onto the calendar.
  const zone = screen.getByTestId("frame-zone-1");
  fireEvent.pointerDown(zone, { clientX: 10, clientY: 10, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerMove(zone, { clientX: 400, clientY: 10, pointerId: 1, pointerType: "mouse" });
  fireEvent.pointerUp(zone, { clientX: 400, clientY: 10, pointerId: 1, pointerType: "mouse" });
  expect(screen.getByText(/^Blocks can't overlap, so it went back/)).toBeInTheDocument();
});

test("clicking an icon selects the zone it is in", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const icon = await screen.findByTestId("icon-Projects");
  fireEvent.pointerDown(icon, { clientX: 5, clientY: 5, pointerId: 1, pointerType: "mouse", button: 0 });
  fireEvent.pointerUp(icon, { clientX: 5, clientY: 5, pointerId: 1, pointerType: "mouse" });
  expect(screen.getByRole("tab", { name: "Layout" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByLabelText("Zone name")).toHaveValue("Downloads");
});

test("when Backlith pauses by itself, an open planner shows it", async () => {
  let paused = false;
  let tell: () => void = () => {};
  const api = fakeApi({
    plannerState: vi.fn(async () => ({ ...plannerState(), settings: { ...plannerState().settings, paused } })),
    onPausedChanged: vi.fn(async (h: () => void) => ((tell = h), () => {})),
  });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  expect(screen.queryByText(/Backlith is paused/)).toBeNull();
  paused = true;
  await waitFor(() => expect(api.onPausedChanged).toHaveBeenCalled());
  act(() => tell());
  expect(await screen.findByText(/Backlith is paused/)).toBeInTheDocument();
});

test("tabs with unapplied changes are marked", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  expect(screen.queryByRole("img", { name: "not applied yet" })).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  const style = screen.getByRole("tab", { name: /^Style/ });
  expect(within(style).getByRole("img", { name: "not applied yet" })).toBeInTheDocument();
  expect(within(screen.getByRole("tab", { name: /^Layout/ })).queryByRole("img")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByRole("img", { name: "not applied yet" })).toBeNull();
});

test("restoring with no picture to put back says what happened", async () => {
  render(<Planner api={fakeApi({ restoreWallpaper: vi.fn(async () => false) })} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  openMenu("Restore");
  fireEvent.click(screen.getByRole("menuitem", { name: "Restore my old wallpaper" }));
  expect(await screen.findByText(/^Backlith had no picture to put back.*To use Spotlight again/)).toBeInTheDocument();
});

test("Ctrl+Z and Ctrl+Y step through layout edits, but not while typing", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.keyDown(window, { key: "y", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  fireEvent.click(screen.getByRole("tab", { name: /^Layout/ }));
  fireEvent.click(screen.getByRole("listbox", { name: "Icon zones" }).querySelector("[role=option]")!);
  fireEvent.keyDown(screen.getByLabelText("Zone name"), { key: "z", ctrlKey: true });
  fireEvent.click(screen.getByRole("tab", { name: /^Style/ }));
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

test("once icons were left alone, Apply doesn't ask again, and Layout offers to place them", async () => {
  const applyWithoutMovingIcons = vi.fn(async () => {});
  const state = { ...plannerState(), iconsLeftAlone: true, alignToGrid: true };
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state), applyWithoutMovingIcons, saveLayout: vi.fn(async () => {}) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() => expect(applyWithoutMovingIcons).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("tab", { name: /^Layout/ }));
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
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
  const skyline = screen.getByRole("radio", { name: "Load skyline" });
  fireEvent.click(skyline);
  skyline.focus();
  fireEvent.keyDown(skyline, { key: "z", ctrlKey: true });
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Redo layout change" }));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Undo layout change" }));
  expect(screen.getByRole("radio", { name: "Time grid" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Undo layout change" })).toBeDisabled();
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
  fireEvent.click(await screen.findByRole("tab", { name: "Style" }));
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
  fireEvent.click(screen.getByRole("button", { name: "Back to Calendars" }));
  expect(screen.getByRole("heading", { name: "Add your calendars" })).toBeInTheDocument();
});

test("the settings pane can step aside for a bigger preview", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Hide settings" }));
  expect(screen.queryByRole("tablist", { name: "Planner sections" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Show settings" }));
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("Apply is the accent button only when there is something to apply", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const apply = await screen.findByRole("button", { name: "Apply" });
  expect(apply).not.toHaveClass("accent");
  fireEvent.click(screen.getByRole("tab", { name: "Style" }));
  fireEvent.click(screen.getByRole("radio", { name: "Load skyline" }));
  expect(screen.getByRole("button", { name: "Apply" })).toHaveClass("accent");
});

test("keyboard focus on a block selects it without switching the pane", async () => {
  render(<Planner api={fakeApi()} locale="en-GB" />);
  const zone = await screen.findByTestId("frame-zone-1");
  act(() => zone.focus());
  expect(screen.getByRole("tab", { name: "Calendars" })).toHaveAttribute("aria-selected", "true");
});

test("step 1's skip isn't the main button, and the link comes first", async () => {
  const state = { ...plannerState(), firstRun: true };
  state.settings.calendars = [];
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => state) })} locale="en-GB" />);
  expect(await screen.findByRole("button", { name: "Skip for now" })).not.toHaveClass("accent");
  const link = screen.getByLabelText("Calendar link");
  const name = screen.getByLabelText("Name (optional)");
  expect(link.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText("Where do I find this link?").closest("details")).toHaveAttribute("open");
});
