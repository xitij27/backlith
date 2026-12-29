// SPDX-License-Identifier: GPL-3.0-or-later
//! Backlith's own schedule format, version 1: a timetable written by hand
//! or by an LLM, checked strictly so every mistake is named.
//!
//! The rules match `schemas/schedule-v1.json`. The checker reads the file as
//! plain JSON first, so it can report every problem at once, in file order.

use std::fmt;

use chrono::{Datelike, Duration, NaiveDate, NaiveDateTime, NaiveTime, Weekday};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use ts_rs::TS;

use crate::ics::{resolve, DateRange};
use crate::week::{EventRef, Occurrence};

/// Uploaded schedules may be at most 1 MB.
pub const MAX_SCHEDULE_BYTES: usize = 1_048_576;

const SCHEMA: &str = include_str!("../../../schemas/schedule-v1.json");
const EXAMPLE: &str = include_str!("../../../schemas/schedule-v1.example.json");

const FILE_FIELDS: &[&str] = &["backlith", "name", "timezone", "events"];
const EVENT_FIELDS: &[&str] =
    &["title", "location", "notes", "date", "days", "from", "until", "every", "skip", "repeat", "start", "end", "due", "allDay", "color", "countdown", "remind"];
const DAY_NAMES: &[(&str, Weekday)] = &[
    ("mon", Weekday::Mon),
    ("tue", Weekday::Tue),
    ("wed", Weekday::Wed),
    ("thu", Weekday::Thu),
    ("fri", Weekday::Fri),
    ("sat", Weekday::Sat),
    ("sun", Weekday::Sun),
];

#[derive(Debug, Clone, PartialEq)]
pub struct ScheduleFile {
    pub name: String,
    pub timezone: Option<Tz>,
    pub events: Vec<ScheduleEvent>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Repeat {
    Daily,
    Weekly,
    Monthly,
    Yearly,
}

/// How an event repeats.
#[derive(Debug, Clone, PartialEq)]
pub struct Series {
    pub repeat: Repeat,
    /// The weekdays of a weekly one, written as `days`. None for the weekday of `first`, written as `date`.
    pub days: Vec<Weekday>,
    /// The first day it can happen.
    pub first: NaiveDate,
    /// The last day it can happen. Without one it goes on for good.
    pub until: Option<NaiveDate>,
    /// How many days, weeks, months or years apart: 2 is every other one.
    pub every: u32,
    /// Days left out, each the first and the last of a stretch.
    pub skip: Vec<(NaiveDate, NaiveDate)>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum When {
    Once(NaiveDate),
    Every(Series),
}

#[derive(Debug, Clone, PartialEq)]
pub enum Times {
    AllDay,
    Span { start: NaiveTime, end: NaiveTime },
    /// A deadline: a moment, not a span. It books no time.
    Due(NaiveTime),
}

#[derive(Debug, Clone, PartialEq)]
pub struct ScheduleEvent {
    pub title: String,
    pub location: Option<String>,
    pub notes: Option<String>,
    pub when: When,
    pub times: Times,
    /// `#RRGGBB`, when it isn't its calendar's.
    pub color: Option<String>,
    /// Whether Countdown shows the days left to it. When it doesn't say, a deadline that comes once does.
    pub countdown: Option<bool>,
    /// Minutes before the start (or due time) to show a notification.
    pub remind: Option<u32>,
}

/// One problem in a schedule file. `event` counts from 1.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ScheduleError {
    pub event: Option<usize>,
    pub title: Option<String>,
    pub message: String,
}

impl fmt::Display for ScheduleError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match (self.event, &self.title) {
            (Some(n), Some(t)) => write!(f, "Event {n} ({t}): {}", self.message),
            (Some(n), None) => write!(f, "Event {n}: {}", self.message),
            _ => f.write_str(&self.message),
        }
    }
}

fn file_error(message: impl Into<String>) -> ScheduleError {
    ScheduleError { event: None, title: None, message: message.into() }
}

