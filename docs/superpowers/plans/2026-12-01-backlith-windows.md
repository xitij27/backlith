# Backlith on Windows: implementation plan (plan 2 of 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Windows parts of Backlith v1: the real `Desktop` (icons, wallpaper, battery saver, lock state), drawing the wallpaper picture, the timers that redraw and keep icons in zones, start at sign-in, one copy at a time, the CSP, the per-user installer for x64 and ARM64, the Windows CI job and the manual checklist.

**Architecture:** Plan 1's structure stays. `app/src-tauri/src/desktop/windows.rs` implements the `Desktop` trait with the `windows` crate (MIT or Apache-2.0) and is compiled only under `cfg(windows)`. `lib.rs` picks it on Windows and `FakeDesktop` elsewhere. The renderer is chosen by spike 1. Everything is cross-compiled from WSL with cargo-xwin (decided 1 December 2026, see `docs/decisions.md`) and run from WSL, which reaches the signed-in desktop.

**Spec:** `docs/superpowers/specs/2026-11-22-backlith-v1-design.md`, mainly "When the wallpaper is redrawn", "Icon zones", "Tray, start-up and install" and "Risks, and the first spikes". Background: `docs/decisions.md`.

## Before you start (needs the author)

```bash
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev clang lld llvm nsis
```

Rust (rustup in the home folder), the `x86_64-pc-windows-msvc` target and cargo-xwin are already installed. Use `. ~/.cargo/env` and `corepack pnpm@10`.

## Rules for this plan

- **Ask before touching the author's real desktop.** Anything that moves icons, changes Auto arrange or sets the wallpaper on this PC is run only after the author says yes for that run. First save the state (icon positions, Auto arrange, wallpaper path), and restore it afterwards. Tests that change the desktop are `#[ignore]` and run by name.
- Read-only checks (listing icons, reading the wallpaper, screen size) need no asking.
- Windows code lives only in `desktop/windows.rs` and files marked `#[cfg(windows)]`. Linux builds and tests keep passing.
- Every new file starts with the SPDX line. New crates must have GPL-3.0-compatible licences.
- Calls Claude makes on the author's behalf go in `docs/decisions.md`, as in plan 1.

---

## Task 0: Cross-compiling works

