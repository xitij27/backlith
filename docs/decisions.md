# Research and decisions

Started on 22 November 2026. Add to this file whenever something is decided, found out or said by the author, and commit it with the work.

## The idea

Make the desktop background show the calendar: this week's events from all of the author's calendars, and how busy each day will be. The author wants it as the background, not as widgets: "As background, I won't need to worry too much about the placement." The app owns the layout. The author was open to widgets if they turned out better; they did not.

The scope grew the same day. In the author's words: "not just a calendar tool, but really something which improves the productiveness of your wallpaper in the background. Like, it could also hold other tools, not just calendar." So the project is a background that holds tools, and the calendar is the first of them. The data file and the page should be built so more tools can be added.

On 28 December 2026 it grew again, from a timetable to an everyday planner, with boards as the second tool: see "A planner, not only a timetable".

## What the author said

- It is mainly for Windows. The author's own machine runs Ubuntu.
- A local app running in the background, the way Deskflow does, is fine.
- A browser tab that has to stay open is not: people close tabs.
- Start with Windows, and with Lively as the host.
- "Calendar wallpaper" as a name "sounds so basic"; the author asked for something more exciting.
- Weekscape was not exciting enough either: "Come up with something modern, something futuristic." The author picked Holodesk from a list of suggestions.
- Holodesk had to go: holodesk.com is a whole company. The author wants a name nobody has used before, and will choose from Claude's recommendations.
- Chose Backlith.
- Asked for it to be pushed as a public GitHub repository under the MIT licence.
- After hearing how MIT and GPL differ, switched to GPL the same day: "we can keep ours as GPL license too".

## Name

**Backlith** (folder `backlith`), chosen by the author on 22 November 2026: back + lith, as in monolith. The monolith behind your windows. Holodesk was chosen before it and dropped the same day, because holodesk.com is a company.

How it got there, all on 22 November 2026:

1. Claude named the folder `calendar-wallpaper`. The author: it "sounds so basic".
2. Claude renamed it Weekscape. The author: not exciting enough; "something modern, something futuristic".
3. Claude offered Precog, T-Minus, Holodesk, Strata, Kairo, Underglow, Sidereal and Timecast, with Precog as its own pick. The author chose Holodesk.
4. The author found that holodesk.com is a company, and asked for names nobody has used before. Since the project now holds more than a calendar, the name should be about the background, not about time.
5. Claude offered Backlith, Voidpane, Nyxpane, Synapane and Aetherpane, with Backlith as its pick. The author said "I like backlit more". Asked whether that meant the plain word Backlit (backlit.com is registered, and more than 100 GitHub repositories use it) or Backlith, the author chose Backlith.

Others using Holodesk (searched 22 November 2026; trademarks not checked):

- HoloDesk by Nanjing DSeeLab, on Apple's App Store: a utility for holographic 3D display screens.
- HoloDesk by Plansysteme, on Microsoft's marketplace: a 3D collaboration service. This matters if Holodesk is ever listed in the Microsoft Store.
- HoloDesk, a Microsoft Research demo from about 2011–12 (a Kinect and a see-through display).
- No GitHub repository named holodesk was found.
- holodesk.com, a company (found by the author).

