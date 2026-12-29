---
name: Backlith
description: The planner window, quiet; the user's screen or what is opened from it, and as little as possible around them.
colors:
  ground: "#f4f5f7"
  ground-dark: "#171c25"
  raised: "#ffffff"
  raised-dark: "#222936"
  text: "#1b212c"
  text-dark: "#e9ecf1"
  text-2: "#565f6e"
  text-2-dark: "#a0a9b8"
  line: "rgba(20, 26, 36, 0.12)"
  line-dark: "rgba(255, 255, 255, 0.1)"
  edge: "#848c9a"
  edge-dark: "#737e92"
  fill: "rgba(20, 26, 36, 0.05)"
  fill-dark: "rgba(255, 255, 255, 0.05)"
  fill-hover: "rgba(20, 26, 36, 0.08)"
  fill-hover-dark: "rgba(255, 255, 255, 0.09)"
  fill-press: "rgba(20, 26, 36, 0.13)"
  fill-press-dark: "rgba(255, 255, 255, 0.14)"
  coral: "#ff7a66"
  coral-hover: "#ff9281"
  coral-press: "#f06752"
  on-coral: "#2a0f09"
  bad: "#b3261e"
  bad-dark: "#ffb4ab"
  bad-fill: "#fbe4e1"
  bad-fill-dark: "#3c2224"
  slab: "#0d1117"
  slab-card: "#1c222d"
  slab-card-hover: "#262d3a"
  slab-card-press: "#37404f"
  note: "#2a3342"
  on-slab: "#eceff4"
  on-slab-2: "#a4adbc"
  mark: "#ffb8a8"
  on-mark: "#2a0f09"
  wrong: "#ff5a50"
typography:
  heading:
    fontFamily: "Space Grotesk, Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "30px"
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  strong:
    fontFamily: "Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  caption:
    fontFamily: "Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: "17px"
rounded:
  control: "10px"
  card: "12px"
  slab: "16px"
  box: "18px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "32px"
components:
  button-main:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
    typography: "{typography.strong}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-main-hover:
    backgroundColor: "{colors.coral-hover}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-quiet-hover:
    backgroundColor: "{colors.fill}"
  field:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "7px 10px"
    height: "36px"
  nav-row:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "40px"
  nav-row-open:
    backgroundColor: "{colors.fill-hover}"
  cross:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "8px"
    width: "32px"
    height: "32px"
  cross-hover:
    backgroundColor: "{colors.fill-press}"
    textColor: "{colors.text}"
  switch-on:
    backgroundColor: "{colors.text}"
    width: "42px"
    height: "24px"
  card:
    backgroundColor: "transparent"
    textColor: "{colors.on-slab}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    height: "44px"
  card-hover:
    backgroundColor: "{colors.slab-card-hover}"
  note:
    backgroundColor: "{colors.note}"
    textColor: "{colors.on-slab}"
    rounded: "14px"
    padding: "4px 4px 4px 18px"
    height: "44px"
---

# Design System: Backlith

This file covers the planner, Backlith's one window (`app/src/planner/`, styled by `app/src/planner/planner.css`). The wallpaper itself is drawn by a separate renderer (`app/src/render/`) with its own look; the planner shows it live and does not restyle it.

Colour tokens come in pairs: the plain key is the light-mode value of the CSS custom property of the same name (`--ground`), and the `-dark` key is its value under `prefers-color-scheme: dark`. A key without a `-dark` sibling holds in both modes.

## Overview

**Creative North Star: "A Quiet Room"**

The user's screen, or the one thing opened from it, on an empty wall. A short list on the left, and nothing else until it is needed.

It replaced "The Slab" after one day in use (28 to 29 December 2026): a red light behind the screen, a frame, a floor, a line of help, and every option of what was open always in sight. The author, looking at it on their own PC: "theres a lot of stuff on the screen and it is overwhelming for the eyes. Can you make it simpler". Before that the window had followed Windows 11's Fluent design (2 to 28 December). What stays from both: it behaves as a Windows app does, with the system's light or dark mode, its contrast themes and its icon font.

