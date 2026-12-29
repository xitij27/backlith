// SPDX-License-Identifier: GPL-3.0-or-later
//! The Backlith app: the tray, the planner window and the timers, around
//! [`core::AppCore`].

pub mod agents;
pub mod commands;
pub mod core;
pub mod desktop;
#[cfg(windows)]
pub mod render;
pub mod timers;
pub mod updates;

use std::sync::Arc;

use backlith_sources::{KeyringStore, SecretStore};
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

use crate::core::AppCore;
#[cfg(not(windows))]
use crate::desktop::fake::FakeDesktop;
use crate::desktop::Desktop;

/// WebView2's flags for every Backlith window: wry's defaults, which setting
/// flags replaces, and the GPU off, which spike 1 found halves the time to
/// draw and cuts memory by about 60% (docs/decisions.md).
pub const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-gpu";

/// Opens the planner, or brings it forward, from a thread of its own. Made right
/// here, in answer to the tray or a second start, its window could be made in the
/// middle of making the one that draws the wallpaper, and WebView2 then waits for
/// ever, with all of Backlith (see `WebviewWindowBuilder::new` on event handlers).
/// With `new_event`, it opens with the box for one.
pub fn open_planner(app: &AppHandle, new_event: bool) {
    let app = app.clone();
    std::thread::spawn(move || {
        // One at a time: a double click on the tray icon would otherwise make two windows at once.
        static OPENING: std::sync::Mutex<()> = std::sync::Mutex::new(());
        let _opening = OPENING.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        if let Err(e) = show_planner(&app, new_event) {
            eprintln!("Backlith could not open the planner: {e}");
        }
    });
}

/// Closing the planner destroys its window, so its web engine is not kept running.
fn show_planner(app: &AppHandle, new_event: bool) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window("planner") {
        // Minimized, it would stay so: only then can it take the focus.
        window.unminimize()?;
        window.show()?;
        window.set_focus()?;
        if new_event {
            app.emit_to("planner", "new-event", ())?;
        }
        return Ok(());
    }
    let page = if new_event { "index.html#new-event" } else { "index.html" };
    WebviewWindowBuilder::new(app, "planner", WebviewUrl::App(page.into()))
        .title(format!("Backlith planner {}", app.package_info().version))
        .center()
        .inner_size(1280.0, 820.0)
        .min_inner_size(900.0, 600.0)
        .additional_browser_args(BROWSER_ARGS)
        // Otherwise a calendar file dropped on the page never reaches it.
        .disable_drag_drop_handler()
        .build()?;
    Ok(())
}

/// The tray's Pause item, kept so Backlith can tick it when it pauses itself.
struct PauseItem(CheckMenuItem<tauri::Wry>);

/// Whether the tray's tooltip is showing an overflow notice, so it can be
/// cleared once everything fits again.
struct OverflowShown(std::sync::Mutex<bool>);

/// Puts icons into their zones and shows in the tray which don't fit.
/// Runs at start-up, after a desktop change and after a scaling change.
pub fn place_icons(app: &AppHandle, core: &AppCore) {
    show_placed(app, core, core.keep_icons_in_zones());
}

fn show_placed(app: &AppHandle, core: &AppCore, placed: Result<backlith_core::IconPlan, String>) {
    let plan = match placed {
        Ok(plan) => plan,
        Err(e) => return eprintln!("Backlith could not place icons: {e}"),
    };
    let notice = core.overflow_notice(&plan.overflow);
    let (Some(tray), Some(shown)) = (app.tray_by_id("backlith"), app.try_state::<OverflowShown>()) else { return };
    let mut shown = shown.0.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    match notice {
        Some(text) => {
            let _ = tray.set_tooltip(Some(text));
            *shown = true;
        }
        None if *shown => {
            let _ = tray.set_tooltip(Some("Backlith"));
            *shown = false;
        }
        None => {}
    }
}

/// Tells an open planner that Backlith paused or resumed, so its paused bar
/// shows or goes without the window being reopened.
fn tell_planner_paused(app: &AppHandle) {
    let _ = app.emit_to("planner", "paused-changed", ());
}

