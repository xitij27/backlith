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

Decided by the author: the sidebar is the only navigation and every component is an equal (28 December 2026). "make the app easy and intuitive to use. You are following the windows design theme at the moment but youre free to make it better and change it" (28 December 2026), which replaces "first windows like" of 2 December. A "gamer RGB" theme comes later as a separate task, so colours live in CSS custom properties a second theme can override. A board can be one list, without a "To do" heading (28 December 2026). The window has little in it: "theres a lot of stuff on the screen and it is overwhelming for the eyes. Can you make it simpler" (29 December 2026, about 1.5.0). What someone would try first has to work: "instead of showing a separate option to remove from desktop, just add an x button beside the component name. These are some intuitive things which you can figure out by yourself" (29 December 2026).

## Direction contract

THESIS: What you see is your desktop. You change things where you see them, and they are changed there too. Whatever isn't needed right now isn't there, and what can be done to a thing is on the thing. It refuses the settings page beside a preview, with its Apply, and the panel of options that is always open.

OWN-WORLD: A quiet room. The user's screen, or the one thing opened from it, on one flat ground: cool near-white by day, ink blue by night, following the system. A short list beside it. Grey on grey, and coral (#FF7A66) once, on the next step. Inter for everything, Space Grotesk for one heading at most: the wallpaper's own pair.

STORY: A new user answers one question, sees the answer on their own screen, and presses one button; then Backlith asks where their calendar is and leads them there step by step. A returning user clicks the one thing they came for, changes it in place, and is told for a moment that it's on the desktop. Undo is there as soon as there is something to undo.

FIRST VIEWPORT: Left, 248 px: My desktop, the components, Add a component, and Settings at the bottom. Right: the user's screen, alone. Eight things to press and eleven words.

FORM: extends the wallpaper's own fonts and coral rather than a drawn world. seed: none (a refinement by taking away). It replaces "The Slab" of 28 December 2026, with its light, frame and floor. Motion: the screen grows into the component opened and back; notes and the event box rise 8 px; ease-out, none under reduced motion.

FINISH: looked at in every state in light, dark and a contrast theme, at 1280×820 and 900×600; axe-core without findings; text contrast measured from pixels; what there is to take in counted against 1.5.0, and tasks in clicks (docs/decisions.md). Not yet run on Windows.