The measure is how much there is to take in. The open calendar had 20 things to press, 28 separate texts and 63 words around it; it has 14, 11 and 19. New things have to be worth making that number go up.

**Key Characteristics:**
- One flat ground for the whole window. No gradients, frames, dividers or shadows, except under what floats and will go again.
- What isn't needed right now isn't there: options until they are asked for, Undo until there is something to undo, a message while it is news.
- One coral button at most. Everything else is grey on grey.
- Things are changed where they are seen, at once, and the way they are elsewhere in Windows.
- Every colour is a custom property, so a theme is an override block.

## Colors

Greys, and coral once.

- **Ground** (`ground`): the whole window, the sidebar too.
- **Text** (`text`) and **secondary text** (`text-2`): captions, column names, icons, and what is not one of the user's things ("Add a component", Settings).
- **Fill** (`fill`, `fill-hover`, `fill-press`): hover, the open row, plain buttons. **Edge** (`edge`) outlines what can be typed into or switched. A switch that is on is filled with the text's colour.
- **Raised** (`raised`): the event box and fields.
- **Coral** (`coral`, `coral-hover`, `coral-press`, with `on-coral` on it): the one thing to press next, the caret, selected text, and the line under a title being typed.
- **The slab**: what stands on the stage is dark in both modes, as the wallpaper is, so it has colours of its own (`slab`, `slab-card`, `on-slab`, `on-slab-2`). **Mark** (`mark`) frames a component under the pointer, a time being picked and the place a card will go. **Wrong** (`wrong`) is a component held over another. **Note** (`note`) is the ground of the notes at the bottom.
- **Bad** (`bad`, `bad-fill`): only what went wrong. Taking something away is grey, and turns to it under the pointer.

### Named Rules
**The Override-Only Rule.** A theme is a block of custom properties and nothing else. The planned gamer RGB theme must be reachable by redefining the tokens in `planner.css`'s `:root`; a component rule that needs editing to retheme is a bug in the component.

**The One Coral Rule.** At most one coral button on a screen. If there is no next step, there is no coral.

**The Product's Colours Rule.** Calendar colours belong to the user's calendars. The window never borrows them.

## Typography

**Display Font:** Space Grotesk 600 (bundled), for one heading at most: a question ("Where is your calendar?") or a board's name.
**Body Font:** Inter 400 (bundled) for everything else; 600 only on the coral button.
**Icon Font:** Segoe Fluent Icons (Segoe MDL2 Assets on Windows 10), from Windows.

Heading 24/30, the title of an event being typed 19/26, body 14/20, caption 12.5/17. No other sizes.

### Named Rules
**The Say It Once Rule.** Nothing repeats what is already said or seen: not by a label over it, a caption under it or a line of help beside it. "Just the title internship is enough to tell me that the list below it is for the stuff I need to do" (the author, 28 December 2026). The window has no logo, as the title bar has it, and no heading that names the open row.

## Layout

A fixed desktop window (1280 x 820 by default, 900 x 600 at least), in two parts on one ground:

1. **The sidebar**, 248 px: My desktop, the components, "Add a component", and Settings at the bottom. The open component has a cross at the end of its row, and the calendar the word "Options" before it. The options come under the list when it is pressed, and go with Escape or another row.
2. **The stage**, the rest: 64 px for the few controls of what is open, then the thing itself, 32 px from every other side. The screen keeps its shape and stands in the middle. The calendar fills the stage. A board is at most 1240 px wide, as one list 560 px; the lists of Up next and a countdown, and a note, 640 px. Only an icon zone has no stage of its own, as its icons are on the desktop.

**The One Way Around Rule.** The sidebar's list is how you get anywhere. No second set of tabs, modes or menus to switch what the window does (the author's decision, 28 December 2026).

