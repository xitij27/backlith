# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The interface is React in a Tauri window (WebView2) on Windows 10 and 11. It is a desktop app window, not a website, but its design language is web, not native WinUI.

## Users

Non-technical Windows users, the public audience of the 1.0 release. They may not know words like "taskbar", "ICS link" or "Auto arrange", so the planner must not assume them (the author asked for the taskbar to be drawn as a real taskbar for this reason). The author is one of these users but is not the one to design for.

## Product Purpose

Backlith turns the Windows wallpaper into a set of tools laid out as one background: "a desktop background that's actually useful." The calendar shows the coming days from all of the user's calendars and how busy each will be; boards keep to-dos, each one plain list or a Kanban board; Up next, a countdown and notes keep in sight what matters now. The author wants it to be an everyday planner, "not just a timetable of sorts". Desktop icons are kept in zones so they never cover the tools.

The planner is the app's one window. In it the user picks the components they want (the calendar, Up next, a countdown, boards, notes, icon zones), places them on a small copy of their screen, and clicks one to open and edit it. What they change is on the desktop a moment later. The components are equals: the calendar was the first, not the centre. Success: a new user gets from first launch to a wallpaper they like without help, and later finds the one thing they came to change at once.

## Positioning

A background, not widgets: Backlith owns the layout, so nothing is placed by hand, and the result is a plain picture set as the normal wallpaper, with no web engine running between redraws (about 8 MB and 0% CPU idle). It merges every calendar into one week with a measure of how full each day is, and it tidies desktop icons into zones around the tools. No maintained open-source tool does this (see `docs/decisions.md`, "What already exists").

## Operating Context

- **Set up once, then opened for a moment.** The first run is the big moment: the planner opens by itself. Later visits come from a click on the tray icon: most to add an event or move a card along, some to tweak (add a calendar, switch the style, move a zone). The daily ones have to be quick.
- There is no Apply. Every change goes onto the desktop by itself, within about a second, and Undo takes it back. The window says when the wallpaper has really been redrawn, and why if it couldn't be. Only the first start has a button, "Put it on my desktop", and nothing is touched before it.
- An icon zone at the first start turns off Windows' "Auto arrange icons" and "Align icons to grid", and the welcome says so. If the icons were left alone or put back, Backlith moves none until the user asks on a zone's page.
- Putting things back is always offered, in Settings: "Put my icons back" and "Put my old wallpaper back". While Backlith is off, the window says so and switches it on again, so nobody needs the tray for it.
- Timetables can be turned into Backlith's JSON schedule format by any AI chatbot, using the planner's "Copy the prompt" button. The planner calls it an AI chatbot, not an LLM, for this audience.
- The planner window opens centred on a typical 1920×1080 screen at 100–150% scaling.

## Capabilities and Constraints

- Components, all optional: the calendar, at most one (styles Time grid, Day stacks, Skyline; this week, or 1 to 31 days from today; show the weekend; length of a full day; event titles on or off). Boards: any number, each with a name and cards, as one list of what's to do or in columns (To do, Doing and Done to begin with; they can be renamed, added and deleted, but the last one stays, as it holds what's done). A card ticked off a list goes; in columns it moves to the last one. A card can be due on a day, and then shows on the calendar and the countdown, too. Icon zones: add, rename, remove, choose the one that takes new icons, drag icons between zones, "Make bigger" when icons don't fit.
- Up next, at most one: what is on now, what comes next, and what follows within a week, from all calendars. A countdown, at most one: the days left to deadlines and to events that say so, of the calendars kept in Backlith's own format. Notes: any number, each a text and a heading if it needs one, drawn as large as there is room for.
- The user's own events and deadlines, and those of an added timetable: once or repeating, with an optional reminder as a Windows notification.
- AI agents the user connects (Claude, Cursor and others, over MCP) can read the calendars and change events, boards, cards, notes and the calendar's look. They can't touch icons, remove components or calendars, or see calendar links.
- Calendars: secret ICS links (kept in Windows Credential Manager, never in files) and uploaded `.json` / `.ics` schedules, each with a colour, and shown or hidden by a box in it.
- Background: a picture or a solid colour behind the tools.
- Settings: on or off, and start with Windows.
- Tools and zones cannot overlap; blocks snap to the desktop's icon grid, to the work area's edges and to each other's.
- The wallpaper's own look (the renderer in `app/src/render/`) is a separate surface. The planner shows it live as the preview.
- Licence GPL-3.0-or-later; any new dependency must be GPL-compatible. The CSP allows only `'self'` scripts and inline styles, so no remote fonts or assets.
- Fonts already bundled: Inter and Space Grotesk.

## Brand Commitments

- The name Backlith: back + lith, as in monolith. The logo (`app/icon-source.svg`) is a dark monolith lit from behind by a coral glow, with the wallpaper's coral "now" line across it.
- Tagline: "A desktop background that's actually useful."
- Voice: plain, short English for non-technical people. Say what happens ("Your icons move into their zones"), not how it works.

## Evidence on Hand

- `docs/images/wallpaper.png`: a wallpaper with one of each component, drawn by the renderer from made-up data.
- The calendar style mockups in `docs/mockups/`.
- No testimonials, user counts or reviews exist; do not invent them.

## Product Principles

1. What you see is what's on the desktop: a change lands there by itself, the window says when it has, and every change can be undone.
2. Show, don't name: draw the real screen, taskbar and icons rather than explain them, and don't label what a heading already says.
3. Quiet: only what is needed now is on the screen, and the rest is one press away. The author found 1.5.0's window "overwhelming for the eyes".
4. The first run asks one question; later visits find things fast, and change them where they are.
5. What someone who knows Windows would try first has to work: × removes, a click on a name lets you type it, dragging moves, a double-click is one click. The author: "These are some intuitive things which you can figure out by yourself".
6. Light on the machine: the planner is the only heavy part, and it closes when done.

## Accessibility & Inclusion

Touch targets are at least 44 px (the planner was tested on a Windows touch tablet). Text and controls must stay usable at 150% display scaling. Components on the preview are moved, resized and opened by keyboard too, and cards are typed, ticked and moved by keyboard; what only a pointer can do, such as dragging on the calendar, has a button beside it. The sidebar must be fully keyboard-usable. Windows' contrast themes are supported.
