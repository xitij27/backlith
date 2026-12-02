# Changelog

Backlith's versions. 1.0.0 is the first release for Windows. Versions before it are milestones on the way. 0.1.0 to 0.3.0 were named afterwards and have no git tags, because their files still said 0.1.0; tags start at v0.4.0. The full story is in `docs/decisions.md`.

## 1.0.0 — first Windows release (not ready yet)

What's left before it:
- Untick "Start Backlith when I sign in" in the installed planner once and check the startup entry goes (part of task 8's install test).
- **Plan 2, task 8:**
  - a per-user installer for x64 and ARM64
  - uninstalling offers to put the icons and wallpaper back
  - a Windows CI job that runs the tests and builds both installers
  - installing, running and uninstalling it on the author's PC
- **Plan 2, task 9:**
  - the written checklist for checking a release by hand
  - measured memory, CPU and redraw time against the design's targets
- **Open problems from testing:**
  - at 150% scaling, short events and narrow zone labels are clipped
  - the planner shows no base picture, and there's no way to choose one

## 0.4.0 — 2 December 2026

- Starts at sign-in through the user's `Run` key, with a checkbox in the planner. Debug builds leave the registry alone.
- One copy at a time: starting Backlith again opens the planner.
- The planner opens centred on the screen.
- The planner and the wallpaper page have a CSP.
- Release builds have no console window.
- The planner's taskbar looks like Windows 11's (Start, search, app icons, tray and clock), so people who don't know the word recognise it.

## 0.3.0 — 2 December 2026 (`7775a03`)

- New desktop files go into the zone for new icons within about 2 s, and icons go back into their zones at start-up.
- After an Explorer restart, Backlith turns grid alignment and Auto arrange off again, as agreed at Apply, and puts the icons back.
- The tray says which icons don't fit ("3 icons don't fit in Downloads").

## 0.2.0 — 2 December 2026 (`b2da8d4`)

- The real Windows desktop: icons through `IFolderView2`, the wallpaper through `IDesktopWallpaper`, battery saver and lock state.
- The wallpaper is drawn in a hidden WebView2 window and set within a second of a change, then every 5 minutes. An identical picture isn't set again, and Backlith pauses if someone else replaces the wallpaper.
- Icons go back into their zones after a change of scaling.
- The planner shows the taskbar. Apply also turns off "Align icons to grid", after asking.
- Windows builds are cross-compiled in WSL.

## 0.1.0 — 23 November 2026 (`64cb078`)

- Plan 1: the calendar engine, reading ICS, the schedule format, layouts and icon zones, fetching calendar links, the three calendar styles, and the planner on a pretend desktop.