/// Shows in the tray that Backlith is running again, after the planner resumed it.
pub fn show_resumed(app: &AppHandle) {
    tell_planner_paused(app);
    if let Some(item) = app.try_state::<PauseItem>() {
        let _ = item.0.set_checked(false);
    }
    if let Some(tray) = app.tray_by_id("backlith") {
        let _ = tray.set_tooltip(Some("Backlith"));
    }
}

/// Shows in the tray that Backlith has paused itself, and why.
pub fn show_paused(app: &AppHandle, why: &str) {
    tell_planner_paused(app);
    if let Some(item) = app.try_state::<PauseItem>() {
        let _ = item.0.set_checked(true);
    }
    if let Some(tray) = app.tray_by_id("backlith") {
        let _ = tray.set_tooltip(Some(why));
    }
}

fn build_tray(app: &AppHandle, core: Arc<AppCore>, paused: bool) -> tauri::Result<()> {
    let item = |id: &str, label: &str| MenuItem::with_id(app, id, label, true, None::<&str>);
    let pause = CheckMenuItem::with_id(app, "pause", "Pause", true, paused, None::<&str>)?;
    app.manage(PauseItem(pause.clone()));
    let update = item("update", "Check for updates")?;
    app.manage(updates::UpdateItem(update.clone()));
    let menu = Menu::with_items(
        app,
        &[
            // Shows which version is running, so a finished update can be seen.
            &MenuItem::with_id(app, "version", format!("Backlith {}", app.package_info().version), false, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &item("open", "Open planner")?,
            &item("event", "New event")?,
            &item("redraw", "Redraw now")?,
            &pause,
            &PredefinedMenuItem::separator(app)?,
            &item("icons", "Put my icons back")?,
            &item("wallpaper", "Restore my old wallpaper")?,
            &PredefinedMenuItem::separator(app)?,
            &update,
            &item("quit", "Quit")?,
        ],
    )?;
    let icon = app.default_window_icon().cloned().ok_or_else(|| tauri::Error::AssetNotFound("app icon".into()))?;
    TrayIconBuilder::with_id("backlith")
        .icon(icon)
        .tooltip("Backlith")
        .menu(&menu)
        // A click opens the planner, and a right click the menu, as for other apps in the tray.
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                open_planner(tray.app_handle(), false);
            }
        })
        .on_menu_event(move |app, event| {
            let report = |r: Result<(), String>| {
                if let Err(e) = r {
                    eprintln!("Backlith: {e}");
                }
            };
            match event.id().as_ref() {
                "open" => open_planner(app, false),
                "event" => open_planner(app, true),
                "redraw" => core.mark_dirty(),
                "pause" => {
                    let paused = core.toggle_pause();
                    if !paused {
                        // Zones can have moved meanwhile, and their icons go with them.
                        place_icons(app, &core);
                    }
                    let _ = pause.set_checked(paused);
                    tell_planner_paused(app);
                    if let Some(tray) = app.tray_by_id("backlith") {
                        let _ = tray.set_tooltip(Some("Backlith"));
                    }
                }
                "icons" => report(core.put_icons_back()),
                "wallpaper" => match core.restore_wallpaper() {
                    // Restoring pauses Backlith: show it in the menu.
                    Ok(_) => {
                        let _ = pause.set_checked(true);
                        tell_planner_paused(app);
                    }
                    Err(e) => eprintln!("Backlith: {e}"),
                },
                "update" => updates::check_now(app),
                "quit" => app.exit(0),
                _ => {}
            }
        })
        .build(app)?;
    Ok(())
}

