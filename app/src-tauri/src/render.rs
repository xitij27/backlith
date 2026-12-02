// SPDX-License-Identifier: GPL-3.0-or-later
//! Draws the wallpaper picture: render.html in a hidden WebView2 window,
//! saved with `CapturePreview`. Chosen in spike 1 (docs/decisions.md):
//! about 0.5 s and 125 MB with the GPU off, and the engine exits once the
//! window is closed.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use backlith_core::RenderInput;
use tauri::{AppHandle, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const LABEL: &str = "render";
const GIVE_UP_AFTER: Duration = Duration::from_secs(30);

/// The URL the webview loads a local file from, through Tauri's asset
/// protocol (the same as the JavaScript `convertFileSrc` on Windows).
pub fn asset_url(path: &Path) -> String {
    let mut url = String::from("http://asset.localhost/");
    for b in path.to_string_lossy().bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')' => url.push(b as char),
            _ => url.push_str(&format!("%{b:02X}")),
        }
    }
    url
}

/// Draws `input` and returns the PNG's bytes.
pub async fn draw(app: &AppHandle, input: &RenderInput, base_image: Option<&Path>, data_dir: &Path) -> anyhow::Result<Vec<u8>> {
    let data = serde_json::json!({ "input": input, "baseImageUrl": base_image.map(asset_url) });
    let script = format!("window.backlith = {data};");
    let out = data_dir.join("render.png");
    // Its own WebView2 folder: the GPU-off flag must not clash with the planner's engine.
    let window = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("render.html".into()))
        .visible(false)
        .decorations(false)
        .skip_taskbar(true)
        .focused(false)
        .data_directory(data_dir.join("render-webview"))
        .additional_browser_args("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-gpu")
        .initialization_script(&script)
        .build()?;
    let (tx, rx) = tokio::sync::oneshot::channel();
    let done = std::sync::Arc::new(Mutex::new(Some(tx)));
    let result = async {
        window.set_size(PhysicalSize::new(input.screen.w as u32, input.screen.h as u32))?;
        poll(window.clone(), out.clone(), done);
        tokio::time::timeout(GIVE_UP_AFTER, rx).await.map_err(|_| anyhow::anyhow!("drawing the picture took longer than 30 s"))??
    }
    .await;
    let _ = window.destroy();
    result?;
    let bytes = std::fs::read(&out)?;
    let _ = std::fs::remove_file(&out);
    Ok(bytes)
}

type Done = std::sync::Arc<Mutex<Option<tokio::sync::oneshot::Sender<anyhow::Result<()>>>>>;

fn finish(done: &Done, result: anyhow::Result<()>) {
    if let Some(tx) = done.lock().unwrap_or_else(std::sync::PoisonError::into_inner).take() {
        let _ = tx.send(result);
    }
}

/// Asks the page every 20 ms whether it has drawn; once it has, captures.
fn poll(window: WebviewWindow, out: PathBuf, done: Done) {
    use webview2_com::ExecuteScriptCompletedHandler;
    use windows::core::HSTRING;

    let (w, d) = (window.clone(), done.clone());
    let result = window.with_webview(move |pv| {
        let core = match unsafe { pv.controller().CoreWebView2() } {
            Ok(core) => core,
            Err(e) => return finish(&d, Err(e.into())),
        };
        let again = core.clone();
        let d2 = d.clone();
        let handler = ExecuteScriptCompletedHandler::create(Box::new(move |_, ready| {
            if ready == "true" {
                capture(again, &out, d2);
            } else if d2.lock().map(|g| g.is_some()).unwrap_or(false) {
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(20));
                    poll(w, out, d2);
                });
            }
            Ok(())
        }));
        if let Err(e) = unsafe { core.ExecuteScript(&HSTRING::from("document.body?.dataset.ready === '1'"), &handler) } {
            finish(&d, Err(e.into()));
        }
    });
    if let Err(e) = result {
        finish(&done, Err(e.into()));
    }
}

fn capture(core: webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2, out: &Path, done: Done) {
    use webview2_com::CapturePreviewCompletedHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG;
    use windows::core::HSTRING;
    use windows::Win32::System::Com::{STGM_CREATE, STGM_WRITE};
    use windows::Win32::UI::Shell::SHCreateStreamOnFileEx;

    let stream = match unsafe { SHCreateStreamOnFileEx(&HSTRING::from(out.as_os_str()), (STGM_CREATE | STGM_WRITE).0, 0, true, None) } {
        Ok(s) => s,
        Err(e) => return finish(&done, Err(e.into())),
    };
    let keep = stream.clone(); // released once the PNG is written
    let d = done.clone();
    let handler = CapturePreviewCompletedHandler::create(Box::new(move |result| {
        drop(keep);
        finish(&d, result.map_err(Into::into));
        Ok(())
    }));
    if let Err(e) = unsafe { core.CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, &stream, &handler) } {
        finish(&done, Err(e.into()));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asset_urls_encode_like_convert_file_src() {
        assert_eq!(
            asset_url(Path::new(r"C:\Users\Kshitij\AppData\Roaming\Backlith\base\my pic.png")),
            "http://asset.localhost/C%3A%5CUsers%5CKshitij%5CAppData%5CRoaming%5CBacklith%5Cbase%5Cmy%20pic.png"
        );
    }
}
