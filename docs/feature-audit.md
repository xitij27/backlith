# Feature audit and what others offer

Researched by Claude on 18 December 2026, at the author's request: "audit the features and compare it with other online offerings … I want to know what else we can add as features." Nothing here is decided. The author picks; record the picks in `docs/decisions.md`.

Since then, on 28 December 2026, the author asked for a planner rather than a timetable, and these ideas below were built: tasks (as Kanban boards kept in Backlith), reminders as Windows notifications, a month view (any number of days up to 31), and repeating events. See "A planner, not only a timetable" in `docs/decisions.md`.

## What Backlith does today (1.1.0 and Unreleased)

Calendar tool
- Merges any number of calendars: secret ICS links (Google, Outlook, iCloud …), uploaded `.ics` files and Backlith's own JSON schedule format, with a "Copy prompt for an LLM" helper and "Copy errors".
- Three styles: Time grid, Day stacks, Load skyline. Today highlighted, a "now" line, past events faded, a colour per calendar.
- How full each day is (Light, Steady, Busy, Packed, against a full day you set), with a week summary. Free (`TRANSP:TRANSPARENT`) events are shown but not counted; cancelled events are dropped.
- This week or the next 7 days; weekend on or off; event titles on or off.

Desktop
- Icon zones drawn in the planner, snapped to the icon grid; new desktop files move into the zone for new icons within about 2 s; icons go back after an Explorer restart or a scaling change; the tray says which icons don't fit.
- Background: a picture (last three offered again) or a solid colour, painted behind the tools.

The app
- A plain picture set as the normal Windows wallpaper: about 8 MB and 0% CPU between redraws, a redraw within a second of a change, then every 5 minutes, no redraw while locked, slower on battery saver.
- Pauses instead of fighting if someone else changes the wallpaper.
- One-click undo for icons and the old wallpaper, also offered by the uninstaller.
- Links kept in Windows Credential Manager; starts at sign-in; one copy at a time.
- Planner in the Windows 11 style, light or dark, with a four-step first run.

Not there: sign-in with Google or Microsoft, more than one screen, any tool other than the calendar, any way to interact with or glance at details, reminders, a month view, and the interface in other languages. Updating itself from GitHub Releases was added for 1.2.0 the same day, after this audit was written (not released yet).

## Who else is in the space

The earlier search (22 November 2026, "What already exists" in `docs/decisions.md`) found no maintained open-source tool doing what Backlith does. That is still true for the whole package, but the space filled up fast: four of the projects below were started in the four weeks before this audit, and none of them had a GitHub star yet.