/// "unknown field `strat`; did you mean `start`?" or "unknown field `colour`."
fn unknown_field(name: &str, allowed: &[&str]) -> String {
    // A swap of two letters counts as one edit (`strat` → `start`). Short
    // names get less slack, so `room` is not taken for `from`.
    let slack = (name.chars().count() / 3).max(1);
    let near = allowed
        .iter()
        .map(|a| (strsim::osa_distance(&name.to_ascii_lowercase(), &a.to_ascii_lowercase()), *a))
        .filter(|(dist, _)| *dist <= slack)
        .min_by_key(|(dist, _)| *dist);
    match near {
        Some((_, a)) => format!("unknown field `{name}`; did you mean `{a}`?"),
        None => format!("unknown field `{name}`."),
    }
}

fn weekday(name: &str) -> Option<Weekday> {
    DAY_NAMES.iter().find(|(n, _)| *n == name).map(|(_, wd)| *wd)
}

/// The format's name for a weekday, `mon` to `sun`.
pub fn day_name(day: Weekday) -> &'static str {
    DAY_NAMES[day.num_days_from_monday() as usize].0
}

fn parse_date(s: &str) -> Option<NaiveDate> {
    (s.len() == 10).then(|| NaiveDate::parse_from_str(s, "%Y-%m-%d").ok()).flatten()
}

fn parse_time(s: &str) -> Option<NaiveTime> {
    (s.len() == 5).then(|| NaiveTime::parse_from_str(s, "%H:%M").ok()).flatten()
}

fn show(v: &Value) -> String {
    match v {
        Value::String(s) => format!("\"{s}\""),
        other => other.to_string(),
    }
}

/// Collects one event's problems, each prefixed with its number and title.
struct EventCheck<'a> {
    number: usize,
    title: Option<String>,
    errors: &'a mut Vec<ScheduleError>,
}

impl EventCheck<'_> {
    fn fail(&mut self, message: impl Into<String>) {
        self.errors.push(ScheduleError { event: Some(self.number), title: self.title.clone(), message: message.into() });
    }

    fn date(&mut self, obj: &Map<String, Value>, key: &str) -> Option<NaiveDate> {
        let v = obj.get(key)?;
        match v.as_str().and_then(parse_date) {
            Some(d) => Some(d),
            None => {
                self.fail(format!("`{key}` {} is not a date like 2026-10-19.", show(v)));
                None
            }
        }
    }

    fn time(&mut self, obj: &Map<String, Value>, key: &str) -> Option<NaiveTime> {
        let v = obj.get(key)?;
        match v.as_str().and_then(parse_time) {
            Some(t) => Some(t),
            None => {
                self.fail(format!("`{key}` {} is not a time like 09:30.", show(v)));
                None
            }
        }
    }

    fn flag(&mut self, obj: &Map<String, Value>, key: &str) -> Option<bool> {
        let v = obj.get(key)?;
        if !v.is_boolean() {
            self.fail(format!("`{key}` must be true or false."));
        }
        v.as_bool()
    }

    fn text(&mut self, obj: &Map<String, Value>, key: &str) -> Option<String> {
        match obj.get(key)? {
            Value::String(s) => Some(s.clone()),
            _ => {
                self.fail(format!("`{key}` must be text."));
                None
            }
        }
    }
}

