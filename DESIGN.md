---
name: Backlith
description: The planner window, a Windows 11 Fluent app that follows the system's light or dark mode.
colors:
  mica: "#f3f3f3"
  mica-dark: "#202020"
  layer: "rgba(255, 255, 255, 0.5)"
  layer-dark: "rgba(58, 58, 58, 0.3)"
  card: "rgba(255, 255, 255, 0.7)"
  card-dark: "rgba(255, 255, 255, 0.0512)"
  card-hover: "rgba(249, 249, 249, 0.5)"
  card-hover-dark: "rgba(255, 255, 255, 0.0698)"
  stroke-card: "rgba(0, 0, 0, 0.0578)"
  stroke-card-dark: "rgba(0, 0, 0, 0.1)"
  stroke-divider: "rgba(0, 0, 0, 0.0803)"
  stroke-divider-dark: "rgba(255, 255, 255, 0.0837)"
  stroke-control: "rgba(0, 0, 0, 0.0578)"
  stroke-control-dark: "rgba(255, 255, 255, 0.0698)"
  stroke-control-bottom: "rgba(0, 0, 0, 0.1622)"
  stroke-control-bottom-dark: "rgba(255, 255, 255, 0.0465)"
  stroke-strong: "rgba(0, 0, 0, 0.6063)"
  stroke-strong-dark: "rgba(255, 255, 255, 0.5442)"
  stroke-surface: "rgba(117, 117, 117, 0.4)"
  fill-control: "rgba(255, 255, 255, 0.7)"
  fill-control-dark: "rgba(255, 255, 255, 0.0605)"
  fill-control-hover: "rgba(249, 249, 249, 0.5)"
  fill-control-hover-dark: "rgba(255, 255, 255, 0.0837)"
  fill-control-pressed: "rgba(249, 249, 249, 0.3)"
  fill-control-pressed-dark: "rgba(255, 255, 255, 0.0326)"
  fill-control-disabled: "rgba(249, 249, 249, 0.3)"
  fill-control-disabled-dark: "rgba(255, 255, 255, 0.0419)"
  fill-alt: "rgba(0, 0, 0, 0.0241)"
  fill-alt-dark: "rgba(0, 0, 0, 0.1)"
  fill-subtle-hover: "rgba(0, 0, 0, 0.0373)"
  fill-subtle-hover-dark: "rgba(255, 255, 255, 0.0605)"
  fill-subtle-pressed: "rgba(0, 0, 0, 0.0241)"
  fill-subtle-pressed-dark: "rgba(255, 255, 255, 0.0419)"
  fill-input-focus: "#ffffff"
  fill-input-focus-dark: "#1f1f1f"
  text: "rgba(0, 0, 0, 0.8956)"
  text-dark: "#ffffff"
  text-2: "rgba(0, 0, 0, 0.6063)"
  text-2-dark: "rgba(255, 255, 255, 0.786)"
  text-disabled: "rgba(0, 0, 0, 0.3614)"
  text-disabled-dark: "rgba(255, 255, 255, 0.3628)"
  accent: "#005fb8"
  accent-dark: "#4cc2ff"
  accent-hover: "rgba(0, 95, 184, 0.9)"
  accent-hover-dark: "rgba(76, 194, 255, 0.9)"
  accent-pressed: "rgba(0, 95, 184, 0.8)"
  accent-pressed-dark: "rgba(76, 194, 255, 0.8)"
  accent-text: "#003e92"
  accent-text-dark: "#99ebff"
  on-accent: "#ffffff"
  on-accent-dark: "#000000"
  critical: "#c42b1c"
  critical-dark: "#ff99a4"
  critical-bg: "#fde7e9"
  critical-bg-dark: "#442726"
  success: "#0f7b0f"
  success-dark: "#6ccb5f"
  success-bg: "#dff6dd"
  success-bg-dark: "#393d1b"
  flyout: "#f9f9f9"
  flyout-dark: "#2c2c2c"
  dialog: "#ffffff"
  dialog-dark: "#2b2b2b"
  dialog-footer: "#f3f3f3"
  dialog-footer-dark: "#202020"
  smoke: "rgba(0, 0, 0, 0.3)"
  preview-accent: "#4cc2ff"
