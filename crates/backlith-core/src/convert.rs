// SPDX-License-Identifier: GPL-3.0-or-later
//! Turns a calendar file (`.ics`) into events of Backlith's own schedule
//! format, so that they can be changed.
//!
//! It goes by when things happen, not by how the file says so: every event is
//! expanded as for drawing it, and days that are regular become one event that
//! repeats. So exceptions need no rules of their own, and the lectures that many
//! universities write out one by one become one lecture.

use std::collections::HashMap;

use chrono::{Datelike, Duration, NaiveDate, NaiveDateTime, NaiveTime, Timelike, Weekday};
use chrono_tz::Tz;

use crate::ics::{instances, read_events, DateRange, IcsError};
use crate::schedule::{event_dates, Repeat, ScheduleEvent, Series, Times, When};
use crate::week::Occurrence;

/// What is over for longer than this is left out: nothing in Backlith shows it.
const DAYS_BACK: i64 = 366;
/// How much of what can't be written as one event that repeats is kept, such as the second Monday of every month for good.
const DAYS_AHEAD: i64 = 3 * 366;

/// The last minute the format knows. An event until 23:59 is one until midnight.
fn last_minute() -> NaiveTime {
    NaiveTime::from_hms_opt(23, 59, 0).expect("a valid time")
}

/// A time that happens, day by day: the format has no event past midnight, but for all-day ones on days in a row.
fn by_day(start: NaiveDateTime, end: NaiveDateTime, all_day: bool) -> Vec<(NaiveDate, Times)> {
    if all_day {
        return vec![(start.date(), Times::AllDay)];
    }
    let minute = |t: NaiveTime| NaiveTime::from_hms_opt(t.hour(), t.minute(), 0).unwrap_or(t);
    let last = if end > start { (end - Duration::seconds(1)).date() } else { start.date() };
    start
        .date()
        .iter_days()
        .take_while(|d| *d <= last)
        .map(|day| {
            let from = if day == start.date() { minute(start.time()) } else { NaiveTime::MIN };
            let to = if day < end.date() && end > start { last_minute() } else { minute(end.time()) };
            (day, if to > from { Times::Span { start: from, end: to } } else { Times::Due(from) })
        })
        .collect()
}

/// These days, in order, as one event that repeats, if they are regular enough:
/// three or more, with no more than one left out for every three there are. For
/// one that goes on for good, `until` is the last day that was looked at.
fn regular(dates: &[NaiveDate], until: Option<NaiveDate>) -> Option<Series> {
    let first = *dates.first()?;
    let last = until.unwrap_or(*dates.last()?);
    if dates.len() < 3 {
        return None;
    }
    /// The largest number that all of these are multiples of.
    fn apart(numbers: impl Iterator<Item = i64>) -> i64 {
        numbers.fold(0, |mut a, mut b| {
            while b != 0 {
                (a, b) = (b, a % b);
            }
            a
        })
    }
    let monday = |d: NaiveDate| d - Duration::days(d.weekday().num_days_from_monday().into());
    let days = apart(dates.iter().map(|d| (*d - first).num_days()));
    let weeks = apart(dates.iter().map(|d| (monday(*d) - monday(first)).num_weeks())).max(1);
    let months = apart(dates.iter().map(|d| i64::from((d.year() - first.year()) * 12 + d.month() as i32 - first.month() as i32)));
    let on: Vec<Weekday> = (0..7).filter_map(|n| Weekday::try_from(n).ok()).filter(|day| dates.iter().any(|d| d.weekday() == *day)).collect();
    // Every seven days is every week, and every twelve months is every year.
    let ways = [
        (Repeat::Daily, days, days % 7 != 0),
        (Repeat::Weekly, weeks, true),
        (Repeat::Yearly, months / 12, months > 0 && months % 12 == 0),
        (Repeat::Monthly, months, months > 0),
    ];
    let mut found: Option<Series> = None;
    for (repeat, every, _) in ways.into_iter().filter(|(_, _, fits)| *fits) {
        let days = if repeat == Repeat::Weekly { on.clone() } else { Vec::new() };
        let mut series = Series { repeat, days, first, until: Some(last), every: u32::try_from(every).ok()?, skip: Vec::new() };
        let all = event_dates(&When::Every(series.clone()), first, last);
        if dates.iter().any(|d| !all.contains(d)) {
            continue;
        }
        series.skip = all.into_iter().filter(|d| !dates.contains(d)).map(|d| (d, d)).collect();
        if series.skip.len() * 3 <= dates.len() && found.as_ref().is_none_or(|f| series.skip.len() < f.skip.len()) {
            series.until = until.is_none().then_some(last);
            found = Some(series);
        }
    }
    found
}

