// SPDX-License-Identifier: GPL-3.0-or-later
//! The planner's commands: thin wrappers over [`AppCore`]. Their names are
//! what `app/src/api.ts` invokes.

use std::sync::Arc;

use backlith_core::{CalendarToolSettings, Layout, RenderInput, WeekView};
use chrono::NaiveDateTime;
use tauri::State;

use crate::core::{AppCore, ApplyResult, PlannedEvent, PlannerState, SourceStatus, UploadError};

type Core<'a> = State<'a, Arc<AppCore>>;

fn now() -> NaiveDateTime {
    chrono::Local::now().naive_local()
}

#[tauri::command]
pub fn planner_state(core: Core<'_>) -> Result<PlannerState, String> {
    core.planner_state(now()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn save_layout(core: Core<'_>, layout: Layout) -> Result<(), String> {
    core.save_layout(layout)
}

/// Applying resumes a pause; the tray's Pause item follows.
#[tauri::command]
pub fn apply_layout(app: tauri::AppHandle, core: Core<'_>) -> Result<ApplyResult, String> {
    let was_paused = core.is_paused();
    let result = core.apply_layout()?;
    if was_paused {
        crate::show_resumed(&app);
    }
    Ok(result)
}

#[tauri::command]
pub fn apply_without_moving_icons(app: tauri::AppHandle, core: Core<'_>) -> Result<(), String> {
    let was_paused = core.is_paused();
    core.apply_without_moving_icons()?;
    if was_paused {
        crate::show_resumed(&app);
    }
    Ok(())
}

/// The picture arrives as the raw request body (not a JSON number array),
/// with its file type in the `x-extension` header.
#[tauri::command]
pub fn save_base_picture(core: Core<'_>, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("The picture didn't arrive.".into());
    };
    let extension = request.headers().get("x-extension").and_then(|v| v.to_str().ok()).unwrap_or("");
    core.save_base_picture(extension, bytes).map(|p| p.display().to_string())
}

/// The last few background pictures, newest first, for choosing one again.
#[tauri::command]
pub fn recent_pictures(core: Core<'_>) -> Vec<String> {
    core.recent_pictures(3).iter().map(|p| p.display().to_string()).collect()
}

#[tauri::command]
pub fn set_start_at_sign_in(core: Core<'_>, on: bool) -> Result<(), String> {
    core.set_start_at_sign_in(on)
}

#[tauri::command]
pub fn put_icons_back(core: Core<'_>) -> Result<(), String> {
    core.put_icons_back()
}

/// Restoring pauses Backlith; the tray's Pause item shows it, as when the tray restores.
#[tauri::command]
/// True when the old picture came back; false when Windows' plain background did, as there was no picture.
pub fn restore_wallpaper(app: tauri::AppHandle, core: Core<'_>) -> Result<bool, String> {
    let picture = core.restore_wallpaper()?;
    crate::show_paused(&app, "Paused: your old wallpaper is back");
    Ok(picture)
}

#[tauri::command]
pub fn pause(app: tauri::AppHandle, core: Core<'_>) -> Result<(), String> {
    core.pause()?;
    crate::show_paused(&app, "Backlith");
    Ok(())
}

#[tauri::command]
pub fn resume(app: tauri::AppHandle, core: Core<'_>) -> Result<(), String> {
    core.resume()?;
    crate::show_resumed(&app);
    // Zones can have moved meanwhile, and their icons go with them.
    crate::place_icons(&app, &core);
    Ok(())
}

/// The page comes from this list, never from the planner: it opens in the user's browser.
#[tauri::command]
pub fn open_calendar_page(page: &str) -> Result<(), String> {
    let url = match page {
        "google" => "https://calendar.google.com/calendar/r/settings",
        "outlook" => "https://outlook.live.com/calendar/",
        _ => return Err(format!("There is no page called {page}.")),
    };
    #[cfg(windows)]
    crate::desktop::windows::open_in_browser(url).map_err(|e| e.to_string())?;
    #[cfg(not(windows))]
    eprintln!("Backlith would open {url}");
    Ok(())
}

#[tauri::command]
pub async fn add_link(core: Core<'_>, name: String, color: String, url: String) -> Result<SourceStatus, String> {
    core.add_link(name, color, url).await
}

#[tauri::command]
pub fn upload(core: Core<'_>, file_name: String, bytes: Vec<u8>, replace: bool) -> Result<SourceStatus, UploadError> {
    core.upload(file_name, bytes, replace)
}

#[tauri::command]
pub fn update_source(core: Core<'_>, id: String, name: String, color: String, enabled: bool) -> Result<(), String> {
    core.update_source(id, name, color, enabled)
}

#[tauri::command]
pub fn remove_source(core: Core<'_>, id: String) -> Result<(), String> {
    core.remove_source(id)
}

#[tauri::command]
pub fn llm_prompt(core: Core<'_>) -> String {
    core.llm_prompt()
}

#[tauri::command]
pub fn render_input(core: Core<'_>) -> Result<RenderInput, String> {
    core.render_input(now()).map_err(|e| e.to_string())
}

/// `ahead` (0 when left out) shows the days that many screens later, for Add events.
#[tauri::command]
pub fn preview_week(core: Core<'_>, settings: CalendarToolSettings, ahead: Option<u32>) -> WeekView {
    core.preview_week(now(), settings, ahead.unwrap_or(0))
}

#[tauri::command]
pub fn planned_events(core: Core<'_>) -> Vec<PlannedEvent> {
    core.planned_events()
}

#[tauri::command]
pub fn save_planned_events(core: Core<'_>, events: Vec<PlannedEvent>) -> Result<(), String> {
    core.save_planned_events(events)
}