fn check_event(number: usize, value: &Value, errors: &mut Vec<ScheduleError>) -> Option<ScheduleEvent> {
    let Some(obj) = value.as_object() else {
        errors.push(ScheduleError { event: Some(number), title: None, message: "is not an object.".into() });
        return None;
    };
    let title = obj.get("title").and_then(Value::as_str).map(str::trim).filter(|t| !t.is_empty()).map(String::from);
    let before = errors.len();
    let mut c = EventCheck { number, title: title.clone(), errors };
    if title.is_none() {
        c.fail("`title` is missing.");
    }
    for key in obj.keys() {
        if !EVENT_FIELDS.contains(&key.as_str()) {
            c.fail(unknown_field(key, EVENT_FIELDS));
        }
    }
    let location = c.text(obj, "location");
    let notes = c.text(obj, "notes");

    // When it happens.
    let has_date = obj.contains_key("date");
    // With a `date`, `until` belongs to `repeat`.
    let has_weekly = obj.contains_key("days") || obj.contains_key("from") || (obj.contains_key("until") && !has_date);
    let when = match (has_date, has_weekly) {
        (true, true) => {
            c.fail("use either `date` or `days` with `from` and `until`, not both.");
            None
        }
        (false, false) => {
            c.fail("needs either `date`, or `days` with `from` and `until`.");
            None
        }
        (true, false) => check_dated(obj, &mut c),
        (false, true) => check_weekly(obj, &mut c),
    };

    // At what times.
    let all_day = c.flag(obj, "allDay").unwrap_or(false);
    let has_times = obj.contains_key("start") || obj.contains_key("end");
    let times = if all_day {
        if has_times || obj.contains_key("due") {
            c.fail("an `allDay` event has no `start`, `end` or `due`.");
            None
        } else {
            Some(Times::AllDay)
        }
    } else if obj.contains_key("due") {
        if has_times {
            c.fail("a deadline has `due` alone, without `start` or `end`.");
            None
        } else {
            c.time(obj, "due").map(Times::Due)
        }
    } else if !(obj.contains_key("start") && obj.contains_key("end")) {
        c.fail("needs `start` and `end`, `due` for a deadline, or `allDay`: true.");
        None
    } else {
        match (c.time(obj, "start"), c.time(obj, "end")) {
            (Some(start), Some(end)) if end > start => Some(Times::Span { start, end }),
            (Some(start), Some(end)) if end == start => {
                c.fail(format!("`end` {} is the same as `start` {}; for a deadline, write `due` instead.", end.format("%H:%M"), start.format("%H:%M")));
                None
            }
            (Some(start), Some(end)) => {
                c.fail(format!("`end` {} is before `start` {}", end.format("%H:%M"), start.format("%H:%M")));
                None
            }
            _ => None,
        }
    };

    let color = c.text(obj, "color");
    if let Some(color) = color.as_deref().filter(|s| !(s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit()))) {
        c.fail(format!("`color` \"{color}\" is not a colour like #5A8CF0."));
    }
    let countdown = c.flag(obj, "countdown");
    let remind = obj.get("remind").and_then(|v| {
        let minutes = v.as_u64().and_then(|n| u32::try_from(n).ok());
        if minutes.is_none() {
            c.fail("`remind` must be a whole number of minutes, 0 or more.");
        }
        minutes
    });

    if errors.len() > before {
        return None;
    }
    Some(ScheduleEvent { title: title?, location, notes, when: when?, times: times?, color, countdown, remind })
}

/// An event with a `date`: once, or every day, week, month or year from it.
fn check_dated(obj: &Map<String, Value>, c: &mut EventCheck<'_>) -> Option<When> {
    let date = c.date(obj, "date");
    let Some(v) = obj.get("repeat") else {
        for key in ["until", "every", "skip"].into_iter().filter(|k| obj.contains_key(*k)) {
            c.fail(format!("`{key}` goes with `days`, or with `date` and `repeat`."));
        }
        return date.map(When::Once);
    };
    let repeat = Repeat::deserialize(v).ok();
    if repeat.is_none() {
        c.fail(format!("`repeat` is {}; use daily, weekly, monthly or yearly.", show(v)));
    }
    check_series(obj, c, repeat, Vec::new(), date, "date")
}

fn check_weekly(obj: &Map<String, Value>, c: &mut EventCheck<'_>) -> Option<When> {
    if obj.contains_key("repeat") {
        c.fail("`repeat` goes with `date`; `days` already repeats every week.");
    }
    if !(obj.contains_key("days") && obj.contains_key("from")) {
        c.fail("`days` needs `from`, and `from` and `until` need `days`.");
        return None;
    }
    let mut days = Vec::new();
    match obj.get("days") {
        Some(Value::Array(list)) if !list.is_empty() => {
            for v in list {
                match v.as_str().and_then(weekday) {
                    Some(wd) if !days.contains(&wd) => days.push(wd),
                    Some(_) => {}
                    None => c.fail(format!("`days` has {}; use mon, tue, wed, thu, fri, sat or sun.", show(v))),
                }
            }
        }
        _ => c.fail("`days` must list at least one day, like [\"mon\", \"thu\"]."),
    }
    let from = c.date(obj, "from");
    check_series(obj, c, Some(Repeat::Weekly), days, from, "from")
}