typography:
  subtitle:
    fontFamily: "Segoe UI Variable Display, Segoe UI Variable, Segoe UI, Inter, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
  body-strong:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "Segoe UI Variable Text, Segoe UI Variable, Segoe UI, Inter, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  indicator: "2px"
  control: "4px"
  frame: "6px"
  surface: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button:
    backgroundColor: "{colors.fill-control}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "5px 12px 6px"
    height: "32px"
  button-hover:
    backgroundColor: "{colors.fill-control-hover}"
  button-pressed:
    backgroundColor: "{colors.fill-control-pressed}"
    textColor: "{colors.text-2}"
  button-disabled:
    backgroundColor: "{colors.fill-control-disabled}"
    textColor: "{colors.text-disabled}"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "5px 12px 6px"
    height: "32px"
  button-accent-hover:
    backgroundColor: "{colors.accent-hover}"
  button-accent-pressed:
    backgroundColor: "{colors.accent-pressed}"
  button-subtle:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "32px"
  button-subtle-hover:
    backgroundColor: "{colors.fill-subtle-hover}"
  button-small:
    rounded: "{rounded.control}"
    padding: "2px 8px 3px"
    height: "24px"
  field:
    backgroundColor: "{colors.fill-control}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "5px 11px 6px"
    height: "32px"
  field-focus:
    backgroundColor: "{colors.fill-input-focus}"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.surface}"
  setting-row:
    padding: "12px 16px"
    height: "64px"
  item-row:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "12px 16px"
    height: "64px"
  item-row-selected:
    backgroundColor: "{colors.fill-subtle-hover}"
  indicator-pill:
    backgroundColor: "{colors.accent}"
    rounded: "{rounded.indicator}"
    width: "16px"
    height: "3px"
  switch:
    backgroundColor: "{colors.fill-alt}"
    width: "40px"
    height: "20px"
  switch-on:
    backgroundColor: "{colors.accent}"
  choice-card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.surface}"
    padding: "8px 8px 10px"
  flyout:
    backgroundColor: "{colors.flyout}"
    rounded: "{rounded.surface}"
    padding: "4px"
  menu-item:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "36px"
  dialog:
    backgroundColor: "{colors.dialog}"
    rounded: "{rounded.surface}"
    padding: "24px"
    width: "448px"
  infobar-error:
    backgroundColor: "{colors.critical-bg}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
  infobar-good:
    backgroundColor: "{colors.success-bg}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
---

# Design System: Backlith

This file covers the planner, Backlith's one window (`app/src/planner/`, styled by `app/src/planner/fluent.css`). The wallpaper itself is drawn by a separate renderer (`app/src/render/`) with its own look; the planner shows it as a live preview and does not restyle it.

Colour tokens come in pairs: the plain key is the light-mode value of the CSS custom property of the same name (`--accent`), and the `-dark` key is its value under `prefers-color-scheme: dark`. A key without a `-dark` sibling holds in both modes.

## Overview

**Creative North Star: "The Personalization Page"**

The planner should feel like a page Windows forgot to ship in Settings. The user's own screen, drawn true with its taskbar and icons, is the work surface, framed like the desktop preview in Windows' Personalization settings; every control around it is a Fluent control a Windows user already knows. Nothing is invented where Windows already has an answer: buttons, switches, the list with a page behind each row, the flyout menu, the content dialog and the InfoBar all follow WinUI's theme resources, with their exact fills, strokes and radii.

The world is Windows 11 Fluent, pinned by the author ("first windows like and then we add the gamer RGB mode as well", confirmed as "Windows 11 native first"). It follows the system's light or dark mode with no switch of its own. Density is Windows' standard density: 32 px controls, 64 px setting rows, a 380 px pane, quiet translucent layers over a Mica ground. Colour is almost absent; Windows' default accent blue marks only the primary action, the current selection and the indicator pill, and the calendar colours in the preview belong to the product, not the chrome.

The token system is also a contract for what comes next. A "gamer RGB" theme is planned as a later, separate task, and it must be possible by overriding the custom properties alone, without touching a component rule.

**Key Characteristics:**
- Windows 11 Fluent, following the system light or dark mode.
- Mica ground, translucent layer and card fills, hairline strokes.
- Segoe UI Variable and Segoe Fluent Icons from Windows itself; nothing bundled for the chrome.
- One accent, Windows' default blue, on the primary action, selection and the indicator pill only.
- 32 px controls inside 44 px touch targets.
- Every colour, shadow and easing is a custom property, so a theme is an override block.

