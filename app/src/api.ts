// SPDX-License-Identifier: GPL-3.0-or-later
// Typed wrappers around the app's commands (app/src-tauri/src/commands.rs).
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { ApplyResult } from "./generated/ApplyResult";
import type { CalendarToolSettings } from "./generated/CalendarToolSettings";
import type { Layout } from "./generated/Layout";
import type { PlannedEvent } from "./generated/PlannedEvent";
import type { PlannerState } from "./generated/PlannerState";
import type { RenderInput } from "./generated/RenderInput";
import type { SourceStatus } from "./generated/SourceStatus";
import type { WeekView } from "./generated/WeekView";

export const api = {
  plannerState: () => invoke<PlannerState>("planner_state"),
  saveLayout: (layout: Layout) => invoke<void>("save_layout", { layout }),
  applyLayout: () => invoke<ApplyResult>("apply_layout"),
  /** Sets the saved layout as the wallpaper without moving icons or changing Windows' icon settings. */
  applyWithoutMovingIcons: () => invoke<void>("apply_without_moving_icons"),
  setStartAtSignIn: (on: boolean) => invoke<void>("set_start_at_sign_in", { on }),
  /** Saves a picture into Backlith's base folder; resolves to its path. */
  saveBasePicture: (bytes: Uint8Array, extension: string) => invoke<string>("save_base_picture", bytes, { headers: { "x-extension": extension } }),
  /** The last three background pictures, newest first. */
  recentPictures: () => invoke<string[]>("recent_pictures"),
  /** The URL the webview loads a local file from (the asset protocol). */
  assetUrl: (path: string) => convertFileSrc(path),
  putIconsBack: () => invoke<void>("put_icons_back"),
  /** Resolves to false when there was no picture to put back and Windows' plain background was shown instead. */
  restoreWallpaper: () => invoke<boolean>("restore_wallpaper"),
  /** Leaves the wallpaper as it is until `resume`; the tray's Pause item follows both. */
  pause: () => invoke<void>("pause"),
  resume: () => invoke<void>("resume"),
  /** Calls `handler` when Backlith pauses or resumes, from the tray or by itself. */
  onPausedChanged: (handler: () => void) => listen("paused-changed", handler),
  /** Calls `handler` when the tray asks an open planner for a new event. One that isn't open yet opens at `#new-event`. */
  onNewEvent: (handler: () => void) => listen("new-event", handler),
  /** Calls `handler` when the wallpaper starts being drawn again. */
  onDrawing: (handler: () => void) => listen("drawing", handler),
  /** Calls `handler` when it is on the desktop, or with why it can't be. */
  onDrawn: (handler: (problem: string | null) => void) => listen<string | null>("drawn", (e) => handler(e.payload)),
  /** Calls `handler` when the user closes the planner; it returns true to keep the window open. */
  onCloseRequested: (handler: () => boolean) => getCurrentWindow().onCloseRequested((e) => (handler() ? e.preventDefault() : undefined)),
  /** Closes the planner without asking again. */
  closeWindow: () => getCurrentWindow().destroy(),
  /** Opens the page where a calendar's link is, in the user's own browser. */
  openCalendarPage: (page: "google" | "outlook") => invoke<void>("open_calendar_page", { page }),
  addLink: (name: string, color: string, url: string) => invoke<SourceStatus>("add_link", { name, color, url }),
  /** Rejects with an UploadError. */
  upload: (fileName: string, bytes: Uint8Array, replace: boolean) => invoke<SourceStatus>("upload", { fileName, bytes: Array.from(bytes), replace }),
  updateSource: (id: string, name: string, color: string, enabled: boolean) => invoke<void>("update_source", { id, name, color, enabled }),
  removeSource: (id: string) => invoke<void>("remove_source", { id }),
  llmPrompt: () => invoke<string>("llm_prompt"),
  renderInput: () => invoke<RenderInput>("render_input"),
  /** The days shown with these calendar settings, without saving them: around the day `on`, or without one, as on the desktop. */
  previewWeek: (settings: CalendarToolSettings, on: string | null) => invoke<WeekView>("preview_week", { settings, on }),
  /** Replaces the events of one of Backlith's own calendars, or without one, "My events". Rejects with the schedule checker's errors, one per line. */
  savePlannedEvents: (calendar: string | null, events: PlannedEvent[]) => invoke<void>("save_planned_events", { calendar, events }),
};

export type Api = typeof api;
