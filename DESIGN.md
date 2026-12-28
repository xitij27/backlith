---
name: Backlith
description: The planner window, a dark slab on a floor, lit from behind; pale by day, embers by night.
colors:
  side: "#ffffff"
  side-dark: "#141a24"
  raised: "#ffffff"
  raised-dark: "#1f2734"
  knob: "#ffffff"
  knob-dark: "#3d485a"
  text: "#141a24"
  text-dark: "#f3f1f0"
  text-2: "#505968"
  text-2-dark: "#aab2c0"
  line: "rgba(20, 26, 36, 0.12)"
  line-dark: "rgba(255, 255, 255, 0.11)"
  edge: "#868e9c"
  edge-dark: "#78839a"
  fill: "rgba(20, 26, 36, 0.06)"
  fill-dark: "rgba(255, 255, 255, 0.07)"
  fill-hover: "rgba(20, 26, 36, 0.1)"
  fill-hover-dark: "rgba(255, 255, 255, 0.12)"
  fill-press: "rgba(20, 26, 36, 0.15)"
  fill-press-dark: "rgba(255, 255, 255, 0.17)"
  coral: "#ff7a66"
  coral-hover: "#ff9281"
  coral-press: "#f06752"
  on-coral: "#2a0f09"
  coral-text: "#ad3524"
  coral-text-dark: "#ff9f8a"
  lit: "#ffe3db"
  lit-dark: "#46292c"
  bad: "#b3261e"
  bad-dark: "#ffb4ab"
  bad-fill: "#fde8e6"
  bad-fill-dark: "#45201f"
  floor-line: "#f08a76"
  floor-line-dark: "#c4604f"
  slab: "#0d1117"
  slab-column: "rgba(255, 255, 255, 0.045)"
  slab-card: "#1f2632"
  slab-card-hover: "#283040"
  slab-card-press: "#3a4458"
  note: "#2a3342"
  on-slab: "#f3f5f8"
  on-slab-2: "#b4bccb"
  mark: "#ffb8a8"
  on-mark: "#2a0f09"
  wrong: "#ff5a50"
typography:
  question:
    fontFamily: "Space Grotesk, Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.015em"
  board-name:
    fontFamily: "Space Grotesk, Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  group:
    fontFamily: "Space Grotesk, Inter, Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "20px"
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
  tile: "14px"
  column: "16px"
  box: "18px"
  slab: "20px"
  sheet: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "32px"
components:
  button:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.text}"
    typography: "{typography.strong}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-hover:
    backgroundColor: "{colors.fill-hover}"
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
    rounded: "{rounded.control}"
    height: "36px"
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
    padding: "0 10px"
    height: "40px"
  nav-row-open:
    backgroundColor: "{colors.lit}"
    typography: "{typography.strong}"
  switch-on:
    backgroundColor: "{colors.coral}"
    width: "42px"
    height: "24px"
  kind:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.text}"
    typography: "{typography.strong}"
    rounded: "{rounded.tile}"
    padding: "8px 12px 8px 8px"
  card:
    backgroundColor: "{colors.slab-card}"
    textColor: "{colors.on-slab}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    height: "44px"
  note:
    backgroundColor: "{colors.note}"
    textColor: "{colors.on-slab}"
    rounded: "{rounded.tile}"
    padding: "4px 4px 4px 18px"
    height: "44px"
---

# Design System: Backlith

This file covers the planner, Backlith's one window (`app/src/planner/`, styled by `app/src/planner/planner.css`). The wallpaper itself is drawn by a separate renderer (`app/src/render/`) with its own look; the planner shows it live and does not restyle it.

Colour tokens come in pairs: the plain key is the light-mode value of the CSS custom property of the same name (`--coral-text`), and the `-dark` key is its value under `prefers-color-scheme: dark`. A key without a `-dark` sibling holds in both modes.

## Overview

**Creative North Star: "The Slab"**

Backlith's logo is a dark slab standing on a floor, lit from behind by coral light. The planner is that picture at full size. The user's own screen is the slab: it stands on a line across the window, and the light behind it fills the stage. A component opened from it takes its place and stands on the same floor. By day the light is a pale coral sky, by night embers. Everything else keeps quiet: a plain sidebar, one text size, no boxes in boxes.

It replaced a planner that followed Windows 11's Fluent design (2 to 28 December 2026). The author had asked for that first, and then: "make the app easy and intuitive to use. You are following the windows design theme at the moment but youre free to make it better and change it." The window still behaves as a Windows app does: it follows the system's light or dark mode and its contrast themes, uses Windows' icon font, and asks for nothing Windows users don't know.

The light is not only decoration. It swells once each time a change has reached the desktop, so that something is seen to happen when the real wallpaper, hidden behind the window, changes.