pub fn run() {
    // An AI agent's app starts `backlith.exe --mcp` to talk to the Backlith in the tray.
    if std::env::args().any(|a| a == "--mcp") {
        return agents::serve_stdio();
    }
    let data_dir = dirs::data_dir().unwrap_or_else(std::env::temp_dir).join("Backlith");
    #[cfg(windows)]
    let desktop: Arc<dyn Desktop> = match crate::desktop::windows::WindowsDesktop::new() {
        Ok(d) => Arc::new(d),
        Err(e) => {
            eprintln!("Backlith could not reach the desktop: {e}");
            std::process::exit(1);
        }
    };
    #[cfg(not(windows))]
    let desktop: Arc<dyn Desktop> = Arc::new(FakeDesktop::new(None));
    let secrets: Arc<dyn SecretStore> = Arc::new(KeyringStore);
    let core = match AppCore::new(desktop, secrets, data_dir) {
        Ok(core) => Arc::new(core),
        Err(e) => {
            eprintln!("Backlith could not start: {e}");
            std::process::exit(1);
        }
    };
    // The uninstaller runs `--forget-links` when the user asks it to delete Backlith's data:
    // calendar links live in the password store, not in the data folder it removes.
    if std::env::args().any(|a| a == "--forget-links") {
        if let Err(e) = core.forget_links() {
            eprintln!("Backlith could not delete its calendar links: {e}");
        }
        return;
    }
    // The uninstaller runs `backlith.exe --undo` when the user asks it to put things back.
    if std::env::args().any(|a| a == "--undo") {
        for (what, result) in [("icons", core.put_icons_back()), ("wallpaper", core.restore_wallpaper().map(|_| ()))] {
            if let Err(e) = result {
                eprintln!("Backlith could not put the {what} back: {e}");
            }
        }
        return;
    }
    let for_setup = core.clone();
    tauri::Builder::default()
        // First, so a second copy hands over before starting anything: it opens the planner here and exits.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| open_planner(app, false)))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(core)
        .invoke_handler(tauri::generate_handler![
            commands::planner_state,
            commands::save_layout,
            commands::apply_layout,
            commands::apply_without_moving_icons,
            commands::put_icons_back,
            commands::restore_wallpaper,
            commands::pause,
            commands::resume,
            commands::open_calendar_page,
            commands::add_link,
            commands::upload,
            commands::update_source,
            commands::remove_source,
            commands::llm_prompt,
            commands::render_input,
            commands::preview_week,
            commands::save_planned_events,
            commands::set_start_at_sign_in,
            commands::save_base_picture,
            commands::recent_pictures,
        ])
        .setup(move |app| {
            // Here, a second copy has already handed over to the running one.
            for_setup.adopt_files();
            let paused = for_setup.planner_state(chrono::Local::now().naive_local()).map(|s| s.settings.paused).unwrap_or(false);
            build_tray(app.handle(), for_setup.clone(), paused)?;
            app.manage(OverflowShown(std::sync::Mutex::new(false)));
            if let Err(e) = for_setup.sync_start_at_sign_in() {
                eprintln!("Backlith could not set start at sign-in: {e}");
            }
            // Icons go back into their zones at start-up, and whenever the desktop folders change or Explorer restarts.
            place_icons(app.handle(), &for_setup);
            #[cfg(windows)]
            {
                let (handle, core) = (app.handle().clone(), for_setup.clone());
                use crate::desktop::windows::DesktopChange;
                let watched = crate::desktop::windows::watch(move |change| match change {
                    DesktopChange::Files => place_icons(&handle, &core),
                    DesktopChange::ExplorerRestarted => {
                        // The new desktop can take a while to answer after Explorer's window is back.
                        let mut placed = core.after_explorer_restart();
                        for _ in 0..10 {
                            if placed.is_ok() {
                                break;
                            }
                            std::thread::sleep(std::time::Duration::from_secs(2));
                            placed = core.after_explorer_restart();
                        }
                        show_placed(&handle, &core, placed);
                    }
                });
                if let Err(e) = watched {
                    eprintln!("Backlith can't watch the desktop: {e}");
                }
            }
            if for_setup.is_first_run() {
                open_planner(app.handle(), false);
            }
            timers::spawn(app.handle().clone(), for_setup.clone());
            updates::spawn(app.handle().clone());
            #[cfg(windows)]
            {
                let (handle, core) = (app.handle().clone(), for_setup.clone());
                tauri::async_runtime::spawn(async move {
                    let planner_open = || handle.get_webview_window("planner").is_some();
                    if let Err(e) = agents::listen(&agents::pipe_name(), core, planner_open).await {
                        eprintln!("Backlith can't be reached by AI agents: {e}");
                    }
                });
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Backlith could not start")
        .run(|_app, event| {
            // Closing the planner must not quit Backlith: it lives in the tray.
            if let tauri::RunEvent::ExitRequested { code: None, api, .. } = event {
                api.prevent_exit();
            }
        });
}