- [x] `WSLENV=TS_RS_EXPORT_DIR/p CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUNNER=env cargo xwin test --target x86_64-pc-windows-msvc -p backlith-core -p backlith-sources`: the test binaries run on Windows through interop (the runner override stops cargo-xwin from using wine), and all pass. `backlith-core` done 1 December 2026. Record the time zone and keyring tests' behaviour on Windows (Credential Manager is the real store here).
- [x] `cargo xwin build --target x86_64-pc-windows-msvc -p backlith-app` builds. If aws-lc-sys fails, try its prebuilt NASM objects, then the ring provider (plan 1's note). Record what worked.
- [x] `cd app && corepack pnpm@10 tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis` gives an installer. Not installed yet.
- [x] README: a "Developing in WSL on Windows" section with these commands.

## Task 1: Spike 1, drawing the picture without a window

The render page: a `render.html` entry that draws `Wallpaper` at the screen's physical size from an input it's given.

- [x] **Headless Edge:** `msedge.exe --headless --disable-gpu --hide-scrollbars --window-size=1920,1080 --screenshot=out.png file:///…/render.html`. Check that fonts load from file URLs and that the page has finished drawing when the shot is taken (`--virtual-time-budget`).
- [x] **WebView2:** a hidden Tauri webview window plus `ICoreWebView2::CapturePreview` (PNG). Built and measured (`examples/render_capture.rs`).
- [x] For each one, measure the time to finish, peak memory (the whole process tree) and the result over 20 runs. Targets: under 3 s, under about 250 MB.
- [x] Choose (WebView2 in a hidden window, `--disable-gpu`). Write the numbers and the choice in `docs/decisions.md`.

## Task 2: Spike 2, icons through `IFolderView`

- [x] Read-only: find the desktop's folder view (`IShellWindows::FindWindowSW` with `SWC_DESKTOP`, then `IServiceProvider` → `IShellBrowser` → `IShellView` → `IFolderView2`), list items with their parsing names (full paths) and positions, the icon spacing and the Auto arrange flag. Compare with what Explorer shows.
- [x] With the author's yes: turn Auto arrange off (already off), move one icon, read it back, put it back, restore the flag.
- [x] With the author's yes: restart Explorer and check that positions survive.
- [x] Record the findings. Whether positions are physical pixels at other scalings moves to spike 4.

## Task 3: Spike 3, setting the wallpaper often

- [x] Set two pictures in turn through `IDesktopWallpaper::SetWallpaper`, ten times, while a screen recorder (not the author, at the author's request) measures each frame for a fade or flicker. Restore the old wallpaper.
- [x] It isn't distracting: a clean cut, no fade, no blank frame. Record it.

## Spike 4: scaling (done 2 December 2026, see `docs/decisions.md`)

- [x] At 125% and 150%: screen, work area, icon positions and spacing, and the picture. Scaling set back to 100% after.

## Task 4: The Windows `Desktop`

`desktop/windows.rs`, using what spikes 2 and 3 found:

- `screen`, `work_area`: the primary monitor (`MonitorFromPoint`, `GetMonitorInfoW`), in physical pixels; the process is per-monitor DPI aware.
- `icon_grid`: the folder view's spacing times the monitor's scale (spike 4: `GetSpacing` is unscaled, positions are physical).
- `list_icons`: `id` is the item's full parsing path, so the user's and the Public Desktop's "New folder" stay apart (plan 1's Review Focus 5).
- `auto_arrange` / `set_auto_arrange`: `FWF_AUTOARRANGE` through `IFolderView2::GetCurrentFolderFlags` / `SetCurrentFolderFlags`.
- `move_icons`: `SelectAndPositionItems` with `SVSI_POSITIONITEM`; fails with plan 1's message while Auto arrange is on.
- `current_wallpaper` / `set_wallpaper`: `IDesktopWallpaper` for the primary monitor.
- `battery_saver`: `GetSystemPowerStatus`, `SystemStatusFlag`.
- `session_locked`: whether the input desktop can be opened (`OpenInputDesktop`), or WTS session notifications.

COM runs on a thread of its own (STA) that owns the folder view; the trait's methods send it requests.

- [x] Read-only integration tests under `cfg(windows)`: the screen is non-zero, every listed icon has a path that exists, and the work area lies inside the screen.
- [x] `#[ignore]` tests that move one icon and put it back, and set the wallpaper and restore it; run them with the author's yes.
- [x] `lib.rs` picks `WindowsDesktop` on Windows.

## Task 5: Redraw and set the wallpaper

- [x] The renderer from Task 1 (a hidden WebView2 window, `--disable-gpu`, `CapturePreview`; see `examples/render_capture.rs`), called from `timers.rs` when `tick` returns a render input. It writes `wallpaper-a.png` / `wallpaper-b.png` in turn into the data folder. If the picture's bytes match the last one, it isn't set again.
- [x] Redraw every 15 minutes on battery saver, never while locked (already in `decide_redraw`; wire the real signals).
- [x] If the wallpaper is found replaced by something else, pause and say so in the tray.
- [x] Redraw after a change of resolution or scaling (`WM_DISPLAYCHANGE`, `WM_DPICHANGED`) and after wake (`WM_POWERBROADCAST` / `PBT_APMRESUMEAUTOMATIC`). After a scaling change, also put icons back into their zones: Windows rearranges them per scale (spike 4).

## Task 6: Keeping icons in their zones

- [x] Watch the user's Desktop and the Public Desktop with `SHChangeNotifyRegister`. A new item goes into the zone for new icons after a short delay (about 2 s).
- [x] At start-up and after Explorer restarts (the `TaskbarCreated` message), put icons back into their zones from Backlith's record.
- [x] A zone that overflows shows a tray notice ("3 icons don't fit in Downloads").

## Task 7: Start-up, one copy, CSP

- [x] Start at sign-in through the current user's `Run` key, with a setting to turn it off (`tauri-plugin-autostart` uses the `Run` key).
- [x] One copy at a time (`tauri-plugin-single-instance`). A second launch opens the planner.
- [x] A CSP for the planner and the render page, once Task 1 shows what they load.
- [x] No console window: the release build uses the Windows GUI subsystem (`windows_subsystem = "windows"`).

## Task 8: Installer and CI

- [ ] Tauri's NSIS bundle, per-user (`installMode: currentUser`), carrying the WebView2 bootstrapper. Builds for x64 and ARM64 (`aarch64-pc-windows-msvc`; check aws-lc-rs there).
- [ ] Uninstall offers to restore the old wallpaper and put the icons back (an NSIS hook that runs `backlith.exe --undo`).
- [ ] CI: a `windows-latest` job runs `cargo test` and builds both installers as artifacts.
- [ ] With the author's yes: install on this PC, run it, uninstall.

## Task 9: Checklist and measurements

- [ ] `docs/windows-checklist.md`: what the author checks by hand on each Windows release. The first run, Apply, the Auto arrange question, a new file landing in its zone, an Explorer restart, sleep and wake, locking, a change of scaling to 125% and 150% (spike 4), uninstalling, and Credential Manager with a very long link.
- [ ] Measure idle RAM and CPU of the tray process and one redraw's time and peak; compare with the spec's targets; record in `docs/decisions.md`.

## Progress (2 December 2026)

Done: task 0, spikes 1–4, task 4, task 5. Backlith has run for real on Windows (see `docs/decisions.md`, "First real run" and "Plan 2 so far").

Found while testing, to fold into the tasks below:
- Starting Backlith again should open the planner (task 7, one copy at a time); the author couldn't find it in the hidden tray icons.
- The planner window opened partly off the left edge of the screen.
- At 150% scaling the time-grid style clips short events and the narrow zone's label.
- Task 9's checklist: include "Align icons to grid" being turned off on Apply, and a look at a wallpaper swap.

## Not in this plan

The tablet (ARM64) run: it follows from Task 8's ARM64 installer when the author has the tablet at hand. Signing the installer: v1 is unsigned (spec).