**The On The Thing Rule.** What can be done to a thing is on the thing, and works as it does elsewhere: a cross beside a name takes away what it stands beside, a click on the name of what is open lets you type it, an event is dragged to another time and by its lower edge to another length, a calendar has a box in its colour. Never an option that names the action somewhere else. "instead of showing a separate option to remove from desktop, just add an x button beside the component name. These are some intuitive things which you can figure out by yourself" (the author, 29 December 2026).

**The Undo Or Ask Rule.** What Undo can bring back goes at once, and the note says what went with it and what stays. Only what can't be brought back asks first, right where it was pressed, with the focus on the safe answer: a calendar's link, and all of one's own events.

**The Right Button Rule.** A right click on something of the user's own opens it as a click does: what such a menu offers elsewhere, to change, rename or delete it, stands there. There are no menus.

**The One Press Rule.** Many people double-click everything. The second press of a double-click counts nowhere but on the weeks and Undo, which are pressed several times in a row.

**The Equals Rule.** Every component gets the same row, opens the same way and is added and removed in the same way.

**The Asked For Rule.** What is changed once in a season is one press away, not in sight: how things look, which calendars show, repeats and reminders. What goes wrong is the exception and shows by itself: a calendar that can't be reached is marked in its row, also while its options are closed.

**The 44 Pixel Rule.** Buttons look 36 px high and rows 40 px, and take at least 44 px to a finger: by an unseen edge where there is room for it, and by growing on a touchscreen where controls stand close together (`any-pointer: coarse`).

## Elevation & Depth

Flat. Only what floats and will go again has a shadow (`--shadow`): the event box, a note, the message that icons don't fit.

## Shapes

10 px for what is pressed or typed into, 12 px for a card, 16 px for what stands on the stage, 18 px for the event box. A dashed outline means that something will go there: a card's place, a file.

## Components

### Buttons
36 px high. **Main:** coral, one per screen. **Quiet:** text alone, a grey ground on hover; nearly all buttons. **Square:** a glyph alone, always named for screen readers. **Cross:** a small glyph beside a name. In a list it shows only under the pointer and on what is open, so there are one or two in sight and not a column of them. **Plain:** a grey ground, for a state that asks for something ("Backlith is off. Switch it on"). Disabled is 40% opaque, but what can't be used is better left out.

### The sidebar's rows
40 px, a grey glyph and the name. The open one has a grey ground and its cross. As in a Windows folder, a click on the name of the open one or F2 turns it into a field, where Enter keeps what was typed and Escape doesn't, and Delete removes it. A new icon zone starts that way; a new board has its name typed on the board, and a new note its text. The calendar, Up next and the countdown have no name of their own, as there is one of each.

### Options
Only the calendar has any. Its calendars come first: a box in the calendar's colour shows or hides it, a click on its name lets you type it and pick the colour, and the cross removes it. Then lists to pick from rather than pictures, as the stage beside them shows a change at once. "More options" keeps the rarest behind one line. A menu that repeats down a list has no box until the pointer is on it. What goes on below fades out.

### The screen (signature component)
The user's own screen, drawn true with its taskbar and with its icons where they really are. Nothing lies over it at rest. Under the pointer a component gets a `mark` frame, handles and a tag with its name and a pencil: a click opens it, a drag moves it, any edge resizes it. By keyboard, Tab reaches each component; Enter opens it, the arrow keys move it, with Shift they resize it, and Delete removes it.

### The calendar, open
Drawn plainly (`plain` in `CalendarBlock`): without how full each day is, which is for glancing at the wallpaper, and with every second hour. A click on a day adds an hour's event there and a drag picks the time. A press over the hours is for a whole day. Any event of Backlith's own calendars is dragged to another time or day in steps of 15 minutes, or by its lower edge to another length; meanwhile it is faint where it was, and a `mark` shows the new time. Of a repeating one, only the one that was dragged moves, and the note offers to move them all.

