# The feature audit's recommendations: implementation plan (plan 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the five features `docs/feature-audit.md` recommends, in its order: leave out declined invitations, "now and next" above the week, a second tool on the background (Progress), a "Show my week" window, and a better measure of how busy a day is.

**Architecture:** Plans 1 and 2 stay as they are. The week maths lives in `crates/backlith-core` (pure, tested on Ubuntu). `app/src-tauri/src/core.rs` turns settings into a `RenderInput`. `app/src/render/` draws it, both for the planner's preview and for the wallpaper picture. New data goes into the existing types as fields with `#[serde(default)]`, so settings files written by 1.2.0 still load. Types reach TypeScript through `ts-rs` as before.

**Written:** by Claude on 18 December 2026, at the author's request ("come up with a plan for your recommendations and add it in the documentation"). Background: `docs/feature-audit.md` and `docs/decisions.md`. Nothing is built yet.

## Needs the author before the task it blocks

Claude's suggested answer comes first in each. The plan is written for that answer; a different one changes only the task named.

1. **Declined invitations (Task 1):** drop them like cancelled events, or show them faded and not counted? *Suggested: drop them.* Google's own grid hides them unless "Show declined events" is on.
2. **The second tool (Task 4):** Progress (year, month, week and up to three countdowns, all local) or Weather (Open-Meteo, needs a town)? *Suggested: Progress first, Weather next.* It needs no network and no privacy call, so it tests the multi-tool layout and nothing else. **Answered on 28 December 2026, differently:** the author asked for Kanban boards, and they were built outside this plan (see "A planner, not only a timetable" in `docs/decisions.md`). What Task 4 says about every place that assumes two kinds of block, "one of each tool" aside, and about the settings version is done; Progress itself is now an extra tool, not the second.
3. **"Show my week" (Task 6):** a new tray item breaks plan 1's rule that the tray labels are exactly Open planner, Redraw now, Pause, Put my icons back, Restore my old wallpaper, Quit. Which label, and which hotkey? *Suggested: "Show my week" as the first item, and Ctrl+Alt+W.* Win+key shortcuts are mostly taken by Windows.
4. **Working hours (Task 7):** defaults, and whether the busy level (Light to Packed) should change. *Suggested: 09:00 to 17:00, Monday to Friday; the level stays as it is (booked time against a full day). Working hours only feed the new numbers.*

## Rules for this plan

- Test on Ubuntu with `cargo test --workspace` and `cd app && pnpm test && pnpm build`. Don't launch the app on Ubuntu. What needs Windows goes on `docs/windows-checklist.md` and is checked there at release.
- Every new file starts with the SPDX line. A new dependency must have a GPL-3.0-compatible licence (Task 6 adds one).
- Settings stay readable: every new field has `#[serde(default)]` (or a named default function) and a test that a 1.2.0 settings file still loads. Task 4 is the exception, see there.
- Calendar links and anything read from them never reach a log, an error message or a file other than the cache. That includes the email address Task 1 reads.
- Each task updates `CHANGELOG.md` (under a new "Unreleased" heading), the README where it describes features, and `docs/decisions.md` for every call made while building.
- Text has to fit at 125% and 150% scaling, as since 1.0.0 (`app/src/render/fit.ts`).

## Releases

- **1.3.0, a truer week:** Tasks 1 to 3.
- **1.4.0, a second tool:** Tasks 4 and 5.
- **1.5.0, a closer look:** Tasks 6 and 7.

Each ends with the release checklist on Windows, as for 1.0.0 and 1.1.0. Since 1.2.0 Backlith updates itself, so users get these without reinstalling.

---

## Task 0: Check what the calendars really send

Read-only. It settles how Task 1 finds "you" in a calendar.

- [ ] With the author's links (from the secret store, never printed), count for each fetched calendar: events with an `ATTENDEE` line, the distinct `PARTSTAT` values, and whether `X-WR-CALNAME` is an email address. Print only counts and yes/no.
- [ ] Check one Outlook published link if the author has one. Outlook normally deletes declined meetings, so expect none.
- [ ] Record the result in `docs/decisions.md`. If Google's primary calendar names itself by the owner's address (expected), Task 1 needs no new setting.

## Task 1: Leave out declined invitations

> Done on 29 December 2026 without a setting and without task 0: see "Days off, and meetings that were declined" in `docs/decisions.md`. If the author's calendars turn out to be named otherwise, the step with `my_email` is what is left.

