<div align="center">

<img src="app/src-tauri/icons/128x128.png" alt="Backlith logo" width="96" height="96">

# Backlith

**A desktop background that's actually useful.**

Your whole week, on your wallpaper.

[![CI](https://github.com/xitij27/backlith/actions/workflows/ci.yml/badge.svg)](https://github.com/xitij27/backlith/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/tag/xitij27/backlith?label=version&sort=semver)](CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4)](#requirements)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)](LICENSE)

[Features](#features) · [Install](#install) · [Getting started](#getting-started) · [FAQ](#faq) · [Building from source](#building-from-source) · [Changelog](CHANGELOG.md)

</div>

---

Your wallpaper is on screen all day, and it tells you nothing. Backlith makes it useful: it turns your Windows wallpaper into a set of tools, laid out as one background, not as a pile of widgets, so nothing has to be placed by hand. A calendar shows the coming days from all of your calendars, and how busy each is going to be. Boards keep your to-dos. And if you like, there is what's up next, the days left to an exam, or a note to yourself.

<p align="center">
  <img src="docs/images/wallpaper.png" alt="A Windows 11 desktop with a Backlith wallpaper over a dusk mountain landscape. In the middle, the week of 23–29 November with events from a work and a personal calendar, a bar for how full each day is and a line marking now. To its right, what is on now and what comes next, and a countdown: 2 days to a weekly report, with an essay, Rome and an exam below it. Under them, a board named Internship with the columns To do, Doing and Done, whose report is due on Friday and shows on that day of the calendar too, a list named House and a shopping note. Desktop icons sit in a zone on the left, and the taskbar runs along the bottom." width="900">
  <br>
  <sub>One of each component, drawn by Backlith's own renderer from made-up data and staged as a Windows 11 desktop. Take the ones you want, and put them where you like.</sub>
</p>

## Features

- **Only what you want.** The calendar, Up next, countdowns, boards, notes and icon zones are components: add the ones you want, and place them on a small copy of your screen. Whatever you change is on your desktop a moment later, and Undo takes it back.
- **Your week on the desktop.** Every calendar in one view, with today highlighted, a line for "now", and a measure of how full each day is.
- **Three calendar styles.** Day stacks, Skyline and Time grid.
- **As many days as you want.** This week, just today, or up to the next 31 days, which are drawn as rows of weeks.
- **Boards for what you have going on.** One for your internship, one for the house, one for your studies: each one plain list, or columns: To do, Doing and Done, or your own. Open a board in the planner to type cards, tick them off and drag them along; the wallpaper follows straight away. "Write the report by Friday" is due on Friday: it says so on the card, on the calendar and on the countdown.
- **Up next.** What's on now and until when, what comes next and in which room, and what follows. It changes the minute something starts or ends.
- **Countdown.** The days left to your exams, deadlines and trips. Deadlines are counted by themselves; for anything else, type "Rome on 14 Feb".
- **Notes.** A few words to keep in sight, as large as there's room for: a goal, a shopping list, a line you like.
- **Any calendar.** Connect Google, Outlook, iCloud or any other with its private link; Backlith shows you where to find it, step by step. Or add a calendar file, or a timetable in Backlith's [schedule format](schemas/). The public holidays of 62 countries are two clicks away.
- **Your own events.** Open the calendar in the planner and drag across the hours, as in Teams or Outlook. The event goes on the wallpaper straight away. Drag it to move it, or its lower edge to make it longer. Deadlines show as a line at the due time, and all-day events and trips over the hours.
- **Type it as you'd say it.** "Gym tomorrow 18:00", "Essay due Fri", "Lab every Tue 10-12 until 12 Feb", "Lunch 12:30 @ Mensa": on the open calendar, just type and press Enter. The day, the time and the rest fill in as you type.
- **Timetables you can change.** Add your semester once, as a photo, a PDF or your university's `.ics` file, then click a lecture to change its room or time, move it, or cancel it: only that one, that one and later ones, or all of them. Events can repeat on any weekdays, every other week, every month or every year, with days left out. **Days off**, in the calendar's options, clears the holidays of a whole timetable in one go. Rooms show on the wallpaper, and one click gives each subject its own colour.
- **Reminders.** Your own events and deadlines can remind you with a Windows notification that stays until you snooze or dismiss it.
- **Set it up by talking to an AI agent.** Connect Claude, Cursor or another agent, and tell it what you have going on: it adds the events, reminders, boards and notes ([how](#set-it-up-by-talking-to-an-ai-agent)).
- **Tidy icons.** Draw zones for your desktop icons. Backlith keeps icons inside them, moves new files into a zone within seconds, and puts them back after Explorer restarts or the display scaling changes.
- **A plain wallpaper, not a running page.** Backlith draws the layout as a picture and sets it as the normal Windows wallpaper. No web engine stays running between redraws, so it idles at about 8 MB and 0% CPU ([measurements](docs/performance.md)).
- **Easy to undo.** One click puts your icons and your old wallpaper back, and so does uninstalling.
- **Keeps itself up to date.** Backlith checks for a new version once a day and installs it quietly. Updates are signed, and anything unsigned is refused.
- **Private by design.** Calendar links stay in Windows Credential Manager and never reach a file, a log or the wallpaper.

## Requirements

- Windows 10 22H2 or Windows 11
- x64 or ARM64

## Install

1. Download the installer for your PC from the [Releases page](https://github.com/xitij27/backlith/releases):
   - `Backlith_<version>_x64-setup.exe` for most PCs
   - `Backlith_<version>_arm64-setup.exe` for ARM PCs
2. Run it. It installs for your user only, so it needs no admin rights.

The installers are not signed yet, so Windows SmartScreen may warn you. Choose **More info › Run anyway** to continue.

After that, Backlith updates itself. Versions before 1.2.0 can't, so if you have one, install the latest by hand once.

Each CI run also builds both installers, which you can download from the run's artifacts.

## Getting started

1. **Start Backlith.** On first run the planner opens and asks one thing: what you'd like on your desktop. It shows the answer on your own screen, with your taskbar where it really is.
2. **Press "Put it on my desktop".** Your icons move into their zone, and the new wallpaper appears within about a second.
3. **Connect your calendar.** Choose where it is (Google, Outlook, iCloud, a file, or a photo or PDF that an AI chatbot reads for you), follow the steps, and paste its link. Or skip this and add your own events.

From then on, the planner's sidebar lists everything on your desktop. Click something to open it:

- **Calendar:** drag down a day to add an event, or press over the hours for one that lasts all day. Click an event to change it, or drag it to move it; this also works for a timetable you added. The arrows, or a click on the dates, lead to any other week. **Options**, in its row, has your calendars, the style and the days shown.
- **Up next** and **Countdown:** their events as a list; click one to change it. The × beside a date takes it off the countdown, not out of your calendar.
- **A board:** type, tick off and drag cards, or paste a whole list. **Add a column** makes one to name; the × beside a column's name deletes it with its cards, and Undo brings both back. Cards you tick off go to the last column, so that one stays. With many columns, make the board wider under My desktop. **Make it one list** drops the columns.
- **A note:** just type. The heading can stay empty.
- **My desktop:** drag things to move them, or an edge to resize them. They snap to the desktop's icon grid, also after you change the size of your icons (Ctrl and the mouse wheel on the desktop), and to each other's edges.
- **Add a component:** another calendar, or any of the others.
- **To rename** a board, a note or an icon zone, click its name in the list once more. **To remove** something from your desktop, press the × beside its name. Undo brings it back.
- **Settings:** a picture or a colour behind it all, and whether Backlith starts with Windows.

You can also drop a file on the window: an `.ics` file becomes a calendar, and a picture your background. There is nothing to save: each change goes onto your desktop by itself.

Backlith runs in the tray. Click its icon to open the planner. It redraws the wallpaper every 5 minutes, and straight away when you change something or when an event in Up next starts or ends. Windows may hide the tray icon behind the **^** arrow.

### The tray menu

Right-click the tray icon:

| Item | What it does |
|---|---|
| **Backlith <version>** | Shows the version that's running (greyed out). The planner's title bar shows it too. |
| **Open planner** | The same as clicking the icon: add events, tick off cards, or change what's on your desktop. |
| **New event** | Opens the planner with the box for one: type "Dentist tomorrow 8:15" and press Enter. |
| **Redraw now** | Draw the wallpaper again straight away. |
| **Pause** | Stop changing the wallpaper and moving icons. Reminders go on. |
| **Put my icons back** | Return every icon to where it was before Backlith. |
| **Restore my old wallpaper** | Bring back the wallpaper you had before Backlith. |
| **Check for updates** | Look for a new version now and install it. The item's label then says how it went. |
| **Quit** | Stop Backlith until the next sign-in. |

Backlith starts when you sign in to Windows. You can turn that off in the planner, under **Settings**.

### Set it up by talking to an AI agent

An AI agent that can use local tools (MCP servers), such as Claude Code, Claude Desktop, VS Code or Cursor, can set Backlith up while you talk to it. "Laundry every Saturday at 10, remind me an hour before." "Make a board for my internship with these tasks." "Here's my timetable as a PDF, add it." "Count the days to my exams." "Show the next two weeks."

Connect it once, from version 1.4.0 on. The command is Backlith's own program with `--mcp`; put your Windows user name in the path.

- **Claude Code on Windows:**
  ```
  claude mcp add --scope user backlith -- "C:\Users\YOU\AppData\Local\Backlith\backlith.exe" --mcp
  ```
- **Claude Code in WSL:**
  ```
  claude mcp add --scope user backlith -- /mnt/c/Users/YOU/AppData/Local/Backlith/backlith.exe --mcp
  ```
- **Claude Desktop:** open Settings › Developer › Edit Config, add this, and restart Claude Desktop. Most other agents take the same lines in their own settings.
  ```json
  {
    "mcpServers": {
      "backlith": { "command": "C:\\Users\\YOU\\AppData\\Local\\Backlith\\backlith.exe", "args": ["--mcp"] }
    }
  }
  ```

The agent can read what's on in all your calendars, add a timetable, change its events and your own, add boards, change their cards, read and write notes, put up Up next or a countdown, and change how the calendar looks. It can't move your icons, remove a component or a calendar, or see your calendar links. Backlith has to be running, with its planner closed: while the planner is open, an agent can only read. If the agent loses Backlith after an update, restart the agent's app.

A chatbot on a website can't reach programs on your PC. For a timetable, it can still write one for you to paste: planner › Add a component › Calendar › "A photo, PDF or web page".

### Uninstalling

Uninstall Backlith from **Settings › Apps**. The uninstaller offers to put your icons and wallpaper back, and can delete Backlith's own data too.

## How it works

Backlith is one [Tauri](https://tauri.app) app with three parts:

- **The tray part:** a small Rust program that starts at sign-in. It fetches calendars, shows your reminders and keeps desktop icons inside their zones.
- **The wallpaper:** the layout is drawn as a picture in a hidden WebView2 window, then set as the normal Windows wallpaper. An identical picture is not set again, and redraws slow down on battery saver and stop while the PC is locked.
- **The planner:** the window where you pick, place and edit your components.

If you change the wallpaper yourself, Backlith notices and pauses instead of fighting you.

## Privacy and secrets

A secret ICS link gives full read access to a calendar, so Backlith treats it like a password. Links are kept only in the system's secret store: Windows Credential Manager, or the Secret Service on Linux. They are never written to Backlith's files or logs, and never drawn on the wallpaper.

An AI agent reaches Backlith only if you connect one. What it then reads, such as your events, cards and notes, goes to the company that runs the agent. It never gets a calendar link.

## FAQ

**Windows says "Windows protected your PC". Is that safe?**
The installers aren't code-signed yet, so SmartScreen doesn't know them. Choose **More info › Run anyway**. You can check the download against the SHA-256 listed in the release notes, or build it yourself.

**How do updates work?**
A minute after Backlith starts, and then once a day, it checks this repository's latest release. If there's a newer version, it downloads it, checks that it's signed with the project's key, installs it for your user and starts again. It waits while the planner is open, so you don't lose changes. To update straight away, choose **Check for updates** in the tray.

**Can I click the calendar on my desktop?**
No, nor anything else Backlith draws: it's all part of the wallpaper, a plain picture. Click Backlith's icon in the tray, and click it there.

**When do reminders show?**
At the time you chose, as a Windows notification, for events you added in Backlith. Backlith has to be running, which it is from when you sign in, unless you turned that off. If the PC was off or asleep, the reminder shows when it's back, up to a day late. Your notification settings in Windows apply to them. Google and Outlook send their own reminders for their events.

**Do events I add in Backlith go to my Google or Outlook calendar?**
No. Backlith only reads those calendars, through their links, so their events are changed in Google or Outlook. Events you add go into Backlith's own "My events" calendar, or into a timetable or calendar file you added, on this computer. The file you added it from stays as it is.

**What happens if I change the wallpaper myself?**
Backlith notices at its next redraw and pauses, instead of changing it back. Untick **Pause** in the tray to bring the calendar back.

**Will it slow my PC down?**
Between redraws only the small tray part runs: about 8 MB of memory and no CPU. A redraw takes under a second. The planner uses about 190 MB while it's open and gives it all back when you close it. See [the measurements](docs/performance.md).

**Does it work with several monitors?**
Version 1 plans the main screen only. Icons on other screens are left alone.

**Linux or macOS?**
Not yet. Windows comes first; Ubuntu may follow.

## Known limitations

- The main screen only.
- One calendar, one Up next and one countdown at most, each for all your calendars. Boards, notes and icon zones: as many as fit.
- A countdown shows dates you keep in Backlith, not those of a calendar link.
- Calendars come from ICS links or uploaded files; signing in with Google or Microsoft isn't there yet.
- Events from a calendar link can only be changed where they come from. Your own, and those of a timetable or an `.ics` file you added, can be changed in the planner.
- A board's columns can't be put in another order. New ones go before the last, which is always the one for what's done.
- The installers are unsigned.
- The interface is in English.
- Renaming a desktop file makes Backlith treat it as a new icon, so it moves to the zone for new icons.

## Roadmap

- Sign in with Google and Microsoft, instead of pasting calendar links.
- More tools on the background.
- Ubuntu.

Version 1.0.0 is the first Windows release; see the [changelog](CHANGELOG.md) for what each version brought.

## Building from source

Backlith is a [Tauri](https://tauri.app) app: Rust for the Windows work, and TypeScript with React for the interface. You need Rust (stable), Node 24 and pnpm 10.

```bash
git clone https://github.com/xitij27/backlith.git && cd backlith
cargo test --workspace          # Rust tests
cd app && pnpm install && pnpm test && pnpm build
```

Installers are built on Windows, or cross-compiled from Linux or WSL. [`docs/development.md`](docs/development.md) has the full set-up, the Windows tests, the debugging probes and how a release is made.

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md): every version.
- [`docs/development.md`](docs/development.md): building, testing, the project layout and releasing.
- [`docs/decisions.md`](docs/decisions.md): the research, decisions, test results and open questions, and how the project got here.
- [`docs/feature-audit.md`](docs/feature-audit.md): what Backlith does, what similar products offer, and feature ideas.
- [`docs/superpowers/specs/2026-11-22-backlith-v1-design.md`](docs/superpowers/specs/2026-11-22-backlith-v1-design.md): the v1 design.
- [`docs/superpowers/plans/`](docs/superpowers/plans/): the build plans.
- [`docs/windows-checklist.md`](docs/windows-checklist.md): the hand-check for each release.

## Contributing

Issues and pull requests are welcome. Before a larger change, read [`docs/decisions.md`](docs/decisions.md) and open an issue to talk it through. Start every new source file with `SPDX-License-Identifier: GPL-3.0-or-later` as a comment, and only bring in code under a GPL-3.0-compatible licence.

## Acknowledgements

Built with [Tauri](https://tauri.app), [React](https://react.dev) and [windows-rs](https://github.com/microsoft/windows-rs). Calendars are read with [icalendar](https://crates.io/crates/icalendar) and [rrule](https://crates.io/crates/rrule). The wallpaper uses the [Inter](https://rsms.me/inter/) and [Space Grotesk](https://github.com/floriankarsten/space-grotesk) typefaces (SIL Open Font License). Icon zones were inspired by Stardock Fences.

## License

Copyright (C) 2026 Kshitij Parashar

Backlith is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the full text.
