# Changelog

Backlith's versions. 1.0.0 is the first release for Windows. Versions before it are milestones on the way. 0.1.0 to 0.3.0 were named afterwards and have no git tags, because their files still said 0.1.0; tags start at v0.4.0. The full story is in `docs/decisions.md`.

## 1.6.1 — your own columns, and things that move by the size of your icons (29 December 2026)

### Boards

- **Add a column,** beside a board's name, makes one before the last and lets you name it at once. The × beside a column's name deletes it with its cards, and Undo brings both back.
- The last column stays: it is where cards go that you tick off.
- When there are more columns than the window has room for, the board scrolls sideways, also while you drag a card.

### When you change the size of your desktop icons

- **Things on My desktop snap to the new grid** as soon as you are back in the planner, and to each other's edges. Before, what was placed at the old size was between the new lines, so nothing could sit right beside it.
- **Dragging one edge moves only that edge.** The others used to jump to the new grid with it.
- Your icons go back into their zones within a minute, as after a change of scaling.

## 1.6.0 — events you can change, three new components, and a quieter window (29 December 2026)

### New components

- **Up next:** what's on now and until when, what comes next with its time and room, and what follows. It is redrawn the minute something starts or ends, not only every 5 minutes.
- **Countdown:** the days left to your deadlines, exams and trips. Deadlines are on it by themselves. For anything else, type "Rome on 14 Feb", or switch on Countdown in an event's box; the × beside a date takes it off again.
- **Notes:** a heading if you want one, and your text, as large as there is room for.
- They open, move and go like the calendar and the boards. Once one of them is on your desktop, Backlith 1.5.0 and older can't read your settings any more, and say so.

### Events

- **Click any event of a timetable you added to change it,** such as a lecture's room or time. Until now only events added in the planner could be changed.
- **Calendar files (`.ics`) can be changed, too,** also those you added before. Lectures that your university's file lists one by one become one that repeats, so you can change all of them at once.
- **Only this one, this and later, or all of them.** Changing or deleting an event that repeats asks which you mean.
- **Events can be dragged:** to another time or day, or by the lower edge to make them longer or shorter. Of one that repeats, only the one you dragged moves, and the note offers to move them all.
- **Just type.** On the open calendar, "Gym tomorrow 18:00", "Essay due Fri 17:00", "Lab every Tue 10-12 until 12 Feb", "Rome 3-7 Jan" or "Lunch 12:30 @ Mensa" and Enter is a new event. The fields follow as you type, and the event is called just "Gym".
- **New event is in the tray's menu,** and opens the planner with the box ready to type in.
- **An event can have much more:** all day or over several days, any weekdays, every other week, every year, a first and a last day, days left out, a place, notes, a colour, more reminders, and the calendar it belongs to. What it has is in sight, and the rest is behind one line.
- **Days off:** leave out the holidays, or a week you are ill, for a whole timetable at once. Calendar › Options › the timetable's name. There, one click also gives each subject its own colour.
- **The calendar goes to any week,** back or ahead. The arrows turn one at a time, a click on the dates lets you pick a day, and Today leads back. Before, it stopped after eight weeks.
- **Places show on the wallpaper,** beside the time where there is room: a lecture's room, for example. Links to online meetings don't.
- **Public holidays** of 62 countries: Add a component › Calendar › Public holidays. Only days that are off. The country is picked by your time zone.
- **Meetings you declined don't show any more,** nor count towards how full a day is. This works for Google calendars that are called by your address, as your main one is.
- Press over the hours of a day to add an event that lasts all day. When you change when an event starts, its end goes along. A new event in the night starts at 9 am, not at the next hour.

### The calendar on your wallpaper

- **Every all-day event can be read:** over the hours, each has a line of its own, up to three on a day. Two or three beside each other used to end up as "R…".
- **By a 12-hour clock, times are as short as people say them:** "9 am – 5 pm" and "9 – 10:30 am". In a narrow day the end used to be cut off.
- **Day stacks and Skyline fit a narrower calendar,** as it is once other components are beside it. "4h 30m" no longer breaks in two and covers the first event.

### Boards

- **Cards can be due.** Type "Write the report by Friday", or click a card and pick a day. The day stands on the card, in red once it is late, and the card shows on your calendar that day and on the countdown, until it is done.
- **Paste a list** and each line becomes a card, without its bullets or numbers.
- On an open board, just start typing for a new card. One list or columns is a button beside the board's name.

### The planner