**Key Characteristics:**
- One dark slab on a floor, light behind it, in both modes.
- A sidebar that lists everything there is, always in the same place.
- Things are changed where they are seen: a name in its heading, a card on its board, a day on the calendar.
- One accent, the logo's coral.
- The wallpaper's own two typefaces, so the window and the wallpaper read as one product.
- Every colour is a custom property, so a theme is an override block.

## Colors

Ink and paper, with coral as the only colour of the window's own.

### The light
- **Coral** (`coral`, `coral-hover`, `coral-press`, with `on-coral` for text on it): the one thing to press next, what is switched on, the outline of the look that is chosen, the card being typed, the caret and selected text.
- **Coral as text** (`coral-text`): glyphs on a neutral ground, such as the open row's icon. The coral itself is too light to read on white.
- **Lit** (`lit`): the ground of the row that is open, and of a step's number: a surface the light falls on.
- **The sky** (`--sky`): a radial gradient from the floor up, on the whole stage. `--sky-bright` is the same light when it swells. `--floor` and `floor-line` are the ground it all stands on.

### Neutrals
- **Side** (`side`): the sidebar. **Raised** (`raised`): the event box, the sheet for connecting a calendar, and fields.
- **Text** (`text`) and **secondary text** (`text-2`): captions, column names, what isn't chosen.
- **Fill** (`fill`, `fill-hover`, `fill-press`): buttons, tiles and hover. **Line** (`line`) divides; **edge** (`edge`) outlines what can be typed into or switched.

### The slab
What stands on the stage is dark in both modes, as the wallpaper is, so it has colours of its own: `slab` for its ground, `slab-column`, `slab-card` and its hover and press for a board, `on-slab` and `on-slab-2` for text. **Mark** (`mark`, `on-mark`) is the light on the slab: the frame around a component, its tag and handles, a time being picked, the place a card will go. **Wrong** (`wrong`) is a component held over another. **Note** (`note`) is the ground of the notes at the bottom.

### Status
- **Bad** (`bad`, `bad-fill`): what went wrong, and words that take something away ("Remove from desktop").

### Named Rules
**The Override-Only Rule.** A theme is a block of custom properties and nothing else. The planned gamer RGB theme must be reachable by redefining the tokens in `planner.css`'s `:root`; a component rule that needs editing to retheme is a bug in the component.

**The One Light Rule.** Coral marks one next step on a screen and what is on or chosen, never a second button beside the first, a heading or a decoration. The rest of the light is behind the slab.

**The Product's Colours Rule.** Calendar colours belong to the user's calendars. The window never borrows them, and they never follow the coral.

## Typography

**Display Font:** Space Grotesk 600 (bundled)
**Body Font:** Inter 400 and 600 (bundled)
**Icon Font:** Segoe Fluent Icons (Segoe MDL2 Assets on Windows 10), from Windows

**Character:** The wallpaper's own pair. Space Grotesk speaks where the window asks or names something; Inter does everything else.

### Hierarchy
- **Question** (Space Grotesk 600, 28/32): the one question of a page: "What would you like on your desktop?", "Where is your calendar?".
- **Board name** (Space Grotesk 600, 26/34): a board's name, which is also the field to change it.
- **Group** (Space Grotesk 600, 15/20): a group of options in the sidebar.
- **Body** (Inter 400, 14/20) and **Strong** (Inter 600): all other text. What can be pressed or is chosen is strong.
- **Caption** (Inter 400, 12.5/17, `text-2`): what a control does, or what goes with a thing that is removed.

### Named Rules
**The Say It Once Rule.** Nothing repeats what a heading beside it already says. A board that is one list has no "To do" over it: "just the title internship is enough to tell me that the list below it is for the stuff I need to do" (the author, 28 December 2026).

## Layout

A fixed desktop window (1280 x 820 by default, 900 x 600 at least), in two parts:

1. **The sidebar**, 320 px. From the top: the brand, "My desktop", the components, and at the bottom Background and Settings, so that every place is always in sight. Between them, under a line, the options of what is open. The list and the options scroll separately, and the options keep at least 40% of the height.
2. **The stage**, the rest. A 64 px bar on the sky: the open calendar's own controls on the left, and on the right whether the desktop is up to date, Undo and Redo. Under it the slab, 32 px from the sides, standing on the floor line. The floor, at least 64 px, holds one line that says what can be done here, or a note in its place.

The screen keeps its shape and stands where there is room, with more sky over it than floor under it. The calendar fills the stage. A board is at most 1240 px wide, and as one list 620 px. The first start has the same two parts: the question on the left, the user's screen on the right.

Below 720 px of stage, the status is its sign alone. There are no other breakpoints.

**The One Way Around Rule.** The sidebar's list is how you get anywhere, and what is open there decides what the stage shows. No second set of tabs, modes or menus to switch what the window does (the author's decision, 28 December 2026).