**Files:** `crates/backlith-core/src/ics.rs`, `crates/backlith-core/tests/ics.rs`, new fixtures in `crates/backlith-core/tests/fixtures/`.

- [ ] In `read_ics`, read the calendar's own address once: `X-WR-CALNAME` if it looks like an email address (contains `@`, no spaces). Compare case-insensitively, without `mailto:`.
- [ ] In `read_event`, for each `ATTENDEE` whose address is the owner's, set `declined: bool` on `RawEvent` when `PARTSTAT=DECLINED` (use the existing `param()` helper).
- [ ] Skip declined events where cancelled ones are skipped (`if ev.cancelled || ev.declined { continue; }`). An override (`RECURRENCE-ID`) carries its own `PARTSTAT`, so declining one instance of a series drops only that one.
- [ ] Tests:
  - `declined_by_owner_dropped`: owner `me@example.com` in `X-WR-CALNAME`, an event with `ATTENDEE;PARTSTAT=DECLINED:mailto:ME@example.com` → absent.
  - `declined_by_someone_else_kept`: another attendee declined → present.
  - `declined_one_instance_of_a_series`: weekly event accepted, one override declined → that week absent, the others present.
  - `no_owner_address_keeps_everything`: `X-WR-CALNAME:Work` → declined events stay (no guessing).
- [ ] If Task 0 found calendars without the owner's address that do contain declined events: add `my_email: Option<String>` to `CalendarSource` (`#[serde(default)]`), a field "Your email in this calendar" in the Calendars tab, and pass it to `read_ics`. Otherwise skip this step.
- [ ] Changelog: "Meetings you declined no longer count as busy time (Google Calendar links)."

## Task 2: Redraw when an event starts or ends

> Done for Up next on 29 December 2026 (see "Up next, a countdown and notes" in `docs/decisions.md`). The calendar's own "now" line and past events still follow every 5 minutes.

"Now and next" (Task 3) and the "now" line are only right if the picture changes at event boundaries, not up to 5 minutes later.

**Files:** `crates/backlith-core/src/redraw.rs`, `crates/backlith-core/src/week.rs`, `app/src-tauri/src/core.rs`.