- **Much less on the screen at once.** Around the open calendar there are 14 things to press instead of 20, and 19 words instead of 63. The red light behind the screen, the frame, the floor and the line of help are gone. The window has one calm background, in light and in dark.
- **An × beside a name takes it off your desktop,** and Undo brings it back. There is no "Remove from desktop" to look for any more.
- **Drop a file anywhere on the window:** an `.ics` file becomes a calendar, and a picture your background. A PDF leads to the way over an AI chatbot.
- **To rename something, click its name in the list once more,** as in a Windows folder. F2 and Delete work there too.
- **Your calendars are ticked on and off** by a box in their own colour. Click a name to change it or its colour; the × beside it removes the calendar.
- **Options open when you ask for them.** The open calendar has "Options" in its row: which calendars show, the style and the days.
- **A double-click does what a click does.** On an event it opened the box and closed it again, and on a card's × it deleted the next card too. **A right click** opens an event, a card or a component, and no longer the browser's menu.
- **The open calendar shows just your days:** without how full each is, and with every second hour. Your wallpaper still shows both.
- Add a component › Calendar connects another calendar. The background is in Settings. Undo and Redo are there only when there is something to undo. A calendar that can't be reached is marked in the list on the left.
- The event box has an × that closes it without saving, and in a small window its buttons stay in sight.
- **Fixed: a minimised planner didn't come back** with a click on the tray icon.

### AI agents and files

- AI agents can change the events of a timetable, too, cancel or move one day of an event that repeats, write notes, put up Up next and a countdown, and say when a card is due.
- In Backlith's [schedule format](schemas/), an event can have a `color` and a `countdown` (`true` for an exam, `false` for a deadline that shouldn't count), `days` can go on without `until`, `every` and `skip` also go with `repeat`, and `repeat` can be `yearly`. Files made before stay as they are.

## 1.5.0 — components, no more Apply, and a look of its own (28 December 2026)

- **There is no Apply any more.** Whatever you change is on your desktop about a second later, and the planner says when it is. If something can't get there, it says why. Undo and Redo go back and forth through everything, also events and cards.
- **A new look.** Your screen stands on a floor, lit from behind like the slab in Backlith's logo: by day in pale coral, by night in embers. It replaces the Windows 11 look, and still follows Windows' light or dark mode and its contrast themes.
- **The first start is one question and one button.** Pick what you'd like on your desktop, see it on your own screen, and put it there. It used to take four steps.
- **Boards can be one plain list.** Under Look, choose One list or Columns. As one list a board has no "To do" heading over it, on the wallpaper either, so its cards get the room. A card you tick off goes; Undo brings it back.
- **Cards are typed and changed on the board itself.** Type, press Enter, and type the next. Click a card to change it, tick its circle when it's done, or drag it to where a gap opens. With the keyboard, Alt and the arrow keys move it. A board's and its columns' names are changed in place too.
- **Connecting a calendar goes step by step.** Say where it is, and Backlith opens Google's or Outlook's page for you and says what to click there. A link you paste is tried at once. A photo, a PDF or a web page can go in over an AI chatbot, as before: copy the prompt, and paste the answer.
- **Events:** the box opens beside the day with the title ready to type, and Enter or a click anywhere else keeps it.
- **A click on a component opens it,** in the sidebar and on the picture of your screen.
- **Backlith can be switched off and on in Settings,** where "Put my icons back" and "Put my old wallpaper back" are now, too.
- **Clicking the tray icon opens the planner.** The menu is on a right click.
- The picture of your screen shows your icons where they really are, also when Backlith leaves them alone, and stays up to date while the planner is open.
- A calendar file can be dropped onto the page for adding one.
- **Everything on your desktop is a component, and they are all equal.** The planner's sidebar always lists the calendar, each board, each icon zone and the background, one click away. The tabs and the switch above the preview are gone.
- **Add a component** shows what there is to add, each with a small picture. The calendar is a choice like the rest: take it off, and your calendars, events and reminders are kept.
- **The calendar opens as large as the window allows,** so its text can be read and its hours aimed at. Your own events are listed beside it.
- A new component takes the strip left under it when that is too low for another one.
- **Fixed: Backlith could freeze for good** when the planner was opened just as the wallpaper was being redrawn.
- **Fixed: clicking a component could move it,** after Windows had changed its icon spacing.
- On the preview, any component can be resized from anywhere along its edges. Before, it had to be selected first and dragged by a round handle.
- In the sidebar, a double-click counts as one click.
- In Day stacks beside a board, a day's hours no longer break in two, and "Today" no longer overlaps the next day in narrow columns.

## 1.4.0 — a planner: boards, repeating events, reminders, AI agents (28 December 2026)

