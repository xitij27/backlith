# Backlith

A Windows desktop background that's actually useful: it holds tools. The first shows the coming days from all of the author's calendars and how busy each will be; the second is Kanban boards, one for each part of the author's life. See `README.md` for how it is meant to work.

## Read first

`docs/decisions.md` holds the research, what the author has said, the decisions and the open questions. Read it before working on the project. The design is `docs/superpowers/specs/2026-11-22-backlith-v1-design.md`; the plans are in `docs/superpowers/plans/`. Plan 1 (everything testable on Ubuntu) and plan 2 (the Windows parts) are built; plan 3 (the feature audit's recommendations, see `docs/feature-audit.md`) is not started, but the author chose boards as its second tool, and those are built (see "A planner, not only a timetable" in `docs/decisions.md`). Plan 4 (`docs/superpowers/plans/2026-12-29-night-shift.md`) is the work begun on 29 December 2026, on the branch `next`; its top says where it stands.

The author develops on Ubuntu and only wants the app run on Windows: don't launch it on Ubuntu to check it, use the tests and builds (see `README.md`).

## Keep all context here

Everything a later session would need goes into this repository and is committed with the work that produced it: what the author said and decided, what was found out, plans, and facts about the machines and tools. Not in an assistant's memory, a scratch folder or the conversation alone. Decisions and findings go in `docs/decisions.md` unless a better place is made for them.

## Licence

GPL-3.0-or-later. Start every new source file with the line `SPDX-License-Identifier: GPL-3.0-or-later`, written as a comment in that file's language. Code copied from elsewhere must be under a licence compatible with GPL-3.0, such as MIT, BSD, Apache-2.0 or GPL-3.0 itself.

## Secrets

Calendar links and login tokens never go into the repository or the wallpaper page. They live in a git-ignored local config file.
