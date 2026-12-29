// SPDX-License-Identifier: GPL-3.0-or-later
//! When to redraw the wallpaper: every 5 minutes, or every 15 on battery
//! saver; at once after any change, at midnight and when something Up next
//! shows starts or ends; never while the session is locked or Backlith is
//! paused. A timed redraw is skipped when the picture would come out the same
//! ([`same_picture`]).

use chrono::{Duration, NaiveDateTime, NaiveTime};

use crate::{CalendarStyle, ItemKind, RenderInput};

/// Whether `a` and `b` draw the same picture. They may differ in the
/// minute, where nothing drawn depends on it.
pub fn same_picture(a: &RenderInput, b: &RenderInput) -> bool {
    let drawn = |i: &RenderInput| {
        let mut i = i.clone();
        i.week.now_minute = drawn_minute(&i);
        i
    };
    drawn(a) == drawn(b)
}

/// The part of the clock that shows in the picture, as a minute that draws the
/// same: the minute itself while the Time grid's now line is on it, the end of
/// the last free gap that has passed today for Day stacks, else a fixed value.
/// Keep in step with the uses of `nowMinute` in TimeGrid.tsx and DayStacks.tsx.
fn drawn_minute(input: &RenderInput) -> u16 {
    let week = &input.week;
    let now = week.now_minute;
    let Some(today) = week.days.iter().find(|d| d.is_today) else { return 0 };
    // A layout holds at most one calendar.
    let Some(tool) = input.layout.items.iter().find_map(|i| match &i.item {
        ItemKind::Calendar(c) => Some(c),
        _ => None,
    }) else {
        return 0;
    };
    // More than a week is drawn as rows of weeks (WeekRows.tsx), which show no clock.
    if week.days.len() > 7 {
        return 0;
    }
    match tool.style {
        CalendarStyle::TimeGrid => {
            // As visibleHours in fit.ts: the chosen hours, widened to whole hours around any event.
            let events = || week.days.iter().flat_map(|d| &d.events);
            let from = events().map(|e| e.start_minute / 60).fold(u16::from(tool.day_start_hour), u16::min);
            let to = events().map(|e| e.end_minute.div_ceil(60)).fold(u16::from(tool.day_end_hour), u16::max).min(24);
            // No line: a value no minute has, so it never matches a line at 00:00.
            if (from * 60..=to * 60).contains(&now) { now } else { u16::MAX }
        }
        CalendarStyle::DayStacks => today.free_gaps.iter().map(|g| g.end_minute).filter(|&end| end <= now).max().unwrap_or(0),
        CalendarStyle::Skyline => 0,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct RedrawState {
    pub last_redraw: Option<NaiveDateTime>,
    pub dirty: bool,
    pub locked: bool,
    pub battery_saver: bool,
    pub paused: bool,
    /// When something in the last picture starts or ends: `coming::next_change`.
    pub next_change: Option<NaiveDateTime>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RedrawDecision {
    Now,
    At(NaiveDateTime),
    Hold,
}

pub fn decide_redraw(now: NaiveDateTime, state: &RedrawState) -> RedrawDecision {
    if state.locked || state.paused {
        return RedrawDecision::Hold;
    }
    let Some(last) = state.last_redraw else {
        return RedrawDecision::Now;
    };
    if state.dirty || now.date() != last.date() {
        return RedrawDecision::Now;
    }
    let every = Duration::minutes(if state.battery_saver { 15 } else { 5 });
    let midnight = (last.date() + Duration::days(1)).and_time(NaiveTime::MIN);
    let due = (last + every).min(midnight).min(state.next_change.unwrap_or(midnight));
    if now >= due { RedrawDecision::Now } else { RedrawDecision::At(due) }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(s: &str) -> NaiveDateTime {
        NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").unwrap()
    }
    fn drawn(last: &str) -> RedrawState {
        RedrawState { last_redraw: Some(at(last)), ..RedrawState::default() }
    }

    #[test]
    fn redraw_rules() {
        let now = at("2026-11-25T10:03");
        assert_eq!(decide_redraw(now, &RedrawState { locked: true, dirty: true, ..drawn("2026-11-25T10:00") }), RedrawDecision::Hold);
        assert_eq!(decide_redraw(now, &RedrawState { paused: true, ..drawn("2026-11-25T09:00") }), RedrawDecision::Hold);
        assert_eq!(decide_redraw(now, &RedrawState { dirty: true, ..drawn("2026-11-25T10:02") }), RedrawDecision::Now);
        assert_eq!(decide_redraw(now, &RedrawState::default()), RedrawDecision::Now);
        assert_eq!(decide_redraw(now, &drawn("2026-11-25T10:00")), RedrawDecision::At(at("2026-11-25T10:05")));
        assert_eq!(decide_redraw(now, &RedrawState { battery_saver: true, ..drawn("2026-11-25T10:00") }), RedrawDecision::At(at("2026-11-25T10:15")));
        assert_eq!(decide_redraw(at("2026-11-25T10:05"), &drawn("2026-11-25T10:00")), RedrawDecision::Now);
        // What starts or ends shows at once, also on battery saver.
        let next = |t: &str| RedrawState { battery_saver: true, next_change: Some(at(t)), ..drawn("2026-11-25T10:00") };
        assert_eq!(decide_redraw(now, &next("2026-11-25T10:04")), RedrawDecision::At(at("2026-11-25T10:04")));
        assert_eq!(decide_redraw(now, &next("2026-11-25T10:03")), RedrawDecision::Now);
        assert_eq!(decide_redraw(now, &next("2026-11-25T11:00")), RedrawDecision::At(at("2026-11-25T10:15")));
    }

    /// The picture at `now` for a day with events 09:00–09:30 and 14:00–15:00
    /// (a free gap 09:30–14:00), drawn in `style` with the hours 7 to 22.
    fn picture(style: crate::CalendarStyle, now: &str) -> RenderInput {
        picture_of(style, now, crate::WeekOptions::default())
    }

    fn picture_of(style: crate::CalendarStyle, now: &str, options: crate::WeekOptions) -> RenderInput {
        use crate::*;
        let ev = |s: &str, e: &str| Occurrence { calendar_id: "c".into(), title: "x".into(), location: None, start: at(s), end: at(e), all_day: false, counts_as_busy: true, color: None, event: None };
        let occurrences = [ev("2026-11-25T09:00", "2026-11-25T09:30"), ev("2026-11-25T14:00", "2026-11-25T15:00")];
        let tool = CalendarToolSettings { style, ..Default::default() };
        let rect = RectF { x: 0.0, y: 0.0, w: 1.0, h: 1.0 };
        RenderInput {
            layout: Layout { version: 1, base: Base::Color { hex: "#000000".into() }, items: vec![LayoutItem { id: "cal".into(), rect, item: ItemKind::Calendar(tool) }] },
            week: build_week(&occurrences, at(now), &options, at(now).date()),
            coming: Vec::new(),
            counted: Vec::new(),
            calendars: Vec::new(),
            screen: RectPx { x: 0, y: 0, w: 1920, h: 1080 },
            work_area: RectPx { x: 0, y: 0, w: 1920, h: 1032 },
            scale: 1.0,
        }
    }

    #[test]
    fn the_clock_changes_the_picture_only_where_it_shows() {
        use crate::CalendarStyle::*;
        let same = |style, a, b| same_picture(&picture(style, a), &picture(style, b));
        // Time grid: the now line moves within the hours shown, and isn't drawn outside them.
        assert!(same(TimeGrid, "2026-11-25T03:00", "2026-11-25T06:55"));
        assert!(!same(TimeGrid, "2026-11-25T10:00", "2026-11-25T10:05"));
        assert!(same(TimeGrid, "2026-11-25T22:05", "2026-11-25T23:55"));
        // Day stacks: only a free gap passing changes it.
        assert!(same(DayStacks, "2026-11-25T10:00", "2026-11-25T13:55"));
        assert!(!same(DayStacks, "2026-11-25T13:55", "2026-11-25T14:05"));
        // Every style: an event ending dims it, and a new day moves "today".
        assert!(same(Skyline, "2026-11-25T09:35", "2026-11-25T13:55"));
        assert!(!same(Skyline, "2026-11-25T14:55", "2026-11-25T15:05"));
        assert!(!same(Skyline, "2026-11-25T23:55", "2026-11-26T00:05"));
        // More than a week, in any style: rows of weeks, with no clock in them.
        let month = |now| picture_of(TimeGrid, now, crate::WeekOptions { mode: crate::WeekMode::Next7Days, days: 28, ..Default::default() });
        assert!(same_picture(&month("2026-11-25T10:00"), &month("2026-11-25T10:05")));
        assert!(!same_picture(&month("2026-11-25T14:55"), &month("2026-11-25T15:05")));
    }

    #[test]
    fn midnight_forces_a_redraw() {
        assert_eq!(decide_redraw(at("2026-11-26T00:01"), &drawn("2026-11-25T23:58")), RedrawDecision::Now);
        assert_eq!(decide_redraw(at("2026-11-25T23:59"), &drawn("2026-11-25T23:58")), RedrawDecision::At(at("2026-11-26T00:00")));
    }
}
