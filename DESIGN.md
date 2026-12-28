---
name: Backlith
description: The planner window, quiet; the user's screen or what is opened from it, and as little as possible around them.
colors:
  ground: "#f4f5f7"
  ground-dark: "#171c25"
  raised: "#ffffff"
  raised-dark: "#222936"
  knob: "#ffffff"
  knob-dark: "#3d485a"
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

The measure is how much there is to take in. The open calendar had 20 things to press, 28 separate texts and 63 words around it; it has 11, 11 and 19. New things have to be worth making that number go up.

**Key Characteristics:**
- One flat ground for the whole window. No gradients, frames, dividers or shadows, except under what floats and will go again.
- What isn't needed right now isn't there: options until they are asked for, Undo until there is something to undo, a message while it is news.
- One coral button at most. Everything else is grey on grey.
- Things are changed where they are seen, at once.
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
**Body Font:** Inter 400 (bundled) for everything else; 600 only on the coral button and the chosen one of two.
**Icon Font:** Segoe Fluent Icons (Segoe MDL2 Assets on Windows 10), from Windows.

Heading 24/30, the title of an event being typed 19/26, body 14/20, caption 12.5/17. No other sizes.

### Named Rules
**The Say It Once Rule.** Nothing repeats what is already said or seen: not by a label over it, a caption under it or a line of help beside it. "Just the title internship is enough to tell me that the list below it is for the stuff I need to do" (the author, 28 December 2026). The window has no logo, as the title bar has it, and no heading that names the open row.

## Layout

A fixed desktop window (1280 x 820 by default, 900 x 600 at least), in two parts on one ground:

1. **The sidebar**, 248 px: My desktop, the components, "Add a component", and Settings at the bottom. The open calendar or board has the word "Options" at the end of its row. Its options come under the list when it is pressed, and go with Escape or another row.
2. **The stage**, the rest: 64 px for the few controls of what is open, then the thing itself, 32 px from every other side. The screen keeps its shape and stands in the middle. The calendar fills the stage. A board is at most 1240 px wide, as one list 560 px.

**The One Way Around Rule.** The sidebar's list is how you get anywhere. No second set of tabs, modes or menus to switch what the window does (the author's decision, 28 December 2026).

**The Equals Rule.** Every component gets the same row, opens the same way and is added and removed in the same way.

**The Asked For Rule.** What is changed once in a season is one press away, not in sight: how things look, which calendars show, repeats and reminders. What goes wrong is the exception and shows by itself: a calendar that can't be reached is marked in its row, also while its options are closed.

**The 44 Pixel Rule.** Buttons look 36 px high and rows 40 px, and take at least 44 px to a finger: by an unseen edge where there is room for it, and by growing on a touchscreen where controls stand close together (`any-pointer: coarse`).

## Elevation & Depth

Flat. Only what floats and will go again has a shadow (`--shadow`): the event box, a note, the message that icons don't fit.

## Shapes

10 px for what is pressed or typed into, 12 px for a card, 16 px for what stands on the stage, 18 px for the event box. A dashed outline means that something will go there: a card's place, a file.

## Components

### Buttons
36 px high. **Main:** coral, one per screen. **Quiet:** text alone, a grey ground on hover; nearly all buttons. **Square:** a glyph alone, always named for screen readers. **Plain:** a grey ground, for a state that asks for something ("Backlith is off. Switch it on"). Disabled is 40% opaque, but what can't be used is better left out.

### The sidebar's rows
40 px, a grey glyph and the name. The open one has a grey ground. A second click of a double-click does nothing.

### Options
Lists to pick from rather than pictures, as the stage beside them shows a change at once. "More options" keeps the rarest behind one line. "Remove from desktop" is last and says what goes or stays. A menu that repeats down a list has no box until the pointer is on it. What goes on below fades out.

### The screen (signature component)
The user's own screen, drawn true with its taskbar and with its icons where they really are. Nothing lies over it at rest. Under the pointer a component gets a `mark` frame, handles and a tag with its name and a pencil: a click opens it, a drag moves it, any edge resizes it. By keyboard, Tab reaches each component; Enter opens it, the arrow keys move it, with Shift they resize it, and Delete removes it.

### The calendar, open
Drawn plainly (`plain` in `CalendarBlock`): without how full each day is, which is for glancing at the wallpaper, and with every second hour. A click on a day adds an hour's event there and a drag picks the time. The event box asks for a title, a day and two times; repeats, reminders and deadlines are behind one line, which is open when the event has one of them.

### A board, open
Its name, and rows of a circle and a text. No boxes around cards; the one under the pointer gets a ground and a cross. Every part is changed in place. The card in hand leaves the list, and a dashed gap shows where it will go.

### Messages
"Updating your desktop" while it is, "On your desktop" for two seconds, and then nothing. Notes with an Undo stay for 8 seconds. What went wrong stays, with "Try again".

### Connecting a calendar
One question and a plain list. Only the way over an AI chatbot has a caption, as its name alone was missed.

## Do's and Don'ts

### Do:
- **Do** count what is on the screen before and after a change, and take something away for what is added.
- **Do** let a change happen where it is seen, at once, and offer Undo. Nothing waits for an Apply.
- **Do** say what is true of the real desktop: "On your desktop" comes once the wallpaper has been drawn, not once it was sent.
- **Do** reference a custom property for every colour, and give a new one a value for both modes.
- **Do** keep text at 4.5:1 or more, and look at the window in a Windows contrast theme: fills go away there.
- **Do** keep motion short and on `--ease`, and drop all of it under `prefers-reduced-motion`.

### Don't:
- **Don't** show an option, a status or a line of help all the time because it is useful sometimes.
- **Don't** add navigation outside the sidebar's list, or give one component a place the others don't have.
- **Don't** open a dialog over the window. A question goes where it was raised.
- **Don't** bring decoration back: no light, no frame, no pictures in the options, no second accent.
- **Don't** use blur or `backdrop-filter`: the web view runs without the GPU.
- **Don't** load remote fonts, icons or images; the content security policy allows none.
- **Don't** restyle the wallpaper from the planner; its look belongs to the renderer.