- **Boards.** A board keeps the cards of one part of your life, such as an internship, the house or your studies, in three columns: To do, Doing and Done. Add boards on the Layout tab, name them, place and resize them like the calendar, and press Apply. Then **Edit boards**, above the preview, shows them at full size: click a column to add a card, click a card to change it, drag a card to move it. Cards go on the wallpaper straight away, without an Apply, and each change can be undone. A board shows as many cards as fit, then "+3 more".
- **Repeating events.** In Add events, an event or deadline can repeat every day, week or month, for good or until a day. A monthly one on the 31st falls on the last day of shorter months. Changing or deleting it is for every repeat.
- **Reminders.** An event or deadline can remind you: at its time, or 10 minutes, 1 hour or 1 day before. It's a Windows notification that stays until you snooze or dismiss it. One that came due while the PC was off or asleep shows when it's back, up to a day late. Reminders go on while Backlith is paused, and stop while "My events" is switched off.
- **Any number of days.** Style › "Days shown" is this week, today, or up to the next 31 days. More than 7 are drawn as rows of weeks, like a month view, whatever the style. With the weekend hidden, "Next 7 days" now shows seven days without it; it used to show five.
- **Set Backlith up by talking to an AI agent.** Connect an agent such as Claude Code, Claude Desktop or Cursor to Backlith (the README says how), and it can add your events, reminders, boards, cards and timetables, and change how the calendar looks. Backlith opens no network port for it, and the agent never sees your calendar links.
- **Fixed: the planner could keep saying "Not applied yet" after Apply,** with some block sizes.
- Timetable files can use `"repeat"` (daily, weekly or monthly, from a `date`) and `"remind"` (minutes before).

## 1.3.1 — deadlines, a cleaner week, less memory (20 December 2026)

- Deadlines: in Add events, switch the event box to **Deadline** and give it a due time. On the wallpaper it's a line across the day at that time in the Time grid, a "Due 17:00" row in Day stacks and a diamond in Skyline. It books no time, so it doesn't make the day look busier. Deadlines from calendar feeds such as Moodle or Canvas show the same way, and a timetable file can give one with `"due": "17:00"`.
- The summary above the calendar is gone (hours booked, busiest and lightest day, the legend, the week number and dates), so the days get the room.
- Switching between Layout & settings and Add events moves the preview smoothly instead of jumping.
- Uses less memory. The open planner takes about 120 MB instead of about 200 MB. Backlith no longer redraws the wallpaper when nothing on it would change, such as overnight outside the Time grid's hours, so its drawing engine starts far less often.

## 1.3.0 — add your own events, easier planner (19 December 2026)

- In the Time grid, a long event title wraps over as many lines as its block has room for, instead of being cut short with "…". The time can take two lines too. A word too long for a narrow column breaks onto the next line.
- In the Time grid, the line for "now" is hidden while the time is outside the hours shown (before 7 am, say), instead of being drawn over the day names.
- The Time grid's hours can be changed: Style › "Day starts and ends" (7 am to 10 pm by default, up to midnight). The grid still stretches for an event outside them.
- Events can be added by hand, on the planner's preview itself. Above the preview, switch from **Arrange** (move and resize the blocks) to **Add events**, then drag down a day on the calendar to pick the time and name the event; it's on the wallpaper straight away. Click one of your events to change or delete it. In Day stacks and Skyline, which have no hours, click a day. **New event** and **Your events** do the same from the keyboard. The events go into a calendar called "My events", kept on this computer in Backlith's schedule format; they aren't added to Google or Outlook.

- Easier to use, after a usability review of the planner:
  - The link field says where to find the link for Google, Outlook and iCloud, and the Calendars tab speaks plainly ("AI chatbot", not "LLM" or "JSON").
  - While Backlith is paused, the planner says so and has a Resume button, so the tray isn't needed to get the calendar back.
  - Closing the planner with unapplied changes asks first. "Not applied yet" has Discard. The command bar's "Undo" menu is now called "Restore", since it puts back what Backlith changed rather than undoing an edit.
  - Deleting one of your events can be undone. Removing the "My events" calendar warns that its events go with it.
  - In Add events the preview zooms to the calendar, and the drag shows its times.
  - **Fixed: "Save without moving icons" set no wallpaper at all.** It now sets the wallpaper and leaves your icons and Windows' icon settings alone. **Fixed: Apply did nothing visible while Backlith was paused;** it now resumes.
  - Add events gives the calendar the whole window; "Layout & settings" brings the settings back.
  - The Calendars step asks how you want to add a calendar and shows just that. Pressing Next adds a link you pasted but didn't add, and a calendar left unnamed is named after its service.
  - "Add icon zone" makes room on a full screen by narrowing the calendar. Clicking an icon selects its zone. Clicking another calendar's event in Add events says whose it is. Discard can be undone.
  - **Fixed: the planner could go blank** after showing a timetable's errors and then switching tab.
  - **Fixed: "Put my icons back" was undone later** when a file appeared on the desktop or Backlith restarted. It now stays until you choose Place my icons.
  - Undo and Redo buttons for layout changes (Ctrl+Z and Ctrl+Y work after clicking any control). After "Leave my icons", Backlith stops asking at every Apply. Calendars can be renamed, blocks move with the arrow keys, and a sample week shows before you add a calendar.
  - Closing with unapplied changes offers "Apply and close". The end of setup has a Close planner button. Saving an event says so, and results of adding a calendar scroll into view.
  - The settings pane can be hidden for a bigger preview, and starts hidden in a small window. Finished setup steps can be clicked. Icons can be moved between zones from the zone's settings, without dragging.
  - Add events can look at the coming weeks (‹ This week · Next week ›), and opens on next week at the weekend.
  - The first Apply asks "Let Backlith place your icons?" in plain words, instead of naming Windows settings.
  - Tabs with unapplied changes are marked with a dot.
  - "Restore my old wallpaper" no longer fails when your old background was a solid colour or Windows Spotlight: it shows Windows' plain background and says how to get Spotlight back.
  - Smaller fixes: each tab opens at its top; the Time grid's hours sit on their own line and only show for the Time grid; the Layout tab switches back to Arrange; a clearer message when there's no room for a new zone; the end of setup says what happened and where to find Backlith; dialogs keep keyboard focus inside them.

