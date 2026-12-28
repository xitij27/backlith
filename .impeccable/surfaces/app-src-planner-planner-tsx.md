---
version: 1
slug: "app-src-planner-planner-tsx"
primary_target: "app/src/planner/Planner.tsx"
related_targets: ["app/src/planner"]
---

# Planner window

Scope: the planner window (`app/src/planner/`). Mode: Operate. The wallpaper renderer (`app/src/render/`) is out of scope and unchanged; the planner shows it as the live preview.

Audience and job: non-technical Windows users. First run: get from launch to a wallpaper they like without help. Later visits (rare): find the one thing to change (a calendar, the style, a zone) and Apply.

Constraints: every existing function stays (sources, uploads, LLM prompt, zones, Make bigger, background, start at sign-in, both undo actions, the Auto arrange question). 44 px touch targets. Usable at 150% scaling. No remote assets (CSP).

Decided by the author (2 December 2026): Windows 11 native look first; a "gamer RGB" theme comes later as a separate task, so colours live in CSS custom properties a second theme can override. First run: guided steps, then the planner.

## Direction contract

THESIS: The planner is a Windows 11 app that belongs on Windows. The user's own screen, drawn true with its taskbar, is the work surface; every control is a Fluent control they already know. It refuses the generic dark dashboard with one long settings column.

OWN-WORLD: Windows 11 Fluent following the system theme. Mica ground (#202020 dark, #F3F3F3 light), layer cards with hairline strokes and 8 px radius, 4 px controls, Segoe UI Variable ramp (Caption 12, Body 14, Subtitle 20, Title 28), Segoe Fluent Icons, Windows' default accent blue (#4CC2FF dark, #005FB8 light) for the primary action, selection and indicator pill. Calendar colours stay the product's.

STORY: A new user is led through four steps (Components, Calendars, Style, Background) and ends on Apply. A returning user clicks the one component they came for in the sidebar, edits it large on the stage, and goes back to the whole screen; Undo is always one click away. (Replaced the tabs on 28 December 2026, at the author's word: the sidebar is the only navigation, and the calendar is a component like the others.)

FIRST VIEWPORT: Command bar on top: page title left; Undo menu, More menu and the accent Apply right. Below, left: the screen preview card, framed like Personalization's desktop preview, filling the space. Right: a 380 px pane listing the components on the desktop, the background, and the components to add. First run: the same layout, headed by a numbered stepper, and the pane ends with Back and Next, Next becoming Apply on the last step.

FORM: Windows 11 Fluent, pinned by the author. seed: none (pinned) "first windows like and then we add the gamer RGB mode as well"; confirmed "Yes: Windows 11 native first"; "Guided steps, then the planner". Signature move: the accent pill shared by the list, the stepper and the selected block on the canvas, which gets an accent frame with Fluent round handles. Motion: the screen morphs into the component opened, flyouts fade and rise 4 px, ease-out, respecting reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
