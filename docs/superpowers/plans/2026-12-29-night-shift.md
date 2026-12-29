# Flexible events, and what comes after: the night of 29 December 2026 (plan 4)

> **To carry on after an interruption:** read this file, then `git status`, `git diff` and `git log --oneline -15` on the branch `next`. The first unticked box is what comes next. Tick a box in the commit that finishes it, and keep "Where things stand" right.

## What the author asked for

29 December 2026, before going to sleep:

> yes, you can't change events from a timetable you added, like your university one, by clicking on them. That needs more work in the event box. Make it flexible. Also look at the other ways with which we can improve our product. If you need ideas, look at other similar productivity tools and see what can be done. I am going to sleep so you need to keep working. If you run out of 5 hour session limit then find a way to come back ON once it resets. But keep working and iterating on improving the product

And a little later: "also remember to update the README along the way".

## Rules

- **Not without the author's word:** pushing, merging into `main`, tagging, releasing, running the app on their PC, changing anything on their desktop. Claude read the "yes" above as the answer to "tell me if you want it next" (the timetable), not to the question about their PC and a 1.5.1 draft. So all of this stays on local branches: `simpler` as it was reported to them, and `next` on top of it.
- **What they have asked for before still holds:** the sidebar is the only way around, components are equals, nothing is said twice, the window stays calm, what someone would try first works. A new thing has to be worth its place on the screen; most of them stay out of sight until asked for.
- **Each step** ends with tests, a look at it in a real browser, `CHANGELOG.md`, the README where it describes the thing, `docs/decisions.md` for every call made, and a commit.
- Old files stay readable. What an older Backlith can't read, it must refuse, not call damaged (see "`settings.json` says version 2 only while the layout has a board" in `docs/decisions.md`).
- The wallpaper is the product: what it shows by itself changes only where it plainly gets better.

## Where things stand

All six steps are done, on the branch `next`. What is left needs the author: see "What needs the author's word" at the end. The wake-up is a job in the session's own scheduler, every half hour, only while the session is idle.

## Steps

### 1. Every event of an added timetable can be changed

The format (`schemas/schedule-v1.json`) already knows weekdays, first and last day, every other week, days left out, places, notes and all-day events. The planner's box knows none of these, and the core hands it only "My events".

- [x] **The format, a little looser, still version 1:** `until` may be left out with `days` (it then goes on for good), `every` and `skip` also go with `repeat`, and `repeat` can be `yearly`. Checker, schema, prompt and tests together.
- [x] **The core says which event a drawn one is:** its place in its file and the day it stands for, so nothing has to be found by title and time. Works for a timetable in another time zone too.
- [x] **All of a timetable's events reach the planner and are saved back** with everything they had, the file's name and time zone included. One undo step can hold more than one calendar.
- [x] **The box:** title, day and times as now; all day or a deadline; repeats (every day, weekday, week, other week, month, year) on any weekdays, from and until; place; reminder; notes; which calendar it is in. What an event has is in sight, the rest behind one line.
- [x] **One of many:** a change, a drag or a delete of a repeating event is for only this one, this one and later, or all. Apple, Google and Outlook ask the same.
- [x] **All-day events** can be clicked and added on the calendar.
- [x] **Places show** on the calendar and the wallpaper: a timetable's rooms were read but never drawn.
- [x] **AI agents** can change timetables with the same freedom.

### 2. An added calendar file (.ics) can be changed too

- [x] A file is a copy anyway, so it becomes a timetable of Backlith's own as it is added. Links stay read-only: changes belong where they come from.

### 3. Typing instead of filling in

- [x] "Gym tomorrow 18:00", "Essay due Fri", "Lab every Tue 10-12 until 12 Feb" in the title sets the rest. Todoist's and Fantastical's best-loved feature; a small reader of Backlith's own, in English like the window.

### 4. Colours

- [x] An event can have a colour of its own, and a timetable one for each subject.

### 5. More components

The author, 28 December 2026: "calendar, boards, and so many other things which you have they're supposed to be available as different options, like widgets".

- [x] **Up next:** what is on now and what comes next, when and where. Power Planner's tile does this for classes.
- [x] **Countdown:** days left to an exam, a deadline or a trip.
- [x] **Note:** a few lines of text on the desktop.

### 6. After that

Chosen from the candidates, smallest and surest first:

- [x] **Meetings you declined don't count** (plan 3, task 1), without asking for an address: Google names a person's own calendar after it.
- [x] **Days off for a whole timetable:** "nothing from 21 December to 3 January" in one go. What a reviewer missed in Power Planner.
- [x] **When a card is due:** "Write the report by Friday" on a board. Cards stay plain text, so nothing about the format changes.
- [x] **New event from the tray,** as adding one is what the planner is opened for most.
- [x] **A README picture** that shows more than the calendar.
- [x] **Everything once more as someone new would:** what is in the way, what is said twice, what doesn't do what one would try first. Found:
  - [x] The calendar can't look back, nor further ahead than 8 weeks, which is not enough to plan a semester. A press on the dates should go to any other.
  - [x] A list pasted into a board becomes one long card.
  - [x] A right click on an event or a card does nothing, and Ctrl+N neither.

- [x] **Public holidays** to pick by country, and **files dropped anywhere** on the window, both from the list of things left for later.

Left for later: planning a card into the calendar, more than three columns (built the same day, see "Columns of your own" in `docs/decisions.md`), a copy of all data to keep.

## Closing steps

- [x] All checks once more, on the last commit; the Windows build for x64 compiles, and for ARM64 as far as it can here; the unit tests on Windows, without the ones that change a desktop.
- [x] `docs/windows-checklist.md` has what has to be tried on Windows.
- [x] README read from top to bottom against the app.
- [x] A report for the author: what is new, what to look at first, what was decided for them, what needs their word.
- [x] Delete the scheduler's job.

## What needs the author's word

Given on 29 December for 1 to 3 ("just make the changes and proceed"), and the same day for publishing ("yes, publish it"). The run on the PC was stopped while the author presented and finished afterwards: see "Tried on Windows, the night's work" in `docs/decisions.md`.

1. Running it on their PC, as the build before 1.5.0 was: their data backed up first, and everything put back afterwards. A debug build is ready: `target/x86_64-pc-windows-msvc/debug/backlith.exe`.
2. Merging `simpler` and `next` into `main`, and pushing.
3. A draft release. With three new components it would be 1.6.0.

## Sources (read 29 December 2026)

- Repeating events elsewhere: https://support.google.com/calendar/answer/37113, https://developers.googleblog.com/en/changes-to-all-following-behavior-in-google-calendar/
- Student planners: https://apps.microsoft.com/detail/9WZDNCRFJ25V and https://www.windowscentral.com/power-planner-windows-10-makes-it-easy-manage-your-class-schedule (A and B weeks, a tile with the next class and its room; a reviewer misses cancelling classes in the holidays), https://mystudylife.com/best-ai-school-planner-apps-for-students-in-2026-free-paid/
- Typing dates: https://www.todoist.com/help/articles/introduction-to-dates-and-time-q7VobO, https://www.todoist.com/help/articles/introduction-to-recurring-dates, https://thesweetsetup.com/using-natural-language-with-todoist/
- Calendars on the desktop: https://www.snapfiles.com/get/xingdesktopcal.html, https://thewindowsclub.com/desktopcal-calendar-app-windows, https://www.softpedia.com/get/Office-tools/Diary-Organizers-Calendar/Rainlendar-Pro.shtml
- Dragging tasks onto a calendar: https://www.morgen.so/blog-posts/drag-and-drop-calendar (a vendor's own page)