| Product | Platform | How it is drawn | Calendars | What stands out | Price, licence |
|---|---|---|---|---|---|
| **Dayvu** (dayvu.app) | Windows | Google Calendar's or Outlook's own page in a click-through window behind the icons (looks live; the technique isn't stated) | Google, Outlook by sign-in; one calendar on screen at a time | Reminders as Windows notifications with snooze; any web page can be pinned the same way; any monitor; transparency; one click to switch to edit mode | $2.99/month, $19.99/year or $49 once after a 30-day trial; source-available (PolyForm Shield) |
| **WallCal** | macOS | Semi-transparent calendar on the wallpaper | macOS/iCloud calendars | A key or click brings it in front of windows to read and drag it, another sends it back; the month's events and reminders | Free with one-time add-ons; closed |
| **Rainlendar** | Windows, macOS, Linux | Widgets on the desktop | Google (two-way), Outlook (Windows) | Month view, tasks, adding events from the desktop, skins | Pro is paid; closed |
| **google-calendar-lively-wallpaper** (Rovniy) | Windows + Lively | Live web page through Lively, PowerShell proxy for ICS | Google secret ICS links, several | A clock, "now" and "next" meeting, today's agenda, up to 14 days; hides declined events | No licence file; started 30 Nov 2026 |
| **live-gcal-wallpaper** (rsanchezcodes) | Windows + Wallpaper Engine or Lively | Live, clickable page | Google by OAuth | Clickable events, server-sent updates | MIT; started 11 Nov 2026 |
| **wallKalender** (RambonL) | Self-hosted server | Web page and an e-ink PNG | ICS | Month and week views, working days and public holidays, recurring events typed in a form, Home Assistant and Stream Deck hooks | MIT; started 9 Nov 2026 |
| **openwall-calendar** | Raspberry Pi + TV | Wall display | Google, iCloud, Outlook | Month, week and agenda views | Started 15 Dec 2026 |
| **Stardock Fences 6** | Windows | Real boxes for icons | — | Rules that sort icons into fences by type, name, date or target; double-click the desktop to hide icons; tabbed fences; icon tint | $9.99; closed |
| **Lively / Wallpaper Engine** | Windows | Live wallpapers (web, video, apps) | — | Per-monitor wallpapers, pause rules (full screen, battery, other app focused, remote desktop), playlists by time of day or day of week | Lively free, GPL-3.0; Wallpaper Engine paid |
| **Seelen UI** | Windows | Desktop shell with widgets on the wallpaper layer | — | Clock, media, system monitor and weather widgets; accent colour taken from the wallpaper | Open source |
| **BGInfo, WPInfo** | Windows | Draws system information into the wallpaper picture and exits | — | The same "draw a picture, use no resources" idea as Backlith, used by IT for host name, IP and disk | Free |
| **Focus Wall, Desktop TDL, WallNotes, Clear Task** | Windows (Clear Task: macOS) | To-do list or notes drawn on the wallpaper | — | Shows there is demand for tasks on the wallpaper | Mostly free, small |
| **Kisetsu, LifeGrid, life-calendar apps** | Mostly phones | Generated wallpaper | — | Year or month progress, your life in weeks, updated daily | Free to small paid |
| **DAKboard, MagicMirror²** | Wall screens | Dashboard page | Google, iCloud, Outlook | Calendar beside weather (hourly), to-dos (Todoist, Asana), photos, chores; MagicMirror has over 1000 community modules | DAKboard from about $5/month; MagicMirror open source |
| **Momentum** | Browser new tab | Dashboard page | — | One daily focus, to-dos, weather; paid: countdowns, world clocks, habit tracking, Pomodoro | Freemium |
| **Reclaim** (Clockwise has shut down) | Web | — | Google, Outlook | Meeting load, focus time and fragmentation scores, week over week | From about $10/month |
| **Windows 11 widgets, macOS desktop widgets** | OS | Windows: a separate board; macOS: widgets placed on the desktop | — | macOS puts widgets on the desktop itself; the Windows board stays a panel, mostly news | Built in |

## Where Backlith stands

Only Backlith has:
- **The whole layout planned for you, with icon zones kept clear of the tools.** Every calendar wallpaper above leaves icons to cover the calendar (Rovniy's offers a "left padding" setting). Only Fences manages icons, and it draws no tools.
- **A plain picture with no engine left running.** Dayvu, Rovniy's and rsanchezcodes' keep a browser page alive, and two of them need Lively or Wallpaper Engine on top. BGInfo is the only other picture-mode tool, and it shows system facts.
- **How busy each day is.** Elsewhere that is paid analytics (Reclaim) or nothing.
- **Many calendars merged into one view, without signing in.** Dayvu shows one calendar at a time.
- **Timetables written by an LLM** from the JSON schedule format.
- **Free and GPL**, with an installer, undo and secrets in Credential Manager.

Others have, and Backlith doesn't:
- Sign-in with Google and Microsoft (Dayvu, rsanchezcodes) — already on the roadmap.
- More than one screen (Dayvu, Lively, Wallpaper Engine).
- A way to look closer: bring the calendar in front, click an event (WallCal, Dayvu, rsanchezcodes, wallKalender).
- Reminders (Dayvu, Rainlendar).
- A month or agenda view (WallCal, Rainlendar, wallKalender, DAKboard, openwall).
- Hiding declined events (Rovniy's). Backlith counts a meeting you declined as busy time.
- Working days and public holidays (wallKalender).
- Tools other than a calendar: tasks, weather, notes (DAKboard, Seelen, Momentum, the to-do wallpapers).

## What could be added

The test for every idea: Backlith draws a picture that is redrawn every 5 minutes and when something changes, and nobody can click it. A tool fits if it can be read at a glance and is still right a few minutes later. Effort is Claude's rough guess against the current code.

### 1. The calendar, made more accurate and more useful

| Idea | Seen in | Why | Effort |
|---|---|---|---|
| **Leave out declined invitations** (the user's own `ATTENDEE;PARTSTAT=DECLINED`, matched by an email address entered per calendar) | Rovniy's wallpaper | The fullness numbers are wrong without it. A bug more than a feature. | Small: `crates/backlith-core/src/ics.rs` already reads `STATUS` and `TRANSP` the same way |
| **"Now and next"**: the current event and the next one ("Design review at 14:00, in 25 min") above the week | Rovniy's wallpaper | The question people ask their desktop most. Minutes are accurate enough with the 1-minute redraw check, if it redraws at event starts | Small to medium |
| **Better "how busy"**: the longest free block, back-to-back meetings, focus hours left, against working hours | Reclaim (paid) | Already an open question in `docs/decisions.md`; would give Backlith something no free tool has | Medium |
| **Public holidays and working days**, and the week number | wallKalender | Holidays already work by adding a holiday ICS link; offer a short list of them in the planner and mark the days off | Small |
| **Next week on Fridays and weekends** (a third week mode, or switch over automatically) | — | On Friday afternoon the rest of "this week" is nearly empty | Small: `WeekMode` already has two modes |
| **Two-week or month view** as a fourth style | WallCal, Rainlendar, DAKboard, wallKalender | Asked for by every other calendar product; good for timetables and deadlines | Medium: a new style beside the three |
| **Countdowns** to dates you choose ("Exams in 12 days") | Momentum (paid) | Cheap, local, fits a timetable user | Small |
| **Reminders as Windows notifications** from the tray | Dayvu, Rainlendar | The tray app already runs and has the events | Medium; it is a second job for a wallpaper app, so the author should decide if it belongs |

### 2. Looking closer without breaking "a plain picture"

| Idea | Seen in | Why | Effort |
|---|---|---|---|
| **A "Show my week" window** from the tray or a global hotkey: the same drawing at full size in a window, closed with Esc, with event details on hover | WallCal's key to bring it in front, Dayvu's edit mode | Answers the FAQ "Can I click the calendar?" without a live wallpaper. The planner already draws the calendar | Medium |
| **Hide icons by double-clicking the desktop**, to see the whole calendar | Fences | Fences users expect it | Medium: needs a hook on the desktop window; check the risk first |

### 3. Icon zones, closer to Fences

| Idea | Seen in | Why | Effort |
|---|---|---|---|
| **Rules for zones**: files by type, name or age go to a chosen zone ("Screenshots", "Installers", "Today's downloads") | Fences 6 | The natural next step after "new icons go here" | Medium |
| **Old files fade out to a zone**, e.g. anything not opened for 30 days | Fences (by date) | Keeps a busy desktop tidy without deleting | Medium |
| **Fix the known rename problem** (a renamed file counts as new) | — | Listed in the README's known limitations | Small to medium |

### 4. New tools beside the calendar

The idea from the start was "a background that holds tools". Ranked by how many products offer it and how well it fits a picture:

| Tool | Seen in | Fit and notes | Effort |
|---|---|---|---|
| **Tasks**: Microsoft To Do, Todoist, or a local text file | DAKboard, Momentum, Focus Wall, Desktop TDL, Clear Task, Rainlendar | The strongest demand. Tasks with due dates could also go into the calendar's days. A local file needs no login; To Do needs Microsoft sign-in, which the calendar needs anyway | Medium (local file) to large (sign-in) |
| **Weather**: the next days, and rain marked on the calendar's day columns | DAKboard, MagicMirror, Momentum, Seelen | Open-Meteo needs no key or account. Telling it where you are is the privacy question (a town typed in, not your location) | Small to medium |
| **Year, month or life progress** | Kisetsu, LifeGrid, life-calendar apps | Fully local and quick to build. A good first second tool to prove the multi-tool layout | Small |
| **A note or one daily focus**, typed in the planner or the tray | WallNotes, Momentum | Local; tiny | Small |
| **System facts** (host name, IP, free disk) | BGInfo, WPInfo | Same picture approach; useful to IT, less to the author | Small |
| **Habit streaks** | Momentum (paid) | Needs somewhere to tick things off (the tray or the "Show my week" window) | Medium |

Each new tool is a new `ItemKind` beside `calendar` and `iconZone` (`crates/backlith-core`), a block in the planner and a renderer in `app/src/render/`. The first one will show whether the layout really takes more tools easily.

### 5. Background and reach

| Idea | Seen in | Effort |
|---|---|---|
| **Sign in with Google and Microsoft** (already on the roadmap) | Dayvu, rsanchezcodes | Large; Google's app review applies |
| **More than one screen**: a layout for each screen | Dayvu, Lively, Wallpaper Engine | Large: `IDesktopWallpaper` already sets one picture per monitor, but the planner, zones and coordinates assume one screen |
| **Background pictures that change**: from a folder, by time of day | Wallpaper Engine playlists, DesktopCal | Small to medium; the redraw already happens |
| **Text colour taken from the picture**, so the calendar stays readable on any picture | Seelen | Small to medium |
| **CalDAV** (Fastmail, Nextcloud, iCloud) | — | Medium |
| **Other languages** | — | Medium |
| **Ubuntu** (already on the roadmap) | Conky, BGInfo4X | Large; notes in `docs/decisions.md` |

### Not worth doing

- Live or animated widgets, clocks with seconds, music visualisers, live CPU graphs: they need a running engine, which breaks the 8 MB and 0% CPU promise, and Lively, Wallpaper Engine and Seelen already do them.
- News feeds: the Windows widget board is mostly that already.
- Clickable wallpaper: nothing drawn as the wallpaper can sit above the icons or take clicks safely; the "Show my week" window gives the same thing. (Asked about again on 28 December 2026. A window that opens in place when a block is clicked avoids both problems: see the open questions in `docs/decisions.md`.)

## Claude's recommendation

The plan for these five is `docs/superpowers/plans/2026-12-18-backlith-audit-recommendations.md` (plan 3).

In this order, smallest and surest first:

1. **Leave out declined invitations.** The fullness numbers are wrong without it.
2. **"Now and next"** at the top of the calendar.
3. **A second tool**, to prove "a background that holds tools": year/month progress or weather first (local or keyless), then tasks.
4. **A "Show my week" window** with a hotkey, so people can read details.
5. **Better "how busy"** (free blocks, back-to-back, working hours), Backlith's own ground where only paid tools are.

Then the roadmap's large items: sign-in, multiple screens, Ubuntu. Dayvu shows people will pay for a calendar behind their icons on Windows. Backlith's edge over it is everything merged into one view, icons kept clear, no engine running, and free. Building the five items above widens that edge, and none of them needs a running engine.

## Sources (read 18 December 2026)

- Dayvu: https://dayvu.app/, https://dayvu.app/help/, https://github.com/mkazemie/google-calendar-desktop-widget
- WallCal: https://apps.apple.com/app/wallcal/id1581367286, https://setapp.com/apps/wallcal
- Rainlendar: https://www.softpedia.com/get/Office-tools/Diary-Organizers-Calendar/Rainlendar-Pro.shtml, https://www.zapier.com/blog/calendar-desktop-wallpaper
- Calendar wallpaper projects: https://github.com/Rovniy/google-calendar-lively-wallpaper, https://github.com/rsanchezcodes/live-gcal-wallpaper, https://github.com/RambonL/wallKalender, https://github.com/pmorinno/openwall-calendar (star counts and dates from the GitHub API)
- Fences: https://www.stardock.com/products/Fences, https://www.neowin.net/news/stardock-releases-fences-6-with-tab-support-dynamic-coloring-and-more/
- Lively: https://github.com/rocksdanister/lively, https://github.com/rocksdanister/lively/wiki/Performance
- Wallpaper Engine: https://help.wallpaperengine.io/en/functionality/cli.html, https://help.wallpaperengine.io/en/functionality/wallpaperperapp.html
- Seelen UI: https://github.com/eythaann/seelen-ui, https://seelen.io/apps/seelen-ui/desktop-widgets
- BGInfo and WPInfo: https://learn.microsoft.com/sysinternals/downloads/bginfo, https://github.com/Ventajou/WPInfo
- To-do wallpapers: https://madebyayan.itch.io/focuswall, https://ammelsayed.github.io/projects/DesktopTDL, https://www.softpedia.com/get/Office-tools/Diary-Organizers-Calendar/WallNotes.shtml, https://apps.apple.com/us/app/clear-task/id6469000227
- Progress wallpapers: https://www.producthunt.com/products/kisetsu-calendar, https://gitee.com/AllenMaa/LifeGrid
- DAKboard: https://dakboard.com/; MagicMirror²: https://docs.magicmirror.builders/modules/introduction.html
- Momentum: https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca
- Reclaim (and Clockwise's shutdown, which Reclaim reports): https://reclaim.ai/features/workforce-analytics, https://help.reclaim.ai/en/articles/11123801
- Widgets: https://www.macrumors.com/guide/how-widgets-work-macos-sonoma, https://www.windowscentral.com/microsoft/windows-11/apples-latest-macos-feature-taunts-windows-users-why-do-windows-11-widgets-feel-like-abandonware