/// The events of a calendar file, as Backlith's own format has them, with times in `viewer_tz`.
pub fn ics_to_schedule(text: &str, viewer_tz: Tz, today: NaiveDate) -> Result<Vec<ScheduleEvent>, IcsError> {
    let read = read_events(text, viewer_tz)?;
    let range = DateRange { from: today - Duration::days(DAYS_BACK), to: today + Duration::days(DAYS_AHEAD) };
    let event = |title: &str, location: &Option<String>, notes: &Option<String>, when: When, times: Times| ScheduleEvent {
        title: title.to_string(),
        location: location.clone(),
        notes: notes.clone(),
        when,
        times,
        color: None,
        countdown: None,
        remind: None,
    };
    let mut out = Vec::new();
    // The days on which the same thing happens at the same time. One that repeats in the file stays apart from the rest.
    let mut groups = Vec::new();
    let mut at = HashMap::new();
    for i in instances(&read, viewer_tz, &range) {
        let e = i.event;
        let last = (i.end - Duration::seconds(1)).date();
        if i.all_day && last > i.start.date() {
            // Several days are one stay.
            let stay = Series { repeat: Repeat::Daily, days: Vec::new(), first: i.start.date(), until: Some(last), every: 1, skip: Vec::new() };
            out.push(event(&e.title, &e.location, &e.notes, When::Every(stay), Times::AllDay));
            continue;
        }
        // The night after the last day would make what goes on for good look irregular.
        for (day, times) in by_day(i.start, i.end, i.all_day).into_iter().filter(|(day, _)| *day < range.to) {
            let same = (e.repeats().then_some(&e.uid), &e.title, &e.location, &e.notes, format!("{times:?}"));
            let group = *at.entry(same).or_insert_with(|| {
                groups.push((e, times, Vec::new()));
                groups.len() - 1
            });
            groups[group].2.push(day);
        }
    }
    for (e, times, mut dates) in groups {
        dates.sort_unstable();
        // Twice at the same time is drawn twice.
        let twice: Vec<NaiveDate> = dates.windows(2).filter(|w| w[0] == w[1]).map(|w| w[0]).collect();
        dates.dedup();
        let whens = match regular(&dates, e.goes_on().then(|| range.to - Duration::days(1))) {
            Some(series) => vec![When::Every(series)],
            None => dates.into_iter().map(When::Once).collect(),
        };
        out.extend(whens.into_iter().chain(twice.into_iter().map(When::Once)).map(|when| event(&e.title, &e.location, &e.notes, when, times.clone())));
    }
    Ok(out)
}

/// Whether both draw the same: the same things on the same days of `range` at the same times.
pub fn same_days(a: &[Occurrence], b: &[Occurrence], range: &DateRange) -> bool {
    let drawn = |all: &[Occurrence]| {
        let mut parts: Vec<_> = all
            .iter()
            .flat_map(|o| {
                let days = if o.all_day { (o.end - o.start).num_days().max(1) } else { 1 };
                (0..days).flat_map(move |n| by_day(o.start + Duration::days(n), o.end, o.all_day)).map(|(day, times)| (day, format!("{times:?}"), o.title.clone(), o.location.clone()))
            })
            .filter(|(day, ..)| (range.from..range.to).contains(day))
            .collect();
        parts.sort();
        parts
    };
    drawn(a) == drawn(b)
}
