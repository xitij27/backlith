# Developing Backlith

How to build, test and run Backlith from source. For what it is and how to use it, see the [README](../README.md). The decisions behind the code, and everything learned while building it, are in [`decisions.md`](decisions.md).

Backlith is developed on Ubuntu and in WSL on Windows. Windows builds are cross-compiled with [cargo-xwin](https://github.com/rust-cross/cargo-xwin).

## Ubuntu

Set-up, once:

```bash
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
cd app && pnpm install
```

Checks:

```bash
cargo test --workspace        # Rust; also regenerates app/src/generated
cd app && pnpm test           # interface tests
cd app && pnpm build          # type-check and build the interface
```

`cd app && pnpm tauri dev` runs the app against a pretend desktop. That's only for development: the real behaviour can only be checked on Windows.

The interface tests use `app/src/render/__tests__/mockup-week.json`, which is made by `cargo run -p backlith-core --example mockup_render_input > app/src/render/__tests__/mockup-week.json`.

## WSL on Windows

Programs started from WSL run in the signed-in Windows session, so Windows tests and the app run straight from WSL.

Set-up, once, on top of the Ubuntu set-up:

```bash
sudo apt install -y clang lld llvm nsis
rustup target add x86_64-pc-windows-msvc aarch64-pc-windows-msvc
cargo install --locked cargo-xwin
corepack enable --install-directory ~/.local/bin pnpm && corepack install -g pnpm@10
```

Checks and the installers:

```bash
# Rust tests, run on Windows. WSLENV passes the types' export folder to Windows;
# the runner override runs the .exe directly instead of under wine.
WSLENV=TS_RS_EXPORT_DIR/p CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUNNER=env \
  cargo xwin test --target x86_64-pc-windows-msvc --workspace
cd app && pnpm tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc    # or aarch64-pc-windows-msvc
```

The installers land in `target/<target>/release/bundle/nsis/`.

Tests that change the real desktop are `#[ignore]`d. They move an icon, set the wallpaper, write a `Run` value, create a Desktop file (and put each back) or show a notification. Run them only when the desktop's owner agrees:

```bash
WSLENV=TS_RS_EXPORT_DIR/p CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUNNER=env \
  cargo xwin test --target x86_64-pc-windows-msvc -p backlith-app --test windows_desktop -- --ignored --test-threads=1
```

Running a debug build on Windows:

```bash
cd app && pnpm build && cd ..        # the interface, embedded into the exe
touch app/src-tauri/src/lib.rs       # make sure the new interface is embedded
cargo xwin build --target x86_64-pc-windows-msvc -p backlith-app --features tauri/custom-protocol --bin backlith
# copy target/x86_64-pc-windows-msvc/debug/backlith.exe to a Windows folder and run it from there
```

Without `--features tauri/custom-protocol`, a build outside `tauri build` loads the interface from the dev server (`localhost:1420`). The debug build keeps a console, so its errors are visible, and it never touches the `Run` key.

Things that catch people out:
- WSL passes environment variables to Windows programs only when `WSLENV` names them.
- A Windows program run inside a shell `while read` loop swallows the loop's input; give it `</dev/null`.
- Don't run `cargo fmt`: the code isn't laid out by rustfmt's defaults.

## Windows probes

Small tools in `app/src-tauri/examples/`, built the same way (`--example <name>`; `render_capture` needs `--features tauri/custom-protocol`):

| Probe | What it does |
|---|---|
| `desktop_probe` | Prints the screen, work area, scale, Auto arrange, grid alignment, grid spacing and every icon with its position. Changes nothing. `desktop_probe move <id> <x> <y>` moves one icon; `desktop_probe align on\|off` sets "Align icons to grid". |
| `wallpaper_probe` | Prints the wallpaper file. `wallpaper_probe set <file>` sets it. |
| `render_capture` | Draws a render input into a PNG in a hidden WebView2 window and prints how long it took. |

## Tests

| Tests | Linux | Windows |
|---|---|---|
| `backlith-core` | yes | yes (one test is Unix-only) |
| `backlith-sources` | yes | yes (the secret store is Credential Manager there) |
| `backlith-app` unit tests | yes | yes |
| `backlith-app` `tests/windows_desktop.rs` (the real desktop) | — | on a real PC only; the changing ones are `#[ignore]`d |
| `backlith-app` `tests/agents.rs` (the exe with `--mcp`, the pipe, and a pretend desktop) | — | yes, in CI too |
| Interface (`pnpm test`) | yes | — |

## Trying the agent tools

`backlith.exe --mcp` is an MCP server on standard input and output (`app/src-tauri/src/agents.rs`). It passes each tool call to the Backlith in the tray through a named pipe. To see whether a real agent app connects, without touching your own settings:

```bash
export CLAUDE_CONFIG_DIR=$(mktemp -d)
claude mcp add --scope user backlith -- "$PWD/target/x86_64-pc-windows-msvc/debug/backlith.exe" --mcp
claude mcp get backlith        # "Connected"
```

Connected means that it answers and lists its tools. The tools themselves need a Backlith of this version running; without one they say so.

## Continuous integration

[CI](../.github/workflows/ci.yml) runs on every push and pull request:
- **Linux job:** runs the Rust and interface tests, and builds the interface.
- **Windows job:** runs the Rust tests natively, and builds the x64 and ARM64 installers as artifacts.

The tests that need a signed-in desktop run only on a real PC. Each release is checked by hand with the [Windows release checklist](windows-checklist.md).

## Releasing

Publishing a release updates every installed copy within a day, so the checklist runs before publishing.

1. Set the version in `Cargo.toml` (workspace), `app/package.json` and `app/src-tauri/tauri.conf.json`, and add the version's entry to [`CHANGELOG.md`](../CHANGELOG.md). When little is new, only the last number goes up (1.6.0 to 1.6.1).
2. Tag `v<version>` and push the tag. The [release workflow](../.github/workflows/release.yml) builds both installers, signs them for the updater, and puts them with `latest.json` and their SHA-256 on a **draft** GitHub Release.
3. Run the [release checklist](windows-checklist.md) on the draft's x64 installer.
4. Write the notes and publish the draft. Installed copies pick it up at their next check: a minute after start-up, then daily.

The updater's signing key isn't in the repository. The workflow reads it from the repository secrets `TAURI_SIGNING_PRIVATE_KEY` (the key file's contents) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`; the author keeps the key itself (see "Automatic updates" in [`decisions.md`](decisions.md)). Losing it means installed copies can't update any more. To build a signed installer locally, set those two variables and add `--config src-tauri/tauri.release.conf.json` to `pnpm tauri build`.

## The README screenshot

`docs/images/wallpaper.png` is the mockup week and one of each component, drawn by the real renderer and staged as a Windows 11 desktop (landscape base picture, icons in the zone, taskbar) by `app/readme-shot.html`. That page is dev-only and not in the build. To redo it from WSL, run `pnpm dev` in `app/`, then:

```bash
"/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --hide-scrollbars \
  --user-data-dir='C:\Temp\edge-shot' --force-device-scale-factor=1 --window-size=1920,1080 \
  --virtual-time-budget=8000 --screenshot="$(wslpath -w docs/images/wallpaper.png)" \
  http://localhost:1420/readme-shot.html
```

Windows' Edge supplies the real Segoe UI and Segoe Fluent Icons fonts the taskbar and icon labels use. A Chromium on Linux does as well, if the page gets the two from `/mnt/c/Windows/Fonts` by `@font-face`; the picture of 29 December 2026 was made that way.

## Project layout

| Folder | What it is |
|---|---|
| `crates/backlith-core` | Pure logic with no I/O: the week and busy sums, reading ICS, the schedule format, layouts, icon zones, settings and redraw timing. |
| `crates/backlith-sources` | Fetching calendar links with a cache, and the secret store that keeps links out of every file. |
| `app/src-tauri` | The Tauri app: `AppCore` (all command logic), the tray, the planner window, the timers, the wallpaper renderer (`render.rs`), the tools for AI agents (`agents.rs`), and the `Desktop` trait with the real Windows desktop (`desktop/windows.rs`) and a pretend one for Linux. `examples/` holds the Windows probes, `tests/` the real-desktop tests, `windows/hooks.nsh` the installer's hooks. |
| `app/src/render` | The wallpaper in React: base, zone panels, boards, and the three calendar styles. |
| `app/src/planner` | The planner window. |
| `app/src/generated` | TypeScript types generated from the Rust types by `ts-rs`. Don't edit by hand. |
| `schemas/` | The schedule format's JSON Schema and an example. |
| `docs/` | Decisions, the design and plans, the release checklist, mockups and this guide. |

## Code rules

- Start every new source file with `SPDX-License-Identifier: GPL-3.0-or-later` as a comment.
- Only bring in code and dependencies under a GPL-3.0-compatible licence (MIT, BSD, Apache-2.0, MPL-2.0, ISC, GPL-3.0).
- Calendar links and tokens never go into the repository, a file, a log or the wallpaper.
- Record decisions and findings in [`decisions.md`](decisions.md) with the work that produced them.
