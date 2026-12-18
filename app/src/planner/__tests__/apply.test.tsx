// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import { Planner } from "../Planner";
import { plannerState } from "./fixture";

function fakeApi(autoArrange: boolean, alignToGrid = autoArrange) {
  const calls: string[] = [];
  const state = { ...plannerState(), autoArrange, alignToGrid };
  const api = {
    plannerState: vi.fn(async () => state),
    saveLayout: vi.fn(async () => {
      calls.push("save");
    }),
    applyLayout: vi.fn(async () => {
      calls.push("apply");
      return { moved: 8, overflow: [] };
    }),
    applyWithoutMovingIcons: vi.fn(async () => {
      calls.push("wallpaper only");
    }),
  } as unknown as Api;
  return { api, calls };
}

test("first apply asks about auto arrange", async () => {
  const { api, calls } = fakeApi(true);
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(screen.getByText("Backlith will turn off “Auto arrange icons” and “Align icons to grid” so your icons stay exactly in their zones.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByText("Moved 8 icons.")).toBeInTheDocument();
  expect(calls).toEqual(["save", "apply"]);
});

test("cancel leaves everything alone", async () => {
  const { api, calls } = fakeApi(true);
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(calls).toEqual([]);
});

test("later applies go straight through", async () => {
  const { api, calls } = fakeApi(false);
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(await screen.findByText("Moved 8 icons.")).toBeInTheDocument();
  expect(calls).toEqual(["save", "apply"]);
});

test("keeping auto arrange still saves the layout", async () => {
  const { api, calls } = fakeApi(true);
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  fireEvent.click(screen.getByRole("button", { name: "Save without moving icons" }));
  // It still sets the wallpaper (critique F1: it used to set nothing).
  expect(await screen.findByText("Your new wallpaper is set. Your icons were not moved, so they may cover your tools.")).toBeInTheDocument();
  expect(calls).toEqual(["save", "wallpaper only"]);
});

test("grid alignment alone is asked about too, by its own name", async () => {
  const { api, calls } = fakeApi(false, true);
  render(<Planner api={api} locale="en-GB" />);
  fireEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(screen.getByRole("heading", { name: "Turn off Align icons to grid?" })).toBeInTheDocument();
  expect(screen.getByText("Backlith will turn off “Align icons to grid” so your icons stay exactly in their zones.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByText("Moved 8 icons.")).toBeInTheDocument();
  expect(calls).toEqual(["save", "apply"]);
});