## 1.2.1 — paste a timetable, see the version, update by hand (not released yet)

- A timetable made by an LLM can be pasted straight into the Calendars tab, under "Copy prompt for an LLM", instead of saved as a file first. Code fences and text around the JSON are ignored.
- The tray menu and the planner's title bar show which version of Backlith is running.
- The tray has **Check for updates**, to update straight away instead of waiting for the daily check. Its label says how the check went: checking, up to date, waiting for the planner to close, or couldn't check.

## 1.2.0 — automatic updates (not released yet)

- Backlith updates itself. A minute after it starts, and then once a day, it checks GitHub for a newer release, and installs it quietly and starts again. Updates are signed, and Backlith refuses one that isn't. It waits while the planner is open. 1.1.0 and earlier don't have this, so 1.2.0 has to be installed by hand once.
- Releases are built by a GitHub Actions workflow from a version tag, as drafts that are published after the release checklist.
- The close button of the planner's message bar sits inside the bar, as in Windows.

## 1.1.0 — a redesigned planner (3 December 2026)

The release checklist passed on the x64 build on 3 December 2026. Since 1.0.0:

- The planner is redesigned to look and feel like a Windows 11 app, in light or dark mode as Windows is set. The screen preview fills the window. Calendars, Style, Layout and Background each have their own tab, and Undo and the start-at-sign-in setting are in the command bar's menus.
- The first run leads you through four steps (calendars, style, layout, background) and ends on Apply. You can skip them.
- The calendar style is picked from small drawings of each style, and on/off settings are switches.
- The Background tab shows which background is in use, and offers your last three pictures again.
- After Explorer restarts, Backlith keeps trying until the new desktop answers, instead of giving up on putting icons back after one try.
- Uninstalling with "delete app data" ticked also deletes your calendar links from Windows Credential Manager.
- The installer and uninstaller show the Backlith logo.
- Performance measurements are in `docs/performance.md`, with the script that takes them.

## 1.0.0 — first Windows release (2 December 2026)

The first release for Windows 10 22H2 and Windows 11, x64 and ARM64. The release checklist passed on the final x64 build on 2 December 2026. Since 0.4.0:

- Per-user installers for x64 and ARM64 (`Backlith_<version>_x64-setup.exe`, `…_arm64-setup.exe`), with no admin prompt. They don't put a shortcut on the Desktop (the finish page offers one, unticked).
- Uninstalling stops Backlith, removes its startup entry, and offers to put the icons and wallpaper back (`backlith.exe --undo`). Ticking "delete app data" also removes Backlith's own data.
- "Put my icons back" also turns Auto arrange and "Align icons to grid" back on if they were on before Apply.
- A Windows CI job that tests and builds both installers.
- The planner shows the background picture in its preview, and a "Background" section lets you choose a picture (PNG, JPEG, BMP or WebP, up to 50 MB) or a solid colour.
- In the planner, blocks can be resized back to the taskbar and the screen's edge after being moved, and moving keeps their size.
- Text fits at 125% and 150% scaling: short events show what fits their height, zone names shrink to fit, and hour labels stay on one line.
- `docs/windows-checklist.md`, the hand-check for each release. Measured on the author's PC: idle about 8 MB and about 0% CPU, a redraw about 0.8 s and about 107–133 MB, all within the design's targets.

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