/// What both kinds of repeating event have: how long, how often and when not. `named` is the field `first` came from.
fn check_series(obj: &Map<String, Value>, c: &mut EventCheck<'_>, repeat: Option<Repeat>, days: Vec<Weekday>, first: Option<NaiveDate>, named: &str) -> Option<When> {
    let until = c.date(obj, "until");
    if let (Some(f), Some(u)) = (first, until) {
        if u < f {
            c.fail(format!("`until` {u} is before `{named}` {f}."));
        }
    }
    let every = match obj.get("every") {
        None => Some(1),
        Some(v) => match v.as_u64() {
            Some(n) if (1..=u64::from(u32::MAX)).contains(&n) => Some(n as u32),
            _ => {
                c.fail("`every` must be a whole number, 1 or more.");
                None
            }
        },
    };
    let mut skip = Vec::new();
    match obj.get("skip") {
        None => {}
        Some(Value::Array(list)) => {
            for v in list {
                let parsed = v.as_str().and_then(|s| match s.split_once('/') {
                    Some((a, b)) => parse_date(a).zip(parse_date(b)),
                    None => parse_date(s).map(|d| (d, d)),
                });
                match parsed {
                    Some((a, b)) if b >= a => skip.push((a, b)),
                    Some(_) => c.fail(format!("`skip` {} ends before it starts.", show(v))),
                    None => c.fail(format!("`skip` {} is not a date or a range like 2026-12-21/2027-01-03.", show(v))),
                }
            }
        }
        Some(_) => c.fail("`skip` must be a list, like [\"2026-12-24\", \"2026-12-21/2027-01-03\"]."),
    }
    Some(When::Every(Series { repeat: repeat?, days, first: first?, until, every: every?, skip }))
}

pub fn check_schedule(bytes: &[u8]) -> Result<ScheduleFile, Vec<ScheduleError>> {
    if bytes.len() > MAX_SCHEDULE_BYTES {
        return Err(vec![file_error("The file is larger than 1 MB.")]);
    }
    let Ok(text) = std::str::from_utf8(bytes) else {
        return Err(vec![file_error("The file is not plain text (UTF-8).")]);
    };
    let root: Value = match serde_json::from_str(text.trim_start_matches('\u{feff}')) {
        Ok(v) => v,
        Err(e) => return Err(vec![file_error(format!("This is not valid JSON: {e}"))]),
    };
    let Some(obj) = root.as_object() else {
        return Err(vec![file_error("The file must be one JSON object, starting with {.")]);
    };

    let mut errors = Vec::new();
    for key in obj.keys() {
        if !FILE_FIELDS.contains(&key.as_str()) {
            errors.push(file_error(unknown_field(key, FILE_FIELDS)));
        }
    }
    if obj.get("backlith").and_then(Value::as_u64) != Some(1) {
        errors.push(file_error("`backlith` must be 1."));
    }
    let name = obj.get("name").and_then(Value::as_str).map(str::trim).filter(|n| !n.is_empty()).map(String::from);
    if name.is_none() {
        errors.push(file_error("`name` is missing."));
    }
    let timezone = match obj.get("timezone") {
        None => None,
        Some(v) => match v.as_str().and_then(|s| s.parse::<Tz>().ok()) {
            Some(tz) => Some(tz),
            None => {
                errors.push(file_error(format!("`timezone` {} is not a time zone name like \"Europe/Berlin\".", show(v))));
                None
            }
        },
    };
    let mut events = Vec::new();
    match obj.get("events") {
        Some(Value::Array(list)) if !list.is_empty() => {
            for (i, v) in list.iter().enumerate() {
                if let Some(e) = check_event(i + 1, v, &mut errors) {
                    events.push(e);
                }
            }
        }
        _ => errors.push(file_error("`events` must list at least one event.")),
    }

    if errors.is_empty() {
        Ok(ScheduleFile { name: name.expect("checked"), timezone, events })
    } else {
        Err(errors)
    }
}

