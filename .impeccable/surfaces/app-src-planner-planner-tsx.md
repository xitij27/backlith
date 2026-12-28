---
version: 1
slug: "app-src-planner-planner-tsx"
primary_target: "app/src/planner/Planner.tsx"
related_targets: ["app/src/planner"]
---

# Planner window

Scope: the planner window (`app/src/planner/`). Mode: Operate. The wallpaper renderer (`app/src/render/`) is a separate surface; the planner shows it live.

Audience and job: non-technical Windows users. First run: get from launch to a wallpaper they like without help. Later visits, most of them for a moment: add an event, tick off a card, or change one thing.

Constraints: every existing function stays (sources, uploads, the chatbot's timetable, zones, Make bigger, background, start with Windows, putting icons and the old wallpaper back). At least 44 px to a finger. Usable at 150% scaling. No remote assets (CSP). No blur: the web view runs without the GPU.

Decided by the author: the sidebar is the only navigation and every component is an equal (28 December 2026). "make the app easy and intuitive to use. You are following the windows design theme at the moment but youre free to make it better and change it" (28 December 2026), which replaces "first windows like" of 2 December. A "gamer RGB" theme comes later as a separate task, so colours live in CSS custom properties a second theme can override. A board can be one list, without a "To do" heading (28 December 2026).

## Direction contract

THESIS: What you see is your desktop. You change things where you see them, and they are changed there too. It refuses the settings page beside a preview, with its Apply.

OWN-WORLD: Backlith's logo at full size. The user's own screen is a dark slab standing on a floor line, lit from behind by a coral sky: pale by day, embers by night, following the system. A plain sidebar in ink on white or ink blue. Space Grotesk where the window asks or names something, Inter for the rest: the wallpaper's own pair. Coral (#FF7A66) for the one next step and what is on.

STORY: A new user answers one question, sees the answer on their own screen, and presses one button; then Backlith asks where their calendar is and leads them there step by step. A returning user clicks the one thing they came for, changes it in place, and is told when it's on the desktop. Undo is always one click away.

FIRST VIEWPORT: Left, 320 px: the brand, My desktop, the components, the options of what is open, and at the bottom Background and Settings. Right: the light, and the slab on its floor; above it whether the desktop is up to date, Undo and Redo; under it one line that says what can be done here.

FORM: extends the incumbent brand (`app/icon-source.svg`, the wallpaper's fonts and colours) rather than a drawn world. seed: none (the goal asked not to stop for choices, and the logo already is a world). Signature move: the light behind the slab swells when a change reaches the desktop. Motion: the screen grows into the component opened and back; notes and the event box rise 8 to 12 px; ease-out, none under reduced motion.

FINISH: looked at in every state in light, dark and a contrast theme, at 1280×820, 900×600, 1280×670 and 2560×1392; axe-core without findings; text contrast measured from pixels; tasks counted in clicks against the version before (docs/decisions.md). Tried in WebView2 on the author's PC, on their real desktop, on 28 December 2026.