New candidates, checked by Claude on 22 November 2026. "Clean" means: the exact word got no web search results, no GitHub repository has that exact name, and the .com is not registered (checked with the .com registry's RDAP service at rdap.verisign.com). Trademarks were not checked, and anyone can register a domain at any time.

- **Backlith** (clean): back + lith, as in monolith. The monolith behind your windows. Claude's pick, and the author's choice.
- **Voidpane** (clean): puts the empty desktop, the void, to work. GitHub has only Voidpanel repositories.
- **Nyxpane** (clean): Nyx, the Greek goddess of night. GitHub has only nyxpanel repositories.
- **Synapane** (clean): synapse + pane. Tools wired together on one surface.
- **Aetherpane** (.com free, no web results): one small GitHub repository uses the name, lihytaihe-lang/aetherpane, a design skill for AI coding agents with 3 stars (April 2026).

Checked and dropped:

- Halopane: .com free, but KoksalBerkay/Halopane is a spatial browser for XR glasses, made on 17 November 2026. Too close in spirit.
- Clean but about time, which fits less now: Zeitlume, Tesserday. Also with a free .com: Zeitglass, Zeitglow, Zeitgrid, Zeitpane, Weeklume, Tessaweek, Glimweek, Dayglaze, Weekglaze, Chronopane (Chronopane has 4 GitHub repositories), Subpane (too close to the common word subpanel), Kyropane, Xyrapane.
- .com already registered: Sublume, Underlume, Kronode, Horaline, Chronoveil, Lumaweek, Infrapane, Infradesk, Infralume, Desklume, Glowpane, Backlume, Underpane, Lumadeck, Nexpane, Wallsense, Deskglow, Hyperpane, Neopane, Corewall, Basedeck, Paneon, Deskeon, Opalith, Lumivane, Plexdesk, Deskvane, Prismdesk, Novapane, Holvane, Pannox, Oriva, Lyrex, Nexwall, Lumiwall, Wallion, Undrift, Weekpane, Lumapane, Holopane, Kairolume, Tempolume, Chronolume, Stratalume, Hyperweek, Timeglaze, Foreglow, Orrerium, Vantlume, Aftergrid, Undergrid, Deskaura.

## Repository and licence

- Public at https://github.com/xitij27/backlith since 22 November 2026, at the author's request. `main` is the only branch.
- Licence: GPL-3.0-or-later, copyright Kshitij Parashar (the name written as in the author's `jarvis` project). Chosen by the author on 22 November 2026.
- It was MIT for the first few hours. The commits up to `0a3a91b` were published under MIT and stay MIT for anyone who copied them then; they hold only documents, no code.
- Why GPL: changed versions that anyone gives out must stay open source, and Lively Wallpaper is GPL-3.0 too, so a future tray app can reuse Lively's code, for example its trick for placing a window behind the desktop icons.
- "Or later" is the wording the GPL itself recommends. It lets the project move to a future GPL version without asking every contributor.
- What GPL rules out: nobody can make a closed-source version, including the author, once code from other contributors or from Lively is inside. The author can still sell copies, as long as the source comes with them.
- New source files start with `SPDX-License-Identifier: GPL-3.0-or-later`.

## What already exists (searched 22 November 2026)

- **Conky + gcalcli** (Linux): draws an agenda and a 3-week grid on the desktop, refreshed every few minutes. Google Calendar only, terminal-style text, mostly X11.
- **Lively Wallpaper** (Windows, open source, GPL-3.0): shows any web page as the wallpaper through WebView2. Maintained; version 2.2.x came out in 2025–26. The community has clock and weather wallpapers but no good calendar one.
- **DeskCal** (github.com/avataru/DeskCal): a web page used as wallpaper, with a month view and Google Calendar events marked. The closest match found. Licensed CC BY-NC-SA. Whether it is still maintained was not checked.
- **Rainmeter** (Windows): skins pinned to the desktop. The widget style this project avoids.
- **WallCal** (macOS, paid, closed source): calendar on the wallpaper. Shows the idea has demand.
- **Wayland shells** (Quickshell, eww, AGS): can draw on the background layer, but not on GNOME.
- **How busy the week is**: only paid tools (Reclaim, Clockwise, Google Calendar Time Insights). The open-source side has booking tools and free-busy-cal, an abandoned PHP script.

Conclusion: no maintained open-source tool merges all calendars onto the wallpaper with a view of the week's load. The gap is real.

Searched again on 18 December 2026: still true for the whole package, but several new calendar wallpapers and the paid Windows app Dayvu have appeared. See `docs/feature-audit.md`.

## Decisions

Decisions 2 to 5 below were replaced on 22 November 2026 by the v1 design in `docs/superpowers/specs/2026-11-22-backlith-v1-design.md`. Backlith is now one Tauri app that draws the wallpaper as a picture. Lively, Task Scheduler and `data.js` are no longer part of the plan. They are kept here for the reasoning.

1. **Background, not widgets.** One full-screen layout: nothing to place, one theme, one refresh. A static image cannot be clicked, and being hidden under windows is the same for widgets anyway.
2. **Windows first, with Lively as the host.** Lively is a tray app that starts with Windows. It draws the page with its own engine, in a window behind the desktop icons, so there is no tab or window anyone can close by accident. It pauses the wallpaper while a window is maximised or full screen. It can pass clicks on the bare desktop to the page, and a `LivelyProperties.json` file gives a settings panel.
3. **No server.** A script runs every 10 minutes from Task Scheduler, fetches the calendars, writes `data.js` beside the page and exits. The page loads `data.js` with a `<script>` tag, reloads itself every 10 minutes, and moves the "now" line with its own clock in between.
   - Why not let the page fetch the calendars: Google and Outlook ICS servers do not allow requests from other sites, so they fail in the page. And the secret links must stay out of the page.
   - Why a `<script>` tag and not `fetch("data.json")`: a page opened from a local file usually cannot fetch the files beside it; a script tag still works, however Lively opens the file.
   - Lively may copy imported wallpapers into its own library folder. Check which folder it actually loads from, and have the script write there.
   - What this gives up: no refresh on click; and Google or Microsoft login cannot run inside a page opened from a file, so the script does the login once and keeps the token.
4. **PNG fallback.** On each run the script also draws the page to a PNG and sets it as the normal Windows wallpaper. If Lively quits or crashes, the desktop still shows a recent week. Use PNG, because Windows recompresses JPEG wallpapers. Windows Spotlight and slideshow must be off, or they replace the image.
5. **Own tray app later, maybe.** A small Tauri app (same WebView2 engine) could replace Lively and the scheduled task with one install. The trick for placing a window behind the desktop icons is not documented by Microsoft, and Windows updates can break it. Lively already deals with that, so it comes first.

## v1 design talk (22 November 2026; design approved the same day)

### What the author said

- The first feature is a native desktop app for planning the background: which tools it holds and where they sit. The calendar is the first tool.
- Tools must not be covered by desktop icons.
- The author has very few desktop icons, but Backlith must work for people with many: they should be able to plan and organise their icons so the calendar stays usable.
- The calendar should be elaborate, with each day as a column.
- All three calendar mockups should be offered to users as styles to choose from.
- Asked about performance: "I would want something which works efficiently in the background without taking too many resources." After hearing that a live web wallpaper keeps about 100–150 MB in use, chose option 1 in picture mode: one Tauri app, a small tray part, the wallpaper redrawn as an image.
- (Since 1 December 2026 the author develops on a Windows PC through WSL; see "Moving to a Windows machine with WSL".) For testing on Windows, the author has a Windows tablet ("a tablet with windows should be accessible now"). Its Windows version and whether it is x64 or ARM-based are not known yet.
- How Claude reaches the tablet (found 22 November 2026):
  - Claude in Chrome: the browser extension, in Edge on the tablet, is how the author's earlier testing "happened on the tablet" with no setup. The portfolio project's notes say the same: the only browser connected to it was an Edge on Windows with a touchscreen. It drives the browser only, so it can test the planner's interface by touch, but it cannot install Backlith, move icons or set the wallpaper. On 22 November it listed no connected browser; Edge has to be open on the tablet with the extension connected.
  - The tablet and the Ubuntu laptop are on the same private network, and the tablet answers there, but it had no remote shell, Remote Desktop or PowerShell remoting open. For the Windows parts, Claude proposed turning on Windows' OpenSSH server with key-only login, limited to that network, and made a key for it on the laptop at `~/.ssh/backlith_tablet`. Not set up yet.
  - The author then chose to build first and test "on a proper Windows machine later", so the tablet set-up is on hold.
  - Commands run over SSH on Windows do not reach the signed-in desktop. Anything that changes the desktop (icons, wallpaper) has to be started inside the user's session, for example through a scheduled task that runs only when the user is logged on.
- The calendar settings and calendar links for v1 "look fine".
- People should be able to upload their own schedules in a set format, added to the calendar. The format is Claude's to decide. The case the author gave: take a university timetable, have an LLM convert it into Backlith's format, upload it, and see it in the calendar.

### Found out

- Nothing drawn as the wallpaper can sit above the desktop icons. That holds for Lively and every other wallpaper app, so tools and icons have to be kept apart.
- Windows lets an app read and set desktop icon positions, through the desktop's shell view (`IFolderView::GetItemPosition` and `IFolderView::SelectAndPositionItems`). Setting them needs "Auto arrange icons" off. A new file saved to the desktop goes into Windows' next free slot.

### Claude's proposals, which the author accepted ("that could work")

- The planner shows the screen at small scale, with the real icons where they sit.
- Each tool is a block you place and resize.
- Icon zones: you draw one or more areas for icons (for example "Shortcuts" and "Downloads"), and Backlith moves the icons into them. Tools and zones cannot overlap. A zone too small for its icons says how many don't fit and offers to grow.
- Backlith paints a soft labelled panel behind each zone on the wallpaper, so icons look boxed. Prior art: Stardock Fences, which is paid and closed source.
- Backlith stays in the tray after the planner closes, and moves new desktop icons into a zone.
- v1 plans the main screen only.

### Calendar sources (Claude's calls, the author: "looks fine")

- v1 reads calendar links (ICS addresses) from Google, Outlook.com, iCloud and others. Nobody signs in.
- "Sign in with Google" and "Sign in with Microsoft" come after v1. Google reviews any public app that reads calendars, and until it passes only 100 people can use it, behind a warning screen. Work Microsoft accounts often need IT approval.
- In the planner, the calendar block's settings: style, which calendars and their colours, show the weekend, length of a full day.

### Uploaded schedules (Claude's proposal; the author: "cool")

- Each uploaded file becomes its own calendar, with its own colour and on/off box.
- Backlith accepts its own JSON format and `.ics` files.
- Why JSON: LLMs write it reliably, a published JSON Schema lets Backlith check a file and give exact errors, and it reads easily. LLM-written `.ics` often breaks (line folding, repeat rules, time zones); CSV cannot hold repeats with exceptions cleanly; YAML breaks on indentation.
- The planner has a "Copy prompt for an LLM" button: the format, an example and the rules, ready to paste into any LLM with the timetable. When an upload fails, a "Copy errors" button gives the LLM what to fix.

### Calendar styles

Mockups are in `docs/mockups/` (files for claude.ai's Design canvas; they need its runtime to render, but the layout and the sums are readable). The author's own copy of the canvas is https://claude.ai/artifact/T2v88V5RrQdZb6Ct94aXRh, which only the author can open.

- **Time grid** (`TimeGrid.dc.html`): hours down the side, events as blocks at their real times, a "now" line in today's column, a fullness bar in each day's header.
- **Day stacks** (`DayStacks.dc.html`): one card per day, hours booked shown large, events listed in order, gaps of an hour or more shown as free time.
- **Load skyline** (`Skyline.dc.html`): each column fills from the bottom by how busy the day is, so the week reads like a skyline; events listed above the fill.
- Shared by all three: today highlighted, past events faded, a colour per calendar, and a switch to hide the weekend. 8 hours counts as a full day: Light under 3 h, Steady 3 to 6 h, Busy 6 to 8 h, Packed 8 h or more.
- The mockups' look (dark ground, Inter with Space Grotesk for numbers and headings, orange for work, blue for personal, red for packed) was Claude's call for the mockups, not decided.

## Plan 1 built (22–23 November 2026)

The author chose to build natively in one session ("can you do native development?") and to test on a proper Windows machine later. Plan 1, `docs/superpowers/plans/2026-11-22-backlith-core-and-planner.md`, was built on the branch `core-and-planner` and merged into `main` on 23 November 2026, at the author's choice ("merge to main locally"). The branch is deleted. Nothing of it is pushed yet: pushing is the author's to say.

What exists:
- **`backlith-core`:** the week model and busy levels, reading ICS (repeats, moved and deleted instances, Windows zone names from Outlook, DST), the schedule format with its JSON Schema and LLM prompt, layouts and icon zones, settings, the undo record and redraw timing.
- **`backlith-sources`:** fetching calendar links with ETag and If-Modified-Since, keeping the last good copy on failure, and secrets in the system store.
- **The Tauri app:** `AppCore`, the tray with its six items, the planner window opened on first run, a 15-minute fetch and a 1-minute redraw check, and a pretend desktop for Linux.
- **The interface:** the wallpaper renderer with the three styles, and the planner (canvas with drag, resize, snapping, icon zones, Make bigger, Apply with the Auto arrange question, calendar settings, zones, calendar links, uploads, Copy prompt and Copy errors).
- **Tests:** about 130 in Rust and 46 in the interface. CI runs both on Linux.

What the author said while it was built:
- "I don't understand why you're trying to run the application over here on Ubuntu. This is just for development." So the app is not launched on Ubuntu to check it; tests and builds are the checks until Windows. It had been run once, for about two minutes, and Claude could not see its window.

What waits for plan 2 (Windows): the real `Desktop` (icons through `IFolderView`, `IDesktopWallpaper`, watching the desktop folders, battery saver and lock state), drawing the picture (spike 1 of the design), start at sign-in, the installers for x64 and ARM64, a CSP for the app, and checking reqwest's TLS (aws-lc-rs) builds on Windows ARM64.

A slip on the way: Rust's `target/` folder was not git-ignored at first, so the branch's early commits carried about 10,000 build files. They were taken out of the branch's history before anything was pushed, and `target/` is now ignored.

## Plan 1 review and the calls made (23 November 2026)

A fresh reviewer read the whole branch and answered "ready to merge with fixes": one critical finding, ten important and fourteen minor. Every critical and important one was fixed in one pass, each with a test that failed first, and one minor finding was raised to important. After the fixes: Rust 139 tests and interface 53 tests pass, and the interface builds.

Fixed:

- Critical 1, the link leaking as a Referer on redirects
- Important 1, unsaved layout edits lost on any source change
- Important 2, all-day titles shown with titles off
- Important 3, overlapping events drawn on top of each other
- Important 4, a BOM makes a calendar unreadable
- Important 5, unknown TZIDs ignoring the file's VTIMEZONE and tzone://Microsoft names
- Important 6, the pause after restoring the wallpaper not saved
- Important 7, the undo record could hold Backlith's own picture
- Important 9, no undo buttons in the planner
- Important 10, keeping Auto arrange left no way to save
- Minor 9 as re-graded

Left for later (minor):

- remove_source saves before deleting the secret, so a failed delete orphans the secret and skips forget().
- a source removed while its link is being fetched can get its cache file and failure entry back.
- "unreachable since" is in memory only and resets on restart.
- "unreachable since HH:MM" is always 24-hour, and rangeLabel builds "23 – 29 November" by hand instead of Intl formatRange.
- the viewer's time zone is read once at start-up.
- the 20 MB cap is checked after a chunked body is fully buffered.
- add_link downloads the calendar twice (check, then fetch).
- a failed save in upload leaves the new source in memory; replacing an .ics with a .json leaves the old file.
- decide_redraw stalls when the clock goes backwards (DST fall-back or a manual change).
- the planner preview shows no base image, there is no way to change the base, and it doesn't listen to render-input.
- sync commands parse calendars on the main thread, and uploads travel as JSON number arrays.
- overlap errors name ids, removeZone mutates in place, all-lowercase ICS gives no events, SourcesPanel folds three planned files, 8 clippy warnings, index.html lacks an SPDX line.
- saved types have no serde defaults, so adding a field later breaks older files.

Every call Claude made on the author's behalf while building plan 1, with what it costs if wrong. Each line names the task it was made in; "Final" means the review.

- Pre-flight: Ruling: Task 8's PlannerState, SourceStatus, ApplyResult and UploadError also derive TS and export to app/src/generated — the frontend needs them typed — cost if wrong: none, extra generated files.
- Task 3: Ruling: the "did you mean" hint uses OSA distance (a swap of two letters is one edit) within max(1, length/3), not Levenshtein ≤ 2 — Levenshtein 2 suggested `from` for `room` — cost if wrong: a few typos of short names get no hint.
- Task 3: Ruling: added messages the plan did not list but strict checking needs: "`every` and `skip` only go with `days`.", "`days` needs `from` and `until`, and they need `days`.", "`days` must list at least one day, like [\"mon\", \"thu\"].", "`skip` … ends before it starts.", "`skip` must be a list, …", "`end` X is the same as `start` X", "`allDay` must be true or false.", "`location` must be text.", "is not an object.", "The file is not plain text (UTF-8).", "The file must be one JSON object, starting with {." — cost if wrong: wording only.
- Task 3: Ruling: serde_json gets `preserve_order` workspace-wide so errors come out in file order — cost if wrong: none.
- Task 4: Ruling: CalendarToolSettings.calendar_ids empty means "every enabled calendar" — the first-run layout must show calendars added later without a second step — cost if wrong: a user who wants none shown must switch sources off.
- Task 4: Ruling: an icon listed in two zones' icon_order goes to the first zone; zones fill only up to capacity and snapping clamps a rect inside the work area — the plan named neither — cost if wrong: small.
- Task 5: Ruling: UndoRecord also carries `version`, so load_json's newer-version check covers it too — cost if wrong: one extra field.
- Task 5: Ruling: a scheduled redraw is never later than the next midnight (decide_redraw returns At(min(last+interval, midnight))) — the spec redraws at midnight — cost if wrong: none.
- Task 6: Ruling: failure reasons are fixed phrases chosen by the kind of error ("could not reach the calendar server", "the calendar server did not answer in time", "the calendar server answered N", "the link no longer returns a calendar", "the calendar is larger than 20 MB"), never reqwest's own text, which can contain the URL even after without_url() — cost if wrong: less detail for debugging.
- Task 6: Ruling: calendars over 20 MB are refused, and source ids are made file-safe before naming cache files — the plan named neither — cost if wrong: a huge calendar would need the cap raised.
- Task 6: Ruling: reqwest's default TLS (rustls with aws-lc-rs and the platform verifier) is kept. Note for plan 2: aws-lc-sys may need CMake/NASM or clang to build on Windows, especially ARM64; switch to the ring provider there if it does — cost if wrong: a build fix in plan 2.
- Task 7: Ruling: formatTime uses two-digit hours when the locale's clock is 24-hour (hourCycle h23/h24) — en-GB with a numeric hour gives "9:30", but the plan pins "09:30" — cost if wrong: none.
- Task 7: Ruling: the mockup fixture comes from a Rust example (crates/backlith-core/examples/mockup_render_input.rs) so the TypeScript tests run on the core's real output — cost if wrong: none.
- Task 7: Ruling: events marked free are drawn with a lighter, dashed fill in every style, and an empty day in day stacks reads "Nothing planned" — the plan named neither — cost if wrong: looks only.
- Task 8: Ruling: "Pause" is a check item (ticked while paused), keeping its exact label — cost if wrong: none.
- Task 8: Ruling: "Restore my old wallpaper" also pauses Backlith, so the next redraw does not paint over the wallpaper just restored — cost if wrong: the user has to untick Pause to resume.
- Task 8: Ruling: the app's CSP is left at Tauri's default (null) for now; plan 2 should set one once the renderer's asset loading is known — cost if wrong: weaker protection against injected scripts in the planner until then.
- Task 8: Ruling: add_link checks the link (counting events) and fetches it into the cache before saving the source, and rolls back the secret if anything fails — cost if wrong: none.
- Task 8: Ruling: the author said running the app on Ubuntu is pointless ("This is just for development"), so the plan's remaining "check by hand with pnpm tauri dev" steps (Tasks 9 and 10) are skipped; tests and builds are the checks until a Windows machine is available — cost if wrong: interface wiring errors that only show in the running app are found later, on Windows.
- Task 9: Ruling: the planner previews where icons will go with a TypeScript copy of plan_icons (placeIcons), so dragging needs no round trip; Rust stays the authority on Apply — cost if wrong: a preview that differs from the result if the two drift (both follow the same tests' numbers).
- Task 9: Ruling: dropping an icon into a zone writes every zone's icon order out in full, not only the target's — needed so the dropped icon leaves its old zone — cost if wrong: none.
- Task 9: Ruling: growToFit also refuses a size that runs past the work area, and "Make bigger" says "No room to grow this zone." when blocked — cost if wrong: none.
- Task 9: Ruling: the plan's by-hand check in `pnpm tauri dev` was skipped at the author's word (see Task 8) — cost if wrong: see Task 8.
- Task 10: Ruling: added a `preview_week` command so the planner previews the week with unsaved calendar settings (weekend, week, full day) — the plan had no way to preview them without saving — cost if wrong: none.
- Task 10: Ruling: the side panel can add, rename and remove icon zones and choose which takes new icons — the design says the user draws one or more zones, which the plan's tasks never offered — cost if wrong: none.
- Task 10: Ruling: calendar sources (colour, on/off, add, remove, upload) take effect at once; only layout changes wait for Apply — cost if wrong: a user may expect Apply to cover them.
- Task 10: Ruling: removing a calendar asks once in the row (Remove / Keep), not in a dialog — cost if wrong: none.
- History: Ruling: Rust's target/ and app/src-tauri/gen/ had been committed from Task 1 on (10,069 files). Both are now git-ignored, and the branch was rewritten with filter-branch to drop them; source content is unchanged (checked with git diff against backup/core-and-planner-before-cleanup). New commits: Task 1 7c8db05, 2 2e3fc0d, 3 5b7afa5, 4 f17e11e, 5 2ef19b4, 6 cd9bc0b, 7 a3d3862, 8 69fa9f7, 9 54b97d5, 10 7700734. The SHAs in the lines above are the old ones. — cost if wrong: none; nothing was pushed.
- Final: Ruling: Important 8, CI without Tauri's libraries — fixed in ci.yml with the README's apt line; it can only be checked by a CI run, which needs a push — cost if wrong: a red first CI run.
- Final: Ruling: Windows Desktop, picture capture, installer, start at sign-in, folder watch, battery saver and lock state — plan 2 — cost if wrong: none now.
- Final: Ruling: overflow icons stay where Windows put them, even over a tool — the spec says so; the planner warns and offers Make bigger — cost if wrong: an icon may cover part of the calendar until the zone is grown.
- Final: Ruling: a valid but empty calendar replaces the cache — it can't be told from a calendar that really is empty — cost if wrong: a server returning an empty calendar by mistake empties it until fixed.
- Final: Ruling: RANGE=THISANDFUTURE overrides and RDATE;VALUE=PERIOD are not handled — rare, not named — cost if wrong: such series show unchanged instances.
- Final: Ruling: two copies of Backlith at once — start-up is plan 2 — cost if wrong: duplicated fetches until then.
- Final: Ruling: keyboard-only editing of the canvas — the spec asks for mouse and touch — cost if wrong: the canvas is not usable by keyboard alone.
- Final: Ruling: busy hours on a DST day use a 1440-minute day — the plan's explicit trade — cost if wrong: an hour off twice a year.
- Final: Ruling: the CSP stays null until plan 2 — no innerHTML paths exist — cost if wrong: less protection if a script injection path appears.
- Final: Ruling: RAM and CPU targets are measured on Windows in plan 2 — cost if wrong: none now.
- Final: Ruling: the bundled fonts are OFL — bundling is aggregation, compatible with the GPL — cost if wrong: none.
- Final: Ruling: "booked this week" also shows in Next-7-days mode (moot since 19 December 2026: the week header is gone) — wording only — cost if wrong: slightly odd wording.
- Final: Ruling: Credential Manager's size limit for very long links — needs Windows to test, plan 2 — cost if wrong: a very long link may not save on Windows.
- Final: Ruling: put_icons_back doesn't turn Auto arrange back on — the spec promises positions only — cost if wrong: the user turns it back on by hand.

## Moving to a Windows machine with WSL (1 December 2026)

The author: development now happens on a Windows machine, inside WSL, "so that means we can do testing", which the Ubuntu laptop could not. Plan 2 starts here.

The machine (checked 1 December 2026):
- Windows 11 Pro, build 26300, x64 (AMD64). AMD Radeon 780M, one screen at 1920×1080, 100% scaling (96 DPI). No battery, so battery saver can't be tested here.
- Edge and the WebView2 runtime (158.0.4370.45) are installed; winget is there.
- No Windows-side toolchain: no Rust, Node, Git, Visual Studio Build Tools, CMake or NASM.
- WSL: Ubuntu 26.04 LTS, 16 cores, 14 GB RAM, systemd on. The repository lives in WSL at `~/projects/backlith`.
- The desktop holds 12 items; the wallpaper is a user picture, which the undo record must keep.

Found out:
- Windows programs started from WSL (through WSL's interop, e.g. `powershell.exe`) run in the signed-in user's session (session 1, window station `WinSta0\Default`), the same one as Explorer. They can reach the desktop's windows and the shell's COM objects. So unlike SSH, Backlith's icon and wallpaper code can be run and tested from WSL.
- The desktop is the usual tree on this build: `Progman` (the shell window) → `SHELLDLL_DefView` → `SysListView32`.
- When calling `user32` from PowerShell, use the `W` entry points explicitly (`EntryPoint="FindWindowExW"`, `CharSet.Unicode`); without them the lookups silently fail. And output written inside a PowerShell callback is dropped, so collect it in a list.

Setting up WSL for plan 1's checks:
- Rust comes from rustup in the home folder (`. ~/.cargo/env` before cargo). Claude was not allowed to edit `~/.profile` or `~/.bashrc`, so add that line yourself if you want it in every shell.
- pnpm: `corepack pnpm@10 …` (CI pins pnpm 10; corepack's default pnpm 12 fails to start here).
- `backlith-core` and `backlith-sources` tests pass (112), and so do the interface tests (53) and build. The Tauri crate needs the README's `apt` line first, which needs sudo.

Decided:
- **Windows builds are cross-compiled in WSL with cargo-xwin** (target `x86_64-pc-windows-msvc`), chosen by the author on 1 December 2026 over installing Visual Studio Build Tools on Windows. One checkout; Windows test binaries run straight from WSL through interop. cargo-xwin downloads Microsoft's CRT and Windows SDK, which means accepting Microsoft's licence for them; the author accepted that by choosing this route. The GitHub Windows runner stays the native check. If a crate won't cross-compile (aws-lc-sys is the likely one), fall back to the native toolchain for that step.
- Extra WSL packages for this: `clang lld llvm nsis`, on top of the README's apt line.
- Plan 2 is `docs/superpowers/plans/2026-12-01-backlith-windows.md`, written by Claude on 1 December 2026. It starts with the toolchain and the spec's spikes, and it asks the author before anything changes the real desktop (icons, Auto arrange, wallpaper).

Task 0 so far (1 December 2026):
- cargo-xwin 0.24.2 builds `backlith-core` for Windows without clang (pure Rust, linked with Rust's own lld), and its 101 tests pass on Windows. The one unit test fewer than on Linux is `#[cfg(unix)]` in `settings.rs`.
- cargo-xwin runs Windows tests under wine by default. In WSL, run them directly instead: `WSLENV=TS_RS_EXPORT_DIR/p CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUNNER=env cargo xwin test --target x86_64-pc-windows-msvc …`. WSL passes environment variables to Windows programs only when `WSLENV` names them (`/p` translates a path); without it ts-rs writes stray `bindings/` folders.
- After the author ran the apt line (2 December 2026): `backlith-sources` cross-compiles with aws-lc as it is (no NASM or ring switch needed) and its tests pass on Windows, Credential Manager included. The Linux workspace passes all 139 tests. The app builds as `backlith.exe`, and `pnpm tauri build --runner cargo-xwin … --bundles nsis` makes an unsigned 4.7 MB `Backlith_0.1.0_x64-setup.exe`, not yet installed. makensis warns that `-OUTPUTCHARSET` is off on Linux; harmless so far, to check when the installer is tried.
- Tauri's `beforeBuildCommand` calls plain `pnpm`, so corepack's default must be pnpm 10: `corepack install -g pnpm@10`.
- The author set git's name and email globally and put cargo on PATH in `~/.bashrc`.

## Spike 1: drawing the picture (2 December 2026)

The interface now has a second page, `app/render.html` (`src/render/main.tsx`). It draws only `Wallpaper` from `window.backlith = { input, baseImageUrl }`, which the app sets with an initialization script, and sets `body[data-ready]` once drawn with its fonts loaded. Vite builds it alongside the planner.

Both routes were measured on this PC with the mockup week at 1920×1080, 20 runs each, launched from PowerShell, counting every process of the run until all had exited. "Private" is the peak private memory summed over those processes; the working-set totals (about 380–520 MB) count shared pages once per process.

| Route | Time, median (max) | Peak private | Picture |
|---|---|---|---|
| Headless Edge (`--disable-gpu`) | 725 ms (909) | about 185 MB | identical every run |
| WebView2, hidden Tauri window, GPU on | 1,503 ms (1,747) | about 310–326 MB | identical every run |
| **WebView2, hidden Tauri window, `--disable-gpu`** | **about 530 ms (1,300)** | **about 120–133 MB** | identical every run, and byte-identical to Edge's |

Targets: under 3 s, about 250 MB.

Found out:
- **WebView2 (the chosen route):** `app/src-tauri/examples/render_capture.rs`. A Tauri window built with `visible(false)` draws and captures fine (`ICoreWebView2::CapturePreview`, PNG, written through `SHCreateStreamOnFileEx`). Placing a visible window off-screen isn't needed. Readiness is polled every 20 ms with `ExecuteScript("document.body?.dataset.ready === '1'")`; polling without a pause made no difference to the time.
- `--disable-gpu`, passed with `additional_browser_args`, halves the time and cuts memory by about 60%. Setting those args replaces wry's defaults, so they're repeated: `--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-gpu`. WebView2 needs every webview sharing a user data folder to use the same args, so the wallpaper window either gets its own data folder or the planner uses the same args (Task 5).
- In a process that stays running, as the tray does: once the capture window is destroyed, all WebView2 processes exit within about 0.5 s, and the host keeps about 5 MB private (25 MB working set). So no web engine runs between redraws, as the spec asks.
- Every picture was byte-identical, so "don't set an identical picture again" can compare bytes.
- Examples build in dev mode, so they load the page from the dev server (`localhost:1420`) and show "can't reach this page". Build them with `--features tauri/custom-protocol` to use the bundle.
- Examples die at start with exit code 57 (`STATUS_ENTRYPOINT_NOT_FOUND`), because tauri-build links its resource, with the Common Controls v6 manifest, into binaries only. `build.rs` now links it into examples too. Cargo refuses the same line for tests until the package has a `tests/` folder.
- `WSLENV=NAME/u` did not pass a variable to Windows programs here; plain `WSLENV=NAME` did (`/p` for paths works).
- **Headless Edge:** `msedge.exe --headless --disable-gpu --hide-scrollbars --no-first-run --allow-file-access-from-files --user-data-dir=<own folder> --force-device-scale-factor=<scale> --window-size=<screen ÷ scale> --virtual-time-budget=5000 --screenshot=<png> file:///…/render.html`. Without `--allow-file-access-from-files` the picture is blank, because Chromium won't load module scripts from `file://`. A 1280×720 window at scale factor 1.5 gave a 1920×1080 PNG.
- The WebView2 runtime's own `msedgewebview2.exe` won't run on its own: with Edge's flags it exits at once and writes nothing.

**Ruling: the renderer uses WebView2 in a hidden Tauri window, with `--disable-gpu`.** Claude first chose headless Edge without building the WebView2 route. The author asked "why go with headless? I want you to test here", so both were measured, and WebView2 was better on every count:
- faster, and less memory
- no dependency on Edge, which EU users can uninstall
- no `--allow-file-access-from-files`
- the page comes from the app's own bundle, so the app's CSP applies
- the same engine as the planner

Cost if wrong: none found. Not yet measured: capture at other scalings (spike 4) and with the planner open at the same time.

## Spike 2: icons through `IFolderView2` (2 December 2026)

Read-only part, done. `app/src-tauri/src/desktop/windows.rs` finds the desktop's view through `IShellWindows::FindWindowSW(SWC_DESKTOP)` → `SID_STopLevelBrowser` → `QueryActiveShellView` → `IFolderView2`. `cargo xwin build … --example desktop_probe` builds a probe that prints what it reads and changes nothing. On this PC (100% scaling):
- 14 items: the 12 files from the two desktop folders plus This PC and the Recycle Bin. Their parsing names are full paths (`C:\Users\Public\Desktop\Steam.lnk`, `C:\Users\Kshitij\Desktop\Discord.lnk`), or `::{GUID}` for This PC and the Recycle Bin. So ids from the two folders can't collide.
- Auto arrange was already off.
- `GetSpacing` gives 76 × 100. Positions are an icon's top-left inside its cell: x = 14, 90, … and y = 2, 102, 202, …, so the first cell starts at (14, 2) and cells step by the spacing.
- In windows-rs 0.62, `FindWindowSW` takes the Win32 `VARIANT` (`System::Variant`), built by hand as `VT_I4` 0; `GetSpacing` takes an out-pointer.
- Not yet known: whether these numbers are physical pixels at other scalings (spike 4).

Changing part, with the author's yes ("Both", 2 December 2026). Positions were saved first, and the desktop was checked identical afterwards:
- `move_icons` (`SelectAndPositionItems` with `SVSI_POSITIONITEM`) moved Gemini from (14, 802) to (90, 802), and `GetItemPosition` read back exactly (90, 802). So moving and reading use the same coordinates, and the point is the icon's top-left in its cell, not the cell's corner. Moving it back restored the list exactly.
- With Gemini moved, Explorer was killed (`Stop-Process -Force`). Windows restarted it at once (new process). Gemini was still at (90, 802), so Explorer had already stored the move. Backlith's own re-apply after an Explorer restart (spec) is still worth keeping, for crashes before Explorer stores a move and for icons Windows rearranges.
- Auto arrange stayed off throughout; turning it off and on wasn't needed here and is left for Task 4's tests.

## Spike 3: setting the wallpaper often (2 December 2026)

The author asked why they should have to watch for a fade or flicker: "Why cant you watch it?" So Claude measured it instead of the author looking.

How:
- `desktop/windows.rs` now reads and sets the primary monitor's wallpaper through `IDesktopWallpaper` (`current_wallpaper`, `set_wallpaper`). The primary monitor is the one whose rectangle starts at (0, 0). `examples/wallpaper_probe.rs` drives it.
- A PowerShell recorder grabbed the screen with `Graphics.CopyFromScreen` about every 21 ms (every 4th pixel) while the wallpaper changed. For each frame it measured how far it was from the old picture toward the new one, and how far off that straight path it was (a black or blank flash would be far off).
- VS Code covered the whole screen, so the recorder minimized all windows first (`Shell.Application.MinimizeAll`) and brought them back after (`UndoMinimizeALL`).
- The author's wallpaper (`C:\Users\Kshitij\Downloads\patrick-meme-nobg.png`) was read first and set back after, and checked.

Swaps, 5 of each: the calendar against the same calendar with one 300 × 80 block changed (like a normal redraw), and the calendar against a solid colour.

Found out:
- All 10 swaps were a clean cut. One frame showed the old picture and the next the new one, about 335–376 ms after `SetWallpaper` returned (the call itself takes about 30 ms). There was no fade and no black or blank frame. One frame was caught mid-repaint (89% of the way) in the first swap, which is the capture landing during the repaint, not a fade.
- This was with Windows' animation effects on (`SPI_GETCLIENTAREAANIMATION` true).
- A change shorter than one capture interval (about 20 ms, a frame or so at 60 Hz) could be missed, but it couldn't be seen either.

**Ruling: setting the wallpaper every 5 minutes is fine to look at.** Backlith still skips setting a picture whose bytes match the last one (the spec's rule); there's no need to go further and redraw only on visible changes. Cost if wrong: a user with other settings or a slower PC may see a flash; Task 9's checklist asks the author to look once.

## Spike 4: coordinates and scaling (2 December 2026)

The author: "do it yourself. But change it back to original settings after testing is done." Claude changed the display scaling live, measured at 125% and 150%, and set it back to 100% (the original and recommended value; this screen allows 100–175%). Icons were checked identical to their saved positions afterwards.

How:
- The scale was changed with `DisplayConfigSetDeviceInfo`, using the undocumented request types -4 (set) and -3 (get) that SetDpi-style tools use. It applies at once, without signing out.
- `desktop/windows.rs` gained `primary_screen()`: the primary monitor's rectangle and work area (`GetMonitorInfoW`) and its scale (`GetDpiForMonitor`, effective DPI ÷ 96). The probe sets per-monitor DPI awareness v2 first, as tao does for Tauri apps.
- The capture window is now sized in physical pixels (`set_size(PhysicalSize)`), and the input carries the scale.
- Screenshots were taken from a DPI-aware process with all windows minimized, and checked against the reported icon positions.

| Scale | Screen | Work area | `GetSpacing` | Icon pitch on screen | First icon at | Picture |
|---|---|---|---|---|---|---|
| 100% | 1920×1080 | 1920×1032 | 76×100 | 76×100 | (14, 2) | 1920×1080 |
| 125% | 1920×1080 | 1920×1020 | 76×98 | 95×123 | (17, 2) | 1920×1080 |
| 150% | 1920×1080 | 1920×1008 | 75×107 | 113×161 | (20, 2) | 1920×1080 |

Found out:
- **Icon positions (`GetItemPosition`) are physical pixels.** At 150% the marks drawn at the reported positions on a physical screenshot sit at the top-left of each icon's cell.
- **`GetSpacing` is not physical; it is the unscaled size.** The physical cell is `GetSpacing × scale` (75 × 1.5 = 113, 107 × 1.5 ≈ 161). So Task 4's `icon_grid` is `cell = spacing × scale`, rounded.
- The first cell's x offset grows with the scale (14 → 17 → 20); the y offset stays 2.
- **Windows rearranges icons when the scale changes,** and keeps a separate layout for each scale. At 150% only 6 rows fit, so three icons wrapped into new columns. Going back to 100% restored the old layout exactly. So Backlith must place icons into zones again after a scaling change (Task 5's `WM_DPICHANGED` / `WM_DISPLAYCHANGE`), and a layout applied at one scale isn't kept at another.
- The work area shrinks as the taskbar grows (1032 → 1020 → 1008 px high).
- The picture: a hidden WebView2 window sized 1920×1080 physical, with the input's `scale` set, gives a 1920×1080 PNG at every scale, with blocks where the layout's fractions put them. The 100% picture is unchanged (same bytes as before).
- At 150% the time-grid style clips the titles of 30-minute events ("Standup"), drops the times on 1-hour events, and clips the narrow zone's label ("DOWNL…"). That's the style's fitting at large text, for later; the capture itself is right.

## Task 4: the Windows `Desktop` (2 December 2026)

`WindowsDesktop` (`app/src-tauri/src/desktop/windows.rs`) is the app's desktop on Windows; Linux keeps the pretend one.
- **One COM thread:** every call runs on a thread of its own (STA), sent there through a channel.
- **Explorer restarts:** the folder view is looked up on each call, so a restart needs nothing reset.
- **Physical pixels:** the process asks for per-monitor DPI awareness v2 itself; tao asks for the same later.

Calls Claude made:
- **Positions are cell corners, as the core plans them.** Windows reports where the icon sits inside its cell, so `list_icons` subtracts that inset and `move_icons` adds it back. The inset is `((cell width − icon size × scale) ÷ 2, 2)`, from spike 4. On this PC every icon now reads as an exact corner, (0, 100), (76, 0) and so on, which confirms the 48 px icon size. Without this, each Apply would see every icon as out of place. Cost if wrong: icons land one slot off at a scale or icon size not measured; the planner shows it.
- **Lock state:** the session counts as locked when the input desktop can't be opened or switched to. That also covers a UAC prompt, where not redrawing is right too.
- **Battery saver:** `GetSystemPowerStatus`'s `SystemStatusFlag`. It can't be tested on this PC, which has no battery.
- Tests: `app/src-tauri/tests/windows_desktop.rs`. The read-only ones pass on this PC: screen and work area nested, unique ids and real files, wallpaper readable, session unlocked. The ones that move an icon or set the wallpaper are `#[ignore]`d and run only with the author's yes. With the author's yes ("Run both", 2 December 2026) both passed. Afterwards every icon matched the positions saved before, and the wallpaper was the author's own again. With a `tests/` folder in place, `build.rs` also links Tauri's manifest into tests.
- The app's own 27 tests now pass on Windows as well as Linux, and the Linux workspace is still at 139.

## Task 5: redraw and set the wallpaper (2 December 2026)

- `app/src-tauri/src/render.rs` (Windows only) is spike 1's capture as a function:
  - a hidden window with the GPU off, sized to the screen's physical pixels
  - its own WebView2 data folder (`render-webview` in the data folder), so its browser flags can't clash with the planner's engine
  - a 30 s limit; the window is always destroyed afterwards
- The base picture reaches the page through Tauri's asset protocol (`protocol-asset`, scope `$DATA/Backlith/base/**`, the copy made on first run). The page reports itself ready only once the fonts and that picture have loaded.
- `AppCore::show_picture` holds the wallpaper rules, so they are tested with the pretend desktop:
  - write `wallpaper-a.png` and `wallpaper-b.png` in turn
  - don't set a picture whose bytes match the last one
  - if the wallpaper isn't the one Backlith last set, pause instead of fighting; the tray ticks Pause and its tooltip says why
- **Ruling (Claude):** "the last picture set" lives in the core, not the timer. Restoring the old wallpaper and resuming both clear it. Otherwise, resuming after a restore would at once count as "replaced" and pause again, and an unchanged picture would never be set. Cost if wrong: none found.
- **Ruling (Claude):** a change of screen size, work area or scale, and waking from sleep (the clock jumping past two ticks), are noticed by each minute's tick, not by listening for Windows messages. So they can take up to a minute. A scaling change also puts icons back into their zones (`keep_icons_in_zones`), because Windows rearranges them per scale (spike 4). Cost if wrong: up to a minute of an old picture or misplaced icons after such a change.
- `keep_icons_in_zones` does nothing before the first Apply, while paused, or once the user has turned Auto arrange back on.
- "Replaced" is only noticed within one run of Backlith. After a restart, the first redraw sets the picture whatever is there.

## First real run on Windows (2 December 2026)

With the author's yes, Backlith ran on this PC (debug build with the bundled interface).
- The planner opened on first run, and the wallpaper was copied into `%APPDATA%\Backlith\base`.
- The author pressed Apply. The undo record was written, the icons moved into the proposed "Shortcuts" zone on the left, and the calendar was drawn over the author's own picture and set as the wallpaper.

What the author said:
- "it takes time for it to switch": Apply marked a redraw due, but the timer only woke once a minute. **Fixed:** whatever marks a redraw due now also wakes the timer (`tokio::sync::Notify` in `AppCore`), so a change shows at once.
- "the visualization in the app should use the taskbar also … because currently it does not show where the taskbar goes … and whether it has accounted for that space or not." **Done:** the planner's canvas draws the part of the screen outside the work area as a labelled "Taskbar" band, on whichever edge the taskbar sits.

Found out:
- **Zone labels get covered when "Align icons to grid" is on.** The icons cover the zone's label. Backlith places them 28 px below the zone's top, under the label strip, but Windows snaps each icon to its nearest grid slot, which is the zone's first row. Ways out: turn "Align icons to grid" off along with Auto arrange; make the label take a whole grid row; or move the label out of the icons' way. The author chose turning it off (2 December 2026): Apply now turns off "Align icons to grid" along with Auto arrange. The planner's dialog appears when either is on and names the ones it will turn off. "Put my icons back" doesn't turn it on again. Keeping icons in zones stops if the user turns either back on.
- The planner window opened partly off the left edge of the screen.
- The code isn't laid out by rustfmt's defaults (lines run to about 150 characters, and there's no rustfmt config), so `cargo fmt` must not be run on it. A run was undone.

## Task 6: keeping icons in their zones (2 December 2026)

- **The watcher** (`desktop::windows::watch`) is a thread that waits inside Windows on three things:
  - change notifications for the user's Desktop and the Public Desktop (`FindFirstChangeNotificationW`; the folders come from `SHGetKnownFolderPath`, so a OneDrive-redirected Desktop works)
  - Explorer's process
  - nothing else, so it costs nothing between changes
- **On a folder change** it waits until things have been quiet for 2 s, so Explorer has shown the new icon, then Backlith puts icons into their zones. New icons go to the zone marked for new icons.
- **When Explorer exits** it waits for the new desktop, then lets Backlith take it back (below).
- **At start-up** icons are also put into their zones.
- **Ruling (Claude):** plain folder notifications instead of the design's `SHChangeNotifyRegister`, which needs a window to receive messages; the effect is the same. Cost if wrong: none found.
- **Overflow:** the tray's tooltip says e.g. "3 icons don't fit in Downloads" (`AppCore::overflow_notice`, which also handles "1 icon doesn't fit"). It's cleared once everything fits.
- **Known limit:** renaming a desktop file changes its id, so the renamed icon is treated as new and goes to the new-icons zone.

Tests:
- New core tests: the overflow wording; taking the desktop back after an Explorer restart, but not before Apply or while paused.
- New Windows tests: both desktop folders are found; and the watcher reports a file created on the Desktop. The second is `#[ignore]`d; with the author's yes it passed, reporting after the 2 s settle, and the file was deleted.
- Counts now: Linux app 35; Windows app 36 and desktop tests 4 (3 ignored).

Live test, with the author's yes ("All three"):
1. **First try:** a text file created on the Desktop stayed where Windows put it, (14, 702). Backlith was paused: at 07:27:14 "Restore my old wallpaper" had been used (by the author, through the tray or planner), and restoring pauses Backlith on purpose. That wasn't a bug. After the author unticked Pause, the file landed in the zone's next cell, (14, 730), within 5 s, and Backlith set the calendar wallpaper again.
2. **Explorer restart, failed:** after `Stop-Process explorer -Force`, Explorer reloaded its last saved state, and nothing put it right:
   - The icons were back at Windows' old grid positions, not in the zone. Spike 2 had seen a moved icon survive a restart; this time Explorer hadn't saved yet.
   - "Align icons to grid" was on again (`FFlags` 0x40200224): Explorer had applied Apply's change but never saved it.
   - Backlith then left the icons alone, because it reads grid alignment being on as the user's choice.
   **Fixed:** right after an Explorer restart (and only then), `AppCore::after_explorer_restart` turns off again what the user agreed to at Apply (Auto arrange, grid alignment), then places the icons. At any other time a setting turned on is the user's and Backlith steps aside.
3. **Explorer restart, after the fix:** every icon was back in its zone, matching the list from before the restart, and the flags were saved with grid alignment off (0x40200220).

Open:
- Backlith's log says "Error removing system tray icon" when Explorer restarts. Harmless: the author checked after the restarts, and Backlith's tray icon was still there ("yes it is still there", 2 December 2026).
- At start-up, Backlith doesn't take the desktop back the way it does after an Explorer restart. So if Explorer lost Backlith's settings while Backlith wasn't running, the icons stay where Explorer put them until the next Apply.

## Task 7: start-up, one copy, CSP (2 December 2026)

Built:
- **Start at sign-in:** the user's `Run` key follows the start-at-sign-in setting, set at start-up and whenever it changes. Debug builds never touch it. The planner has a "Start Backlith when I sign in to Windows" checkbox.
- **One copy at a time:** `tauri-plugin-single-instance` (Apache-2.0 OR MIT, the only new crate). A second start opens the planner in the running copy.
- **The planner window** opens centred.
- **CSP:** `default-src 'self' ipc: http://ipc.localhost; img-src 'self' asset: http://asset.localhost data:; style-src 'self' 'unsafe-inline'`. Inline styles are needed for React's style attributes.
- **No console:** already in place (`windows_subsystem = "windows"` for release builds).

Checked on this PC, with the author's yes ("All of it"):
- The `Run` key test wrote, read and deleted a `BacklithTest` value, and nothing was left behind.
- The planner opened centred and fully drawn under the CSP.
- A second start exited with code 0, leaving exactly one Backlith running.
- The release exe's PE subsystem is GUI, so no console.
- The release build wrote `Backlith` = `"C:\Users\Kshitij\AppData\Local\Temp\backlith-run\backlith-release.exe"` under `Run`.
- **Not tried live:** unticking the checkbox in the planner. The author moved on before it was done, so Claude quit the test copy, removed the `Run` value and deleted the fresh `%APPDATA%\Backlith` itself. Removing the value is covered by the registry test, and the setting's logic by a core test; task 8's install test should tick and untick the checkbox once.
- Version 0.4.0 is tagged `v0.4.0`.

## Task 8: installer and CI (2 December 2026)

Built:
- **Installers:** Tauri's NSIS bundle, per-user (no admin), for x64 and ARM64: `Backlith_0.4.0_x64-setup.exe` (4.8 MB) and `Backlith_0.4.0_arm64-setup.exe` (4.4 MB). Both cross-compile in WSL, aws-lc included (plan 1's worry about ARM64 didn't come true). Installer names carry the version.
- **Uninstall hook** (`app/src-tauri/windows/hooks.nsh`):
  - it stops Backlith first, because Tauri's template runs `NSIS_HOOK_PREUNINSTALL` before its own running-app check
  - it deletes the `Run` value
  - unless silent, it asks "Put your desktop icons and wallpaper back the way they were before Backlith?" and runs `backlith.exe --undo`, which puts the icons and the wallpaper back and exits without starting the app
- **CI** (`.github/workflows/ci.yml`): a `windows-latest` job runs the Rust tests except the real-desktop ones (CI runners have no signed-in desktop), builds both installers and uploads them. It has not run yet: that needs a push, which is the author's call.

The install test on this PC, with the author's yes ("Yes, full test"):
1. **Silent install (`/S`):** exit code 0, no admin prompt. It installed to `%LOCALAPPDATA%\Backlith` (`backlith.exe`, `uninstall.exe`), added a Start menu shortcut, and an installed-apps entry "Backlith 0.4.0".
2. **First start:** the installed Backlith started, and its `Run` value pointed at the installed exe.
3. **The startup checkbox:** the author unticked it, which removed the value and saved `startAtSignIn: false` (the live check left over from 0.4.0). Ticking it again brought the value back.
4. **Apply:** the calendar wallpaper was set, the icons went into the zone, grid alignment was turned off, and the undo record was written.
5. **Uninstall** (the author answered Yes to putting things back):
   - put back: the wallpaper, and the icons, identical to before the install
   - removed: Backlith stopped, and the `Run` value, program folder, installed-apps entry and Start menu shortcut were gone
   - **not put back:** "Align icons to grid" stayed off, because the undo record didn't keep it
   - **left behind:** `%APPDATA%\Backlith`, because the uninstaller's "delete app data" box only covers Tauri's own `%LOCALAPPDATA%\dev.backlith.app`
   - **a flaw:** the installed-apps entry showed the publisher as "backlith", taken from the identifier
   Claude turned grid alignment back on and deleted the leftover data by hand.

Fixed afterwards:
- The undo record also keeps Auto arrange and grid alignment from before Apply, and "Put my icons back" (and so the uninstaller) restores them after moving the icons. Both are new optional fields, so older undo files still load (tested). **Ruling (Claude):** this replaces plan 1's call that undo restores positions only. The author's desktop showed that leaving grid alignment off isn't "as it was". Cost if wrong: none found.
- Ticking "delete app data" in the uninstaller also removes `%APPDATA%\Backlith` (`NSIS_HOOK_POSTUNINSTALL`).
- The publisher is set to "Kshitij Parashar".

**Not yet tried live:** these three fixes went in after the install test. A second install and uninstall should check them (task 9's checklist).

## Task 9: checklist and measurements (2 December 2026)

`docs/windows-checklist.md` is the hand-check for each Windows release. It covers:
- installing, the planner, Apply and the wallpaper, keeping icons in zones
- power and sessions: lock, sleep, battery saver, sign-in
- undo and uninstall, and the measurements
Each item says what to do and what should happen, drawn from the design and from what testing found.

Measured on this PC (Windows 11 Pro build 26300, x64, 1920×1080 at 100%), with the installed release build of 0.4.0 plus the uninstall fixes, with the author's yes ("Yes, run it"). Each figure covers Backlith's process plus every WebView2 process under it, found through the parent-process chain:

| What | Measured | Target (design) |
|---|---|---|
| Idle, planner closed | 1 process, 7–8 MB private (40 MB working set); CPU 78 ms over 60 s (about 0.008% of the machine); no WebView2 process left | about 20 MB, about 0% CPU, no web engine |
| One redraw | engine alive about 0.8 s; peak about 107 MB private (spike 1 measured 125–133 MB for the same capture) | under 3 s, about 250 MB |
| Planner open | 7 processes, 207–233 MB private (the planner's own WebView2 engine), 0 ms CPU when idle | "like any small app"; its engine closes with the window |

- After the planner closed, the engine's processes were gone within a second or so. A scheduled redraw came and went, and Backlith was back at 8 MB.
- The fast redraw timer found the 0.8 s, but its 14 MB peak was too low: it checked each process too slowly to catch the peak. The 107 MB comes from the tree sampler.

The second install and uninstall, checking task 8's fixes:
- The installed-apps entry read "Backlith 0.4.0 by Kshitij Parashar".
- After Apply and an uninstall with "Yes" and "delete app data" ticked:
  - put back: the wallpaper, every icon (identical to before the install), and "Align icons to grid" on again
  - removed: the `Run` value, `%LOCALAPPDATA%\Backlith`, `%APPDATA%\Backlith`, `%LOCALAPPDATA%\dev.backlith.app`, the shortcut and the installed-apps entry
- All three fixes work.

A slip on the way: the author's "done" came while the planner was still open, so the first "idle" figure (7 processes, 233 MB) was really the planner's. Listing the windows showed it. Claude closed the planner by sending its window `WM_CLOSE`, the same as its close button; `FindWindowW` by title didn't find it, but enumerating Backlith's windows did.

## Fixing clipped text at 150% (2 December 2026)

Cause: the picture is laid out in CSS pixels, which at 150% is a 1280×720 page (spike 4). Event blocks and zones got smaller, but the text stayed the same size.

Fixed:
- **Event blocks:** the time grid now picks what fits a block's height (`eventText` in `app/src/render/fit.ts`):
  - title and time from 44 px (the old cut-off of 34 px let the time line spill out of 34–43 px blocks)
  - the title alone from 21 px
  - a compact title whose font shrinks to the block from 9 px
  - nothing below that
- **Zone labels:** they shrink to fit the zone's width, down to 8 px, with less padding on narrow zones (`labelFontPx`, `labelPadPx`).
- **Hour labels** like "10:00 am" no longer wrap onto two lines in the narrow left column; that happened at 100% too.

Checked:
- New tests for both functions.
- The mockup week drawn again at 100% and 150% through `render_capture`: the 30-minute Standups show "Standup" whole, 1-hour events show their title cleanly (and title and time at 100%), "DOWNLOADS" fits its 100 px zone, and the hour labels sit on one line.
- The 150% check was drawn while the screen was at 100%, so the 150% layout filled the picture's top-left 1280×720 at normal sharpness. That's enough to judge the fit; the checklist's scaling item covers a real 150% screen.

## Choosing and previewing the background (2 December 2026)

The planner's preview now shows the base picture: `api.assetUrl` (Tauri's `convertFileSrc`) through the asset protocol, allowed by the CSP's `img-src`. Checked in the debug build on this PC: the first-run copy of the author's wallpaper showed behind the calendar.

The side panel has a "Background" section:
- It says what the base is now, and that a change takes effect at Apply, like every layout change.
- "Choose picture…" sends the file to Rust as the raw request body, not as a JSON number array (plan 1's uploads still use those). The file type goes in an `x-extension` header, since a header can't safely carry a non-ASCII file name.
- `AppCore::save_base_picture` checks it at this trust boundary: PNG, JPEG, BMP or WebP by the first bytes, matching the extension, and at most 50 MB. It saves it as `base/picture-<time>.<ext>`, which the asset protocol's scope already covers.
- A colour picker sets a solid colour.
- **Shortcut:** earlier chosen pictures are kept in `base/`. Prune unused ones if they ever take real space. The first-run copy of the old wallpaper must stay, because "Restore my old wallpaper" falls back to it.

Tests: a core test for the picture check (right type, wrong bytes, wrong type, over 50 MB); planner tests for the colour, the chosen picture and the preview.

## First Windows CI runs (2 December 2026)

- The author pushed `main` up to `d50bf6a`. With "yes lets proceed", Claude pushed `6770327` and `299006b` and the `v0.4.0` tag.
- Both `main` runs passed both jobs.
- **The Windows job** (run 46951715248), built natively by MSVC on `windows-latest`:
  - tests: core 101, sources 10, app 39
  - installers: `Backlith_0.4.0_x64-setup.exe` (4.6 MB) and `Backlith_0.4.0_arm64-setup.exe` (4.2 MB), uploaded as the `backlith-windows-installers` artifact (kept until 2027-03-02)
- The tag's run had only the Linux job, because `v0.4.0` points at a commit from before the Windows job was added.
- Already public in `docs/decisions.md` and one test: the author's Windows user name (in `C:\Users\Kshitij\…` paths), the wallpaper's file name, and one desktop shortcut's name. Nothing sensitive. Claude offered to use neutral examples from now on; the author hasn't decided.

## 1.0.0 prepared (2 December 2026)

The author: "yes proceed with steps 1 and 2".
- **Step 1:** the version is 1.0.0 in the workspace `Cargo.toml`, `app/package.json` and `tauri.conf.json`. The changelog's "Unreleased" became the 1.0.0 entry, marked "in preparation" until the checklist run.
- **Step 2:** both installers built in WSL, with all tests passing first. They were rebuilt after the snapping fix found during the checklist. The final SHA-256 (cross-compiled builds; CI's native builds will differ):
- `Backlith_1.0.0_x64-setup.exe` `5430beacaedc437c3251a6a0eeb657daeac08505b151490f9d94982a83b1b6d1`
- `Backlith_1.0.0_arm64-setup.exe` `5bdd8566cddca9c1a1213487a082e793e16c9ce47569fb002339f0566520687a`
(rebuilt once more after the checklist, to drop the Desktop shortcut; the checklist ran on the build before, `c9dc52fc…`, which differs only in the installer script)
- **Left:** step 4, tag `v1.0.0` and push; step 5 (the author's call), a GitHub Release.
- Cleared before step 3, so it starts from a clean first run: the debug preview run's `%APPDATA%\Backlith` and `%LOCALAPPDATA%\dev.backlith.app`.

## Snapping to the work area's edges (2 December 2026)

Found by the author during the 1.0 checklist: "when I move the calendar a bit, and then when I try to resize it to the maximum proportion which came with it by default, I'm unable to do that." The default calendar reaches the taskbar; once moved, it could never get back.

Cause: snapping rounded a block's size to whole grid cells. The work area is rarely a whole number of cells (1032 px high, with 84 px rows on the author's desktop by then), so the nearest fit stopped 24 px short. The first-run layout reaches the edge only because it was never snapped. Moving had the same flaw: it re-snapped the size, so a block flush against the screen's right edge (1920 px, not a multiple of 76) shrank when moved.

Fixed, in `snapRect` (TypeScript) and `snap_to_grid` (Rust), which stay one rule:
- **Resizing:** each edge snaps to the nearest grid line *or* work-area edge, and a block stays at least one cell.
- **Moving** (`snapMove`, planner only): the size is kept, and the position snaps so that either the leading edge sits on the grid or the far edge sits flush with the work area, whichever is nearer.
- One old expectation changed: a block spanning y 40–350 now snaps its bottom to 400 (the nearest line, rounding up at the halfway point) instead of having its 310 px height rounded to 300.

New tests in both languages: reaching the bottom and right edges, keeping full height, moving away from a flush edge and back.

This changed the code after the 1.0.0 installers were built, so they were rebuilt and the checklist continues on the new build.

## The 1.0.0 checklist run (2 December 2026)

The author: "yes run the checklist on this build". Everything passed, on the x64 installer with the final checksum above.

**Install (first build):**
- Silent install, exit code 0, no admin prompt. The entry read "Backlith 1.0.0 by Kshitij Parashar", and the Start menu shortcut was there.
- It started, and the `Run` value pointed at the installed exe.
- A second start left one Backlith running.
- **New finding:** the installer also puts a Backlith shortcut on the Desktop (Tauri's default; missed in earlier installs). Claude suggested dropping it for an app that tidies the desktop; the author hasn't decided.

**The starting state wasn't the original, by Claude's mistake:**
- The icons were in a zone, grid alignment was off, and the wallpaper pointed at a deleted `wallpaper-b.png`.
- Apply had been pressed during the earlier debug preview run, and Claude then deleted that run's data, undo record included, assuming nothing had changed.
- Claude restored the author's layout from its own saved copy before the author's Apply, so 1.0's undo record would hold the real state.

**Restoring it found two more things:**
- **A bug in Claude's restore loop:** a Windows program run inside a shell `while read` loop swallows the loop's input, so only the first icon moved on each pass. Fixed with `</dev/null`. It explains the three "nudged" icons of the earlier restore too: it wasn't Windows nudging icons.
- **Windows' grid spacing can change within a session:** it was 76×84 by then, against 76×100 earlier. With "Align icons to grid" on, Windows snaps positions to its current grid, so the restored layout kept its order but sat on 84 px rows. An Explorer restart later brought back 76×100.

**The planner:**
- The author found that a moved calendar couldn't be resized back to the taskbar (see "Snapping to the work area's edges").
- Fixed, and the installers were rebuilt.
- **Upgrade check:** the new build was installed over the old one, silently. Exit code 0; the data, including the undo record, was kept; the `Run` value stayed; Backlith was stopped and not restarted, so it starts again at the next sign-in.
- The author confirmed the resize works ("yes working").

**Apply and the wallpaper:**
- The author pressed Apply. The wallpaper was set, the icons went into the zone, and grid alignment was turned off.
- The author: "It looks fine".

**Keeping icons in their zones:**
- A new file on the Desktop went to the zone's next cell, (99, 618), within 6 s. Deleting it returned the zone to its icons.
- After an Explorer restart, the grid was 76×100 again, and Backlith put all 15 icons (its own shortcut included) onto exact cells of the new grid, in the same order, below the label. Grid alignment stayed off.

**Uninstall** ("Yes" to putting things back, "delete app data" ticked):
- The wallpaper came back, grid alignment was on again, and the icons were **identical to the author's layout saved before any of the day's tests**, on the original 76×100 grid.
- Backlith was stopped, and these were removed: the `Run` value, the program folder, `%APPDATA%\Backlith`, `%LOCALAPPDATA%\dev.backlith.app`, the installed-apps entry, the Start menu shortcut and the Desktop shortcut.

**Not run in this pass:** lock, sleep, battery saver, a real 150% screen, calendar links and uploads, and signing out and in. Each was checked earlier in plan 2 or is covered by tests, except battery saver (no battery on this PC) and a sign-out.

## No Desktop shortcut; 1.0.0 tagged (2 December 2026)

The author chose "No desktop shortcut" ("Backlith tidies the desktop, so it shouldn't add to it") and "Tag v1.0.0 and push".

Tauri's NSIS template has no setting for the Desktop shortcut:
- interactive installs show a "Create desktop shortcut" box on the finish page, ticked by default
- silent and passive installs always create the shortcut, unless given `/NS`, which also drops the Start menu shortcut

So `hooks.nsh` does two things:
- defines `MUI_FINISHPAGE_SHOWREADME_NOTCHECKED`, so the box starts unticked (the template includes the hooks file before it defines the finish page)
- in `NSIS_HOOK_POSTINSTALL`, deletes the shortcut after silent or passive installs, because the template creates it before the hook runs

Checked with a silent install and uninstall on this PC: no Desktop shortcut, the Start menu shortcut present, a clean uninstall, and the desktop untouched (14 icons). The interactive box isn't checked by hand yet; it's on the checklist.

Tagged `v1.0.0` and pushed `main` and the tag. Publishing a GitHub Release is still the author's call.

## Backlith 1.0.0 released (2 December 2026)

The author: "yes if the fixes are donem we can make a new public release".
- CI passed both jobs, Linux and Windows, on `2599bcc`, the `v1.0.0` commit, for both the `main` and the tag runs.
- The public GitHub Release "Backlith 1.0.0" (https://github.com/xitij27/backlith/releases/tag/v1.0.0) carries the two installers built in WSL, the ones whose checksums are recorded above. The release notes list the checksums, explain SmartScreen, and summarise the features and limits.
- The installers were downloaded back from GitHub and matched their checksums.

The README was also reworked, at the author's request ("make the README more professional … look at other project readmes"):
- It builds on an uncommitted rewrite already in the working tree, most likely from the peer session `backlith-08`, which was idle by then.
- Added: a screenshot (`docs/images/wallpaper-time-grid.png`, the mockup week drawn by Backlith's renderer, with made-up events), an FAQ, known limitations, a roadmap and acknowledgements. User sections now come before developer ones.
- The detailed build, test, probe and release steps moved to `docs/development.md`.

## A new logo and a stronger tagline (2 December 2026)

The author: the old logo (a light bar with a coral foot) was "so basic. It does not feel like it fits in", and the README should say Backlith is "a desktop background that is actually useful", not one "that does useful work", because "that drives more impact in the words".
- The logo is now a dark monolith (front face 4:9, as in *2001*) lit from behind by a coral glow rising over a horizon, with the wallpaper's coral "now" line and dot across it. The name read literally: a back-lit monolith. Colours come from `app/src/render/theme.ts`.
- Its source is `app/icon-source.svg`, which replaced `app/icon-source.png`. The icons in `app/src-tauri/icons/` are made from it with `pnpm tauri icon icon-source.svg` (run in `app/`); delete the `android/` and `ios/` folders it also writes. It was checked at 512 and 32 pixels.
- The tagline "A desktop background that's actually useful." is in the README, `tauri.conf.json`'s `shortDescription` and `app/src-tauri/Cargo.toml`. The README's first paragraph now opens on the problem: the wallpaper is on screen all day and tells you nothing.
- The author then asked what "The monolith behind your windows." meant. It was a pun on the name and on Windows, saying what Backlith is rather than what it does for you, so it was dropped from the README. The bold line under the logo is now the tagline, followed by "Your whole week, on your wallpaper."
- The author: "for simple changes like readme, we don't need CI, right?" So CI (`.github/workflows/ci.yml`) now skips pushes and pull requests that only change `*.md` files or `docs/`. If CI is ever made a required check for merging, docs-only pull requests would wait on a check that never runs.

## Versions (2 December 2026)

The author: "name it in versions. Let me know when we are ready to release v1 for windows." Claude's scheme, in `CHANGELOG.md`:
- **1.0.0** is the first release for Windows.
- Milestones before it are 0.x: 0.1.0 is plan 1, 0.2.0 the real desktop and wallpaper, 0.3.0 icons kept in zones, and 0.4.0 task 7.
- The version is set in three files: `Cargo.toml` (workspace), `app/package.json` and `app/src-tauri/tauri.conf.json`.
- Git tags start at v0.4.0. The older milestones are only in the changelog, because their files said 0.1.0.
- The changelog's 1.0.0 entry lists what's left before the release.

The author, the same day: "also make the taskbar representation look like a taskbar. Some non technical people might not know what a taskbar is". So the planner's taskbar band (`app/src/planner/Taskbar.tsx`) is now a small Windows 11 taskbar:
- the four-pane Start logo, a search box and four app icons in the middle
- tray dots and a two-line clock at the end
- a "Taskbar" caption, and the accessible name "Taskbar"
- on a left or right edge, the same parts stacked vertically
It was checked in the release build's planner on this PC, in a zoomed screenshot.

## Plan 2 so far: tests, failures and where things stand (2 December 2026)

The author asked for "everything including tests and failures" to be documented. The sections above record each step; this one gathers it.

### Tests, as of 2 December 2026

| Tests | Linux | Windows | Notes |
|---|---|---|---|
| `backlith-core` | 102 pass | 101 pass | One test is `#[cfg(unix)]`. |
| `backlith-sources` | 10 pass | 10 pass | On Windows the secret store is the real Credential Manager. |
| `backlith-app` unit tests | 32 pass | 33 pass | Windows adds `render::asset_url`'s test. New in plan 2: `show_picture` (alternating files, identical pictures skipped, replaced wallpaper pauses, resume after restore), `keep_icons_in_zones`, the timer waking on a change, and Apply turning off grid alignment. |
| `tests/windows_desktop.rs` | — | 3 pass, 2 ignored | The 2 ignored ones move an icon and set the wallpaper. Run once with the author's yes; both passed, and the desktop was checked identical afterwards. |
| Interface (`pnpm test`) | 56 pass | — | New in plan 2: the taskbar band (2) and the grid-alignment question (1). |

Checked by hand or by measurement, not by automated tests:
- **Spike 1:** 20-run timings and memory for headless Edge and WebView2.
- **Spike 2:** an icon moved and read back, and an Explorer restart.
- **Spike 3:** 10 recorded wallpaper swaps.
- **Spike 4:** 125% and 150% scaling.
- **First real run:** Apply, the redraw time, the zone label and the taskbar band.

### Every failure or problem met in plan 2, and what came of it

Set-up and tools:
1. Claude may not edit `~/.bashrc` (refused), and `sudo` needs the author's password, so the author ran the apt line and the PATH and git identity lines.
2. corepack's default pnpm 12 fails to start here (`MODULE_NOT_FOUND`); CI pins pnpm 10. Fixed with `corepack install -g pnpm@10`; Tauri's `beforeBuildCommand` calls plain `pnpm`, which needed it.
3. cargo-xwin runs Windows tests under wine. Fixed with the `CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUNNER=env` override.
4. Windows test runs wrote stray `bindings/` folders, because WSL passes no environment variables to Windows programs unless `WSLENV` names them. Fixed with `WSLENV=TS_RS_EXPORT_DIR/p`; `WSLENV=NAME/u` did not work here, plain `NAME` did.
5. `cargo fmt` reformatted files nobody had changed. The code isn't laid out by rustfmt's defaults, so the run was undone; don't run `cargo fmt`.
6. Copying a freshly stopped `backlith.exe` failed with "Invalid argument" until Windows released the file; a retry a few seconds later worked.

Probes and spikes:
7. The first desktop probe found "no Progman window". That was Claude's PowerShell declarations, which called the ANSI functions; with the `W` entry points the usual desktop tree was there.
8. Headless Edge gave a blank picture: Chromium won't load module scripts from `file://` without `--allow-file-access-from-files`.
9. The WebView2 runtime's `msedgewebview2.exe` does nothing when run on its own.
10. Claude first chose headless Edge without building the WebView2 route. The author: "why go with headless? I want you to test here." Measured, WebView2 won, and the choice was reversed (spike 1).
11. Examples exited at once with code 57 (`STATUS_ENTRYPOINT_NOT_FOUND`): tauri-build linked its manifest into binaries only. `build.rs` now links it into examples and tests. Cargo refused the tests line until a `tests/` folder existed.
12. Examples loaded the dev server ("localhost refused to connect"). Fixed with `--features tauri/custom-protocol`.
13. WebView2 with the GPU took 1.5 s and about 320 MB; with `--disable-gpu`, 0.5 s and about 125 MB.
14. The wallpaper recorder first saw nothing, because a maximized window covered the desktop. It minimizes all windows during a recording and brings them back.
15. The Windows API calls didn't compile at first: `VARIANT`, `SHGDNF` and `GetSpacing` have different shapes in windows-rs 0.62. Fixed.
16. A hand-made PNG for the wallpaper test would need correct checksums, so the test writes a 1×1 BMP instead.
17. Review of Claude's own code: `move_icons` leaked the shell's item handles when a lookup failed halfway, and clippy flagged two spots. Fixed.

The first real run:
18. Apply took about a minute to change the wallpaper (the timer woke once a minute). Fixed: a change wakes it at once, and the next run switched in the same second.
19. The planner didn't show the taskbar (author's request). Fixed: a "Taskbar" band.
20. Icons covered their zone's label: "Align icons to grid" snapped them onto it. Fixed by the author's choice: Apply turns grid alignment off after asking. Checked on the desktop.
21. After a restart the author couldn't find Backlith ("backlith aint open"). It was running, with its tray icon among the hidden icons. **Open:** task 7's one-copy rule will make starting it again open the planner.
22. The planner opened partly off the left edge of the screen. **Open.**
23. At 150% scaling the time-grid style clips short events and the narrow zone's label (spike 4). **Open.**
24. Not checked: battery saver (this PC has no battery); the icon inset at scales or icon sizes other than 100/125/150% with medium icons; capture while the planner is open.

### The state this PC is in now

**Restored, 2 December 2026, at the author's request** ("restore desktop and then proceed to task 7"):
- Backlith quit.
- All 14 icons moved back to the positions saved before the first run, and checked identical.
- "Align icons to grid" on again.
- The author's wallpaper (`C:\Users\Kshitij\Downloads\patrick-meme-nobg.png`) set again, and checked.
- The test run's data renamed from `%APPDATA%\Backlith` to `%APPDATA%\Backlith-test-run-2026-12-02`. Otherwise the next start would find the old Apply record and move the icons into the zone again; renaming keeps the data and makes the next start a clean first run.
- Left in place: `%LOCALAPPDATA%\dev.backlith.app` (the planner's WebView2 data), the debug build in `%LOCALAPPDATA%\Temp\backlith-run`, and the spike folders `backlith-spike1` and `backlith-spike3` there.
- **Not pushed:** the plan-2 commits exist only on this machine. Pushing is the author's call.

Found while restoring:
- **Moving icons one at a time can nudge them.** If a target cell is still taken by an icon that hasn't moved yet, Windows puts the arriving icon in a nearby cell; three of the 14 landed one cell off. Moving those three again, in an order that freed each target first, fixed it. Backlith's own "Put my icons back" moves every icon in one `SelectAndPositionItems` call; whether that avoids the nudging is not yet checked.
- **Explorer saves desktop settings to disk later.** Right after grid alignment was turned on, the live view reported it on while the saved `FFlags` still read off (0x40200220). This is the same delay that caused task 6's Explorer-restart bug.

## Planner redesign (2 December 2026)

The author: "make the planner better, because the current GUI is very basic … try doing it with impeccable skill." Impeccable is Paul Bakaus's design skill for coding agents (github.com/pbakaus/impeccable, Apache-2.0). Claude installed it for the user (`~/.claude/skills/impeccable`, its agents in `~/.claude/agents/`) by copying the repository's `.claude/` folders, not by running its installer. It is a tool, not part of Backlith; nothing of it ships.

What the author said, in impeccable's interview:
- The planner is designed first for **non-technical Windows users**, the 1.0 audience.
- It is **set up once and revisited rarely**.
- What was wrong: one long settings column, a generic and unfinished look, a plain canvas, and a confusing first run (all four).
- **Scope: the planner only.** The wallpaper renderer (`app/src/render/`) is unchanged.
- **First run: guided steps, then the planner.**
- **The look: "first windows like and then we add the gamer RGB mode as well"**, confirmed as "Windows 11 native first". The RGB theme is a later, separate task.

Built:
- **Windows 11 Fluent**, following the system's light or dark mode (`app/src/planner/fluent.css`):
  - Segoe UI Variable and Segoe Fluent Icons, both from Windows itself (Segoe UI and Segoe MDL2 Assets on Windows 10), so nothing is bundled.
  - Every colour is a CSS custom property, so the RGB theme can override them in one place.
  - The accent is Windows' default blue. Reading the user's own accent colour would need Rust; not done.
- **The shell:** a command bar with Undo (a menu with "Put my icons back" and "Restore my old wallpaper"), More (start at sign-in, as a ticked menu item) and Apply. Next to Apply, "Not applied yet" shows when the layout has unapplied changes.
- **The screen preview** fills the left, drawn like Windows' Personalization preview. A selected block gets an accent frame with round handles. Block labels show only on hover or selection, because the wallpaper already titles each block.
- **The pane** on the right has four tabs: Calendars, Style, Layout, Background. Selecting a block on the preview opens its tab.
- **The calendar style** is chosen from three small drawings of the styles. On/off settings are toggle switches.
- **First run** (`firstRun` from the core, true until the first Apply or save): the same window, with the tabs as numbered steps and Back / Next, ending on Apply. "Skip setup" leaves the steps.

Calls Claude made:
- **Buttons are 32 px tall, as in Windows, with a 44 px touch area around them** (PRODUCT.md keeps the 44 px rule). Cost if wrong: none found.
- The selection pill beside the selected zone in the zone list is Windows' own list selection mark.

Checked:
- Interface tests: 66 pass. The tests now follow the new structure: style radios, switches, the menus, and new tests for the setup steps, skipping setup, selecting a block, and the More menu.
- The production build passes.
- **Screenshots in Windows' own Edge** (headless, from WSL), so with the real Segoe fonts, at the window's default 1280×820, light and dark. They covered every tab, the setup, the Undo menu and the dialog. The page was a throwaway build of the planner with the test data, deleted afterwards. The app itself was not run.
- Impeccable's detector found nothing.

**Impeccable's finish review.** A fresh agent did the review, with no access to this conversation.

First answer: "fix", with eight items, all done:
- **Icons:** the preview's desktop icons are Windows' own glyphs by kind (Recycle Bin, This PC, folder, shortcut, document), not the first letter of the name. Shortcuts, which all drew the same app tile, now get a kind guessed from well-known app names (games, chat, browsers, mail, music, video, photo, code, terminal, office, settings, store), `.url` links a globe, and files a glyph by extension (picture, video, audio, archive, PDF, code). Showing each shortcut's real Windows icon would be exact but needs the icons read on Windows; not done.
- **Steps:** the current setup step gets the same accent pill as the selected tab.
- **No jargon:** no hex code in the copy.
- **Errors say what to do:** an unreachable calendar now reads "Backlith keeps showing the last copy it got. Check the link and your internet connection."
- **Keyboard:** the zone list is one Tab stop, with arrow keys.
- **Disabled checkbox:** the ticked "New icons go here" box looks disabled, not broken, and a caption says how to move it.
- **Dialog title:** balanced over two lines.
- **Screenshots:** a new capture at the 900×600 minimum window.

Second answer: those fixes caused two problems, both fixed:
- **Which background is in use:** the Background tab no longer showed it. The row in use now says "In use".
- **The Recycle Bin outside English:** it was recognised by its English name. It is now recognised by its shell GUID (`{645FF040-5081-101B-9F08-00AA002F954E}`), so it works on any Windows language.

Final verdict: "ship", for the fixes it scored. Interface tests: 67 pass.

Left open:
- **Small window:** at the 900×600 minimum, the preview's icon names are too small to read.
- **Suggested, not done:**
  - real Mica (needs the Tauri window to be transparent)
  - "On"/"Off" text beside switches
  - icons on the Style tab's setting rows
  - a pointer tip during the first run
  - a Retry button for a failing calendar (no command exists for it)

Impeccable's own files in the repository:
- `PRODUCT.md`: product truth
- `.impeccable/surfaces/`: the planner's design brief
- `DESIGN.md`: the design system, once written
- `.impeccable/review/` and `.impeccable/mocks/`: ignore themselves

## The 1.1.0 checklist run (3 December 2026)

The author: "yes, build the installer and run the checklist". It ran on the x64 installer, version 1.1.0, on the same PC as 1.0.0 (Windows 11 build 26300, x64, 100%, no battery). Before installing, Claude saved the icon positions and the wallpaper.

**The author's own look found three things:**
- **Scrolling:** the whole window scrolled both ways. The headless screenshots hide scrollbars, so they missed it. Fixed: only the stage and the pane scroll.
- **The LLM prompt help** was squeezed beside its button into a narrow column. The author: "this looks really ugly". Fixed: it is now its own stacked card.
- **The Background tab** looked as if both choices were active. Fixed: the two are now radios, and the one in use says "In use". The author then asked for the last three pictures to be offered again. They show as thumbnails under Picture. A new `recent_pictures` command lists the newest files in `base/`, with no new setting.

**Passed:**
- Silent install and upgrade: exit code 0, no Desktop shortcut, the entry "Backlith 1.1.0".
- The setup steps on first run, over the author's real wallpaper and icons.
- Apply (pressed by the author): the icons went into the zone, below its name, and grid alignment was turned off.
- A new Desktop file went into the zone within 8 s.
- Explorer restart: the icons stayed in the zone.
- Idle with the planner closed: 7.7 MB private, 0 ms CPU over 60 s, and no web engine.

**A stall that was the test's own fault:**
- After an Explorer restart, redraws stopped, and starting Backlith again didn't open the planner.
- A debug build with timestamped logging showed the cause. The script that closed the planner before the idle measurement sent `WM_CLOSE` to every *visible* window of Backlith's process. That includes two hidden helpers, which Windows reports as visible:
  - `dev.backlith.app-siw`, the single-instance window
  - `Tao Thread Event Target`, which carries work from other threads to the main thread
- With those closed, building the capture window fails ("failed to send message to the webview"), silently in a release build.
- **When measuring, close only the window of class `Tauri Window` titled "Backlith planner".** The 1.0.0 run happened to close only the planner.

**A real bug the logging found:**
- After every Explorer restart, placing the icons failed with "The operation completed successfully. (0x00000000)". The 2 s settle after Explorer's shell window comes back isn't always enough for the desktop's folder view to answer.
- The icons only looked right because Explorer restored its own saved positions.
- **Fixed:** the Explorer-restart handler retries every 2 s, up to 10 times. Checked with a debug build: after a restart the error no longer appears, and the icons are in the zone.
- This was in 1.0.0 too.

**The planner items (done by the author):**
- **Calendar link:** the author's company Google Workspace hides "Secret address in iCal format": admins can turn it off. Many work accounts will be the same; only sign-in (after v1) can read those. The author's personal Google calendar worked. Its link went to Credential Manager (`calendar-link:<id>.Backlith`), not to `settings.json`.
- **Uploads:** the good timetable was saved as a calendar. A broken one gave exact errors (`backlith` must be 1, no date, no end), and "Copy errors" worked.
- **Start at sign-in:** after unticking and ticking it again, the `Run` value pointed at the installed exe.
- **Undo:** "Restore my old wallpaper" brought the wallpaper back and paused Backlith. "Put my icons back" said "Your icons are back where they were." and the icons and both icon settings matched the state saved before the install. A first attempt seemed not to work; most likely it hadn't been clicked yet. `backlith.exe --undo` from a debug build did the same correctly.
- **Two usability notes from the author's run:**
  - The author didn't know where "the tray" was; non-technical users won't either. A "Paused" bar with Resume in the planner would help.
  - Right after an undo, the preview still draws the icons in the zone, because it shows where Apply would put them.

**Uninstall** (the author answered Yes and ticked "delete app data"):
- **Put back:** the icons, both settings and the wallpaper, identical to before the install.
- **Removed:** Backlith stopped, the program folder, `%APPDATA%\Backlith`, `%LOCALAPPDATA%\dev.backlith.app`, the `Run` value, the Start menu shortcut and the installed-apps entry.
- **Bug: the calendar link stayed in Credential Manager.** The 1.0.0 run never had a link added, so it never saw this. **Fixed:** with "delete app data" ticked, the uninstaller now runs `backlith.exe --forget-links` before removing the program. That deletes every link source's secret (`AppCore::forget_links`, with a test). Claude deleted the leftover credential by hand.
- **The uninstaller showed an odd icon**, Tauri's default. The author: "what is this weird logo". **Fixed:** `installerIcon` and `uninstallerIcon` are set to Backlith's `icon.ico`.
- **Both fixes checked on a real install:** the author installed the fixed build, added a calendar link and uninstalled with "delete app data". Afterwards no `calendar-link:*.Backlith` credential was left, and the program and data folders were gone.

**Checklist result:** everything run passed after the fixes above. Not run on this build: lock, sleep, sign-out, a real 150% screen, and battery saver (no battery on this PC). All are unchanged since 1.0.0. The author said "yes lets go" to releasing.

## A more realistic README screenshot (3 December 2026)

The author: the README image "doesnt look realistic enough". It was a bare render: flat colour, an empty icon zone and a blank strip where the taskbar goes. The new one (same path) is still the mockup week drawn by Backlith's renderer, now staged as a Windows 11 desktop by `app/readme-shot.html`:
- a dusk mountain landscape as the base picture, drawn in SVG (no photo, so no licence question), showing through the translucent panels
- eight desktop icons in a zone named Desktop, and a Windows 11 taskbar whose clock (1:40 pm, Wed 25/11/2026) matches the "now" line
- margins round the zone and the calendar, as a person would lay them out
- captured with Windows' headless Edge from a Vite dev server, so the Segoe fonts are real. How to redo it is in `docs/development.md`.

## Feature audit against other products (18 December 2026)

The author: "audit the features and compare it with other online offerings, I don't think anyone is working with the desktop background as we are, but I want to know what else we can add as features." The full audit, comparison table, ideas and sources are in `docs/feature-audit.md`. What was found:
- Nobody else combines the planned layout with icon zones, a plain picture with no engine running, many calendars merged without sign-in, and how busy each day is. The author's view holds for the whole package.
- But calendar-on-the-wallpaper is no longer empty: four small projects started between 9 November and 15 December 2026 (none with a star yet), and **Dayvu** is a paid Windows app ($2.99/month or $49 once) that pins Google Calendar or Outlook behind the icons, with reminders, any monitor, and one calendar at a time.
- A gap that is a bug: declined invitations are counted as busy time. `ics.rs` drops cancelled events and doesn't count free ones, but ignores the user's own `PARTSTAT=DECLINED`.
- Claude's recommended order: leave out declined invitations, "now and next" above the week, a second tool (progress or weather, then tasks), a "Show my week" window with a hotkey, better "how busy". Not decided; the author picks.
- The author then asked for a plan for these: plan 3, `docs/superpowers/plans/2026-12-18-backlith-audit-recommendations.md`, written by Claude on 18 December 2026. It holds four questions for the author (declined events dropped or faded, Progress or Weather first, the tray label and hotkey for "Show my week", working hours), each with Claude's suggested answer, and suggests releasing it as 1.3.0, 1.4.0 and 1.5.0. Not started.

## Automatic updates, 1.2.0 (18 December 2026)

The author: "we really need to start using this in our computer … Is there a way with which we can add auto updates?" Claude proposed Tauri's updater plugin with a GitHub Actions release workflow; the author: "yes, add the auto-updater as 1.2.0".

- **How it works:** `tauri-plugin-updater` (MIT or Apache-2.0). A minute after start-up, then every 24 hours, Backlith reads `https://github.com/xitij27/backlith/releases/latest/download/latest.json`. If it names a newer version, Backlith downloads that installer, checks its signature, and runs it quietly (`/S /UPDATE /R`, read from the plugin's source, 2.14.1). Backlith exits, and the installer starts the new version (`/R`). Code: `app/src-tauri/src/updates.rs`.
- **Rulings (Claude):**
  - **Quiet, with no question asked.** Backlith lives in the tray and the 1.x audience is non-technical, so updates install without a prompt. The install is per user, so there's no admin prompt either. Cost if wrong: one setting (`installMode`) and a tray item to add.
  - **Not while the planner is open.** Installing quits Backlith and would throw away a layout being edited, so the update waits for the next check. Settings are written atomically (temp file and rename), so quitting mid-redraw can't damage them.
  - **Debug builds never update**, the same as they leave the `Run` key alone.
  - **Releases are drafts.** `.github/workflows/release.yml` runs on a `v*` tag and builds both installers, their `.sig` files and `latest.json` onto a draft release. `releases/latest` ignores drafts, so nothing ships until the author publishes. Publishing is the moment every installed copy updates, so the release checklist runs on the draft's installer first.
  - **The signed update files only in release builds.** `createUpdaterArtifacts` is turned on by `app/src-tauri/tauri.release.conf.json` (`--config`), not in `tauri.conf.json`, so CI and local builds don't need the private key.
- **The signing key** (minisign, Tauri's own; separate from Windows code signing, and it doesn't quiet SmartScreen) was made by Claude on the WSL machine on 18 December 2026: `~/.tauri/backlith.key`, password in `~/.tauri/backlith.key.password`, both outside the repository. The public key is in `tauri.conf.json`. The release workflow reads the key from the secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. **If the key is lost, installed copies can never update again**, and everyone has to reinstall by hand. Keep a copy in a password manager.
- **Checked on Linux/WSL:** the Linux build and all workspace tests pass. A cross-compiled x64 build with the release config and the key makes `Backlith_1.2.0_x64-setup.exe` and its `.sig`, and a build without either still works.
- **Not checked yet:** an update actually installing and Backlith starting again on Windows. That needs a published release newer than the installed one, so it can first be seen when 1.2.1 comes out. The release workflow and `tauri-action` haven't run yet.
- Copies on 1.1.0 or earlier have no updater: 1.2.0 has to be installed by hand once.
- **Later the same day,** the author: "stop keeping everything as auto-update … it's hard to … really see how it's going … add a way with which we can manually update if the auto-update has not done its job yet." The daily check stays. The tray has **Check for updates**, and that item's label reports the last check (checking, up to date, close the planner to update to X, couldn't check), from the manual or the daily check. **Ruling (Claude):** a label in the tray menu, not a notification or a dialog, which would need another plugin. The planner still holds an update back, even a manual one, so an edit isn't lost. The tray's first line and the planner's title bar show the running version (the author asked for both).

## Time grid hours and the now line (18 December 2026)

- The author, on the "now" line drawn over the day names before 7 am: "why is this at that time level? is it because it is before 7am?" Yes: the line was placed for the time without checking it against the grid's hours. It is now hidden outside them. **Ruling (Claude):** hidden rather than pinned to the edge, which would read as 7 am.
- The author: "how to make the starting and end time changeable." `CalendarToolSettings` has `dayStartHour` and `dayEndHour` (7 and 22 when missing, so older settings load unchanged; end up to 24, start before end, checked in `validate_layout`). **Ruling (Claude):** the grid still stretches for an event outside the chosen hours, so no event is ever hidden.
- "Couldn't check for updates" on 1.2.1 (18 December 2026): 1.2.0 and 1.2.1 were still drafts, so `releases/latest` was 1.1.0, which has no `latest.json`, and the check got a 404. Publishing fixes it.

## Adding events by hand, on the preview (18 December 2026)

The author: "I would like to have a calendar tool as well. Just the way we have it in MS Teams, where I can just click in that tool the duration and then enter my stuff manually as well if I want to. So that the input is, of course, with JSON it makes things easier, right? But the calendar visualization tool within the planner can also help us add tasks ad hoc."

**First version, replaced the same day (`828194e`):** a fifth pane tab, Events, whose stage showed a separate week grid with its own arrows for other weeks. The author: "Was that needed? I think you could have just made the current preview which we have over there on the planner interactive … we will need to toggle between different modes … one mode for making sure each of the calendar or like the shortcuts path are evenly separated … Then another mode for making that calendar interactive and adding our own events … not just another whole events tab." Claude agreed: the storage was needed, the second grid wasn't. The tab, the grid, the any-week command (`events_week`, `build_week_from`) and the narrower tab padding were taken out again.

Built:
- **Two modes for the preview,** switched above it: **Arrange** (as before: move and resize the blocks, drag icons) and **Add events**. In Add events the frames, the "Make bigger" notes and icon dragging step aside, and the calendar on the preview takes the pointer (`Canvas.tsx`).
- **Drag down a day** in the Time grid to pick a time (15-minute steps; a plain click gives half an hour). A box asks for the title, with the day and times editable (`EventDialog.tsx`). **Click one of your events** to change or delete it. Clicking another calendar's event starts a new event at that time. In **Day stacks and Skyline,** which have no hours, clicking a day opens the box for that day at 9 am (the next hour, today).
- **How the preview knows where you clicked:** the renderer marks each day with `data-date`, a Time grid column with the minutes it covers (`data-from`, `data-to`), and each event with its calendar, title and times (`eventData` in `parts.tsx`). The picture doesn't change. The planner maps the pointer through the column's on-screen rectangle, so the preview's scale doesn't matter.
- **Keyboard:** "New event" opens the box for today, and a "Your events" menu lists your next 15 coming events to open.
- **Storage: one calendar, "My events",** in Backlith's own schedule format, at `calendars/my-events.json`. So JSON stays the one format: the file is checked by `check_schedule` (which gives the errors) and drawn by the same code as an uploaded timetable. Pasting or uploading JSON from an LLM works as before. Commands: `planned_events`, `save_planned_events`.

Rulings (Claude):
- **The preview shows the week the wallpaper shows,** so there's no going to other weeks on it. The box's date field takes any date, and "Your events" lists later ones. Cost if wrong: a next-week arrow on the preview, which needs a week-at-any-date command again.
- **The file name marks the calendar, not a new kind of source.** A new `SourceKind` would make an older Backlith fail to read `settings.json` and start over as a first run. Cost if wrong: none found.
- **The calendar is made on the first event and kept when the last one goes** (the file is deleted, since a schedule needs at least one event), so its colour and switch stay. Removing it on the Calendars tab deletes the events too, as with any upload.
- **An upload named "My events" never replaces it;** it becomes a second calendar of that name.
- **One-off, timed events only, on one day.** (Repeats were added on 28 December 2026.) Repeats, all-day events and events past midnight are left to the JSON route. Ends stop at 23:59, because the schedule format has no 24:00. Not asked for; add them if the author wants them.
- **No mode switch during the first-run steps;** it appears once setup is done or skipped.
- **Saved at once,** like calendar sources, not held for Apply, which is about the layout.
- **Events stay in Backlith.** Calendar links are read-only ICS, so nothing goes back to Google or Outlook. The box says so.
- Your event is found again from a click by its day, title, start and end. Two of your events identical in all four would open the first.

Checked: Rust tests (157: the calendar made once and shown in the week, sorting and checking, the last event removed, an upload of the same name), interface tests (82, new: the modes, a drag on the Time grid, a click on another calendar's event, changing and deleting yours, a day in Day stacks, the menu, errors, no switch during setup), the production build, and screenshots of both modes and the box in Windows' own headless Edge at 1280×820, light and dark, from a throwaway page with the test data (deleted afterwards). **Not yet tried:** touch.

**Tried on Windows, the same day** (the author: "try testing it out locally"; with the author's yes to stopping the installed 1.2.1 and backing up its data):
- How: `%APPDATA%\Backlith` copied aside, the installed Backlith stopped, and a debug build of `22020db` run with `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9333`. Claude drove the planner with real mouse and keyboard input over the Chrome DevTools Protocol, from a throwaway PowerShell client (WSL can't reach Windows' localhost here). Port 9222 was already taken by the author's Edge and another app's WebView2.
- On the author's real settings (Time grid, this week, 7 am to 10 pm), at 1280×820: Add events took the frames away. A drag on Saturday 19 December from 10:00 to the 11:15 step opened "New event" with 10:00–11:30, the title focused. Saving wrote `calendars/my-events.json`, made the "My events" calendar (orange), showed the event on the preview, and the wallpaper was redrawn with it about 7 s later, in the legend and Saturday's hours. Clicking it opened "Edit event"; an end of 12:00 was saved to the file and the preview. "Your events" listed it and opened it. Delete removed it from the preview and the menu, deleted the file, kept the calendar, and redrew the wallpaper. Arrange brought the frames back.
- An hour on the preview was about 24 px; the drag landed on the intended 15-minute steps.
- Afterwards: the test build stopped, the data folder put back from the copy (164 files, no "My events"), and the installed Backlith started again and redrew the wallpaper from it.

**Found on the way, and fixed:** the whole window scrolled by a few pixels whenever the pane was scrolled down on the Calendars or Background tab. The hidden file inputs behind "Choose a file" and "Choose picture…" (`.visually-hidden`, absolutely positioned) had no positioned ancestor, so they sat against the page and stretched it. The pane's content is now their positioning box. Measured in Edge with the Calendars pane scrolled 260 px: the page was 882 px tall in a 728 px window before, 728 after. Older than this feature (since 1.1.0's redesign); headless screenshots hide scrollbars, so they missed it.

**Smoother switch between the modes (19 December 2026).** The author found the switch between Layout & settings and Add events jarring: the pane vanished and the preview jumped to its new size. It now uses the browser's view transitions (`document.startViewTransition`, in WebView2; absent in jsdom, where the switch stays instant): the preview (`.screen`, `view-transition-name: screen`) morphs to its new box in 250 ms with the decelerate curve, and the rest of the window cross-fades. The change runs inside `flushSync`, and `useViewScale` sets its scale in a layout effect, so the "after" picture already has the new scale. Reduced motion (Windows' animation effects off) turns it off. **Not yet looked at on Windows**: only the type check, the 120 interface tests and the build were run. Show/Hide settings uses the same `smoothly(...)`.

## Usability critique of the planner (18 December 2026)

The author set a goal: "make sure the product is easy to use and intuitive. Use any product design skills or frontend skills to determine how good our product is."

How: Impeccable's critique, with two separate reviewers. One did a design review (Nielsen's heuristics, cognitive load, personas). The other ran the design detector over the source and the running page at 1280×820, 900×600 and 853×547 (150%). Both used the real planner on the Vite dev server with test data and an in-memory API, from a throwaway harness page (deleted afterwards). Windows' headless Edge gave the true Segoe look; Playwright's Chromium was used for clicking and the detector. The full report, all 37 findings, is in `.impeccable/critique/2026-12-18T06-07-06Z__app-src-planner.md`.

**Score: 23/40, "Acceptable".** The preview, and Add events on it, were judged the product's best idea. Most problems were in the pane and in how saving works. The detector's own findings were false positives (Fluent card layering, the taskbar label inside the preview picture, a line break from the fallback font), apart from one real one: pane group headings at the browser's 16.4 px instead of 14 px.

Fixed (finding numbers from the report):
- **F12** "Where do I find this link?" under the link field, with steps for Google, Outlook and iCloud. **F14, F15, F16:** plain words: "private link", "AI chatbot" instead of LLM and JSON, "Paste the link here", "For example, Work"; upload errors say to paste them back into the chatbot.
- **F1, F30** The "Day starts and ends" row is stacked (it wrapped one word per line, also in Edge with Segoe) and shown only for the Time grid. **F2** Each tab and setup step opens at its top; Next used to land on step 2 half-scrolled.
- **F3** The Style heading says Apply puts it on the wallpaper. Closing the planner with unapplied changes asks "Close without applying?" (Keep editing / Close without applying); this needs the window permission `core:window:allow-destroy`. **F6** "Not applied yet" has Discard.
- **F4** The "Undo" menu is now "Restore": it never undid an edit. **F5, F18** While Backlith is paused, the planner shows it with a Resume button (new `resume` command). Restoring the old wallpaper from the planner now also ticks the tray's Pause, as restoring from the tray did. Before, the planner told users to resume "from the tray", which the author had found users can't find.
- **F7** Deleting an event offers Undo. **F8, F36** Removing "My events" warns that its events are deleted, and Remove is red.
- **F9** The Layout tab switches the preview back to Arrange. **F10** "No free space for a new zone" now says to drag an edge of the calendar inward. **F11, F23** The first Apply says the wallpaper is set and keeps itself up to date, where Backlith's icon is, and that Add events exists; the icon count comes after. **F24** Apply no longer jumps back to the Calendars tab.
- **F17** Add events zooms the preview to the calendar, and the drag outline shows its times. **F19** The Add events caption matches the style ("Click a day" for Day stacks and Skyline).
- **F35** Dialogs keep Tab inside them and give focus back on close. **F37** Pane group headings are 14 px Body Strong.

Left for the author to decide, or for later:
- **Apply's scope:** should Style and Background save at once like calendars, leaving Apply only for moving icons? It would remove the main source of confusion (F3).
- **More room for events at 150% scaling:** the zoom helps, but the 380 px pane still takes half an 853 px-wide window. One option is hiding the pane in Add events.
- **The first layout:** it fills the screen, so a second zone needs room made by hand first (F10). It could leave a column free.
- **Step 1, Calendars,** shows a link form, a drop area and the chatbot box at once (F13). A "Where is your calendar?" choice first would show one path.
- **Not done:** renaming "Load skyline" and "Full day (hours)" (F28, F29); a real Ctrl+Z for layout edits; the smaller P3s (F20–F22, F25–F27, F31–F34).

### Second round, the same day

The goal's check said the first round wasn't enough: the critique's own priority issues were still open and nothing was re-scored. So Claude made the calls listed above as open, and ran the critique again.

Rulings (Claude):
- **Add events hides the settings pane,** so the zoomed calendar gets the whole window (about 580 px wide at 150% scaling, from about 400). The switch's first half is now "Layout & settings", since it brings the pane back.
- **The Calendars step asks how to add a calendar first** (an online calendar, a calendar file, a timetable with an AI chatbot) and shows only that form (F13).
- **"Add icon zone" makes its own room:** on a full screen it narrows the calendar from its right edge, on the icon grid, by at least 3 columns, as long as 8 are left, and says so (F10). The first layout itself is unchanged.
- **Apply stays the way to put Style and Background on the wallpaper.** Saving them at once would split one saved layout in two, and the Style heading, Discard and the close prompt now cover the confusion. Cost if wrong: the reviewers still list it (second run F5, P2).

**Second critique: 26/40, up from 23** (`.impeccable/critique/2026-12-18T06-25-10Z__app-src-planner.md`). The design reviewer also read the Rust core and found two real bugs that the harness had hidden:
- **F1, P0, "Save without moving icons" never drew the wallpaper.** Only `apply_layout` wrote the undo record, and `tick()` draws nothing without one. Yet setup ended and said "Saved". Windows has "Align icons to grid" on by default, so most first runs offer that choice. **Fixed:** a new `apply_without_moving_icons` writes the undo record with `moved_icons: false` (a new optional field; older records mean true) and sets the wallpaper. Backlith then never touches the icons or Windows' icon settings, not even after an Explorer restart, until a real Apply, which updates the record.
- **F2, P1, Apply while paused reported success but changed nothing.** **Fixed:** both Applies resume, and the tray's Pause follows.

Also fixed from the second run:
- **F3:** setup's Next adds a link typed but not added, instead of dropping it.
- **F11:** with nothing to add, the button says "Skip for now".
- **F15:** an unnamed calendar is named after its service ("Google calendar").
- **F4:** messages above the workspace shrink the preview instead of pushing it out of the window.
- **F7:** clicking another calendar's event in Add events says whose it is, with "Add an event here", instead of opening a blank "New event".
- **F8:** an overlapping drop says why it went back.
- **F9:** clicking an icon selects its zone.
- **F10:** the Layout copy says icons can be dragged between zones.
- **F12:** during setup the drag caption shows only on the Layout step.
- **F13:** "New icons go here" is a button, "Put new icons here", not a checkbox that can't be unticked.
- **F18:** Discard can be undone.
- **F22:** "Your events" lists the shown week's earlier events too.
- **F23:** the chatbot steps are numbered.
- **F24:** a shorter end-of-setup message.

Not done from the second run: F14 (focus a new zone's name), F16 (two accent buttons in step 1), F17 ("Not applied yet" is faint), F19 (Apply enabled with nothing pending; kept, since it re-places icons after "Put my icons back"), F20, F21. The detector's remaining hits are the known misfires, plus low contrast inside the preview's dimmed past days, which is the renderer's, outside the planner.

Checked: Rust 158 tests (new: resume redraws at once and stays resumed), interface 91 tests (new: paused bar and Resume, Discard, tab scroll, Layout tab back to Arrange, close guard, delete Undo, the zoom, the dialog's focus trap, the "click a day" caption, the My events warning, the link help, hours only for the Time grid), the build, the detector over the changed files (nothing) and the page, and Edge screenshots of the fixed states. **Not tried on Windows yet:** the close guard and Resume in the real app (the capability is checked when the app is built, and the build passed). Second round: Rust 160 tests (new: save without moving icons draws the wallpaper, leaves icons and Windows' settings alone through an Explorer restart, and a later Apply takes over; Apply resumes a pause), interface 98 tests, the build, the detector, and Edge screenshots.

### Third critique and the last fixes (19 December 2026)

**Third critique: 28/40, "Good"** (`.impeccable/critique/2026-12-19T01-10-11Z__app-src-planner.md`; the trend is 23 → 26 → 28). No P0 is left. The detector found nothing real in the planner's own window, in light or dark mode: no page scroll, no overflow and no console errors in any state. Its remaining hits are the known misfires, and the low contrast inside the preview comes from the wallpaper's dimmed past days.

Fixed from it:
- **F2, P1, Add events showed only the wallpaper's week.** On a weekend most of a Monday-to-Sunday week is past, and next week couldn't be reached. Add events now has a week stepper (‹ This week · Next week ›, up to 8 weeks ahead) and opens on next week at the weekend. The preview command takes `weeksAhead`, and `build_week_from` is back in `week.rs`. The caption says the wallpaper still shows this week. The event box notes when a day has already passed.
- **F3:** the first-Apply question is now "Let Backlith place your icons?", with "Place my icons", "Leave my icons" and Cancel. The body says what it turns off in Windows and how to undo it.
- **F5:** setup's Next says what it added ("Added Google calendar: 37 events in the next 8 weeks").
- **F6:** the paused bar says Apply also brings the calendar back.
- **F7:** dragging a block on the Layout tab no longer flips the pane to Style.
- **F9:** the end of setup points to the Start menu, and to ^ for hidden tray icons.
- **F15:** upload errors no longer carry over between the file and chatbot ways.
- **F16:** a drag ends at the step nearest the pointer, not one step past it.

**F1, P1, two ways of committing:** the model is kept (calendars and events save at once; layout, style and background wait for Apply). Saving Style and Background at once would split one saved layout in two. What the reviewer asked for as the least fix is done: each tab with unapplied changes gets the same accent dot as "Not applied yet", named "not applied yet" for screen readers, so nothing has to be remembered. Together with the Style heading, Discard with Undo and the close prompt, that leaves the choice of model, not its visibility, as the author's to revisit.

**Restore on this PC, fixed:** when Windows reported no wallpaper file at the first Apply, as on this PC, "Restore my old wallpaper" no longer fails. It removes the picture (`SPI_SETDESKWALLPAPER` with an empty path, the documented way), so Windows shows its plain background colour, and pauses Backlith as before. It says why: a solid colour or Windows Spotlight leaves no picture to put back, and Spotlight is chosen again in Settings › Personalization › Background. Tested with the pretend desktop (`restore_without_a_recorded_picture_shows_the_plain_background`).

**Left, with the reason:**
- **F4:** the icon question comes back on every Apply after "Leave my icons".
- **F8:** notes still move the preview a little, by design since round 2: they shrink it rather than push it out.
- **F10:** there is no sample week before the first calendar.
- **F11:** calendars can't be renamed or given a new link.
- **F12:** there is no Ctrl+Z history and there are no shortcuts.
- **F13:** keyboard editing of the canvas is not done; it is a recorded decision.
- **P3s:** F14, F17–F22.

Checked: Rust 162 tests, interface 100 tests, the build, the detector over the changed files (nothing found), and Edge screenshots of Add events and the Apply question.

### Fourth critique and its fixes (19 December 2026)

**Fourth critique: 30/40, "Good", every heuristic at 3** (`.impeccable/critique/2026-12-19T01-44-26Z__app-src-planner.md`; the trend is 23 → 26 → 28 → 30). The detector found nothing real in the planner's own window, in light or dark mode, including keyboard focus states, the rename field and both dialogs. Its one judgement call was the mode switch, which DESIGN.md didn't document; it is now (with the tab dots, Undo and Redo, keyboard focus and the sample week).

The same round also built what the third critique left open: "Leave my icons" is remembered (F4), Ctrl+Z and Ctrl+Y undo layout edits (F12), calendars can be renamed (F11), a focused block moves and resizes by arrow keys (F13), and a labelled sample week shows before the first calendar (F10). The author's standing goal ("make sure the product is easy to use and intuitive") was checked again by the Stop hook after each round, and each time it asked for more than "Good".

Fixed from the fourth critique:
- **F1, P1, "Put my icons back" didn't last.** Backlith moved the icons into the zones again at the next start or when a file appeared on the desktop, and after an Explorer restart it turned Auto arrange back off first. Put-back now marks the icons as not Backlith's (`moved_icons: false`), the same state as "Leave my icons", until a real Apply. The message says so.
- **F2, P1, the result of adding a calendar was out of sight** below the pane's fold. Results and upload errors scroll into view, and the note names the calendar ("Added Outlook calendar: 37 events in the next 8 weeks.").
- **F3, P1, Ctrl+Z was dead after clicking a radio or switch,** because any input counted as typing. Only text fields, and dialogs, keep their own undo now.
- **F4:** visible Undo and Redo buttons in the command bar. **F5:** closing with unapplied changes offers "Apply and close". **F7:** the end of setup is a note with "Close planner" and a pointer to Add events. **F9:** saving an event says so, with Undo. **F10:** with "Leave my icons" remembered, changing zones makes Apply ask again. **F11:** a dialog gives focus back to what opened it (the opener is taken before autofocus moves focus). **F18, F26:** wording ("calendar", "is back"; the event box says events show once Backlith resumes while paused).

Left: F8 (the accent Apply stays in Add events), F12 (a drawer for the pane at 150%; the pane already hides in Add events), F13, F14–F17, F19–F25, mostly P3. F6 is covered by the finish note.

Checked: Rust 165 tests (new: put-back lasts), interface 112 tests, the build, and the detector over the changed files.

### Settled: F1, and the last open items (19 December 2026)

**F1, two ways of saving, is decided (Claude, not left open):** calendars and your own events are data and save at once; anything that changes the picture's layout, style or background, or moves icons, waits for Apply. Why: Apply is the one step that touches the desktop (icons, Windows' icon settings), and a layout half-saved would put a different picture on the wallpaper than the one being arranged. The cost of two models is handled where it hurts: tab dots and "Not applied yet" show what waits, Discard and Undo/Redo take it back, and closing asks "Apply your changes before closing?" with "Apply and close". The author can still choose otherwise; this is the standing decision until then.

Also done:
- **The settings pane can step aside** ("Hide settings" / "Show settings" beside the mode switch). It starts hidden when the window is under 1000 px wide, which is the 1280×820 window at 150% scaling, so the preview gets about 600 px instead of 425 (fourth critique F12). Setup always shows it.
- **Finished setup steps are buttons back to themselves** (F17).
- **Icons can change zones without dragging:** the selected zone lists its icons, each with "Move to…" (F20).
- **The week stepper shows its dates** ("Next week · 21 – 27 December") (F22).

Checked: interface 115 tests, the build, and Edge screenshots of the narrow window and the zone's icon list.

### Fifth critique (19 December 2026)

**28/40, "Good"** (`.impeccable/critique/2026-12-19T02-34-21Z__app-src-planner.md`). The trend is 23 → 26 → 28 → 30 → 28. Each run used a fresh reviewer, and the scores differ by about two points between runs, so 28 and 30 are the same band, not a fall. The detector found one real thing, the end-of-setup note's line length (about 147 characters). The rest was the preview, the documented mode switch, or Linux fonts.

Fixed from it:
- **F1, P1:** in Add events, Ctrl+Z undid a hidden layout change instead of the event just saved. There it now takes back the last event save or delete, and layout Undo and Redo are disabled.
- **F2, P1:** setup step 1's brightest button was "Skip for now". The link field now comes first, with the name optional below it. The help opens by itself on the first run. "Skip for now" is a plain button.
- **F3:** before any calendar, the caption says the wallpaper's week stays empty until one is added.
- **F4:** an error about an edit (such as an overlap) clears when the next edit lands.
- **F5:** keyboard focus arriving on a block selects it but no longer switches the pane (WCAG 3.2.1).
- **F7:** the settings pane shows by default. Hiding it is remembered across visits. Starting hidden in narrow windows, from the last round, is dropped: returning visitors came for the settings.
- **F9:** "Apply and close" also closes after the icon question.
- **F18 and the detector's line length:** the end-of-setup note is two short sentences, with keyboard focus on "Close planner", and notes are kept to 75 characters a line.
- Also: the accent Apply is plain when nothing is pending, and an unreadable timetable leads with "Backlith can't read this timetable yet", with the checker's list under "Details for the chatbot".

Left, mostly P3: F6 (notes rescale the preview), F8, F10–F17, F19–F22.

**Where this leaves the goal.** Five critiques with fresh reviewers each found new things, and that list will not empty: each run surfaces new P3s. "Excellent" (36/40 and up) would need product changes rather than polish, such as signing in with Google and Microsoft instead of pasting a private link, which decision 2 of the v1 design left for after v1. The P0 and P1 findings of every run are fixed, and the two bugs found only in the real app are fixed and checked there.

**The author's decision (19 December 2026):** asked whether to stop at "Good", plan Google and Microsoft sign-in, or run another polish round, the author chose "Good is enough for now". The usability work stops here. The fifth critique's remaining findings (F6, F8, F10–F17, F19–F22, mostly P3) are in its snapshot for later. Sign-in stays on the roadmap as the step that would lift setup further.

### The last rounds tried on Windows (19 December 2026)

The author: "Yes, run it". As before (backup, installed copy stopped, a debug build of `25ca933` driven over the DevTools protocol, everything put back).
- **Worked:**
  - Ctrl+Z right after clicking a style radio, and the Undo and Redo buttons (Undo greys out when there's nothing left).
  - "Hide settings": the preview grew to 1088 px.
  - A broken pasted timetable: the core's two errors appeared and the pane scrolled itself (222 → 438 px) to show the whole error box.
  - "Add icon zone" made room by narrowing the calendar, and said so.
  - "Move to…" put "This PC" into the new zone, and the Layout tab got its dot.
  - Closing asked "Apply your changes before closing?"; "Apply and close" saved both zones, redrew the wallpaper and closed the planner.
- **Found, and fixed: the planner went blank.** After the timetable errors, switching to the Layout tab unmounted the errors' scroll helper, and React crashed with "l is not a function". The helper's effect returned `scrollIntoView(...)`. In current Chromium and WebView2 that returns a Promise, which React took for a cleanup function. jsdom returns nothing from that call, so no test saw it. The effect now has braces. A new test fakes the Promise; it fails without the fix and passes with it. The rebuilt copy then ran the same steps without the crash.
- Afterwards: the data put back (164 files), and the installed Backlith started again on the one-zone layout and redrew the calendar.

### Tried on Windows (19 December 2026)

The author: "Yes, run it" (back up the data, stop the installed 1.2.1, test the fixes in a debug build of `1981924`, put everything back). Claude drove the planner with real input over the DevTools protocol, as on 18 December.
- **Close prompt:** with an unapplied style change, a close request (`WM_CLOSE`, as the close button sends) showed "Close without applying?" and the window stayed. "Keep editing" kept it; Discard cleared the change and offered Undo. With nothing pending the planner closed, and Backlith stayed in the tray. So `core:window:allow-destroy` and the close listener work.
- **Apply** reported "Everything was already in place." and redrew the wallpaper.
- **Add events, full window:** the settings pane hidden, the calendar 970 px wide at 1280×820 (about 830 before), 30 px per hour (about 24). The drag outline showed "10:00 am – 11:00 am", and the event saved.
- **Pausing:** with a built-in Windows picture set as the wallpaper, the next redraw paused Backlith ("changed outside Backlith"). **Found:** the open planner didn't show it until the window was reopened. **Fixed:** the tray's `show_paused`, `show_resumed` and its Pause item send a `paused-changed` event, and the planner reloads on it. Checked live on a rebuilt test copy: Backlith paused in the background and the bar with Resume appeared in the open planner, with "Deleted … Undo" under it and the preview shrunk to fit both.
- **Resume:** the bar said "Backlith is running again", `paused` went false, and the calendar was redrawn a second later.
- **Found, not fixed: "Restore my old wallpaper" can't work on this PC.** The undo record from the first Apply (18 December, 05:16) has `wallpaper: null` and there is no copy in `base/`. Windows reported no wallpaper file, which is what a Windows Spotlight or solid-colour background gives. Restoring those would mean reading and setting Windows' background type, not a file. Until then the menu item fails with "Backlith has no record of your old wallpaper."
- Afterwards: the test copy stopped, the data folder put back (164 files), and the installed Backlith started again and redrew the calendar from it. "Save without moving icons" wasn't tried live: it needs a fresh first run and would change the icon settings; its tests cover it.

### The last fixes tried on Windows (19 December 2026)

The author: "Yes, run it". As before: the data backed up, the installed Backlith stopped, a debug build of `73d4af9` driven with real input over the DevTools protocol, and everything put back afterwards.
- **Tab dots:** a style change marked Style only; Discard cleared it.
- **Week stepper:** on a Saturday, Add events opened on "Next week", 21–27 December, with two events from the author's timetable (the real core's `weeksAhead`). "Earlier week" went back to 14–20 December.
- **Restore on this PC:** "Restore my old wallpaper" removed the picture (Windows' `WallPaper` value went empty, so the plain background showed), paused Backlith, and explained why and how to get Spotlight back. Resume brought the calendar back within seconds.
- Afterwards: the test copy stopped, the data folder put back (164 files), and the installed Backlith started again and redrew the calendar. The first-Apply question wasn't shown live, since this PC's icons are already placed with grid alignment off; it is covered by tests and a screenshot.

## Deadlines (19 December 2026)

The author: "I want to be able to add deadlines too". Built the same day, not yet looked at on Windows.

- **A deadline is a moment, not a span:** an event whose end is its start. That is already how calendar feeds such as Moodle and Canvas send deadlines (`DTSTART` = `DTEND`), and the core already carried such events into the week, so one representation covers both: those feeds now get the deadline drawing for free. A deadline books no time, so it changes neither the day's hours, its level nor its free gaps, and it fades once past like any event. Ruling — cost if wrong: if the author wants deadlines to count towards how busy a day is, or a heads-up days before, that is new work.
- **Schedule format:** a new optional field, `"due": "17:00"`, instead of `start` and `end` (the checker, `schemas/schedule-v1.json` and the LLM prompt all have it). `end` equal to `start` stays an error, now with the hint "for a deadline, write `due` instead". Explicit rather than start = end, so a hand- or LLM-written file says what it means. Still format version 1: old files are unchanged and stay valid.
- **Add events:** the event box has an Event / Deadline switch at the top; a deadline has one "Due" time. Between the planner and the core a deadline travels as a `PlannedEvent` with `end` = `start`, and `my-events.json` writes it as `due`. Switching a deadline back to an event gives it an hour. No separate "New deadline" button: the switch is in the one box every way in opens. Ruling — cost if wrong: one more button.
- **On the wallpaper:** in Time grid, a line in the calendar's colour across the day at the due time, with a small flag "Due 17:00 · title" under it (over it at the grid's bottom edge). Deadlines get no lane, so one inside a meeting doesn't halve the meeting's width. Day stacks shows a row reading "Due 17:00" with a coloured left edge; Skyline a diamond instead of a dot and "Due 17:00". With titles hidden a deadline reads "Deadline", not "Busy".
- **Not done:** all-day deadlines ("due Friday", no time; a time such as 23:59 stands in), repeating deadlines in the planner (the format allows `due` with `days`), and VTODO tasks from feeds (not read at all).

Checked: Rust tests (168, among them deadline parsing, the schema agreeing with the checker, a deadline at the window's first midnight, and `my-events.json` round-tripping `due`), the 124 interface tests (4 new), the type check and the build.

## Calendar data

- **First:** ICS links, with no login. Google's "Secret address in iCal format", Outlook's "Publish calendar", iCloud's public calendar links.
- **Later:** Google Calendar API, Microsoft Graph, CalDAV (iCloud, Fastmail, Nextcloud). Each can return busy and free times directly: Google `freeBusy`, Graph `getSchedule`, CalDAV free-busy-query (RFC 4791).
- Repeating events must be expanded. Plain ICS parsers often do not do this; for example Python needs `recurring-ical-events` on top of `icalendar`, and in JavaScript `ical.js` can expand them.
- A work Microsoft 365 account may forbid publishing an ICS link. Graph then needs an app registration, and possibly an administrator's consent.
- A secret ICS link gives anyone who has it full read access to that calendar. Keep it like a password, in a git-ignored config file.

## Ideas for "how busy"

- Booked hours compared with working hours, for each day.
- The longest free block in each day.
- How many meetings run back to back.

## Windows details to remember

- The scheduled task must run as the signed-in user ("Run only when user is logged on"). A task that runs whether or not the user is logged on runs outside the desktop session and cannot set the wallpaper.
- A console program started by Task Scheduler flashes a console window each run. Use a windowless launcher, such as `pythonw.exe` for Python, or build the script as a GUI-subsystem executable.
- Setting the wallpaper: `IDesktopWallpaper::SetWallpaper` (one image per monitor) or `SystemParametersInfo(SPI_SETDESKWALLPAPER)`.
- Drawing the PNG: a headless browser screenshot of the same page. Microsoft Edge is on every Windows 10 and 11 machine and can do this headless, so nothing extra has to be installed. Playwright is the alternative.
- Desktop icons sit on top of the wallpaper. Keep a column clear in the layout.

## Ubuntu notes, for later

- The author's machine (22 November 2026): Ubuntu 24.04.5 LTS, GNOME 46, X11 session, one 1920×1080 screen, dark mode.
- Ubuntu 25.10 dropped the GNOME session on X11, and 26.04 LTS is Wayland only. Avoid X11-only tricks (Conky as a desktop window, `xwinwrap`). GNOME on Wayland has no background layer for apps, so use the image route.
- Set both `org.gnome.desktop.background picture-uri` and `picture-uri-dark`: in dark mode GNOME reads the dark one.
- GNOME may not reload an image when its path is unchanged. Switch between two filenames.
- Use a systemd user timer, not cron: cron jobs cannot reach the session bus, so `gsettings` fails there.
- Ubuntu's Chromium is a snap, and snaps cannot read hidden folders such as `~/.cache`. Use Playwright's own Chromium.
- A live version on GNOME would be a GNOME Shell extension drawing into the background. The extension API changes with each GNOME release.

## Open questions

Settled since 22 November 2026: the language (Rust and TypeScript, one Tauri app), the calendars (ICS links first, sign-in later) and the look (the three styles). Open now:
- What counts as busy beyond hours booked: working hours, the longest free block, back-to-back meetings (see "Ideas for how busy").
- Whether to push plan 2's commits to GitHub, and when.
- The open items in "Every failure or problem met in plan 2" above: finding Backlith after a restart, the planner opening off-screen, and clipping at 150%.
- A way to pick a different base picture, and showing the base in the planner's preview (left from plan 1).
- Which features come next: the ideas and Claude's recommended order are in `docs/feature-audit.md`, and plan 3 builds the first five. Of its four questions for the author, the second tool is answered (boards, 28 December 2026); the other three are open.
- Boards and repeats, once the author has used them: whether anyone misses an order by due date. (Settled on 29 December 2026: the author needs other columns than the three, see "Columns of your own"; a repeat can be left out on a day and fall on several weekdays, and cards can be due.)
- Whether to make the background interactive (asked 28 December 2026: "is it possible to make the background interactable? let me know"). Claude's answer, from this project's measurements and a web search, with nothing tried: yes, in one of two ways.
  - **Wake on click (Claude's suggestion).** The wallpaper stays a picture. A click on a board or the calendar on the bare desktop opens a borderless window exactly over it, drawn by the same renderer, so it seems to come alive in place: drag cards, type, add an event. Esc or a click elsewhere closes it, and the picture is redrawn. Idle use stays about 7 MB and 0% CPU; about 120 MB while it's open, like the planner; opening should take about as long as a redraw, 0.5 to 1 s. `BoardsStage` and Add events can be reused. Icons are already kept out of the blocks, unless the user chose "Leave my icons".
  - **Always live,** a web page in a window behind the icons, as Lively does. About 100–150 MB all the time, which the author turned down on 22 November 2026, and it rests on a trick Microsoft doesn't document: some wallpaper apps broke on Windows 11 24H2, and Microsoft held the update back for PCs that had them (https://www.theregister.com/2025/04/14/windows_11_24h2_hold/). Typing is its weak spot: Lively gives a wallpaper the mouse by default but not the keyboard, and hides the desktop icons when the keyboard is on, so that typing doesn't select them (https://github.com/rocksdanister/lively/wiki/Web-Guide-IV-:-Interaction, https://github.com/rocksdanister/lively/wiki/Common-Problems).
  - To prove first for wake on click, on Windows: noticing the click at all, since Windows gives clicks on the desktop to Explorer. Raw input or a low-level mouse hook are documented ways; then check that the desktop is what's under the pointer, and no icon. It has to work after Win+D too, which is how people reach the desktop. A window that only sits below all others isn't enough: Rainmeter's are reported to disappear on Win+D since 24H2 (seen in search excerpts only; the forum refused the page). Then: whether the change from picture to window flickers, single or double click, and touch.
- Whether to port Backlith to macOS, and how far (asked 20 December 2026). Claude's estimate from reading the code, with no macOS API tried: the core, the sources (the `keyring` crate supports the Keychain), the planner, the tray (it becomes the menu bar) and the updater carry over. To write for macOS: drawing the picture with WKWebView's snapshot in place of WebView2's capture (`render.rs`), 1–2 days; setting the wallpaper with `NSWorkspace` (macOS keeps the old picture if the file name stays the same, and it changes only the current Space), about 1 day; screen and usable area, start at sign-in, Low Power Mode and the lock state, 1–2 days; a Dock and menu bar in place of the planner's taskbar mock-up, 1–2 days; a macOS job in `release.yml` that builds a `.dmg` for Apple Silicon and Intel, about 1 day. Moving desktop icons is the hard part: it works only through AppleScript to Finder, macOS asks for permission first, "Use Stacks" and "Sort by" break it, the grid spacing comes from Finder's settings, and Retina screens count points, not pixels. Estimate 1–2 weeks, unproven. Outside the code: an unsigned app is close to unusable on macOS, so a release needs an Apple Developer account ($99 a year) and notarization; and testing needs a Mac, which the author doesn't have (CI can build and run the unit tests only). Claude's suggestion: a wallpaper-only Mac version first, icons once AppleScript is checked on a real Mac.

## The week header is removed (19 December 2026)

The author, looking at the wallpaper: the week summary (hours booked, busiest and lightest day, the calendar legend) "feels pointless", and the week number and date range above the days repeat what the dates over each day already say. So the whole header above the calendar is gone, the calendar gets its height, and the core no longer works out the week's total, busiest or lightest day. The mockups in `docs/mockups/` and the v1 design still show the header; they are left as the record of what was first planned.

## Using less memory (19 December 2026)

The author: "how to make this more efficient? even deskflow occupies lesser ram than this program." Measured first on the author's PC, with 1.3.0 installed and the planner closed: Backlith 4.5 MB private working set (Task Manager's figure) and 10 MB private, against Deskflow's 12 MB and 39 MB, with no web engine running. So at rest Backlith was already the lighter one. The large figures are the planner's WebView2 engine (about 200 MB while open, counted under Backlith by Task Manager) and the engine started for each redraw (about 100 MB for about a second, every 5 minutes). The author chose two fixes, "do A and B and measure on Windows":

- **A: the planner runs with the GPU off too.** `BROWSER_ARGS` in `lib.rs` holds the flags (wry's defaults plus `--disable-gpu`) for both the planner and the render window. The render window keeps its own WebView2 folder.
- **B: a timed redraw that would draw the same picture is skipped,** so no engine starts for it. `same_picture` in `backlith-core/src/redraw.rs` compares the render inputs with the minute reduced to what the picture shows: the minute itself while the Time grid's now line is on the grid, which of today's free gaps have passed for Day stacks, and nothing for Skyline. Events turning "done", a new day and every other change are in the input already. The core keeps the input of the picture on the wallpaper next to its bytes, so whatever clears that record (resume, Apply, restoring the wallpaper, a wallpaper replaced outside Backlith) forces the next redraw, and anything that marks a redraw due (a change) always redraws. With the author's settings (Time grid, 7 am to 10 pm) the night's redraws stop: about 100 a night fewer. **Keep in step:** the TypeScript uses of `nowMinute` in `TimeGrid.tsx` and `DayStacks.tsx` point to `drawn_minute`; a new use of the clock in the picture has to be added there too, or the wallpaper goes stale until the next change or midnight.

Measured on the author's PC (19 December 2026, 10:13–10:27), summing private memory over Backlith and its WebView2 processes every 100–250 ms. Installed 1.3.0 against a debug build with both fixes (the planner's and the redraw's memory is WebView2's, the same in debug and release):

| | 1.3.0 | with A and B |
|---|---|---|
| Idle, planner closed | 10–11 MB, 1 process | 7.0–7.4 MB, 1 process |
| Planner open, settled | 203 MB, 7 processes (297 MB while loading) | 113–122 MB, 7 processes |
| One redraw (during the grid's hours) | about 107 MB (Task 9) | about 94 MB peak, engine about 1 s |

With the GPU off the planner looked right (captured with `PrintWindow`: preview, now line, side pane). The skipping itself (B) was checked by tests only (`the_clock_changes_the_picture_only_where_it_shows`, `a_timed_redraw_is_skipped_when_the_picture_would_be_the_same`): the measurement ran at 10 am, inside the grid's hours, where every 5-minute redraw is needed and one came at 10:25 as it should. The author's data was backed up first and compared afterwards (settings and undo record unchanged), and the installed 1.3.0 was started again.

Measuring from WSL: `Start-Process` from `powershell.exe` keeps WSL waiting on the started program; start it with `Invoke-CimMethod Win32_Process -MethodName Create` instead. `SetForegroundWindow` from a script is refused while the user is at the PC, so take a window's picture with `PrintWindow` (flag 2), not a screen grab.

**Released as 1.3.1** at the author's request ("okay release it as 1.3.1", 20 December 2026), together with deadlines, the removed week header and the preview's morph, all made after the 1.3.0 tag.

**The 1.3.1 checklist run (20 December 2026, 03:35–03:55, on the draft's x64 installer, Windows build 26300, x64, 100%, no battery).** Installed silently (`/S`) over 1.3.0, as the updater does: exit 0, 1.3.1 in place, no Desktop shortcut, Start menu shortcut and the installed-apps entry ("Backlith", Kshitij Parashar, 1.3.1). Passed: a second start brought the planner forward with one copy running; the planner drew correctly and closed without asking with nothing unapplied; idle 6–9 MB with no web engine; planner open 124 MB, its engine gone on closing; **no redraw and no engine in 11 minutes at night** (03:38–03:49, outside the grid's 7–22 hours; 1.3.0 would have done two); a new Desktop file moved into the new-icons zone at once; after an Explorer restart Backlith kept running and put every icon back in its zone, in order. Explorer came back with a different icon spacing (76 × 100 instead of 76 × 77), and the icons follow it: Windows' change, not Backlith's. The wallpaper looked right (no header, today marked, past events dimmed, no now line at night). **Not run:** deadlines on Windows (the author chose to publish without, "publish it now"), the close prompt with unapplied changes, lock, sleep, scaling, sign-out, wallpaper changed outside Backlith, Restore and uninstall (that code is unchanged since 1.3.0, which passed them), and the automatic update from 1.3.0 (this PC was already on 1.3.1). Published the same night; `releases/latest/download/latest.json` serves 1.3.1.

## A planner, not only a timetable (28 December 2026)

The author: "I want this application to become something like an everyday or every week or every month kind of planner, where I can set recurring events and see stuff directly on my background screen. Not just a timetable of sorts, but also like a place where I can set reminders for stuff. Right? Or maybe even make a widget for workflows … from an idea of Kanban board, internship could be one Kanban board … General house stuff like cleaning, laundry, that can be one board, then studies can be one board, right? Because I'm a university student. And so on. Like I want a widget which can do that. And the calendar widget can also be simplified, right? Instead of showing the next seven days or just 7 days of the week in general, you could have something like we could customize that. How many number of days you want to show how much space you want that to occupy, etc. I think the space part is already done."

This settles two open points: reminders do belong in Backlith (the feature audit left that to the author), and the second tool is boards, not plan 3's Progress.

Built for 1.4.0 on the branch `planner-boards-reminders`, and merged into `main` the same day, together with the agent tools below, at the author's word ("merge it with main"). Released as 1.4.0 (below) before it had run on Windows as an app:
- **Boards.** A new kind of block, `board`, with a name and columns of cards. Any number of them, added and named on the Layout tab, placed and resized like the calendar. **Edit boards** above the preview adds, changes, drags and deletes cards.
- **Repeats.** `"repeat": "daily" | "weekly" | "monthly"` beside `date` in the schedule format, with an optional `until`; "Repeats" in the event box.
- **Reminders.** `"remind"`, minutes before, in the schedule format; "Remind me" in the event box; a Windows notification from the tray part.
- **Days shown.** This week, or 1 to 31 days from today. More than 7 are drawn as rows of weeks (`WeekRows.tsx`).

Rulings (Claude):
- **Cards save at once; boards wait for Apply.** The standing rule: data at once, layout with Apply. So a board takes cards only once it's applied. Otherwise a card moved onto a new board would be lost if the board were then discarded. Cost if wrong: one more step the first time.
- **Cards are kept in the layout, in `settings.json`,** not in a file of their own, so the preview, the redraw and undoing a removed board work as for any block. Saving cards also puts them into every layout Ctrl+Z can step back to; without that, undoing a move of the calendar would bring old cards back.
- **Edit boards shows the boards at full size, not zoomed on the preview.** The author wanted Add events on the preview rather than in "just another whole events tab", so zooming to the boards was tried first. Three boards beside the calendar gave text of about 7 px in the planner's usual window, and cards behind "+N more" couldn't be reached. It is still the same renderer in the same place, with every card shown.
- **Three fixed columns, To do, Doing and Done; a card is only a text.** The file holds each column's name and any number of columns, so other columns need only fields in the planner. The last column is dimmed, and a card moved there goes on top, so the wallpaper shows what was done last.
- **Repeats are every day, week or month, and one event.** Changing or deleting is for all of them; one day can't be skipped or moved. Something on three weekdays is three events, or a timetable file, whose `days` can list them. Cost if wrong: weekday buttons and a skip list in the event box; the format has `days` and `skip` already.
- **A monthly event on the 31st falls on the last day of a shorter month.** Google Calendar skips such months; for rent or a form, a missed month is worse than a day early.
- **Still schedule format version 1,** as for `due`: old files stay valid.
- **Only events in Backlith's own format remind** ("My events", and timetable files with `remind`). Google and Outlook remind you of theirs. A reminder missed while the PC was off or asleep shows late, up to a day; `reminded.json` keeps how far they were shown, so none shows twice. They go on while Backlith is paused, since a pause is about the wallpaper and Backlith can pause by itself. They stop while the calendar is switched off.
- **The notification stays until it's snoozed or dismissed** (`scenario="reminder"`; Windows does the snoozing). It goes through the `windows` crate Backlith already uses, so there's no new plugin.
- **Hidden weekend days don't count towards the number of days,** so three days are three columns on a Friday too. This changes one old case: "Next 7 days" with the weekend hidden showed five columns and now shows seven.
- **More than 7 days look the same in every style:** a Time grid or Day stacks in four rows has no room to read.
- **`settings.json` says version 2 only while the layout has a board.** 1.3.1 can't read one and would call the file damaged and start over; now it refuses the file and leaves it alone. (Plan 3, Task 4.)

Found out:
- Windows shows notifications only from an app ID it finds on a Start menu shortcut. The installer already puts `dev.backlith.app` there, and it is on the author's PC. A build that was never installed shows none.
- `ToastNotifier::Setting` can't tell beforehand whether they'll show: it says "Element not found" for every app that hasn't shown one yet.
- The minute timer ran every 60 s from whenever Backlith started, so a reminder could be up to a minute late. It now wakes as each minute starts.
- **Dropping a file on the Calendars tab probably never worked on Windows (not fixed).** Tauri's own drop handler is on by default, and wry then calls `SetAllowExternalDrop(false)`, so the page gets no drop. "Choose a file" works. The planner's window needs `disable_drag_drop_handler()`; try it on Windows first.

Checked: 182 Rust tests on Linux and 187 on Windows (new: repeats, reminders shown once, late, after a restart and after the clock goes back, cards saved without touching the rest, the notification's texts on real Windows), 145 interface tests (22 new), and the build. Four deliberate faults (old cards left in the undo history, reminders not noted on save, no limit on lateness, a repeat matching any day) each failed a test. The planner ran in Chromium with real mouse input against a stand-in for the core: three boards added, named, applied and filled; cards added, dragged, reordered, edited and undone. Screenshots in Windows' own Edge, in dark mode, looked right.

**Not yet tried:** a real notification on screen, the app itself on Windows, and touch. The steps are in `docs/windows-checklist.md`.

## Setting it up by talking to an AI agent (28 December 2026)

The author: "how to let AI agents interact with this so I can setup stuff while talking to an AI agent". Built the same day on the same branch, for 1.4.0, as earlier "how to …" questions were. Not yet tried with a real agent against the real app.

- **MCP** (modelcontextprotocol.io), because it is what agents speak: Claude Code, Claude Desktop, VS Code, Cursor and others. The agent's app starts `backlith.exe --mcp` and talks to it over standard input and output. That process answers the protocol itself and passes each tool call to the Backlith in the tray (`app/src-tauri/src/agents.rs`).
- **Six tools:** `get_overview`, `change_events`, `add_board`, `change_cards`, `change_calendar`, `add_timetable`. They use the planner's own `AppCore` functions, so the same checks apply, and an error says what to do about it.

Rulings (Claude):
- **A named pipe between the two processes, not a port.** Only programs of the same Windows user can write to it, and those can read Backlith's files anyway; web pages and other PCs can't reach it. It costs nothing while no agent is connected. The pipe's name holds the user's name, as pipe names are shared by everyone signed in to a PC.
- **No changes while the planner is open,** as for updates: a layout being edited there would overwrite the agent's change at Apply, or the other way round. The agent is told to ask the user to close it. Cost if wrong: letting events and cards change under an open planner, which then has to follow.
- **An agent's board goes on the wallpaper at once,** without an Apply. It is placed where "Add board" would put it (`room_for`, in step with `geometry.ts`), which never moves an icon.
- **Not offered to agents:** removing boards and calendars, moving icons, the background, and adding a calendar by its link, since the link would go to the agent's company. The overview does include the titles and times of all calendars' events, as an agent can't plan around what it can't see. The README says where that goes.
- **All or nothing, and the same call twice does no harm:** agents make mistakes and send calls again. Events have no ids, so an agent removes one by copying it whole.
- **The protocol is written by hand,** about 50 lines, instead of adding the Rust SDK. It speaks both eras: the 2026-07-28 revision, where each request names its version, and `initialize` before it.
- **No screen for it in the planner:** the README has the steps. A "Connect an AI agent" page would suit people who don't use a terminal.

Found out:
- **"Not applied yet" could stay after Apply (fixed; in every version up to 1.3.1).** `serde_json` reads about 1 in 10 of the layout's fractions back one step off (2 of 25 widths with 76 px cells), and the planner compares them exactly. The feature `float_roundtrip` makes them exact. `cargo test --workspace` hid it, because another crate's tests turn the feature on; `-p backlith-app`, as CI's Windows job runs, shows it.
- Backlith's installer closes every process of its exe through Windows' Restart Manager, so an agent's `--mcp` process doesn't block an update. The agent's app may need a restart afterwards.
- Claude Code 2.1.314 opens with `server/discover` and speaks 2026-07-28 from then on.

Checked: 196 Rust tests on Linux and 203 on Windows, among them the whole way there: the real exe started with `--mcp`, the pipe, and a Backlith on the pretend desktop, with six agents calling at once. Claude Code, with a scratch configuration, connected from WSL to the debug and the release exe and listed the tools.

**Tagged as 1.4.0** at the author's request ("okay create a new release. I install it and then we try", 28 December 2026). The tag makes a draft release; the author installs it from there, and it is tried on their PC before it is published, since publishing updates every installed copy.

**Published the same evening, before it was tried,** at the author's word ("can you publish it please"). The tray's "Check for updates" on their 1.3.1 had said "Up to date" and seemed to do nothing: the updater sees only published releases, and the menu closes before its label can show a result. The risk to others is small: 1.3.1's installers were downloaded three times in eight days, and `latest.json` is fetched once or twice a day, so the author's PC is probably the only one running Backlith. `releases/latest/download/latest.json` serves 1.4.0, and its installer has the checksum in the release notes.

**The automatic update works, start to finish** (seen for the first time on the author's PC, 28 December 2026, 20:28, from 1.3.1 to 1.4.0 with the tray's "check again"): the program was replaced, Backlith started again by itself within seconds as one copy, and it redrew the wallpaper a second later. The settings file was unchanged to the byte, the `Run` value was kept, the installed-apps list said 1.4.0, and no Desktop shortcut appeared. This settles whether an update restarts Backlith. `backlith.exe --mcp` then reached the real app and read its overview. Idle: 8.4 MB private, 0 ms CPU over 20 s.

**Still to try on the author's PC:** a reminder on screen, boards on the wallpaper, and an agent's changes (steps in `docs/windows-checklist.md`).

## Components, and one way around them (28 December 2026)

The author, looking at 1.4.0's planner with a board just added: "The current UI feels so hard to use because if you think about it, like calendar is there, then after that boards is in some corner. We should understand that calendar, boards, and so many other things which you have they're supposed to be available as different options, like widgets, you know. The whole app revolves around the calendar and it's so hard to do things navigate around and stuff like that."

The cause was the structure. Of the pane's four tabs, Calendars and Style were about the calendar alone, and boards were the last section of the third, Layout. A new board took cards only after an Apply, through a switch above the preview. Five critiques had polished those screens without questioning them.

Claude's first version made the calendar, boards and icon zones equal in a list, but kept the switch above the preview (Widgets, Add events, Edit boards). The author, seeing a screenshot: "I dont like another set of menus being created here to navigate through. Why cant we rename widgets to components and click on the component in the side bar to go further to edit it?"

Built on the branch `components`, and merged and tagged as 1.5.0 the same day (below):
- **The sidebar is the only way around.** It lists everything on the desktop as equals: the calendar, each board, each icon zone, and the background. "Add a component" below offers each kind with a small picture.
- **Clicking one opens it.** The left side then shows that one alone, large enough to read: drag on the calendar to add events, or add and drag a board's cards. The sidebar has the rest about it: your events, your calendars and the style, or a board's name, and "Remove from desktop". Back returns to the whole screen, where components are moved and resized. An icon zone and the background keep the screen, since that is where they show.
- **Gone:** the four tabs, the switch above the preview, "Hide settings", and the "Your events" and "Your cards" menus. Your events are listed on the calendar's page, and the cards themselves take keyboard focus.
- **The calendar is a choice like the rest.** It can be removed and added again. Its calendars, your events and their reminders are kept.
- **A new board takes cards at once.** They go on the wallpaper with it, at Apply.
- **Setup starts with the components,** then Calendars, Style and Background. Without a calendar, the middle two are left out.

Rulings (Claude):
- **"Component" is the word users read,** as the author asked. In the code they stay layout items, since a component is something else in React.
- **On the preview, a press marks a component, a drag moves it and a double-click opens it.** Opening on a single click would take the resize handles away before anyone could use them. (Changed the same day: see the next section.)
- **After adding one, the list stays open** with the new one marked there and on the preview, so it can be placed first. Cost if wrong: opening it at once saves a click.
- **The open calendar is drawn as large as the window allows, not zoomed from the wallpaper.** Beside boards the calendar is often low and wide: zoomed, one like the author's would have about 12 px an hour beside the sidebar, and now it has 31. It doesn't show how a style fits on the screen; Back does.
- **One board at a time.** A card can no longer be dragged straight onto another board; its box still moves it there.
- **Cards don't move between a saved board and one not applied yet.** If the new board were then discarded, the card would be lost. That was why a board had to be applied before it took any cards.
- **One Undo for the last thing done,** whether an event or a card saved, or a change to the layout. A layout change ends the offer to take back what came before it.
- **Without an icon zone, Apply doesn't ask about icons** and leaves them and Windows' icon settings alone.
- **A new component takes the strip left under it** when that is too low for another one. Before, a board added under a calendar like the author's left about 230 px of nothing. `room_for` in Rust does the same for what an agent adds.
- **In the sidebar, a double-click counts as one click.** Many people double-click everything in Windows. The second click pressed whatever came under the pointer: with animations off it removed the board just opened, and "+ Board" always added two.
- **The sidebar can't be hidden,** since it is the way around. Cost if wrong: at 150% scaling the preview of the whole screen is about 425 px wide.
- **Agents are told when the calendar isn't on the wallpaper:** `calendarOnWallpaper` in `get_overview`, and in the answers of `change_events`, `add_timetable` and `change_calendar`.

Found on the way, and fixed:
- Removing the zone that takes new icons and then undoing that left two zones taking them, and Apply greyed out without a reason. The code changed the layout in the undo history in place.
- A click on a component that was off the icon grid moved it. That happens after Windows changes its icon spacing, as it did on the author's PC on 20 December.
- The preview drew the wallpaper with the planner's line height, so its text sat a little higher than in the real picture.
- In Day stacks beside a board, "1h 30m" broke in two and pushed the day's bar into its events. "Today" overlapped the next day in columns too narrow for it.
- After Apply, "Everything was already in place." was about the icons only. It now says that the wallpaper is up to date first.

Checked: 197 Rust tests (1 new), 158 interface tests, the type check and the build. Six deliberate faults each failed a test. On a throwaway page with made-up data and Windows' own fonts: adding, naming, filling, dragging, applying and undoing with real mouse, keyboard and touch input in Chromium; and screenshots at 1280×820, 900×600 and 853×547 (150%), dark and light. The accessibility checker axe-core found nothing in nine states but past events and done cards too faint to read where they are edited; they are brighter there now. Compared pixel by pixel with 1.4.0's, the wallpaper is identical in all three styles, and beside a board in Time grid.

Impeccable's critique was run by Claude on its own work, not by separate reviewers like the five before, so it gave findings (an empty column that didn't say it can be clicked, buttons adrift in the message bar, a stale "Added" note) and no score to compare.

### Tried on Windows (28 December 2026)

The author: "yes, run it on my PC". As before: the data backed up and checked by hash, the installed 1.4.0 stopped, a debug build of the branch driven with real input over the DevTools protocol, and everything put back. Afterwards all 176 files, the icon positions, both icon settings and the `Run` value were identical, and 1.4.0 had redrawn its wallpaper.

- **Worked, on the author's real settings:** the list with every component; opening the calendar (about 30 frames a second with the GPU off, one hitch of 117 ms); dragging a new event onto it; a new board named and given three cards before any Apply, then on the wallpaper 0.6 s after one; a card dragged to Done, on the wallpaper in 0.9 s, and taken back with Ctrl+Z; double-clicks on the preview and in the sidebar; the calendar taken off and put back, with its calendars kept; and what an agent is told while it's off. With the planner closed, 7.9 MB and no web engine.
- **Found and fixed: Backlith froze for good when the planner was opened while the wallpaper was being redrawn.** The planner stayed blank and the tray stopped answering. It happened on the first try of an experiment that opened it right after a change. The code is the same in 1.4.0. A second start opened the planner's window from inside an event handler, in the middle of making the hidden window that draws the wallpaper, and WebView2 can't make one window inside the making of another. The planner's window is now made from a thread of its own (`open_planner` in `lib.rs`), as Tauri's documentation says to. Eight openings at 0 to 900 ms after a change, four of them during the redraw, then all worked.
- **Found and fixed: the caption said to drag a component's edges to resize it, but that moved it** unless it was selected first and dragged by a round handle. Any edge now works, anywhere along it, and shows its handles on hover.
- **Not tried:** touch, 150% scaling, setup on a fresh install, and a reminder on screen.

For the next time:
- Playwright on WSL can drive the planner: a small server on WSL pipes each connection through a `powershell.exe` to the DevTools port on Windows. Give it another port number than the planner's: WSL shows its own listening ports on Windows' 127.0.0.1, so with the same number it connects to itself. Playwright shows pages in light mode unless told `emulateMedia({ colorScheme: null })`.
- Open the planner only after the first redraw, or the drawing engine takes the DevTools port.
- `robocopy /MIR` skips files whose size and date are unchanged, such as WebView2's cache indexes. Add `/IS /IT`, and check by hash before starting Backlith again.

## No more Apply, a look of its own, and boards as one list (28 December 2026)

The author set a goal for the planner: "make the app easy and intuitive to use. You are following the windows design theme at the moment but youre free to make it better and change it."

Claude first counted what the main tasks cost on the branch as it was (commit 35ec09e). Two things stood out. Everything ended in dialogs and Apply, with two ways of saving to understand: events and cards at once, the rest at Apply. And connecting a calendar meant finding a well hidden page of Google's alone.

| Task | Before | Now |
|---|---|---|
| First start to a wallpaper | 5 clicks, 4 screens | 1 click, 1 screen |
| Three new cards on a board | 4 clicks, 3 dialogs | 2 clicks, Enter after each |
| Tick a card off | 4 clicks, or 1 and a drag | 2 clicks |
| A new board with a name | 4 clicks | 1 click, then type |
| Rename a board | 3 clicks | 2 clicks |
| Change the calendar's style | 3 clicks | 2 clicks |
| From the calendar to a board | 2 clicks | 1 click |
| Connect Google Calendar, right after the first start | 3 clicks, and finding Google's page yourself | 2 clicks, then paste; Backlith opens the page |

While this was built, the author looked at a picture of a board: "The boards should also have the flexibility to have only 1 To Do board. Instead of all 3 like doing and done too. And just the title internship is enough to tell me that the list below it is for the stuff I need to do. I dont need another text saying To Do to tell me the tasks which are supposed to be done. It unnecessarily occupies space on the screen."

Built on the branch `components`, and merged and tagged as 1.5.0 the same day (below):
- **No Apply.** A change is saved 0.6 s after the last one and drawn at once (`desk.ts`). The window says "Updating your desktop", and "Your desktop is up to date" only once the core reports that the picture is set (`drawing` and `drawn`, from `timers.rs`). If it can't be saved or drawn, a note says why and offers to try again. Closing waits for the last change.
- **One Undo for everything,** also events and cards. The letters of a name are one step. A note's own Undo goes once something else was changed.
- **Things are changed where they are.** Cards, column names and board names are typed on the board. The event box opens beside its day. No dialog is left over the window.
- **The sidebar always lists everything,** with the options of what is open under it. Before, opening something replaced the list.
- **The first start is one question with switches,** shown on the user's own screen, and one button.
- **Connecting a calendar** asks where it is, then shows only that service's steps. Backlith opens Google's or Outlook's page. A pasted link or chatbot answer is tried at once.
- **A board is one list or three columns** (Look). As one list it has no column heading, on the wallpaper either, nothing on it counts as done, and a card ticked off goes. In the data it is simply a board with one column.
- **Settings** has Backlith's own switch, "Start with Windows", and putting the icons and the old wallpaper back. The tray icon opens the planner with a click; its menu is on a right click.

Rulings (Claude):
- **Live changes replace principle 1 of PRODUCT.md,** "changes wait for Apply". Apply protected people from surprises. A picture of the real screen, a line that says when it's there, and Undo do that without a second idea to learn. Cost if wrong: an experiment is on the desktop for a moment. The first start still waits for its button, so nothing is touched before it.
- **Icons move by themselves only when they are Backlith's to move.** With an icon zone at the first start they are, and the welcome says so. If they were left alone or put back, or Windows arranges them, the picture shows them where they really are, and the zone's page asks before moving them.
- **A single click opens.** This changes the ruling of the section above: with resizing from any edge there is no need to select first.
- **Making a board one list lets its done cards go,** with the number said before and a note with Undo after. The other way, keeping them out of sight, would pile up cards nobody sees. What was in Doing stays.
- **New boards start with three columns,** as before, since the author said "also". Cost if wrong: one more click for each new board.
- **A list keeps the board's size.** The author can now drag it narrower; Backlith doesn't resize what someone placed.
- **Two choices, not a column editor:** one list or three columns. Adding and removing single columns can come when someone asks. The author did on 29 December 2026, see "Columns of your own".
- **The look extends Backlith's own logo** instead of a drawn design world: a dark slab on a floor, lit from behind, with the wallpaper's two typefaces and its coral. The light swells when a change reaches the desktop, since the desktop itself is hidden behind the window. Every colour is still a custom property, for the gamer RGB theme. The details are in `DESIGN.md`. Replaced the next day, see "A quieter window".
- **Fluent is gone, not Windows' habits:** light and dark mode, contrast themes, Windows' icon font, Ctrl+Z, right click for the tray's menu.
- **Agents still can't change anything while the planner is open.** It saves whole layouts, so it would overwrite them.

Where the calendars' links are, read on the services' help pages on 28 December 2026 (see Sources):
- Google: Settings › "Settings for my calendars" › the calendar › Integrate calendar › "Secret address in iCal format". Work and school admins can hide it. The public address above it works only for public calendars.
- Outlook on the web: Settings › Calendar › Shared calendars › Publish a calendar › "Can view all details" › the ICS link.
- iCloud, on an iPhone: Calendars › ⓘ › Public Calendar › Share Link. Anyone with the link can see it.

Found on the way, and fixed:
- The event box couldn't take the keyboard focus: it was hidden while it was being placed, and a hidden field can't have it. Escape then closed the calendar instead. jsdom focuses hidden fields, so only a real browser showed it.
- Comparing the saved layout as text would have saved it for ever if the core wrote the fields in another order. The saved layout now counts as what was sent.
- A zone moved while Backlith was off didn't take its icons along when it was switched on again.
- The core only printed that the wallpaper couldn't be drawn. The planner now says it.
- Dragging a card down its own column landed one place off, as the card kept its place while the gap opened. It now leaves the list while it's in hand.
- Tauri keeps files dropped on a window from the page unless told otherwise (its documentation), so the drop area could never work on Windows. The planner's window now gives them to the page, and the page turns away what is dropped beside the drop area, which the web view would otherwise open in its place.
- Now that a click on the tray icon opens the planner, a double click asked for two windows at once. They are opened one at a time.
- The keyboard's focus fell back to the start of the window when the button that had it went away with what it did: after Escape in a new card, Delete on the screen, or Undo in a note. It now goes on to what is open.

Checked:
- 198 Rust tests on Linux (1 new), 205 on Windows with the 5 that change the real desktop left out, and 159 interface tests, rewritten for the new window. Fourteen deliberate faults: thirteen were caught, and the last showed a condition that wasn't needed.
- On a page with a stand-in for the core, made-up data and Windows' own fonts, in Chromium: 25 tasks with a real mouse, keyboard and finger, each checked against what reached the core; every card of a list dragged to every place; the whole window by keyboard alone; pictures in light, dark and a contrast theme at 1280×820, 900×600, 1280×670 and 2560×1392.
- axe-core found nothing in 19 states, in both modes. 1,920 texts measured against what is really drawn behind them have a contrast of 4.5:1 or more (3:1 for large ones). All 316 controls are at least 44 px high to a finger.
- The wallpaper is pixel for pixel the same as before, but for boards that are one list.

### Tried on Windows, the new planner (28 December 2026)

The author: "yes, run it on my PC". As in the run before: 179 files of data backed up and checked by hash, the installed 1.4.0 stopped, a debug build driven with real input over the DevTools protocol, and everything put back. Afterwards the files, all 11 icon positions, both icon settings, the `Run` value, the wallpaper's setting and the installed program were identical, and 1.4.0 was running again.

On the author's real settings and desktop, all of this worked:
- **Changes land by themselves:** a new wallpaper 1.0 to 1.35 s after a change, 0.6 s of which is the wait for the next one, and 0.45 to 0.7 s after an event. The window said so 5 to 95 ms later, never before. When a zone was moved it was 0.4 s later, as the icons are moved in between. Undo, Redo, Ctrl+Z and Ctrl+Y each reached the wallpaper.
- **A board:** added, named and filled with three cards by typing alone, a card ticked, one dragged, then made one list. On the wallpaper its name is the only heading. A tick on the list and Undo in the note.
- **The real icons:** with the zone's upper edge dragged two cells down, all 11 moved by exactly 200 px, and after Undo each was where it had been. "Put my icons back" moved them to their places from before Backlith, the picture showed them there, and "Place my icons here" put each back into its place in the zone.
- **Closing 60 ms after a click on another style:** the window went after 0.3 s, with the style saved and on the wallpaper.
- **Off and on:** a change made while Backlith was off was saved, and drawn 0.6 s after it was switched on.
- **The tray icon,** clicked by the message Windows sends for it: a click and a double click each opened one window, after about 0.1 s. Seven openings 0 to 950 ms after a change, three of them during the redraw, never froze.
- **The very first start,** with the data folder moved aside: one question, nothing on the desktop touched until the button, then the wallpaper after 0.7 s and all icons in the zone, and "Where is your calendar?".
- **Connecting:** a wrong link and a broken file are told in place, a made-up timetable went in, and Google's page opened in the author's browser.
- An AI agent added cards to the one-list board, last and in the order given.
- Opening a component runs at about 50 frames a second without the GPU, with no frame longer than 50 ms. The open planner took 142 MB, and with it closed Backlith took 8.5 MB and no web engine.

Found and fixed: a link that doesn't work said only "the calendar server answered 404". It now starts with "That link didn't work".

**Not tried:** dropping a file from Explorer, the tray's menu on a right click, touch, 125% and 150% scaling, a contrast theme, and a reminder on screen.

For the next time: `Rename-Item` on the data folder gives a first start without deleting anything. The tray icon's window has the class `tray_icon_app` and takes message 6002 with the mouse message as `lParam`, so a click can be sent without moving the author's mouse.

**Merged into `main`, pushed and tagged as 1.5.0** at the author's word: "yes, merge it, push it and prepare the 1.5.0 draft" (28 December 2026). The tag makes a draft release, since publishing updates every installed copy.

**The way over an AI chatbot was there but hidden.** The author, looking at "Where is your calendar?" while the draft was being built: "btw for adding a calender, is it not possible to use that prompt method which was there before?" It was under "A timetable", which said nothing about a chatbot. It is now "A photo, PDF or web page: An AI chatbot turns it into your calendar", with "Copy the prompt", in the author's word for it. Lesson: whoever looks for a way that existed before looks for its old words. At the author's word ("yes, put the new label into 1.5.0") the first tag, whose build was stopped before it made a draft, was replaced by one with this change.

**Published at the author's word** ("publish it once the draft is ready", 29 December 2026, 00:22). Checked first, on the draft's own files: GitHub's tests and both installers built from the tagged commit, the checksums, both update signatures against the key in `tauri.conf.json` (a changed file is refused), the version and signatures in `latest.json`, and the program inside the x64 installer, which is 1.5.0 with the same window as the build here. Afterwards `releases/latest/download/latest.json` served 1.5.0, and both installers downloaded from the addresses in it had the checked sums. The release checklist was not run on these installers: a debug build of the same version, but for two wordings, had run on the author's PC the evening before (above). The notes say what is still untried.

**Still to see on the author's PC:** the automatic update from 1.4.0 to 1.5.0, and the rest of `docs/windows-checklist.md`.

## A quieter window (29 December 2026)

The author, with a picture of 1.5.0's open calendar on their own PC: "theres a lot of stuff on the screen and it is overwhelming for the eyes. Can you make it simpler". (The picture's title bar says 1.5.0, so it had reached their PC; whether by the automatic update or by hand wasn't said.)

What was on that picture, counted on the page with made-up data, beside what is there now. "Around" leaves out the drawn calendar or screen itself:

| Around | To press | Texts | Words |
|---|---|---|---|
| My desktop | 10 → 8 | 20 → 8 | 58 → 11 |
| The calendar | 20 → 12 | 28 → 11 | 63 → 19 |
| A board | 30 → 29 | 34 → 18 | 99 → 44 |
| Connecting a calendar | 25 → 17 | 40 → 19 | 112 → 47 |
| A new event | 29 → 19 | 36 → 16 | 72 → 26 |

(Counted again after the next section, whose × beside the open name is one of them.)

The cause: every option of what was open stood beside it all the time, nearly all of them things to change once in a season. And the look added its own: a red light, a frame, a floor with a line of help, and coral on six things at once.

Built on the branch `simpler`, not merged or released:
- **The sidebar is the list and nothing else.** My desktop, the components, Add a component, Settings. The logo is gone, as the title bar has it, and Background is now in Settings.
- **"Options" at the end of the open row** shows that component's options under the list, and hides them again. An icon zone's show at once, since it has nothing else to open.
- **One flat ground.** No light, frame, floor, dividers or shadows, and at most one coral button.
- **Plain lists instead of pictures** for the style and the days, since the stage shows a change at once.
- **The open calendar is drawn plainly** (`plain` in `CalendarBlock`): without the bars and "0h · Light", and with every second hour. The wallpaper is not touched, and is pixel for pixel the same.
- **What is news comes and goes:** Undo when there is something to undo, "On your desktop" for two seconds.
- **The event box** asks for a title, a day and two times. The rest is behind one line, which is open when the event has some of it.
- **An icon zone's "Move to" menus** are plain text until the pointer is on them, as five boxes under each other were the loudest thing left. (Behind one line since the next section.)

Rulings (Claude):
- **The signature look of 1.5.0 goes after one day.** It was the loudest thing on the screen, and a planner is opened for a moment to do one thing. `DESIGN.md` now measures by how much there is to take in.
- **"Options" is a word, not a gear or three dots:** it needs no guessing, and takes no line of its own. It is no second navigation, which the author doesn't want: it opens what the sidebar always showed.
- **Some things cost a click more:** the style 3 instead of 2, a new board 2 instead of 1. Adding events, cards and ticking off cost the same as before. (One list and removing cost more at first, too. The next section put them on the board and in the row: 2 and 1.)
- **A failing calendar is marked in its row,** as its message would otherwise be hidden with the options.
- **The help lines are gone.** What can be done shows under the pointer: a frame and a name on the screen, a pointer that can draw on the calendar, circles and "Add a card" on a board. Cost if wrong: dragging a time on the calendar is found later; "New event" is beside it.

Checked: 164 interface tests (5 new, and about 40 changed to the new arrangement) and 198 Rust tests; the 25 tasks and 25 drags with real input; axe-core in 21 states, light and dark, without a finding; 1,136 texts at 4.5:1 or more; 386 controls at least 44 px high to a finger; pictures at 1280×820 and 900×600, in light, dark and a contrast theme; the hours' two boxes in five time formats. **Not yet run on Windows.**

## What people try first has to work (29 December 2026)

The author, with a picture of 1.5.0's sidebar and its "Remove from desktop": "instead of showing a separate option to remove from desktop, just add an x button beside the component name. These are some intuitive things which you can figure out by yourself. If there is any other intuitive thing like this fix it too".

So the whole window was gone through with one question: what would someone try first who knows Windows but not Backlith, and does it work? Built on the branch `simpler` after the quieter window, not merged or released:

| What someone tries | Before | Now |
|---|---|---|
| Take a component off the desktop | "Remove from desktop" at the end of its options | × beside its name in the list, or Delete |
| Rename a board or an icon zone in the list | A Name field under the row that already says the name | A click on the name of the open one, or F2 |
| Hide, rename, recolour or remove a calendar | A dot, a switch, and behind the name a Name field, colours and "Remove this calendar" | A box in its colour, the name typed where it is with the colours under it, and × |
| Drag an event to another time | A second event was drawn over it | It moves. Its lower edge makes it longer or shorter |
| Let an event start later | The end stayed, so it ended before it started and couldn't be saved | The end goes along |
| Close the event's box without saving | Only Escape; a click elsewhere saves | × in its corner |
| Turn a board into one list | Options › One list | A button across from the board's name |
| Double-click an event, an hour or "New event" | The box opened and closed again at once | It stays open |
| Double-click a card's × or its circle | The next card, which moved up under the pointer, went too | One card |
| Double-click Add or Delete in the box | A second box opened, or the note's Undo, just come up under the pointer, brought the event back | Once |
| Right-click | The browser's menu, with Refresh and Print | Nothing. In a text field, the menu with Paste |

Rulings (Claude):
- **The × shows on the open row and under the pointer,** not on every row at once: the same day's first wish was a calmer window.
- **No × on the picture of the screen.** Tried: once a component is marked, the resize corner's room for a finger covers it, and on a narrow icon zone it lies on the icons. The list is right beside it, and Delete works on the picture.
- **A component goes at once, a calendar asks.** Undo brings a component back with all it had, and its note says what went with it ("and its 6 cards") or stays ("Its icons stay on your desktop"). A calendar's link is deleted from Windows' password store, so Undo can't. Going on to something else means keeping it.
- **A dragged event takes all its repeats along,** as changing it in the box does. One of every day only changes its time, as every day has one already.
- **Dragging over another calendar's event still draws a new one:** lunch goes into an office day that way.
- **The list of a zone's icons with "Move to" is behind one line.** Icons are dragged on the picture; the list is for who can't drag.
- **A double-click is one press within 500 ms and 4 px,** Windows' own default. Pointer events don't tell which press of a double-click they are, so the window counts. The arrows for the weeks and Undo are left out, as they are pressed several times in a row. Cost if wrong: with a slower double-click set in Windows, an event's box closes again.
- **An event from a file or a chatbot's answer said "Change it there",** but there is no there. It now says to add that calendar again.

Still not as someone would expect: **an event of an added timetable can't be changed by hand.** The author's own is one. It is in Backlith's own format, so it could be; the event's box would have to learn `days` and `skip`.

Found out:
- **While the focus goes from one field to a button, for a moment nothing has it.** React runs effects within that very moment when leaving the field changes something, so the one that looks after lost focus took it to the sidebar, and the button never got it. It now looks a moment later. Only a real browser shows this: in the tests' stand-in, moving the focus is one step.
- **Enter in a field that goes away also presses what gets the focus next,** unless the key's default is prevented.
- **A colour picked right after typing a name could bring the old name back,** as the core hadn't answered yet. What was last sent counts now.

Checked: 182 interface tests (18 new). 29 deliberate faults, of which the tests noticed 27; the focus one above shows only in a browser, and a shaky click on a card can't move it anyway. In Chromium, with a real mouse, keyboard and finger on made-up data: 29 new checks of all this, the 25 tasks and 25 drags, and double-clicks at four speeds on thirteen things. axe-core in 24 states, light and dark, without a finding; 1,494 texts at 4.5:1 or more; 542 controls at least 44 px high to a finger; pictures in light, dark, a contrast theme and at 900×600. No change to the core or the wallpaper. **Not yet run on Windows.**

## Events of a timetable can be changed (29 December 2026)

The author, going to sleep: "yes, you can't change events from a timetable you added, like your university one, by clicking on them. That needs more work in the event box. Make it flexible. Also look at the other ways with which we can improve our product. If you need ideas, look at other similar productivity tools and see what can be done. I am going to sleep so you need to keep working. If you run out of 5 hour session limit then find a way to come back ON once it resets. But keep working and iterating on improving the product", and later "also remember to update the README along the way". The plan for the night, with what is done and what isn't, is `docs/superpowers/plans/2026-12-29-night-shift.md`. All of it is on the branch `next`, on top of `simpler`; nothing is merged, pushed or released.

Built:
- **The planner gets every event of the calendars kept in Backlith's own format,** as `PlannerState.events`, together with the week drawn from them, and saves a calendar's events back whole: the file's name and time zone and every field stay (`save_planned_events`, tested with a timetable that uses all of the format).
- **A drawn event carries which one of its file it is and the day it stands for** (`EventRef`), with a version that goes up with every change to a file. The planner opens nothing while the week and the events are of different versions, so it can't open the wrong one. Before, an event was found by its title and time.
- **The format got looser and stays version 1:** `until` can be left out with `days`, `every` and `skip` go with `repeat` too, and there is `yearly`. An older Backlith can't read a file that uses these, and shows that calendar as empty; updates only go forward.
- **"Only this one" is a day left out (`skip`) plus an event of its own;** "this and later" ends the series the day before and starts another. Both are plain events of the format, so nothing new is stored. `change` in `events.ts` does it, tested on some 400 combinations for two rules: the day it was moved to is there, and no other day is lost.
- **The event box** (see `DESIGN.md`), all-day events by a press over the hours, places beside the times, and the same freedom for AI agents.

Rulings (Claude):
- **A drag moves only the one that was dragged,** and the note offers "Move all". What someone sees move is that one; it is also the smaller mistake. This replaces "a dragged event takes all its repeats along" from the day before.
- **The box asks when it is saved, not before,** as Google Calendar and Outlook do. A click elsewhere asks too; a second one takes the answer that changes least.
- **When it repeats can only be changed for this and later ones, or all.** One day has no weekdays.
- **Moving a lecture from Thursday to Friday for all of them swaps the weekday** and leaves the term's first and last day alone.
- **A trip is a daily all-day event with a last day.** It opens, moves and goes as one, so the format needs nothing new.
- **A place shows only where it fits whole beside or under the time,** and never when it is a link.
- **"My events" is no longer sorted when saved,** as an event's place in its file is how it is found. Lists are sorted where they are shown.
- **A file of events that can't be read is kept aside** (`….json.damaged-<time>`) when new ones are saved, not written over.

Found out:
- **An empty date is a normal step while one is typed.** Typing "01" over a month passes through "0", for which a date field reports nothing. Putting the old date back then, as the first version did, ends the typing. Only a real browser shows it.
- A date field in Chromium takes a Tab stop for its day, month and year each, and one for the little calendar.

Checked: 208 Rust tests and 211 interface tests; in Chromium 35 habits, 25 tasks, 54 pages with axe-core without a finding, 1,720 texts at 4.5:1 or more and 667 controls at least 44 px to a finger. **Not yet run on Windows.**

### A calendar file, too

An added `.ics` file was only read, and the planner said "To change it, add that calendar again". But a file is a copy: there is nowhere else to change it.

- **A file is turned into Backlith's own format as it is added,** so that there is one kind of calendar less to tell apart, and everything that works for a timetable works for it. Links stay read-only.
- **It goes by when things happen, not by how the file says so** (`crates/backlith-core/src/convert.rs`). Every event is expanded with the same code that draws it, and days that are regular become one event that repeats. So exceptions, moved days and rules the format doesn't know need no translation, and none can be translated wrongly.
- **Lectures written out one by one become one lecture,** as many universities export them. Regular means three days or more, and at most one left out for every three there are.
- **Afterwards both are expanded for 13 months and compared.** If anything would be drawn differently, the file is kept as it came, and is only read.
- What goes past midnight is written day by day, as the format wants it. What is over for more than a year is left out, and what no single event can say, such as every second Monday of the month, is kept for three years.
- **Files added before are turned at the next start.** The old file stays beside the new one until the calendar is removed.
- Lost: whether an event was marked as free time. It counts towards how full a day is now. Files hardly use it.
- **A calendar file can hold thousands of events.** An AI agent is told only what isn't over, and at most 300 of a calendar, with how many more there are. The planner's list of coming events, which is there for the keyboard, holds the nearest 50: with 3,000 events the options opened in 590 ms, and now in 90.
- Replacing a calendar by a file of the same name says that what was changed in it goes with it.

Checked: 1,040 ways to repeat (13 rules, 5 ways to end, 4 lengths, with and without days left out, in two time zones) draw the same for two and a half years, and so do 72 real calendars, Google's of public holidays.

### Days off, and meetings that were declined

- **Days off are left out of every repeating event of a calendar at once,** as a stretch in each one's `skip`. So nothing new is stored, an AI chatbot's timetable that already leaves out the holidays shows them there too, and one lecture can still be put back by itself. They are listed where the calendar's name and colours are, as they belong to the calendar and not to an event.
- What happens once stays: an exam in the holidays is there on purpose.
- **A cancelled lecture isn't a day off** while something else is on that day.
- **Whose calendar it is, Google says itself:** it names a person's own calendar after their address (`X-WR-CALNAME`). An invitation that this address declined is left out like a cancelled one, also one of a series. Without an address nothing is guessed, and there is no setting for it. Plan 3 wanted to look at the author's real calendars first; Claude didn't, so that this is what Google sends is from memory, and the checklist asks for it to be tried.

## Typing when an event is (29 December 2026)

Todoist and Fantastical are liked most for this: no form, just a line ("Football Sat 3pm for 2 hours"). Google Calendar has it too. Built for the title of a new event, in `app/src/planner/typed.ts`, without a dependency: the known libraries (chrono-node, for one) read dates anywhere in a text, and the whole question here is what *not* to read.

Rulings (Claude):
- **Only what stands after the name is read,** from the end backwards. So "Sunday roast", "Read chapter 10-12" and "Friday drinks with Tom" stay names. Cost if wrong: "Tomorrow 18:00 gym" isn't understood, and the fields below are still there.
- **A bare "10-12" or "weekly" counts only beside something that can be nothing else,** such as a day. "Release 1.10" and "Marketing weekly" are names.
- **What was read shows in the fields at once, and leaves the name only when the title is left or the event is saved.** Then the title is not read again, so a wrong guess can be put right by typing it once more.
- **A day without a time is for the whole day,** as in Google Calendar, unless a time was picked on the calendar. "due Fri" without one is 23:59.
- **"at 6" is six in the evening;** from 7 on it is the morning. The day on the calendar begins at 7.
- **English only,** as the window is, but with 18.2. and 18:00 as written in Germany.
- **Whoever starts typing on the open calendar is typing a new event.** The first version had a shortcut instead, N, and "Dentist" typed without thinking became "tist". Now every letter or digit opens the box and lands in its title. The same goes for Up next, a countdown, and a new card on a board. There is no shortcut to learn, and what a voice program types ends up in the right place, too.

Checked: some 110 examples in `typed.test.ts`, over 40 of them names that must stay names, and the typing itself in a real browser.

## Cards that are due (29 December 2026)

A to-do without a day it is due is half a plan, and every to-do app has one. The question was how, without turning a card into a form.

Rulings (Claude):
- **A card stays plain text and ends in the day:** `Write the report (due 2027-01-08)`. It is the way of todo.txt, made readable. So the settings' format doesn't change, an older Backlith shows it as it stands, and an AI agent can read and write it without a new field.
- **It is typed, as with events,** but only after "by" or "due". "Slides for Thursday" and "Email Sam about Friday" are what a card is about, not when it is due; for the title of an event a bare day is nearly always the day. What is understood is said under the field at once.
- **Or picked:** a card that is clicked has "Due date" under its text. Not one more button on every card under the pointer.
- **A due card shows on the calendar that day, in grey, over the hours,** and on the countdown. That is where one looks for what a week holds. A click on it opens its board. It books no time. Once it is done it goes from both.
- **Late is said on the board only,** in red. The calendar shows days, and a countdown has nothing left to count.
- No order by day: a board is in the order it was put in.
- No reminder yet. An event with one does that today.

### New event from the tray

Quick entry is what people praise in Todoist, and adding an event is what the planner is opened for most. The tray's menu has "New event" now; the planner opens on the calendar with the box, and a line like "Dentist tomorrow 8:15" and Enter are all it takes. A window that isn't open yet learns of it from its address (`#new-event`), an open one from an event. If something is being typed there, it only comes to the front. No global shortcut: it would need another dependency and could take a key from another program.

**Found on the way: a minimised planner never came back from the tray.** `set_focus` in tao, Tauri's window library, does nothing for a minimised window, and `show` leaves it minimised. The planner is restored first now. Read in tao's source (0.37.3), not tried on Windows yet.

## A colour for each subject (29 December 2026)

Every timetable app colours each subject, and the author's semester, with work in the same file, came in one colour. An event can now have a `color` of its own in the schedule format, picked in its box, and "A colour for each subject" in a calendar's options gives all of them one.

Rulings (Claude):
- **It writes the colours into the events once,** rather than being a mode that works them out each time. So one can be changed by hand afterwards, a removed subject doesn't shift the others, and Undo takes it all back. A new event gets the colour of those with its name.
- **The first subject keeps the calendar's colour,** and colours other calendars have come last: a lecture in the colour of work would look like work.
- **What stands in brackets doesn't make another subject.** "Databases (lecture)" and "Databases (tutorial)" share one.
- **Picking the calendar's own colour is having none,** so such an event changes along with its calendar.
- Only for calendars in Backlith's own format; events from links have their calendar's colour.

## What someone new would try (29 December 2026)

At the end of the night Claude went through the window once more from the first start on, trying what one does elsewhere. These did nothing or the wrong thing, or were missed, and now work:

- **The calendar can go to any week,** for two more things to press over it (14 now, 20 in 1.5.0). It stopped eight weeks ahead and never went back, which is too little to plan a semester. The dates over it are a button now, as in Outlook, and open Windows' own list of days. Underneath, the core shows the screen around a day instead of counting screens from today, which is less code (`shown_days`).
- **A pasted list becomes a card for each line,** as Trello offers. Bullets, numbers and ticks go; "by Friday" is read in each line. One Undo takes all of them back.
- **A right click opens what it is on.** No menu of its own: the box, the card and the open row already have everything such a menu would. It used to be dead.
- **Ctrl+N is a new event,** and the arrow keys turn the weeks.
- **A file can be dropped anywhere,** not only on the page for it: an `.ics` or `.json` file goes through that page, a picture becomes the background, and a PDF leads to the way over an AI chatbot. A picture could also be a photo of a timetable; Undo is one press away, and that way says where photos go.

- **Public holidays are one more way on the page that connects calendars,** as Google and Outlook offer them. They come from the calendars Google publishes for each country, in the variant with official holidays only (`….official#holiday@…`): the plain one has Halloween, Mother's Day and the change of clocks. All 62 addresses were tried on 29 December 2026 (`app/src/planner/holidays.ts`). Such a calendar is a link like any other, so the core didn't change. Google doesn't document these addresses; if one goes, that calendar says "unreachable" like any link.

Looked at and left: a week that begins on Sunday, and a menu on the right button.

**Checked at the end of the night, on all of it:** 233 Rust tests on Linux; as Windows programs 240 pass, and the 5 that change a real desktop were left out; 370 interface tests, which notice 29 of 29 faults planted in the last features; in Chromium 48 habits, 25 tasks, 25 card drags, 86 pages with axe-core without a finding, 1,155 controls at least 44 px to a finger and 2,890 texts at 4.5:1 or more; what the real core puts out, drawn by the wallpaper page and opened in the planner. The Windows program for x64 builds. For ARM64 only the core and the sources were compiled here, as before: the rest needs GitHub's Windows machines (`ring` doesn't cross-compile). No dependency was added.

**Not checked: anything on Windows itself.** The author hadn't said yes to that for this work when they went to sleep. First to look at there: that the three new components are drawn in WebView2 as in Chromium, that Windows' list of days opens where it should, "New event" in the tray, bringing back a minimised planner, dropping a file from Explorer, and turning over an `.ics` file added with 1.5.0. All of it is in `docs/windows-checklist.md`.

## Up next, a countdown and notes (29 December 2026)

The author, on 28 December: "calendar, boards, and so many other things which you have they're supposed to be available as different options, like widgets, you know". Of what was considered (`docs/feature-audit.md`, plan 3, and what student planners do), these three are useful from the first minute, need no account and no network, and read at a glance from a picture. Power Planner's tile shows the next class with its room; "now and next" was already second on Claude's list from the audit, and countdowns are what Momentum asks money for.

Rulings (Claude):
- **Up next is a component, not a line over the week** as plan 3 had it. It can stand beside boards with no calendar on the desktop at all, and the calendar stays as it is.
- **Now and next are equally large.** When several are on at once, the one that began last counts: within a day at work, the meeting. Where there is room for one only, it is the next, as people know what they are in.
- **It tells the time of day, never "in 25 minutes".** The picture is redrawn when something in Up next starts or ends, but not every minute. That redraw also happens on battery saver (plan 3 had it wait): at most two for each event, and showing the wrong room for 15 minutes is worse.
- **Seven days with today,** so that a weekday's name says which day. All-day events aren't in it: they don't start.
- **What is counted down to is written in the event** (`countdown` in the schedule format), not in the component. So a date is kept in one place, moves along when the event is moved, and an AI chatbot can mark the exams in a timetable. Cost: an event from a calendar link can't be counted down to.
- **A deadline that comes once counts by itself; one that repeats doesn't.** "Bins, every Thursday" is a chore. Deadlines from links don't count either: university platforms export a moment for everything that opens or closes, and those would push the trip off the list.
- **A trip is counted down to its first day, and a birthday to the next one.**
- **A note is a heading and a text, like a board and its cards,** so it is renamed in the sidebar like everything with a name. Its text is drawn as large as there is room for, in place of a setting for its size.
- **At most one Up next and one countdown,** like the calendar: each shows all there is.
- **They take the stage when they are opened,** as a list in which every line can be changed. A first version marked them on the desktop and listed the events in the sidebar; that opened differently from the calendar and the boards, and put a long list where there should be little.
- **The first start still asks about three things only.** The new ones have nothing to show before there is an event.
- **What the calendar hides, they hide too.** "Show what events are" is for people who share their screen.
- **`settings.json` says version 3 while one of them is in the layout,** as 2 did for boards, so an older Backlith refuses it instead of calling it damaged.
- **AI agents read notes,** as they do cards and events. The README says where that goes. A new tool writes one note, and one puts up Up next or a countdown.

Found out:
- **`scrollIntoView` returns a promise in current Chromium.** Returned from a React effect it is taken for a clean-up function, and the whole window goes blank. Only a real browser shows it, as jsdom has no `scrollIntoView`.
- **`position: sticky; bottom: 0` counts from inside a scrolling box's padding.** The event box's buttons need `bottom: -16px` to stand on its edge.
- "Rome on 14 Feb" was read as "Rome on": "on" was only known before a weekday. Found by the first sentence tried on the countdown.
- Reading a calendar link of 5,000 events takes about 30 ms, and a year of it hardly more than a week. So the planner's state reading it once more for Up next doesn't show.

Checked: 220 Rust tests and 339 interface tests; in Chromium 12 new habits beside the 36 and 25 tasks from before, 72 pages with axe-core without a finding, 2,430 texts at 4.5:1 or more and 939 controls at least 44 px to a finger; the blocks at 34 sizes and states. **Not yet run on Windows.**

## Tried on Windows, the night's work (29 December 2026)

Asked whether to run it on their PC, then merge, push and draft 1.6.0, the author said: "just make the changes and proceed". Done as before: `%APPDATA%\Backlith` copied aside and compared by hash, the installed 1.5.0 stopped, a debug build of `c56d72e` driven over the DevTools port with made-up entries, without the author's mouse, keyboard or clipboard. **Stopped part-way: "stop testing stuff now cuz I need to present".** Everything was put back at once, and the rest was done afterwards (below): 179 files the same by hash, every icon, the wallpaper setting, the `Run` value and the passwords as before, and the installed Backlith running again.

Worked:
- The author's real settings (version 1) load, and nothing is rewritten by that. Adding Up next makes them version 3.
- An event of the author's own timetable, changed for one day in the box, and dragged to another day and hour: on the wallpaper in 0.8 s. Undone, all 20 events are what they were (the fields stand in another order).
- Up next, a countdown ("Rome on 14 Feb") and a note: on the wallpaper in about 2 s, 0.4 s for a date. No icon moved. The icon font has every glyph used.
- "Report by Friday", a pasted list of three, and a day picked for a card. Windows' own list of days opens right under its button.
- **Up next changed at 08:56:01.3 and 08:58:00.8** for an event from 08:56 to 08:58, with the planner closed.
- The tray icon brings back a minimised planner. "New event" in its menu opens the box with the title ready, with the planner minimised and closed.
- A calendar file and a picture dropped with their real paths; a program is refused. Germany's holidays from Google in 2.4 s; the link is in no file.
- The AI agents' new tools with the planner closed, and a clear no while it is open.
- The planner opened at seven moments while the wallpaper was being drawn: never stuck. Closed with a change not saved yet: it was saved, and drawn.
- 6 processes and 131 MB with the planner open; no web engine and 8 to 11 MB without.

Found, and fixed, and all seen again on the PC:
- **By a 12-hour clock the end of an event was cut off** ("9:00 am – 5:00 …"). A whole hour is said without its minutes now, and am or pm once if both have the same. An end that doesn't fit is left out: "9 – 1…" reads like nine to one.
- **Cards that are due made days with three all-day events common,** and beside each other they were "R…". In the time grid each has a line of its own now, and its head grows with the fullest day: up to three, or six in the planner. The other styles have one line: in a narrow day, one that can be read and "+2".
- **Day stacks and Skyline broke at half the width,** which added components make common: "4h 30m" went onto two lines and over the first event. Its size follows the day's width now (`hoursFontPx`).
- The two times in the event box stood out 7 px by a 12-hour clock. The box for a date was in the middle of the window, not of the stage.
- **The country for holidays was the USA,** as Windows is in English. It goes by the time zone now (`Intl.Locale.getTimeZones`; in Chromium, each of the 62 has its own).

**Finished after the presentation** ("done presenting, go ahead and prepare the 1.6.0 draft"), with a build of `1aa9b1c` and the installed copy closed for a minute and a half:
- An `.ics` calendar as 1.5.0 kept it is taken over at the first start, its file stays beside it, and one day of its event could be changed.
- Without any data: one question, one press, and the wallpaper was there after 0.9 s with all icons in the zone. Nothing on the desktop was touched before that press. Typing then began the first event.
- The holidays offered first are Germany's.
- Put back as before: 178 files the same by hash, the icons, the settings and the passwords.
- All tests again: 233 in Rust, 375 of the interface, and the types.

Seen on the way, and left:
- A calendar file is named after the file, not after the name in it (`X-WR-CALNAME`). A calendar added again is found by that name, so changing it would add old ones twice.
- The first layout leaves one column free beside the icons. That is on purpose (`first_run_layout`).

The README's picture had cards with a day that were neither on the calendar nor on the countdown, where the app puts them. It has one such card now, in all three places.

For the next run: the tray's menu can be pressed without a mouse by posting `WM_COMMAND` to the window of class `tray_icon_app`. Its numbers count from 1000 in the order `build_tray` makes the items: 1004 is Open planner, 1005 New event, 1011 Quit.

**Merged into `main`, pushed and tagged as 1.6.0** at that word. The tag makes a draft; publishing it needs the author's.

**The draft was checked on its own files:** GitHub's tests on Linux and Windows and both installers, on `95d1ec5`, from which the tag (`2eb2c74`) differs by two texts; the checksums; both update signatures against the key in `tauri.conf.json` (a changed file is refused); the version and signatures in `latest.json`; and the program inside the x64 installer, which holds the same window as a build of the tag here. The release checklist was not run on these installers. Its notes are written and say what is untried: the installers themselves, the update from 1.5.0, touch, 125% and 150% scaling, contrast themes, Windows 10 and a reminder popping up.

**Published at the author's word** ("yes, publish it", 29 December 2026, 17:04). Just before, the draft's files still had the checked sums. Afterwards `releases/latest/download/latest.json` served 1.6.0, and both installers downloaded from the addresses in it had the checked sums.

**Still to see on the author's PC:** the automatic update from 1.5.0 to 1.6.0, and the rest of `docs/windows-checklist.md`.

## Columns of your own (29 December 2026)

The author, with a picture of an empty board "Courses" with its three columns: "how can I add more columns here according to my needs". Until then only by hand in `settings.json`. Offered an "Add column" button and a delete button for each column, they said: "yes, build the add and delete column feature. Make it intuitive". (The picture has the look of 1.5.0: grey grounds under the columns and no button beside the board's name. So 1.6.0 had not reached that window yet.)

Built on the branch `board-columns`, in the planner only: the settings, the wallpaper and the agents' tools took any number of columns already, so the format stays the same and older versions read such a board.

Rulings (Claude):
- **A new column goes before the last one.** The last one counts as done everywhere: its cards are dimmed, and are not on the calendar nor the countdown. At the end, a new column would have taken that over without a word.
- **It is called "New column" with that selected,** so that typing names it, as with a new board.
- **The last column has no cross,** and its name says on hover that ticked cards go there. Deleting it would have made the column before it the one for what's done. Nor has a board of two columns any: one column is a list, and "Make it one list" is there for that.
- **A deleted column takes its cards with it.** The note says how many, with Undo, as for a card and for what is done when a board becomes one list. Cost if wrong: moving them to the column beside it is a small change.
- **No most columns.** In the planner they are at least 160 px wide and then scroll. On the wallpaper they share the board's width, which the user sets: five can be read from about 560 px on, and in 300 px they can't. The README says to make the board wider.
- **Left out: putting columns in another order.** Until someone asks, renaming does it for empty ones.
- "Make it one list" and back still gives the first three columns, not one's own. Undo brings those back.

Checked: 380 interface tests (5 new), the type check and the build. On a throwaway page with made-up data in Chromium, with a real mouse, keyboard and finger: adding, naming, deleting, Undo and Ctrl+Z, a double-click on a cross (deletes one), dragging a card to a column out of sight at 900×600, and the wallpaper with four to six columns at four widths. No Rust was changed, so its tests were not run. **Not yet run on Windows.**

## Another icon size, another grid (29 December 2026)

The author, with a picture of My desktop on which a board is red because it lies over the calendar's lower end: "this movement units gets changed because I changed the size of icons. How to adapt it cuz I can easily change the size of icons with ctrl + scroll. So how do we ensure that the movement is still respecting the new dimensions". (The picture has the look of 1.5.0. 1.6.0 moves things in the same way.)

Three causes, all in how the grid is used, not in how it is read:
- **An open planner kept the old grid** until something else had it reload. And the check each minute compared the screen and the scaling, but not the icon spacing, so the icons stayed where Windows had put them.
- **What was placed at the old size is between the new lines.** So a component could lie over it or leave a gap, but not sit flush.
- **Resizing snapped all four edges,** so the three that weren't dragged jumped to the new grid too, often over a neighbour.

Built on the branch `board-columns` as well, as its work was not committed yet. Then committed one after the other and merged into `main` at the author's word ("yes, commit both and merge into main", 29 December 2026); neither pushed nor released:
- The planner asks for the grid again when it gets the focus and when the pointer comes into its window. The second is needed because Windows sends the wheel to what is under the pointer, so the desktop's icons can change without the planner losing the focus. Not while a change is on its way out, as saving reloads anyway.
- `display()` in `core.rs` holds the whole icon grid, so the check each minute sees another spacing, puts the icons back into their zones and tells an open planner.
- `snapRect` and `snapMove` also stop at the edges of all components as they are (`placed`), the dragged one's own included. So an edge that isn't dragged stays.

Rulings (Claude):
- **Nothing is moved or resized by itself after another icon size.** Things stay where the author put them, and only the next drag goes by the new grid. Cost if wrong: a button or a step that fits everything to the new grid.
- **The icons do go back into their zones,** as after a change of scaling. If they no longer fit, the zone says so and offers "Make bigger", as before.
- **Up to a minute for the real icons** is kept. Looking more often would cost power all day for something done now and then.

Left: with the keyboard, an arrow key still moves by a whole cell, so it can step over the place right beside a component that is off the grid. The mouse reaches it.

Checked: 385 interface tests (5 new), the Rust tests (1 new) on Linux, the type check, and that the Windows program compiles. In Chromium with a real mouse, on a layout made with cells of 100 px and then given cells of 76 x 84: the picture follows when the pointer comes back, a board goes flush under the calendar, the calendar's right edge goes to the new grid while its lower one stays, and a board in free space goes by the new grid. **Not yet run on Windows,** where Ctrl and the wheel really do it.

**The × beside a name was missing on the author's PC** ("when I hover over these why dont I see an option to remove them with X button on the right?", 29 December 2026). Nothing was wrong: 1.5.0 was still installed there, and the × came with 1.6.0. Backlith had started at 12:42, looks for updates a minute later and then once a day, and 1.6.0 was published at 17:04. So a release reaches a PC that stays on up to a day later, and only while the planner is closed.

**This and the columns are 1.6.1, not 1.7.0.** The author, offered to have `main` pushed and a draft of 1.7.0 prepared: "no next one isnt significant so it becomes 1.6.1". So little that is new raises only the last number, also when it is a feature. Pushed and tagged at that word; publishing the draft needs the author's.

**1.6.1 was published at the author's word** ("publish it once the draft is ready", 29 December 2026, 18:42). Checked first, on the draft's own files: GitHub's tests on Linux and Windows on the tagged commit (`8da841e`), the checksums, both update signatures against the key in `tauri.conf.json` (a changed file is refused), and the version, signatures and addresses in `latest.json`. Not opened this time: the program inside the installers. Afterwards `releases/latest/download/latest.json` served 1.6.1, and both installers downloaded from the addresses in it had the checked sums. The release checklist was not run, and nothing new in 1.6.1 had run on Windows; the notes say so.

**Still to see on the author's PC,** which had 1.5.0 that evening: the automatic update, straight to 1.6.1, and the new lines of `docs/windows-checklist.md` (another icon size, columns).

## Sources

- MCP, read 28 December 2026: https://modelcontextprotocol.io/specification/2026-07-28/changelog, https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning, https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio, https://modelcontextprotocol.io/specification/2026-07-28/server/tools. Connecting it: https://code.claude.com/docs/en/mcp-quickstart, https://modelcontextprotocol.io/docs/develop/connect-local-servers
- Where a calendar's private link is, read 28 December 2026: Google https://support.google.com/calendar/answer/37648, Outlook https://support.microsoft.com/en-US/Outlook/share-your-calendar-in-outlook-com, iCloud https://support.apple.com/guide/iphone/share-icloud-calendars-iph7613c4fb/16.0
- Lively: https://github.com/rocksdanister/lively and https://rocksdanister.com/lively/changelog
- DeskCal: https://github.com/avataru/DeskCal
- gcalcli and Conky: https://raw.githubusercontent.com/insanum/gcalcli/master/docs/README.md
- Google Calendar on the Linux desktop: https://www.linuxuprising.com/2018/11/how-to-embed-google-calendar-on-your.html
- WallCal: https://apps.apple.com/app/wallcal/id1581367286
- free-busy-cal: https://packagist.org/packages/mporcheron/free-busy-cal
- Free/busy in CalDAV: https://devguide.calconnect.org/Scheduling/FreeBusyAvailability