## Colors

A near-colourless Fluent neutral system with a single accent, specified twice: once for light mode and once for dark.

### Primary
- **Windows Accent Blue** (`accent` / `accent-dark`): the primary action (Apply, Next), checked switches and checkboxes, the selected choice card's border, the focused field's bottom stroke, done steps, the "not applied yet" dot and every indicator pill. Its hover and pressed states (`accent-hover`, `accent-pressed`) are the same blue at 90% and 80%. `on-accent` is the text and thumb colour on top of it.
- **Accent Text** (`accent-text` / `accent-text-dark`): the accent when it has to be read as text or a glyph on a neutral ground: the current step's number, the upload glyph.

### Neutral
- **Mica** (`mica` / `mica-dark`): the window's ground behind the command bar.
- **Layer** (`layer` / `layer-dark`): the workspace below the command bar, one translucent step above Mica.
- **Card** (`card`, `card-hover`): setting cards, choice cards and the InfoBar.
- **Flyout, Dialog, Dialog Footer** (`flyout`, `dialog`, `dialog-footer`): the opaque grounds of menus, the content dialog and its button band. **Smoke** (`smoke`) dims the window behind a dialog.
- **Control fills** (`fill-control` and its hover, pressed and disabled steps; `fill-subtle-hover`, `fill-subtle-pressed` for subtle buttons, menu items and selected list rows; `fill-alt` for an unchecked switch or checkbox; `fill-input-focus` for a focused text field).
- **Strokes** (`stroke-card` around surfaces, `stroke-divider` between rows, `stroke-control` with a darker `stroke-control-bottom` on controls, `stroke-strong` for switch and checkbox borders, field underlines and dashed drop areas, `stroke-surface` around flyouts, dialogs and the screen preview).
- **Text** (`text`, `text-2` for secondary text and hints, `text-disabled`).

### Status
- **Critical** (`critical`, `critical-bg`): error InfoBars, "unreachable" captions, overflow counts, the danger button's hover text.
- **Success** (`success`, `success-bg`): result InfoBars after Apply or an undo.

### Preview
- **Preview Accent** (`preview-accent`): the selected block's frame, its tag and the canvas marks. It stays at the dark-mode accent in both modes, because the preview always shows the dark wallpaper.

### Named Rules
**The Override-Only Rule.** A theme is a block of custom properties and nothing else. The planned gamer RGB theme must be reachable by redefining the tokens in `fluent.css`'s `:root`; a component rule that needs editing to retheme is a bug in the component.

**The Three Places Rule.** The accent appears on the primary action, the current selection and the indicator pill. Nowhere else in the chrome; a second coloured button is a second primary action. The one accent button besides Apply or Next is "Make bigger", the fix offered inside the canvas's overflow note while a zone cannot hold its icons.

**The Product's Colours Rule.** Calendar colours (the swatches and the events in the preview) belong to the user's calendars. The chrome never borrows them, and they never follow the accent.

## Typography

**Body Font:** Segoe UI Variable Text (with Segoe UI Variable, Segoe UI, then the bundled Inter)
**Display Font:** Segoe UI Variable Display, for the subtitle size only
**Icon Font:** Segoe Fluent Icons (with Segoe MDL2 Assets on Windows 10)

**Character:** Windows' own type, used at Windows' own sizes. The fonts come from the operating system, so the planner reads exactly like Settings and ships no font for its chrome.

### Hierarchy
- **Subtitle** (600, 20px, 28px): the page title in the command bar, each pane's heading, dialog titles.
- **Body Strong** (600, 14px, 20px): group headings in the pane, the current step.
- **Body** (400, 14px, 20px): everything else: controls, rows, hints, menu items.
- **Caption** (400, 12px, 16px): secondary lines in rows, the stepper's labels, the line under the preview. Caption text is `text-2` by default.

Numbers that count or step use tabular figures. Glyphs are 16 px (12 px inside a select or checkbox, 24 px in a drop area).

### Named Rules
**The Windows Ramp Rule.** Only the four steps above. The Fluent Title (28 px) is part of Windows' ramp but the planner does not use it; add it only when a surface truly needs a larger heading than the page title.

## Layout

A fixed desktop window (1280 x 820 by default, 900 x 600 at least), laid out as a three-row grid filling the viewport:

