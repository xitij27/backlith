# Windows release checklist

Check each release by hand on a real Windows PC before publishing it. Copy this list into the release's notes, tick what passed, and write down anything that didn't. Each item says what to do and what should happen. How each part was first tested, and what went wrong, is in `docs/decisions.md`.

Before you start: note the Windows version and system type (Settings › System › About), the display scaling, and whether the PC has a battery. Save the desktop as it is: a screenshot, and the wallpaper's file name.

## Install

- [ ] Run `Backlith_<version>_x64-setup.exe` (or `_arm64-` on ARM). **Expect:** no admin prompt; Backlith installs to `%LOCALAPPDATA%\Backlith`, with a Start menu shortcut, **no** Desktop shortcut (the finish page's "Create desktop shortcut" box starts unticked), and an installed-apps entry "Backlith <version>" by "Kshitij Parashar". SmartScreen may warn, because v1 is unsigned.
- [ ] Start Backlith. **Expect:** the planner opens, centred and fully drawn, asking what you'd like on your desktop, and Backlith appears in the tray (maybe behind the **^** arrow). Nothing on the desktop has changed.
- [ ] Switch the board on and the icon zone off and on. **Expect:** the picture of your screen follows. With Auto arrange or "Align icons to grid" on in Windows, a line says that Backlith turns off Windows' own arranging, but only while the icon zone is on.
- [ ] Press "Put it on my desktop". **Expect:** the wallpaper changes within about a second, the icons go into their zone (below its name, not on it), and the planner asks where your calendar is.
- [ ] Start it again from the Start menu. **Expect:** the planner comes forward; no second Backlith is running (Task Manager).

## The planner

- [ ] **Expect:** the preview shows the screen with the taskbar drawn like a Windows taskbar (Start, search, app icons, tray, clock, and the word "Taskbar") on the edge where yours is.
- [ ] Drag and resize the calendar and a zone on My desktop. **Expect:** they snap to the icon grid, can't overlap, and stay above the taskbar. The real desktop follows within about a second, the icons with their zone. The window says "Updating your desktop" until then, and "On your desktop" for a moment when it's done.
- [ ] Click the calendar, a board and an icon zone, on the picture and in the sidebar, then Add a component, Settings and My desktop. **Expect:** each opens with one click, and the change is smooth. A plain click moves nothing.
- [ ] Undo and redo the last few changes with the buttons, which are there once there is something to undo, and with Ctrl+Z and Ctrl+Y. **Expect:** the desktop follows each time.
- [ ] Press the × beside "Calendar" in the sidebar. **Expect:** the wallpaper has no calendar, and a reminder still shows. Add it again with Add a component: it is back with all its calendars.
- [ ] With the planner open on My desktop, make the desktop's icons larger with Ctrl and the mouse wheel, once after a click on the desktop and once without one, and move the pointer back into the planner. **Expect:** the icons on the picture have the new size at once; a component can be put right against another one; dragging one edge moves no other; within a minute the real icons are back in their zone, or the zone says how many don't fit.
- [ ] Click the name of the open icon zone or board once more, type another and press Enter. **Expect:** it is renamed in the list and on the wallpaper. A double-click only opens it.
- [ ] Right-click anywhere, and in a text field. **Expect:** the browser's menu (Refresh, Print) comes only in the text field, with Paste.
- [ ] Add a component › Calendar › Google Calendar › "Open Google Calendar's settings", and the same for Outlook. **Expect:** the page opens in your own browser, and the steps match what it shows.
- [ ] Paste a real secret ICS address. **Expect:** it connects by itself and says how many events it has; it's stored in Credential Manager, not in `%APPDATA%\Backlith\settings.json`. Try a very long link too.
- [ ] Add a component › Calendar › A calendar file: drop a timetable from Explorer onto the page (`schemas/schedule-v1.example.json`), and choose a broken one. **Expect:** the good one shows in the week; the broken one gives exact errors.
- [ ] Settings: switch "Start with Windows" off and on. **Expect:** the `Backlith` value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` goes and comes back, pointing at the installed exe.
- [ ] Calendar › Options › Days: today, 3 days and 28 days. **Expect:** one column, three columns, and four rows of weeks with today first.
- [ ] Turn on a contrast theme (Settings › Accessibility). **Expect:** what is open, switched on and ticked can still be told apart.

## Events, reminders and boards

- [ ] Open the calendar and add an event two minutes from now that reminds you "At the time". **Expect:** as that minute starts, a Windows notification with the title and "Now", which stays until you press Snooze or Dismiss. Snooze brings it back.
- [ ] Add one that repeats every day with a reminder a few minutes from now, quit Backlith from the tray, wait until it has passed, and start Backlith. **Expect:** the reminder shows with "… minutes ago", once; quitting and starting again doesn't repeat it.
- [ ] Drag one of your own events to another day and time, then its lower edge down, by mouse and, on a touchscreen, by finger. **Expect:** the pointer says beforehand what it will do, the new time shows as you drag, and the wallpaper follows. Undo puts it back.
- [ ] Click the dates over the open calendar. **Expect:** Windows' list of days opens under them, and a day in summer shows that week. "Today" leads back; the wallpaper stays on this week.
- [ ] Drag an `.ics` file from Explorer onto the open planner, whatever it shows, then a picture. **Expect:** the pointer shows that it can be dropped; the first becomes a calendar, the second the background, on the desktop too. Undo brings the old background back.
- [ ] Copy a list from a text file and paste it with Ctrl+V into a new card. **Expect:** a card for each line.
- [ ] Right-click an event, a card, a component in the list and one on the picture. **Expect:** each opens; no browser menu, and none of Backlith's.
- [ ] With the planner closed, right-click the tray icon and choose New event. **Expect:** the planner opens on the calendar with the box, and you can type at once. Do it again with the planner open on a board, and with it minimised: it comes to the front each time.
- [ ] Click a lecture of an added timetable, change its room, and choose "Only …". **Expect:** the wallpaper shows the new room on that day only. Change it again for all of them, then Undo twice.
- [ ] Add an `.ics` file, such as one your university offers, and click an event of it. **Expect:** the box opens with its place and how often it is, and a change shows on the wallpaper. One added with 1.5.0 can be changed after the update, and shows the same week as before.
- [ ] Add a component › Calendar › Public holidays. **Expect:** your country stands there already, by your time zone, also when Windows is in English; after "Add them", New Year's Day stands over its day on the wallpaper, and Halloween doesn't.
- [ ] Decline a meeting in Google Calendar and wait for the next fetch (up to 15 minutes, plus the hours Google takes to update its link). **Expect:** it is gone from the wallpaper.
- [ ] Calendar › Options › a timetable's name › Days off: add a week. **Expect:** its lectures go from that week at once, and the × brings them back.
- [ ] Press over the hours of a day and add a trip of three days. **Expect:** it shows on all three, on the wallpaper too, and opens as one.
- [ ] In the event's box, type a day, a last day and a time by keyboard, over what is there. **Expect:** every digit lands where it should, in your Windows date format.
- [ ] Double-click an event, an empty hour, "New event", and a card's ×. **Expect:** the same as a single click: the box stays open, and one card goes, not two. Try it with a slower double-click set in Windows too.
- [ ] Click a later repeat of that event. **Expect:** the box shows that day, and deleting asks which: only that one, that one and later, or all of them. Undo brings them back.
- [ ] Add three boards, and give each a name and a card. **Expect:** they sit under each other beside the calendar, on the wallpaper too, with their cards, and the icons stay out of them.
- [ ] Open a board, type three cards, tick one off and drag another by mouse and, on a touchscreen, by finger. **Expect:** the wallpaper follows within seconds.
- [ ] Add a card "Write the report by" and then today's weekday, click another card and press "Due date", and pick yesterday. **Expect:** Windows' list of days opens under the button and the card stays open meanwhile; on the wallpaper one says "Today" and the other "Yesterday" in red, and the first one stands over today on the calendar. A click on it there opens its board.
- [ ] Add two columns, beside the board's name, name them, and make the window as small as it gets. Drag a card from the first column to the last, by mouse and by finger, then delete a column that has cards. **Expect:** the board scrolls sideways along with the card, the wallpaper has the same columns, and Undo brings the deleted one back with its cards.
- [ ] Make it one list, beside the board's name. **Expect:** on the wallpaper too, the cards stand right under the board's name, without "To do". A card that is ticked off goes, and Undo brings it back.

- [ ] Add Up next with an event two minutes from now. **Expect:** it stands under "Next" with its time and place, and as that minute starts, under "Now" with "Until …", within a minute and without touching anything.
- [ ] Add a countdown, type "Rome on 14 Feb" and press Enter. **Expect:** the box is there by itself, and the wallpaper shows the days left. Take it off with the × beside it: it stays in the calendar.
- [ ] Add a note, type two words, then a whole page. **Expect:** on the wallpaper the two words are large and the page is small enough to fit, or ends in "…".
- [ ] Make each of these as small as it goes, one icon cell, and as wide as the screen. **Expect:** no line is cut in half.
- [ ] Look at their glyphs in the sidebar on Windows 10 too. **Expect:** a clock, a stopwatch and a note, no empty boxes.

- [ ] Connect an AI agent as the README says, with the planner closed, and ask it for a board with three cards and an event with a reminder. **Expect:** the wallpaper shows them within seconds. With the planner open, the agent says to close it first; with Backlith quit, that it isn't running.
- [ ] Open the planner with a click on the tray icon the moment the agent has changed something, while the wallpaper is being redrawn. Try it a few times. **Expect:** the planner opens each time, and the tray keeps answering. A right click shows the menu.

## The wallpaper

- [ ] Look at the wallpaper. **Expect:** the calendar over the base picture, today highlighted, the "now" line at the right time, a soft panel behind each zone, nothing clipped.
- [ ] Set Windows to a 12-hour clock (Settings › Time & language › Language & region) and make the calendar half as wide, in each of its styles, with three all-day events on one day. **Expect:** times such as "9 – 10:30 am", none cut in the middle; in the time grid each all-day event on a line of its own, in the others one and "+2"; the hours booked on one line.
- [ ] Watch the next redraws (every 5 minutes). **Expect:** a clean change, with no fade or flash.
- [ ] Change the wallpaper yourself in Settings. **Expect:** at the next redraw Backlith pauses instead of changing it back, and the tray's tooltip says why. Untick Pause: the calendar comes back.

## Keeping icons in their zones

- [ ] Save a new file to the Desktop. **Expect:** within a few seconds it moves into the zone for new icons.
- [ ] Fill a zone past its size. **Expect:** the tray's tooltip says how many icons don't fit, and where.
- [ ] Restart Explorer (Task Manager › Windows Explorer › Restart). **Expect:** the tray icon stays, and the icons are back in their zones within a few seconds.
- [ ] Change the display scaling to 125% or 150%, and back. **Expect:** within a minute the wallpaper is redrawn sharp at the new scale and the icons go back into their zones. Note any clipped text (a known problem at 150%).

## Power and sessions

- [ ] Lock the PC for over 5 minutes, then unlock. **Expect:** no redraws while locked (the `wallpaper-a/b.png` files in `%APPDATA%\Backlith` keep their times); a redraw soon after unlocking.
- [ ] Put the PC to sleep and wake it. **Expect:** a redraw within a minute of waking.
- [ ] On a PC with a battery, turn on battery saver. **Expect:** redraws every 15 minutes instead of 5.
- [ ] Sign out and in, with start at sign-in on. **Expect:** Backlith starts by itself, and the icons stay in their zones.

## Undo and uninstall

- [ ] Tray › "Put my icons back". **Expect:** every icon goes back to where it was before Backlith, and Auto arrange and "Align icons to grid" come back if they were on.
- [ ] Open an icon zone in the planner after that. **Expect:** the picture shows the icons where they really are, and "Place my icons here" moves them into the zones, there and on the desktop.
- [ ] With the planner open, change the wallpaper in Settings and wait for the next redraw. **Expect:** the planner shows "Backlith is off. Switch it on" at once, without reopening it.
- [ ] Tray › "Restore my old wallpaper". **Expect:** the old wallpaper is back, and Backlith is paused (Pause ticked).
- [ ] Planner › Settings › "Put my old wallpaper back". **Expect:** the old wallpaper is back, the planner says "Backlith is off. Switch it on", and the tray's Pause is ticked. Move a zone, then press that button. **Expect:** Backlith's wallpaper comes back within seconds, the icons are in the zone's new place, and Pause is unticked.
- [ ] On a fresh install with "Align icons to grid" on, switch the icon zone off before "Put it on my desktop". **Expect:** the calendar wallpaper appears within seconds; icons, Auto arrange and "Align icons to grid" stay as they were, also after an Explorer restart.
- [ ] In the planner, change the style and close the window at once. **Expect:** it closes, and the wallpaper has the new style.
- [ ] Uninstall from Settings › Apps, answer Yes to putting things back, and tick "delete app data". **Expect:**
  - put back: the icons, wallpaper and both settings, as before Backlith
  - removed: Backlith stopped, and the `Run` value, `%LOCALAPPDATA%\Backlith`, `%APPDATA%\Backlith`, the shortcut and the installed-apps entry are all gone

## Automatic update

Needs the previous version installed and running, with the planner closed. Do it after publishing.

- [ ] Tray › "Check for updates" with the planner open. **Expect:** the item reads "Checking for updates…", then "Close the planner to update to <version>". Close the planner and choose it again: Backlith quits and comes back as the new version (the tray's first line shows it).
- [ ] Tray › "Check for updates" on the newest version. **Expect:** "Up to date · check again".
- [ ] Wait a minute after the new release is published, then start the previous version (or restart it). **Expect:** within about two minutes Backlith quits and comes back on its own; the installed-apps entry shows the new version; the layout, calendars and `Run` value are kept, and no Desktop shortcut appears.

## Measurements

Record each against its target (from the design), with the PC, the scale and the date:

- [ ] Tray process idle: about 20 MB RAM or less, about 0% CPU, no WebView2 process left running.
- [ ] One redraw: under 3 s, peaking at about 250 MB or less, including the web engine.
- [ ] The planner while open: like any small app; its engine closes when the window does.
