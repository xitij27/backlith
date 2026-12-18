// SPDX-License-Identifier: GPL-3.0-or-later
//! Backlith updates itself from the latest GitHub Release: a minute after
//! start-up, then once a day. The update must be signed with the release key
//! (`plugins > updater > pubkey` in tauri.conf.json), or the plugin refuses it.

use std::time::Duration;

use tauri::{AppHandle, Manager};
use tauri_plugin_updater::UpdaterExt;

/// Starts the update checks. Debug builds never update, so a development
/// build isn't replaced by a release.
pub fn spawn(app: AppHandle) {
    if cfg!(debug_assertions) || !cfg!(windows) {
        return;
    }
    tauri::async_runtime::spawn(async move {
        // At sign-in the network may not be up yet.
        tokio::time::sleep(Duration::from_secs(60)).await;
        loop {
            if let Err(e) = update_once(&app).await {
                eprintln!("Backlith could not update: {e}");
            }
            tokio::time::sleep(Duration::from_secs(24 * 60 * 60)).await;
        }
    });
}

async fn update_once(app: &AppHandle) -> tauri_plugin_updater::Result<()> {
    let Some(update) = app.updater()?.check().await? else { return Ok(()) };
    let bytes = update.download(|_, _| {}, || {}).await?;
    // Installing quits Backlith: don't throw away a layout someone is editing. The next check tries again.
    if app.get_webview_window("planner").is_some() {
        return Ok(());
    }
    // On Windows this starts the installer quietly and exits; the installer starts the new version (`/R`).
    update.install(bytes)
}