/// The days one event falls on within `[from, to]`, before times are added.
pub(crate) fn event_dates(when: &When, from: NaiveDate, to: NaiveDate) -> Vec<NaiveDate> {
    let s = match when {
        When::Once(date) => return vec![*date],
        When::Every(series) => series,
    };
    let monday = |d: NaiveDate| d - Duration::days(i64::from(d.weekday().num_days_from_monday()));
    // A 31st falls on the last day of a shorter month, and a 29 February on the 28th.
    let same_day = |d: &NaiveDate| d.day() == s.first.day().min(d.num_days_in_month().into());
    // How many days, weeks, months or years after the first one `d` is; None if it isn't on such a day.
    let apart = |d: &NaiveDate| match s.repeat {
        Repeat::Daily => Some((*d - s.first).num_days()),
        Repeat::Weekly => {
            let on = if s.days.is_empty() { d.weekday() == s.first.weekday() } else { s.days.contains(&d.weekday()) };
            on.then(|| (monday(*d) - monday(s.first)).num_weeks())
        }
        Repeat::Monthly => same_day(d).then(|| i64::from((d.year() - s.first.year()) * 12 + d.month() as i32 - s.first.month() as i32)),
        Repeat::Yearly => (same_day(d) && d.month() == s.first.month()).then(|| i64::from(d.year() - s.first.year())),
    };
    let end = s.until.unwrap_or(to).min(to);
    s.first
        .max(from)
        .iter_days()
        .take_while(|d| *d <= end)
        .filter(|d| apart(d).is_some_and(|n| n % i64::from(s.every) == 0))
        .filter(|d| !s.skip.iter().any(|(a, b)| a <= d && d <= b))
        .collect()
}

pub fn expand_schedule(file: &ScheduleFile, calendar_id: &str, viewer_tz: Tz, range: &DateRange) -> Vec<Occurrence> {
    let zone = file.timezone.unwrap_or(viewer_tz);
    let mut out: Vec<Occurrence> = file.events.iter().enumerate().flat_map(|(i, ev)| expand_event(i, ev, zone, calendar_id, viewer_tz, range)).collect();
    out.sort_by(|a, b| (a.start, a.end).cmp(&(b.start, b.end)));
    out
}

fn expand_event(index: usize, ev: &ScheduleEvent, zone: Tz, calendar_id: &str, viewer_tz: Tz, range: &DateRange) -> Vec<Occurrence> {
    let window_start = range.from.and_time(NaiveTime::MIN);
    let window_end = range.to.and_time(NaiveTime::MIN);
    // A day either side, for events moved across midnight by a zone change.
    let (from, to) = (range.from - Duration::days(1), range.to + Duration::days(1));
    let mut out = Vec::new();
    for date in event_dates(&ev.when, from, to) {
        let (start, end, all_day) = match ev.times {
            Times::AllDay => (date.and_time(NaiveTime::MIN), (date + Duration::days(1)).and_time(NaiveTime::MIN), true),
            Times::Span { start, end } => (
                resolve(zone, date.and_time(start)).with_timezone(&viewer_tz).naive_local(),
                resolve(zone, date.and_time(end)).with_timezone(&viewer_tz).naive_local(),
                false,
            ),
            Times::Due(due) => {
                let at = resolve(zone, date.and_time(due)).with_timezone(&viewer_tz).naive_local();
                (at, at, false)
            }
        };
        // `start == window_start` keeps a deadline at the window's first midnight.
        if (end > window_start || start == window_start) && start < window_end {
            out.push(Occurrence {
                calendar_id: calendar_id.to_string(),
                title: ev.title.clone(),
                location: ev.location.clone(),
                start,
                end,
                all_day,
                counts_as_busy: true,
                color: ev.color.clone(),
                event: Some(EventRef { index: index as u32, date }),
            });
        }
    }
    out
}