- [ ] `WeekView` gets `next_change: Option<NaiveDateTime>`: the next start or end of a timed event today after `now`, or `None`. Computed in `build_week`.
- [ ] `RedrawState` gets `next_change: Option<NaiveDateTime>`. In `decide_redraw`, `due = (last + every).min(midnight).min(next_change)` when it is after `last`. Battery saver still wins: on battery saver, ignore `next_change` (Claude's call; the point of battery saver is fewer redraws).
- [ ] `core.rs` sets it from the week it last drew.
- [ ] Tests in `redraw.rs`: `redraws_at_an_event_boundary` (last 10:00, next change 10:02 → `At(10:02)`), `boundary_ignored_on_battery_saver`, `boundary_before_last_redraw_ignored`. In `week.rs`: `next_change_is_the_next_start_or_end`.
- [ ] The timer already checks every minute (`timers.rs`), so a redraw lands within a minute of the boundary. Nothing to change there.

## Task 3: "Now and next" above the week

> Built as a component of its own, Up next, on 29 December 2026, instead of a line over the week.

**Files:** `crates/backlith-core/src/week.rs`, `app/src/render/calendar/WeekHeader.tsx` (or a new `NowNext.tsx` beside it), `app/src/render/calendar/CalendarBlock.tsx`, `app/src/render/format.ts`.

- [ ] `WeekView` gets `now_events: Vec<DayEvent>` (timed events running at `now`, at most two, busy ones first) and `next_event: Option<DayEvent>` (the next timed event starting later today). Only today counts; none when today isn't shown (weekend hidden on a Saturday).
- [ ] One line under the week header, in every style: "Now · Standup · until 10:15", "Next · Design review · 14:00–15:00". Times as clock times, not "in 25 min": the picture can be up to 5 minutes old (15 on battery saver), and a countdown would be wrong in a way people notice. When nothing is left today: "Nothing else today". With titles off (`show_titles: false`): "Busy until 10:15", "Next at 14:00".
- [ ] Colour dot per calendar, as in the legend. Long titles are cut with an ellipsis; the line never wraps.
- [ ] The line takes its height from the calendar body. Raise `HEADER_PX` (or add a `NOW_NEXT_PX`), and check that the three styles still fit at 150% (the existing fit tests in `app/src/render/__tests__/render.test.tsx`).
- [ ] Tests: `week.rs` `now_and_next` (an event 10:00–10:30 and one 14:00–15:00, now 10:10 → now is the first, next the second; now 16:00 → both empty), `two_running_events_busy_first`. Vitest: the line's text for each case above, and that titles off hides titles.
- [ ] Planner preview shows it for free (same renderer). No setting to turn it off yet; add one only if the author asks.
- [ ] README feature list and the README screenshot (`app/readme-shot.html`, how-to in `docs/development.md`).
- [ ] `docs/windows-checklist.md`: "With an event starting in two minutes, the line and the now line change within a minute of its start."

## Task 4: A second tool: Progress (boards came first, see "Needs the author" 2)

The first tool beside the calendar. It is also the test that the layout takes more tools, so this task changes every place that assumes two kinds.

**Files:** `crates/backlith-core/src/layout.rs`, `crates/backlith-core/src/icons.rs`, `app/src-tauri/src/core.rs`, `app/src/render/Wallpaper.tsx`, a new `app/src/render/ProgressBlock.tsx`, `app/src/planner/Canvas.tsx`, `app/src/planner/Planner.tsx`, `app/src/planner/SidePanel.tsx`, a new `app/src/planner/ProgressSettings.tsx`.

What it shows: bars for the year, the month and the week ("Year · day 352 of 365 · 96%"), each one optional, and up to three countdowns the user types ("Exams · in 12 days", "Holiday · tomorrow"; past ones disappear). All local; nothing fetched.

- [ ] `ItemKind::Progress(ProgressSettings)` with `ProgressSettings { year: bool, month: bool, week: bool, countdowns: Vec<Countdown> }` and `Countdown { label: String, date: NaiveDate }`. At most three countdowns, labels up to 40 characters: checked in `validate_layout` (new `LayoutError` variants), since the file can be edited by hand.
- [ ] Every `match` on `ItemKind` gets the new arm. Write the zone-only ones as `ItemKind::IconZone(z) => Some(…), _ => None` so the next tool doesn't need them touched again: `layout.rs:218`, `icons.rs:68`, `core.rs:121`. At most one Progress block, as for the calendar (`TwoCalendars` becomes a general "one of each tool" check).
- [ ] `Wallpaper.tsx` draws by `kind` with a `switch`, not the current two-way `?:`, which would draw any new kind as a calendar.
- [ ] Planner: in the Layout tab, "Add a tool" beside "Add zone", offering Progress when there is none. It is placed in the largest free space, as zones are (`SidePanel.tsx` `addZone`). Selecting the block shows its settings (switches for the three bars, the countdown list) in the Layout tab. `Canvas.tsx` labels it "Progress"; `Planner.tsx:148` opens the Layout tab for it.
- [ ] Redraw: the bars change at midnight, which already forces a redraw. Nothing to add.
- [ ] **Settings compatibility:** a 1.3.0 Backlith can't read a layout with a Progress block. It would call the file damaged. Raise `SETTINGS_VERSION` to 2 when a layout contains a tool other than the calendar and zones, so an older copy says "written by a newer Backlith" instead (`load_json` already does that). Since 1.2.0 updates itself, this only affects someone who installs an older version by hand. Test: a version-1 file loads in the new code; a file with Progress saves as version 2.
- [ ] Tests: Rust `validate_layout` cases (four countdowns, long label, two Progress blocks, Progress overlapping a zone), the icons planner treats Progress as an obstacle, the JSON round-trip. Vitest: `ProgressBlock` text for 18 December 2026 (day 352 of 365, week 51), a countdown for today says "today", a past one is hidden, the block fits at 150%. Planner: adding, editing and removing the block.
- [ ] README: feature list and "More tools on the background" in the roadmap.
- [ ] `docs/windows-checklist.md`: add a Progress block, apply, check the wallpaper and that icons stay out of it.

## Task 5: Weather (if the author wants it after Task 4)

Only the outline; plan it in detail after Task 4, with what the multi-tool work taught.

- Open-Meteo (`api.open-meteo.com`, no key, no account; its data is CC BY 4.0, so show "Weather data by Open-Meteo.com" small in the block). Fetched in `backlith-sources` with the existing fetcher, every hour, cached, kept on failure like calendar links.
- The place is a town the user types in the planner, looked up once with Open-Meteo's geocoding API, and stored as latitude and longitude rounded to 0.1° (about 10 km). Never the PC's location.
- The block shows today and the next days (icon, high and low, chance of rain). The calendar's day headers can show a small weather icon too, if the calendar and the weather block are both on.

## Task 6: "Show my week" window

The answer to "Can I click the calendar?": the same drawing, full size, in a window you can read.

**Files:** `app/src-tauri/src/lib.rs`, `app/src-tauri/Cargo.toml`, `app/src-tauri/capabilities/default.json` (add the `week` window), a new `app/week.html` and `app/src/week/main.tsx`, `app/vite.config.ts` (the new entry), `app/src/render/calendar/*`.

- [ ] A window `week`, built like the planner in `open_planner`: centred, about 80% of the work area, titled "Backlith — this week". It loads `week.html`, which asks the core for `render_input` and draws only `CalendarBlock` at the window's size, with the now line. Esc or losing focus closes it. Closing destroys it (not hides), so its memory (expected about the planner's 190 MB) is given back, as the planner does.
- [ ] Event details: each event's box gets a `title` (native tooltip): title, time, location, calendar name. No new tooltip component.
- [ ] The tray item agreed in "Needs the author" 3. Opening it again focuses the open window.
- [ ] The hotkey through `tauri-plugin-global-shortcut` (Tauri's own plugin, MIT or Apache-2.0). If the shortcut is already taken by another app, registration fails: log it, keep the tray item, and show "Shortcut Ctrl+Alt+W is in use by another app" once in the planner. No setting to change the shortcut yet.
- [ ] CSP: the app-wide CSP in `tauri.conf.json` covers the new page; check it needs nothing added.
- [ ] Tests: Vitest that the week page renders a `RenderInput` and that event boxes carry their tooltip text. Rust: the window-opening code is thin; build it (`pnpm build`, `cargo build`, the Windows cross-build).
- [ ] FAQ "Can I click the calendar?" now points to it. The tray table in the README gets the new item.
- [ ] `docs/windows-checklist.md`: the hotkey opens it, Esc closes it, memory goes back down after closing (Task Manager), the tooltip shows details.

## Task 7: A better measure of how busy a day is

Settles the open question "What counts as busy beyond hours booked" in `docs/decisions.md`.

**Files:** `crates/backlith-core/src/week.rs`, `app/src/planner/CalendarSettings.tsx`, `app/src/render/calendar/DayStacks.tsx`, `TimeGrid.tsx`, `Skyline.tsx`, `WeekHeader.tsx`.

- [ ] `WeekOptions` gets `work_start_minute: u16` and `work_end_minute: u16` (defaults 540 and 1020, by a named default function) and `work_days: Vec<String>` (default `mon`..`fri`).
- [ ] For each `DayView`, computed on working days within working hours, from the merged busy spans the day already builds:
  - `longest_free_minutes`: the longest stretch with nothing busy, counting the edges of working hours.
  - `free_work_minutes`: free time in working hours, in blocks of 30 minutes or more (shorter gaps don't count as usable).
  - `longest_run_minutes`: the longest stretch of busy time where gaps of 5 minutes or less are bridged: "3 h 30 without a break".
  Non-working days get zeros and draw nothing new.
- [ ] Shown:
  - Day stacks: under the booked hours, "Longest free 2 h" and "3 h 30 without a break" when that is 2 hours or more.
  - Time grid: hours outside working hours shaded a little darker.
  - Week header summary: the day with the longest free block ("Most free: Thu, 4 h").
  - Skyline: unchanged beyond the header.
- [ ] Planner, Style tab: working hours (two time fields) and work days (seven toggles).
- [ ] Tests: `week.rs` `longest_free_counts_the_edges` (one meeting 10:00–11:00, hours 9–17 → 360), `short_gaps_are_not_usable_free_time` (gaps of 20 min don't add up), `back_to_back_run_bridges_five_minutes` (10:00–11:00, 11:05–12:00, 12:30–13:00 → 120), `weekend_has_no_work_numbers`, `old_settings_get_default_hours` (a 1.2.0 `WeekOptions` without the fields loads with 09:00–17:00). Vitest for each style's new text, and the fit at 150%.
- [ ] Changelog, README, and the open question in `docs/decisions.md` marked settled with what was built.

## After the plan

- Update `docs/feature-audit.md`: mark what was built, and move what is left (zone rules, reminders, month view, multiple screens, sign-in) into the next plan.
- Record in `docs/decisions.md` each release and its checklist run, as for 1.0.0 and 1.1.0.
