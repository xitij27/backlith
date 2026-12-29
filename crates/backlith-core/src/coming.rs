// SPDX-License-Identifier: GPL-3.0-or-later
//! What is on now and what comes next, for Up next, and what is counted down
//! to, for Countdown. Neither depends on the days the calendar shows.

use chrono::{Duration, NaiveDate, NaiveDateTime, NaiveTime};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::week::{EventRef, Occurrence};

/// An event that isn't over yet.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ComingEvent {
    pub calendar_id: String,
    pub title: String,
    pub location: Option<String>,
    /// The day it starts, `YYYY-MM-DD`, or today when it began before.
    pub date: NaiveDate,
    /// How many days from today that is.
    pub in_days: u32,
    /// Minutes since that day's midnight. An all-day event has neither.
    pub start_minute: Option<u32>,
    /// Past 1440 when it ends on a later day. A deadline ends when it starts.
    pub end_minute: Option<u32>,
    /// It has begun.
    pub now: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub color: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub event: Option<EventRef>,
}

/// The events that aren't over at `now`, in the order they start.
pub fn coming(mut occurrences: Vec<Occurrence>, now: NaiveDateTime) -> Vec<ComingEvent> {
    occurrences.retain(|o| o.end > now);
    occurrences.sort_by(|a, b| (a.start, a.end).cmp(&(b.start, b.end)));
    let coming = occurrences.into_iter().map(|o| {
        let date = o.start.date().max(now.date());
        let minute = |t: NaiveDateTime| (!o.all_day).then(|| (t - date.and_time(NaiveTime::MIN)).num_minutes().max(0) as u32);
        ComingEvent {
            date,
            in_days: (date - now.date()).num_days() as u32,
            start_minute: minute(o.start),
            end_minute: minute(o.end),
            now: o.start <= now,
            calendar_id: o.calendar_id,
            title: o.title,
            location: o.location,
            color: o.color,
            event: o.event,
        }
    });
    coming.collect()
}

/// When these change by themselves: at the next start or end after `now`.
pub fn next_change(coming: &[ComingEvent], now: NaiveDateTime) -> Option<NaiveDateTime> {
    let times = coming.iter().flat_map(|e| [e.start_minute, e.end_minute].into_iter().flatten().map(|m| e.date.and_time(NaiveTime::MIN) + Duration::minutes(m.into())));
    times.filter(|t| *t > now).min()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(s: &str) -> NaiveDateTime {
        NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").unwrap()
    }
    fn at_time(now: &str) -> Vec<ComingEvent> {
        let ev = |title: &str, start: &str, end: &str| Occurrence { calendar_id: "c".into(), title: title.into(), location: None, start: at(start), end: at(end), all_day: false, counts_as_busy: true, color: None, event: None };
        let day = vec![
            ev("Seminar", "2026-11-25T13:00", "2026-11-25T15:00"),
            ev("Lecture", "2026-11-25T10:00", "2026-11-25T11:40"),
            ev("Essay", "2026-11-25T17:00", "2026-11-25T17:00"),
            ev("Night shift", "2026-11-25T22:00", "2026-11-26T06:00"),
            ev("Stand-up", "2026-11-26T09:00", "2026-11-26T09:15"),
        ];
        coming(day, at(now))
    }
    fn said(now: &str) -> String {
        at_time(now).iter().map(|e| format!("{}{}+{}", if e.now { "now " } else { "" }, e.title, e.in_days)).collect::<Vec<_>>().join(", ")
    }

    #[test]
    fn what_is_on_comes_first_and_what_is_over_goes() {
        assert_eq!(said("2026-11-25T09:00"), "Lecture+0, Seminar+0, Essay+0, Night shift+0, Stand-up+1");
        assert_eq!(said("2026-11-25T10:00"), "now Lecture+0, Seminar+0, Essay+0, Night shift+0, Stand-up+1");
        assert_eq!(said("2026-11-25T11:40"), "Seminar+0, Essay+0, Night shift+0, Stand-up+1", "over at its end");
        assert_eq!(said("2026-11-25T17:00"), "Night shift+0, Stand-up+1", "a deadline is over when it is due");
        // Past midnight, what began yesterday is on today.
        assert_eq!(said("2026-11-26T01:00"), "now Night shift+0, Stand-up+0");
        let minutes = |now: &str| at_time(now).iter().find(|e| e.title == "Night shift").map(|e| (e.start_minute, e.end_minute));
        assert_eq!(minutes("2026-11-25T23:00"), Some((Some(22 * 60), Some(30 * 60))));
        assert_eq!(minutes("2026-11-26T01:00"), Some((Some(0), Some(6 * 60))));
    }

    #[test]
    fn it_changes_at_the_next_start_or_end() {
        let next = |now: &str| next_change(&at_time(now), at(now));
        assert_eq!(next("2026-11-25T09:00"), Some(at("2026-11-25T10:00")));
        assert_eq!(next("2026-11-25T10:00"), Some(at("2026-11-25T11:40")));
        assert_eq!(next("2026-11-26T01:00"), Some(at("2026-11-26T06:00")));
        assert_eq!(next("2026-11-26T09:15"), None);
    }
}