**The Equals Rule.** Every component gets the same row, opens the same way and is added and removed in the same way. None has a place of its own outside the list.

**The 44 Pixel Rule.** Buttons look 36 px high and rows 40 px, and take at least 44 px to a finger: by an unseen edge where there is room for it, and by growing on a touchscreen where controls stand close together (`any-pointer: coarse`).

## Elevation & Depth

Three heights. The sidebar and the floor lie flat. The slab stands in front of the light: a 1 px rim where the light catches its edge (`--rim`) and one long shadow downwards (`--slab-shadow`). Only what will go again floats over everything (`--shadow`): the event box, a note, the message that icons don't fit.

**The Light Is Not A Glow Rule.** The light is a field behind the slab. Nothing in the window glows by itself: no coloured halos, no blur.

## Shapes

Corners grow with size: 10 px for what is pressed or typed into, 12 px for a card, 14 px for tiles, notes and the screen, 16 px for a column, 18 px for the event box, 20 px for a board. The sheet for connecting a calendar is rounded 24 px at the top only, as it stands on the floor. Strokes are 1 to 2 px. A dashed outline means that something will go there: a card's place, a file.

## Components

### Buttons
36 px high, 10 px corners, strong text, a 16 px glyph 8 px before it.
- **Plain:** `fill` ground. **Main:** coral, one per screen. **Quiet:** no ground until hover. **Square:** a glyph alone, always named for screen readers.
- **Danger** is a quiet button in `bad`, and is only ever about something that can be undone or asks once more.
- Hover and press change the ground in 120 ms. Disabled is 40% opaque.

### The sidebar's rows
40 px, a glyph, the name, and for a board the number of cards to do. The open one lies in the light (`lit`), with its glyph in `coral-text` and its name strong. One that is only marked on the screen has a coral outline. A second click of a double-click does nothing.

### Options
Groups under a heading, 20 px apart. "Remove from desktop" is always last and says what goes or stays.
- **Looks:** small drawings in the wallpaper's own colours, for the calendar's three styles and a board's two. The chosen one has a coral outline.
- **Switch:** 42 x 24 px; on is coral with a dark knob.
- **Segmented:** two choices in one track, the chosen one raised.
- **More options:** what few people need waits behind one line.

### The screen (signature component)
The user's own screen, drawn true with its taskbar and with its icons where they really are. A click on a component opens it. A drag moves it, any edge resizes it, and an icon can be dragged to another zone.
- Under the pointer, a component has a `mark` frame, handles and a tag with its name and a pencil. At rest there is nothing over the picture.
- By keyboard, Tab reaches each component; Enter opens it, the arrow keys move it, with Shift they resize it, and Delete removes it.
- Before the first calendar the first start shows a made-up week and says that it is one.

### The calendar, open
As large as the stage. A click on a day adds an hour's event there and a drag picks the time, shown in `mark`. The event box opens beside the day, with the title ready to type. Enter or a click anywhere else keeps it, and Escape doesn't.

### A board, open
As on the wallpaper, but every part can be changed in place: its name, a column's name, a card's text. A circle before each card ticks it off. The card in hand leaves the list, and a dashed gap shows where it will go. As one list it has no column heading, and a card that is ticked off goes.

### Notes
What just happened, on the floor, for 8 seconds, with Undo. It stays while it is pointed at, and goes when its Undo would take back something else. What went wrong stays, with "Try again".

### Connecting a calendar
A sheet with one question, then only the steps for that service, numbered because they are done in order. A pasted link is tried at once.

## Do's and Don'ts

### Do:
- **Do** let a change happen where it is seen, at once, and offer Undo. Nothing waits for an Apply.
- **Do** say what is true of the real desktop: "Your desktop is up to date" appears once the wallpaper has been drawn, not once it was sent.
- **Do** reference a custom property for every colour, and give a new one a value for both modes.
- **Do** keep text at 4.5:1 or more, also over the sky, and check it on a picture of the window.
- **Do** keep motion short and on `--ease`: 120 ms for grounds, about 250 ms for things that move, one swell of the light; and drop all of it under `prefers-reduced-motion`.
- **Do** look at it in a Windows contrast theme: fills go away there.

### Don't:
- **Don't** add navigation outside the sidebar's list, or give one component a place the others don't have.
- **Don't** open a dialog over the window. A question goes where it was raised.
- **Don't** put a label where a heading already says it.
- **Don't** use calendar colours in the window, or coral for decoration.
- **Don't** use blur or `backdrop-filter`: the web view runs without the GPU.
- **Don't** load remote fonts, icons or images; the content security policy allows none.
- **Don't** restyle the wallpaper from the planner; its look belongs to the renderer.