Over it on the left stand the dates, which open the days to pick any other from, two arrows, and "Today" once it shows another time than the desktop does.

### The event box
A title, and under it one row for each thing the event has: its name in grey on the left, the value on the right. A new event has a day and a time. What it doesn't have is behind one line that names the first few ("Repeat, place, reminder and more"), and what it does have is never hidden there. How it repeats is a sentence, "Every Mon and Thu until 12 Feb", and turns into fields when it is pressed. An event that starts at another time keeps its length, and a trip that starts on another day keeps its days.

What the title of a new event says besides its name, "tomorrow 18:00", fills the fields while it is typed. They have a coral edge as long as they come from the title, and what was understood leaves the name when the title is left. A field put right by hand is not read over again.

A click elsewhere keeps what was typed; Escape and the cross in the corner don't. For one of many, Done and Delete turn into the question which they are for: "Only Thu 26", "Thu 26 and later", "All of them". Left unanswered, a change is for the least, and the note offers the rest.

### A board, open
Its name with "Add a column" and "Make it one list", or "Use columns", across from it, and rows of a circle and a text. A new column stands before the last one with its name ready to type over. The column under the pointer has a cross beside its name, but not the last one, which holds what's done, nor one of only two. Columns are at least 160 px wide; when there are more than fit, they scroll sideways, also with a card in hand. No boxes around cards; the one under the pointer gets a ground and a cross. Every part is changed in place. The card in hand leaves the list, and a dashed gap shows where it will go. A card that is due has the day under its text, in `mark` once it is late. A new one gets it by how it is typed, "by Friday", and says "Due Fri" under the field as soon as that is understood; one that is clicked has "Due date" there, which opens the days to pick from.

### Up next, a countdown and a note, open
The same slab as a board, at most 640 px wide. Up next is a list by day, a countdown a list by days left, both with their times or days in one column. A click on a line opens the event's box beside its name, and the cross under the pointer takes a date off the countdown. An empty one says in one line how something gets there. A note is its heading and its text, ready to type in when it opens; Escape goes back, as there is nothing to save. What there is to add is the coral button at the top: "New event", "Add a date".

A new countdown with nothing to count to asks for it right away, with the box for a date: a name and a day, the rest behind the line.

### Messages
"Updating your desktop" while it is, "On your desktop" for two seconds, and then nothing. Notes with an Undo stay for 8 seconds. What went wrong stays, with "Try again".

### Connecting a calendar
One question and a plain list. Only the way over an AI chatbot has a caption, as its name alone was missed.

## Do's and Don'ts

### Do:
- **Do** count what is on the screen before and after a change, and take something away for what is added.
- **Do** let a change happen where it is seen, at once, and offer Undo. Nothing waits for an Apply.
- **Do** ask of every control: what would someone try first, who knows Windows but not Backlith? That has to work.
- **Do** say what is true of the real desktop: "On your desktop" comes once the wallpaper has been drawn, not once it was sent.
- **Do** reference a custom property for every colour, and give a new one a value for both modes.
- **Do** keep text at 4.5:1 or more, and look at the window in a Windows contrast theme: fills go away there.
- **Do** keep motion short and on `--ease`, and drop all of it under `prefers-reduced-motion`.

### Don't:
- **Don't** show an option, a status or a line of help all the time because it is useful sometimes.
- **Don't** list an action as an option when it can stand beside what it changes.
- **Don't** add navigation outside the sidebar's list, or give one component a place the others don't have.
- **Don't** open a dialog over the window. A question goes where it was raised.
- **Don't** bring decoration back: no light, no frame, no pictures in the options, no second accent.
- **Don't** use blur or `backdrop-filter`: the web view runs without the GPU.
- **Don't** load remote fonts, icons or images; the content security policy allows none.
- **Don't** restyle the wallpaper from the planner; its look belongs to the renderer.
