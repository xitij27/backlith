// SPDX-License-Identifier: GPL-3.0-or-later
//! One background task. Every 15 minutes it fetches calendar links. As each
//! minute starts, and at once after any change, it shows the reminders that came due and asks whether the
//! wallpaper is due a redraw; on Windows it then draws the picture and sets it. It also notices a change of
//! screen, scaling or icon size (Windows rearranges icons then) and waking from sleep.

use std::sync::Arc;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter};

use crate::core::AppCore;

const FETCH_EVERY: Duration = Duration::from_secs(15 * 60);
const TICK_EVERY: Duration = Duration::from_secs(60);

pub fn spawn(app: AppHandle, core: Arc<AppCore>) {
    tauri::async_runtime::spawn(async move {
        let mut last_fetch: Option<Instant> = None;
        let mut last_display = core.display().ok();
        let mut last_tick = chrono::Local::now().naive_local();
        loop {
            let now = chrono::Local::now().naive_local();
            // First: fetching can take a while.
            core.remind(now);
            // shortcut: display and icon size changes and wake are noticed by polling each minute, so they
            // can take up to a minute; listen for WM_DISPLAYCHANGE/WM_POWERBROADCAST if that's too slow.
            let display = core.display().ok();
            if display.is_some() && display != last_display {
                last_display = display;
                core.mark_dirty();
                crate::place_icons(&app, &core);
            }
            // The clock jumped past two ticks: the PC was asleep.
            if now - last_tick > chrono::Duration::from_std(TICK_EVERY * 2).unwrap_or_default() {
                core.mark_dirty();
            }
            last_tick = now;
            if last_fetch.is_none_or(|t| t.elapsed() >= FETCH_EVERY) {
                core.refresh_links(now).await;
                last_fetch = Some(Instant::now());
            }
            if let Some(input) = core.tick(now) {
                // An open planner says that a change is on its way, and then that it is there.
                let _ = app.emit_to("planner", "drawing", ());
                #[cfg(windows)]
                let problem = redraw(&app, &core, &input).await;
                #[cfg(not(windows))]
                let problem = { let _ = input; None::<String> };
                let _ = app.emit_to("planner", "drawn", problem);
            }
            // Until the next minute starts, so reminders are on time. A change (in the planner, or new calendar data) wakes this at once.
            let second = chrono::Timelike::second(&chrono::Local::now());
            core.wait_for_change(TICK_EVERY - Duration::from_secs(second.into())).await;
        }
    });
}

/// Returns why the wallpaper could not be drawn, if so.
#[cfg(windows)]
async fn redraw(app: &AppHandle, core: &AppCore, input: &backlith_core::RenderInput) -> Option<String> {
    use crate::core::WallpaperOutcome;
    let base = core.base_image();
    let picture = crate::render::draw(app, input, base.as_deref(), core.data_dir()).await;
    match picture.map_err(|e| e.to_string()).and_then(|png| core.show_picture(input.clone(), png)) {
        Ok(WallpaperOutcome::Replaced) => crate::show_paused(app, "Backlith paused: the wallpaper was changed outside Backlith"),
        Ok(_) => {}
        Err(e) => {
            eprintln!("Backlith could not redraw: {e}");
            return Some(e);
        }
    }
    None
}
