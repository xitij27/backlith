# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The interface is React in a Tauri window (WebView2) on Windows 10 and 11. It is a desktop app window, not a website, but its design language is web, not native WinUI.

## Users

Non-technical Windows users, the public audience of the 1.0 release. They may not know words like "taskbar", "ICS link" or "Auto arrange", so the planner must not assume them (the author asked for the taskbar to be drawn as a real taskbar for this reason). The author is one of these users but is not the one to design for.

## Product Purpose

Backlith turns the Windows wallpaper into a set of tools laid out as one background: "a desktop background that's actually useful." One tool shows the coming days from all of the user's calendars and how busy each will be; the other keeps to-dos on Kanban boards. The author wants it to be an everyday planner, "not just a timetable of sorts". Desktop icons are kept in zones so they never cover the tools.

The planner is the app's one window. In it the user picks the components they want (the calendar, boards, icon zones), places them on a small copy of their screen, opens each to edit it, picks a background, and presses Apply. The components are equals: the calendar was the first, not the centre. Success: a new user gets from first launch to a wallpaper they like without help, and later finds the one thing they came to change at once.

## Positioning

A background, not widgets: Backlith owns the layout, so nothing is placed by hand, and the result is a plain picture set as the normal wallpaper, with no web engine running between redraws (about 8 MB and 0% CPU idle). It merges every calendar into one week with a measure of how full each day is, and it tidies desktop icons into zones around the tools. No maintained open-source tool does this (see `docs/decisions.md`, "What already exists").

## Operating Context

- **Set up once, then opened for a moment.** The first run is the big moment: the planner opens by itself. Later visits come from the tray's "Open planner": most to add an event or move a card along, some to tweak (add a calendar, switch the style, move a zone). The daily ones have to be quick.
- Nothing in the layout changes the desktop until Apply. Calendar sources (add, remove, colour, on/off, uploads), the user's own events and the cards on boards take effect at once; a new board's cards go on the wallpaper with it, at Apply.
- The first Apply may ask to turn off Windows' "Auto arrange icons" and "Align icons to grid".
- Putting things back is always offered, in the Restore menu: "Put my icons back" and "Restore my old wallpaper". While Backlith is paused, the planner says so and offers Resume, so nobody needs the tray to get the calendar back.
- Timetables can be turned into Backlith's JSON schedule format by any AI chatbot, using the planner's "Copy the request for a chatbot" button. The planner calls it an AI chatbot, not an LLM, for this audience.
- The planner window opens centred on a typical 1920×1080 screen at 100–150% scaling.

## Capabilities and Constraints

- Components, all optional: the calendar, at most one (styles Time grid, Day stacks, Load skyline; this week, or 1 to 31 days from today; show the weekend; length of a full day; event titles on or off). Boards: any number, each with a name and cards in To do, Doing and Done. Icon zones: add, rename, remove, choose the one that takes new icons, drag icons between zones, "Make bigger" when icons don't fit.
- The user's own events and deadlines: once or every day, week or month, with an optional reminder as a Windows notification.
- AI agents the user connects (Claude, Cursor and others, over MCP) can read the calendars and change events, boards, cards and the calendar's look. They can't touch icons, remove boards or calendars, or see calendar links.
- Calendars: secret ICS links (kept in Windows Credential Manager, never in files) and uploaded `.json` / `.ics` schedules, each with a colour and an on/off switch.
- Background: a picture or a solid colour behind the tools.
- Settings: start at sign-in.
- Tools and zones cannot overlap; blocks snap to the desktop's icon grid and to the work area's edges.
- The wallpaper's own look (the renderer in `app/src/render/`) is a separate surface. The planner shows it live as the preview.
- Licence GPL-3.0-or-later; any new dependency must be GPL-compatible. The CSP allows only `'self'` scripts and inline styles, so no remote fonts or assets.
- Fonts already bundled: Inter and Space Grotesk.

## Brand Commitments

- The name Backlith: back + lith, as in monolith. The logo (`app/icon-source.svg`) is a dark monolith lit from behind by a coral glow, with the wallpaper's coral "now" line across it.
- Tagline: "A desktop background that's actually useful."
- Voice: plain, short English for non-technical people. Say what happens ("Your icons move into their zones"), not how it works.

## Evidence on Hand

- `docs/images/wallpaper-time-grid.png`: a wallpaper drawn by the renderer from a made-up sample week.
- The calendar style mockups in `docs/mockups/`.
- No testimonials, user counts or reviews exist; do not invent them.

## Product Principles

1. Nothing happens to the desktop by surprise: changes wait for Apply, and every change can be undone.
2. Show, don't name: draw the real screen, taskbar and icons rather than explain them.
3. The first run leads; later visits find things fast.
4. Light on the machine: the planner is the only heavy part, and it closes when done.

## Accessibility & Inclusion

Touch targets are at least 44 px (the planner was tested on a Windows touch tablet). Text and controls must stay usable at 150% display scaling. Components on the preview are moved, resized and opened by keyboard too, and cards are opened by keyboard; what only a pointer can do, such as dragging on the calendar, has a button beside it in the sidebar. The sidebar must be fully keyboard-usable.
