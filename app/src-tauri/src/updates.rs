// SPDX-License-Identifier: GPL-3.0-or-later
//! Backlith updates itself from the latest GitHub Release: a minute after
//! start-up, then once a day, and whenever the tray's "Check for updates" is
//! chosen. The update must be signed with the release key
//! (`plugins > updater > pubkey` in tauri.conf.json), or the plugin refuses it.

use std::time::Duration;

use tauri::menu::MenuItem;
use tauri::{AppHandle, Manager, Wry};
use tauri_plugin_updater::UpdaterExt;

/// The tray's "Check for updates" item, whose label also says how the last check went.
pub struct UpdateItem(pub MenuItem<Wry>);

/// Starts the daily checks. Debug builds never update, so a development
/// build isn't replaced by a release.
pub fn spawn(app: AppHandle) {
    if cfg!(debug_assertions) || !cfg!(windows) {
        return;
    }
    tauri::async_runtime::spawn(async move {
        // At sign-in the network may not be up yet.
        tokio::time::sleep(Duration::from_secs(60)).await;
        loop {
            check(&app).await;
            tokio::time::sleep(Duration::from_secs(24 * 60 * 60)).await;
        }
    });
}

/// The tray's "Check for updates": checks straight away.
pub fn check_now(app: &AppHandle) {
    if cfg!(debug_assertions) || !cfg!(windows) {
        return show(app, "Updates are off in this build", true);
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move { check(&app).await });
}

async fn check(app: &AppHandle) {
    show(app, "Checking for updates…", false);
    let text = match update_once(app).await {
        Ok(None) => "Up to date · check again".to_string(),
        Ok(Some(version)) => format!("Close the planner to update to {version}"),
        Err(e) => {
            eprintln!("Backlith could not update: {e}");
            "Couldn't check for updates · try again".to_string()
        }
    };
    show(app, &text, true);
}

/// Installs a newer release, which quits Backlith. Returns the version it
/// held back because the planner is open.
async fn update_once(app: &AppHandle) -> tauri_plugin_updater::Result<Option<String>> {
    let Some(update) = app.updater()?.check().await? else { return Ok(None) };
    let bytes = update.download(|_, _| {}, || {}).await?;
    // Installing quits Backlith: don't throw away a layout someone is editing.
    if app.get_webview_window("planner").is_some() {
        return Ok(Some(update.version));
    }
    // On Windows this starts the installer quietly and exits; the installer starts the new version (`/R`).
    update.install(bytes)?;
    Ok(None)
}

fn show(app: &AppHandle, text: &str, enabled: bool) {
    if let Some(item) = app.try_state::<UpdateItem>() {
        let _ = item.0.set_text(text);
        let _ = item.0.set_enabled(enabled);
    }
}