1. The **command bar**, at least 56 px tall, padded 8px 16px 8px 24px: the page title fills the left, then "Not applied yet" with Discard while there are unapplied changes, the Restore menu (not "Undo": it puts back what Backlith changed on the desktop, not the last edit), the More menu and the accent Apply (at least 120 px wide) on the right.
2. A **notice** row, padded to the command bar's left edge: a lasting "Backlith is paused" InfoBar with Resume while paused, an InfoBar with Undo after an event, a card or a component was changed or removed, and one dismissable result or error InfoBar. An action button follows the message; the close button sits at the InfoBar's end.
3. The **workspace** on the Layer fill, its top-left corner rounded 8 px where it meets Mica: the stage on the left (`minmax(0, 1fr)`), and a fixed 380 px pane on the right behind a hairline stroke.

The stage shows the whole screen, or the calendar or board that is open, centred in the space left after the pane, the command bar and 24 px of padding, with a caption under it. The pane is the only navigation: a header (the page's title, with Back before it on a component's page; the stepper on first run), a scrolling content column (gaps of 16 px, padding 12px 16px 24px) and, on first run, a footer with Back and Next sharing the width.

Spacing runs on a 4 px base: 4, 8, 12, 16 and 24 px are the steps in use. Inside cards, setting rows are at least 64 px tall with 12px 16px padding and 16 px gaps; groups of controls stack with 8 px gaps.

There are no breakpoints. The window has a minimum size instead, and the preview scales.

**The One Way Around Rule.** The sidebar's list is how you get anywhere, and what is open there decides what the stage shows. No second set of tabs, modes or menus to switch what the window does (the author's decision, 28 December 2026).

**The Equals Rule.** Every component gets the same row, the same kind of page and the same way of being added and removed. None has a tab, a mode or a button of its own outside its page.

**The 44 Pixel Rule.** Controls keep Windows' 32 px look (24 px for small buttons), and an invisible area around each one makes the touch target at least 44 px tall. Never shrink the hit area to match the visual size.

## Elevation & Depth

A hybrid in Windows' manner: depth is mostly tonal (Mica, then Layer, then translucent cards, each with a hairline stroke), and shadows mark what floats. Each shadow has a lighter value for light mode and a heavier one for dark.

### Shadow Vocabulary
- **Card** (`--shadow-card`: `0 2px 4px rgba(0, 0, 0, 0.04)` light, `0.13` dark): resting setting cards. Barely there; the stroke does most of the work.
- **Flyout** (`--shadow-flyout`: `0 8px 16px rgba(0, 0, 0, 0.14)` light, `0.26` dark): menus, the overflow note on the canvas, and the screen preview, which floats like Personalization's.
- **Dialog** (`--shadow-dialog`: `0 32px 64px rgba(0, 0, 0, 0.19), 0 2px 21px rgba(0, 0, 0, 0.15)` light, `0.37` / `0.37` dark): the content dialog over the smoke.

### Named Rules
**The Layer Before Shadow Rule.** A new surface takes a tonal step and a stroke first. It gets a shadow only if it floats over other content: a flyout, a dialog or the preview.

## Shapes

Windows 11's two radii carry the system: **4 px** for anything you press or type into (buttons, fields, menu items, swatches, checkboxes, the InfoBar), **8 px** for anything that holds content (cards, choice cards, flyouts, the dialog, the screen preview, the drop area). Indicator pills are 3 px tall and rounded 2 px. Switches, step dots and canvas handles are full circles or capsules. Block frames on the preview are rounded 6 px, just inside the preview's 8 px.

Strokes are 1 px hairlines. Controls carry a slightly darker bottom stroke, as in WinUI, and text fields a strong underline that becomes a 2 px accent line on focus. Dashed strokes mean "something can go here or move": the drop area for uploads and the block frames on the preview at rest.

## Components

