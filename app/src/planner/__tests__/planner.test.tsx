// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  fireEvent.click(screen.getByRole("tab", { name: "Style" }));
  expect(screen.getByRole("radio", { name: "Load skyline" })).toBeChecked();
});

test("the planner can put icons back and restore the old wallpaper", async () => {
  const api = fakeApi();
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  openMenu("Undo");
  fireEvent.click(screen.getByRole("menuitem", { name: "Put my icons back" }));
  expect(await screen.findByText("Your icons are back where they were.")).toBeInTheDocument();
  expect(api.putIconsBack).toHaveBeenCalled();
  openMenu("Undo");
  fireEvent.click(screen.getByRole("menuitem", { name: "Restore my old wallpaper" }));
  expect(await screen.findByText("Your old wallpaper is back. Backlith is paused until you resume it from the tray.")).toBeInTheDocument();
});

test("undo errors are shown", async () => {
  const api = fakeApi({ putIconsBack: vi.fn(async () => Promise.reject("Backlith hasn't changed anything yet, so there is nothing to put back.")) });
  render(<Planner api={api} locale="en-GB" />);
  await screen.findByRole("tab", { name: "Style" });
  openMenu("Undo");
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
  expect(await screen.findByText("Moved 3 icons.")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Your desktop" })).toBeInTheDocument();
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("the setup can be skipped", async () => {
  render(<Planner api={fakeApi({ plannerState: vi.fn(async () => ({ ...plannerState(), firstRun: true })) })} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Skip setup" }));
  expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
  expect(screen.getByRole("tablist", { name: "Planner sections" })).toBeInTheDocument();
});

test("the Events tab swaps the screen preview for the week grid", async () => {
  const api = fakeApi({ eventsWeek: vi.fn(async () => plannerState().week), plannedEvents: vi.fn(async () => []) });
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("tab", { name: "Events" }));
  expect(screen.getByRole("heading", { name: "Add your own events" })).toBeInTheDocument();
  expect(await screen.findAllByTestId("plan-day")).toHaveLength(7);
  expect(screen.queryByTestId("frame-zone-1")).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: "Layout" }));
  expect(screen.getByTestId("frame-zone-1")).toBeInTheDocument();
});