/// The events whose reminder comes due after `after` and no later than `now`.
pub fn due_reminders(file: &ScheduleFile, viewer_tz: Tz, after: NaiveDateTime, now: NaiveDateTime) -> Vec<Occurrence> {
    let zone = file.timezone.unwrap_or(viewer_tz);
    let mut out = Vec::new();
    for (i, ev) in file.events.iter().enumerate() {
        let Some(minutes) = ev.remind else { continue };
        let lead = Duration::minutes(minutes.into());
        let (first, last) = (after + lead, now + lead);
        let range = DateRange { from: first.date(), to: last.date() + Duration::days(1) };
        out.extend(expand_event(i, ev, zone, "", viewer_tz, &range).into_iter().filter(|o| o.start > first && o.start <= last));
    }
    out
}

/// How far ahead a countdown looks.
const COUNTED_DAYS: i64 = 10 * 365;

/// The next day of each event Countdown shows the days left to, as far as it isn't over at `now`.
pub fn counted_down(file: &ScheduleFile, calendar_id: &str, viewer_tz: Tz, now: NaiveDateTime) -> Vec<Occurrence> {
    let zone = file.timezone.unwrap_or(viewer_tz);
    let range = DateRange { from: now.date(), to: now.date() + Duration::days(COUNTED_DAYS) };
    let counts = |ev: &ScheduleEvent| ev.countdown.unwrap_or(matches!((&ev.when, &ev.times), (When::Once(_), Times::Due(_))));
    let next = |(i, ev): (usize, &ScheduleEvent)| {
        // Once a trip or anything else on days in a row has begun, there is nothing left to count to.
        let first = match &ev.when {
            When::Every(s) if s.repeat == Repeat::Daily => Some(ScheduleEvent { when: When::Once(s.first), ..ev.clone() }),
            _ => None,
        };
        expand_event(i, first.as_ref().unwrap_or(ev), zone, calendar_id, viewer_tz, &range).into_iter().find(|o| o.end > now)
    };
    file.events.iter().enumerate().filter(|(_, ev)| counts(ev)).filter_map(next).collect()
}

/// A prompt to paste into any LLM, followed by a timetable.
pub fn llm_prompt() -> String {
    format!(
        "Please turn the timetable that follows this message into a Backlith schedule file.\n\
         \n\
         Write it as one JSON object in the format below. Reply with the JSON only: no explanation and no code fences.\n\
         \n\
         Rules:\n\
         - \"backlith\" is always 1.\n\
         - \"name\" names the calendar, for example \"University timetable, winter 2026/27\".\n\
         - \"timezone\" is the IANA time zone the timetable's times are in, for example \"Europe/Berlin\". Leave it out if you don't know it.\n\
         - A repeating event has \"days\" (mon, tue, wed, thu, fri, sat, sun) and \"from\" and \"until\", the first and last dates it can happen, both included. Add \"every\": 2 for every other week.\n\
         - A one-off event has \"date\" instead. If it repeats every day, week, month or year from that date, add \"repeat\" (daily, weekly, monthly or yearly), and \"until\" if it ends.\n\
         - \"start\" and \"end\" are 24-hour times like 09:30, and \"end\" is after \"start\". An event that runs past midnight is written as two events.\n\
         - For an all-day event, write \"allDay\": true and leave out \"start\" and \"end\".\n\
         - A deadline, such as an assignment or a form to hand in, has \"due\" (a 24-hour time like 23:59) instead of \"start\" and \"end\".\n\
         - \"skip\" lists dates, or ranges like 2026-12-21/2027-01-03, when a repeating event does not happen, such as holidays.\n\
         - \"remind\" is how many minutes before the event Backlith shows a reminder. Add it only if I ask for reminders.\n\
         - An exam, or anything else worth counting the days to, has \"countdown\": true. A deadline is counted down to without it.\n\
         - Dates are written YYYY-MM-DD. Use only the fields the schema allows; \"location\" and \"notes\" are optional. Leave out \"color\" unless I ask for colours.\n\
         \n\
         The JSON Schema:\n\
         {}\n\
         \n\
         An example:\n\
         {}\n",
        SCHEMA.trim(),
        EXAMPLE.trim()
    )
}