### Buttons
Quiet and familiar: Windows' standard button.
- **Shape:** gently rounded (4px), 32 px tall, with a 44 px touch area.
- **Standard:** control fill, a hairline stroke with a darker bottom edge, Body text, a 16 px glyph 8 px before the label when there is one.
- **Accent:** the accent fill with `on-accent` text. For the primary action only: Apply in the command bar, Next or Apply in the setup footer, and "Make bigger" in an overflow note (see The Three Places Rule).
- **Subtle:** no fill or stroke until hover; used for the command bar's menus, the dismiss button and icon-only buttons (32 px square).
- **Small:** 24 px tall, padding 2px 8px 3px, with a 44 px touch area, for an action inside a floating note: the accent "Make bigger" in the canvas's overflow note.
- **Danger:** a standard or subtle button whose text turns critical on hover; for remove and delete.
- **States:** hover and pressed change the fill in 83 ms, linear; pressed dims the text to `text-2`; disabled uses the disabled fill and text.

### Inputs / Fields
- **Style:** control fill, 4 px radius, hairline stroke with a strong bottom underline, padding 5px 11px 6px.
- **Focus:** the fill turns opaque (`fill-input-focus`) and the underline becomes 2 px of accent. No outer ring.
- **Select:** the same field with a 12 px chevron glyph on the right.
- **Labels** sit 8 px above their field.

### Toggle switch and checkbox
- **Switch:** a 40 x 20 px capsule with a strong stroke and a 12 px thumb in `text-2`. On: accent fill and an `on-accent` thumb that slides 20 px (167 ms, the Fluent ease). The thumb grows to 14 px on hover. Every on/off setting is a switch.
- **Checkbox:** 20 px, 4 px radius, accent fill and a check glyph when checked. Used only inside a setting where a switch would read wrong ("New icons go here").

### Cards / Containers
- **Corner Style:** 8px.
- **Background:** `card`, over the Layer.
- **Shadow Strategy:** the card shadow (see Elevation & Depth).
- **Border:** a `stroke-card` hairline.
- **Internal Padding:** setting rows inside are 12px 16px, at least 64 px tall, divided by `stroke-divider`. A row that is a label for its control lightens to `card-hover` on hover.

### Component list and pages
The window's navigation, in the manner of Windows Settings.
- **List:** a card of 64 px setting rows, each a button: the kind's 16 px glyph, the component's name over a Caption that sums it up ("Board · 3 cards"), and a 12 px chevron. Rows go by kind, in the same order as "Add a component". The background has a card of its own below, as it can't be removed.
- **Marked row:** the component marked on the preview has the subtle hover fill and Windows' 3 x 16 px accent pill at the row's left edge.
- **Unapplied changes:** a 6 px accent dot after the name, the same dot as "Not applied yet" in the command bar, named "not applied yet" for screen readers.
- **Page:** a 32 px subtle Back button and the component's name in the pane's header, then what can be done with it, its settings, and "Remove from desktop" (danger) at the end, with what goes or stays said beside it. Keyboard focus goes to Back, and on return to the row it came from.
- **Change of view:** the screen on the stage morphs into the open component and back in 250 ms, and the rest cross-fades.

### Stepper (first run)
The parts as numbered 24 px dots with Caption labels. Done steps are accent dots with a check; the current step has a 2 px accent ring, `accent-text` number, Body Strong label and a 16 x 3 px accent pill under it.

### An open component on the stage
Drawn by the wallpaper's renderer on its own ground, 20 px radius, with the preview's outline and shadow. What is faint on the wallpaper (done, past) is less so here (`--dim`), since it is read and changed.
- **Calendar:** as large as the stage. With too little room for its days it is drawn wider and scaled down. Drag down a day for a new event; the slot shows its times in `preview-accent`. A week stepper (chevrons around the dates) sits above it: the calendar's own control, not navigation.
- **Board:** up to 760 px wide and tall enough for every card. "+ Add a card" stands in the empty place under each column's last card and lights up on hover. A dragged card shows its text in a dark tag outlined in `preview-accent` just off the pointer. Cards take keyboard focus.

### Segmented switch
Two choices in one 2 px `fill-alt` track with a `stroke-card` hairline and 6 px radius; the pressed one takes the `fill-control` ground with a `stroke-control` hairline and Body Strong. Only for Event / Deadline in the event box.

### Command bar history
Undo and Redo are 32 px square subtle icon buttons before "Not applied yet", disabled when there is nothing to take back, titled with Ctrl+Z and Ctrl+Y. Undo takes back the last thing done, whether an event or card saved or a layout, style or background edit; Redo goes forward through the edits. The Restore menu uses the history glyph so the two are not confused.

