// SPDX-License-Identifier: GPL-3.0-or-later
//! Plan 2, spike 1, the WebView2 route: draw render.html in a window the
//! user doesn't see and save it with `CapturePreview`.
//! `render_capture <input.json> <out.png> <hidden|offscreen> [linger]`
//! With `linger` the window closes after the capture and the process stays
//! for 20 s, as the tray would, to see whether the web engine exits.
//! Build with `--features tauri/custom-protocol` so the page comes from the
//! bundle, not the dev server.

#[cfg(windows)]
use std::time::{Duration, Instant};

#[cfg(windows)]
fn main() -> anyhow::Result<()> {
    use tauri::{WebviewUrl, WebviewWindowBuilder};

    let start = Instant::now();
    let args: Vec<String> = std::env::args().skip(1).collect();
    let (input, out, mode, linger) = match args.as_slice() {
        [i, o, m] => (i, o, m, false),
        [i, o, m, l] if l == "linger" => (i, o, m, true),
        _ => anyhow::bail!("usage: render_capture <input.json> <out.png> <hidden|offscreen> [linger]"),
    };
    let script = format!("window.backlith = {{ input: {} }};", std::fs::read_to_string(input)?);
    let (out, offscreen) = (out.clone(), mode == "offscreen");
    tauri::Builder::default()
        .setup(move |app| {
            let builder = WebviewWindowBuilder::new(app, "render", WebviewUrl::App("render.html".into()))
                .inner_size(1920.0, 1080.0)
                .decorations(false)
                .skip_taskbar(true)
                .focused(false)
                .initialization_script(&script);
            // Extra Chromium flags for the test, on top of wry's defaults (which setting them replaces).
            let builder = match std::env::var("CAPTURE_ARGS") {
                Ok(extra) => builder.additional_browser_args(&format!("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection {extra}")),
                Err(_) => builder,
            };
            let builder = if offscreen { builder.position(-20000.0, -20000.0).visible(true) } else { builder.visible(false) };
            let window = builder.build()?;
            // The picture must match the screen's physical pixels at any scaling.
            window.set_size(tauri::PhysicalSize::new(1920u32, 1080u32))?;
            poll(window, out, start, linger);
            Ok(())
        })
        .build(tauri::generate_context!())?
        .run(|_, event| {
            // With `linger`, closing the window must not end the process.
            if let tauri::RunEvent::ExitRequested { code: None, api, .. } = event {
                api.prevent_exit();
            }
        });
    Ok(())
}

/// Asks the page every 20 ms whether it has drawn; once it has, captures.
#[cfg(windows)]
fn poll(window: tauri::WebviewWindow, out: String, start: Instant, linger: bool) {
    use webview2_com::ExecuteScriptCompletedHandler;
    use windows::core::HSTRING;

    let w = window.clone();
    let result = window.with_webview(move |pv| {
        let core = match unsafe { pv.controller().CoreWebView2() } {
            Ok(core) => core,
            Err(e) => return fail(&w, e),
        };
        let again = core.clone();
        let handler = ExecuteScriptCompletedHandler::create(Box::new(move |_, ready| {
            if ready == "true" {
                capture(again, w, out, start, linger);
            } else {
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(20));
                    poll(w, out, start, linger);
                });
            }
            Ok(())
        }));
        if let Err(e) = unsafe { core.ExecuteScript(&HSTRING::from("document.body?.dataset.ready === '1'"), &handler) } {
            eprintln!("capture failed: {e}");
        }
    });
    if let Err(e) = result {
        fail(&window, e);
    }
}

#[cfg(windows)]
fn capture(
    core: webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2,
    window: tauri::WebviewWindow,
    out: String,
    start: Instant,
    linger: bool,
) {
    use tauri::Manager;
    use webview2_com::CapturePreviewCompletedHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG;
    use windows::core::HSTRING;
    use windows::Win32::System::Com::{STGM_CREATE, STGM_WRITE};
    use windows::Win32::UI::Shell::SHCreateStreamOnFileEx;

    let stream = match unsafe { SHCreateStreamOnFileEx(&HSTRING::from(out.as_str()), (STGM_CREATE | STGM_WRITE).0, 0, true, None) } {
        Ok(s) => s,
        Err(e) => return fail(&window, e),
    };
    let keep = stream.clone(); // released once the PNG is written
    let w = window.clone();
    let done = CapturePreviewCompletedHandler::create(Box::new(move |result| {
        drop(keep);
        if let Err(e) = result {
            fail(&w, e);
            return Ok(());
        }
        println!("capture_ms={}", start.elapsed().as_millis());
        let app = w.app_handle().clone();
        if linger {
            let _ = w.destroy();
            println!("closed_ms={}", start.elapsed().as_millis());
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(20));
                app.exit(0);
            });
        } else {
            app.exit(0);
        }
        Ok(())
    }));
    if let Err(e) = unsafe { core.CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, &stream, &done) } {
        fail(&window, e);
    }
}

#[cfg(windows)]
fn fail(window: &tauri::WebviewWindow, e: impl std::fmt::Display) {
    use tauri::Manager;
    eprintln!("capture failed: {e}");
    window.app_handle().exit(1);
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Windows only.");
}