### Choice cards
Cards in a three-column grid (8 px gaps), each with a small drawing above its name.
- **As a radio** (the calendar's styles). Selected: a 2 px accent border (padding shrinks by 1 px so nothing moves). Keyboard focus draws the standard focus ring around the card.
- **As a button** ("Add a component"): the add glyph before the name, and a caption of a few words. What there can be only one of, and is there already, is disabled, with a check glyph and "On your desktop".

### Flyout menu and dialog
- **Flyout:** opaque flyout ground, 8 px radius, a `stroke-surface` hairline, the flyout shadow, 4 px inner padding, at least 260 px wide, 4 px below its button. Items are 36 px tall, 4 px radius, with a subtle fill on hover or focus; dividers run edge to edge. Past 60% of the window's height it scrolls. Ticked items keep a 16 px tick column. It fades and rises 4 px in 167 ms.
- **Dialog:** 448 px wide over the smoke, 8 px radius, the dialog shadow. A 24 px body with a Subtitle question, then a footer band in `dialog-footer` with the answers sharing the width. In a small window the body scrolls and the footer stays in sight. It fades in from 105% scale in 250 ms.

### InfoBar
A 4 px-radius bar with a 16 px status glyph, the message and, optionally, one action button at the end (Resume, Undo, "Place my icons"). Error: `critical-bg` ground, critical glyph. Result: `success-bg` ground, success glyph. Info (a state or an offer, such as "Backlith is paused"): the plain `card` ground and the info glyph. Muted notes are plain `text-2` hints, not bars.

### Screen preview (signature component)
The user's screen, drawn true, at a scale that fits the stage: 8 px radius, a `stroke-surface` outline and the flyout shadow, like Personalization's desktop preview. It shows the wallpaper renderer's live output, the real taskbar and the desktop icons. A press marks a block here and in the list, a drag moves it, and a double-click opens it.
- **Blocks** (the calendar, each board and each icon zone) have a dashed white frame at rest, solid on hover.
- **Selected block:** a 2 px `preview-accent` frame with a dark 1 px halo and round white handles (12 px, growing to 125% on hover, 44 px to a finger), plus its name as a tag in the bottom-left corner. Tags show only on hover or selection, because the wallpaper already titles each block.
- **Edges:** any block shows its handles on hover, and can be resized from anywhere along an edge, like a window.
- **Invalid block** (overlapping): a 2 px light-red frame and a faint red wash.
- **Keyboard focus:** a block takes focus (Tab), shown as a 2 px `preview-accent` outline offset 2 px. Arrow keys move it one icon cell; Shift and the arrow keys resize it from its bottom-right corner, through the same snapping and overlap check as a drag. Enter opens it.
- **Sample week:** before the first calendar the preview draws a made-up week, labelled "This is a sample week" under the preview. It is only for the planner's preview; the wallpaper never shows it.
- **Overflow note:** a small flyout under a zone that cannot hold its icons, with the count in critical and a "Make bigger" action.

## Do's and Don'ts

### Do:
- **Do** reference a custom property for every colour, shadow and easing in the chrome, so a theme can be an override block (The Override-Only Rule).
- **Do** follow the system's light or dark mode through `prefers-color-scheme`; give every new colour token a value in both.
- **Do** take values from WinUI's theme resources when Windows has a control for the job, and use the Fluent control a Windows user already knows.
- **Do** keep controls 32 px tall with a 44 px touch area, and text usable at 150% scaling.
- **Do** keep motion to Windows' timings: 83 ms linear for fills, 167 ms for flyouts and switches, 250 ms for the pill and the dialog, all on `cubic-bezier(0, 0, 0, 1)`, and drop all of it under `prefers-reduced-motion`.
- **Do** use the accent pill for "this one is selected" wherever selection is shown: steps, the marked row in the list.

### Don't:
- **Don't** hard-code a colour in a component rule of the chrome; add or reuse a token.
- **Don't** put the accent on anything but the primary action, the current selection and the indicator pill.
- **Don't** use calendar colours in the chrome, or tint calendar colours with the accent.
- **Don't** load remote fonts, icons or images; the window's content security policy allows none, and the chrome's fonts come from Windows.
- **Don't** restyle the wallpaper preview from the planner; its look belongs to the renderer.
- **Don't** fall back to one long settings column or a generic dark dashboard; settings live on the page of the component they belong to.
- **Don't** add navigation outside the sidebar's list, or give one component a place the others don't have.
