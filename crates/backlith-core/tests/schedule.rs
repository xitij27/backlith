// SPDX-License-Identifier: GPL-3.0-or-later
use backlith_core::{check_schedule, counted_down, due_reminders, expand_schedule, llm_prompt, DateRange, MAX_SCHEDULE_BYTES};
use chrono::{NaiveDate, NaiveDateTime};
use serde_json::{json, Value};

const SCHEMA: &str = include_str!("../../../schemas/schedule-v1.json");
const EXAMPLE: &str = include_str!("../../../schemas/schedule-v1.example.json");

fn errors(v: Value) -> Vec<String> {
    match check_schedule(v.to_string().as_bytes()) {
        Ok(_) => panic!("expected errors for {v}"),
        Err(e) => e.iter().map(ToString::to_string).collect(),
    }
}
/// A file with one event, built from the given fields.
fn one(event: Value) -> Value {
    json!({ "backlith": 1, "name": "Test", "events": [event] })
}
fn gym(extra: Value) -> Value {
    let mut e = json!({ "title": "Gym", "days": ["mon"], "from": "2026-10-19", "until": "2026-12-18", "start": "18:00", "end": "19:00" });
    for (k, v) in extra.as_object().unwrap() {
        if v.is_null() {
            e.as_object_mut().unwrap().remove(k);
        } else {
            e[k] = v.clone();
        }
    }
    one(e)
}
fn schema_accepts(v: &Value) -> bool {
    let schema: Value = serde_json::from_str(SCHEMA).unwrap();
    jsonschema::validator_for(&schema).unwrap().is_valid(v)
}
fn d(s: &str) -> NaiveDate {
    NaiveDate::parse_from_str(s, "%Y-%m-%d").unwrap()
}
fn at(s: &str) -> NaiveDateTime {
    NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").unwrap()
}

#[test]
fn the_spec_example_passes_both_checkers() {
    assert!(check_schedule(EXAMPLE.as_bytes()).is_ok(), "{:?}", check_schedule(EXAMPLE.as_bytes()).err());
    assert!(schema_accepts(&serde_json::from_str(EXAMPLE).unwrap()));
}

#[test]
fn schema_and_checker_reject_the_same_things() {
    for bad in [gym(json!({ "strat": "18:00" })), gym(json!({ "date": "2026-10-19" })), gym(json!({ "allDay": true })), gym(json!({ "due": "17:00" }))] {
        assert!(!schema_accepts(&bad), "schema let through {bad}");
        assert!(check_schedule(bad.to_string().as_bytes()).is_err(), "checker let through {bad}");
    }
}

#[test]
fn end_before_start() {
    let file = json!({ "backlith": 1, "name": "Uni", "events": [
        { "title": "Lecture", "date": "2026-11-24", "start": "10:00", "end": "11:00" },
        { "title": "Seminar", "date": "2026-11-24", "start": "12:00", "end": "13:00" },
        { "title": "Databases lab", "date": "2026-11-24", "start": "10:00", "end": "09:00" }
    ]});
    assert_eq!(errors(file), vec!["Event 3 (Databases lab): `end` 09:00 is before `start` 10:00"]);
}

#[test]
fn unknown_field_suggests() {
    let file = json!({ "backlith": 1, "name": "Uni", "events": [
        { "title": "Lecture", "date": "2026-11-24", "start": "10:00", "end": "11:00" },
        { "title": "Lab", "date": "2026-11-24", "strat": "10:00", "start": "10:00", "end": "11:00" }
    ]});
    assert_eq!(errors(file), vec!["Event 2 (Lab): unknown field `strat`; did you mean `start`?"]);
}

#[test]
fn unknown_field_no_hint() {
    assert_eq!(errors(gym(json!({ "priority": 1 }))), vec!["Event 1 (Gym): unknown field `priority`."]);
    // Spelt the British way, it is told the format's.
    assert_eq!(errors(gym(json!({ "colour": "#E06C9F" }))), vec!["Event 1 (Gym): unknown field `colour`; did you mean `color`?"]);
}

#[test]
fn wrong_day_name() {
    assert_eq!(
        errors(gym(json!({ "days": ["monday"] }))),
        vec!["Event 1 (Gym): `days` has \"monday\"; use mon, tue, wed, thu, fri, sat or sun."]
    );
}

#[test]
fn date_and_days_together() {
    assert_eq!(
        errors(gym(json!({ "date": "2026-10-19" }))),
        vec!["Event 1 (Gym): use either `date` or `days` with `from` and `until`, not both."]
    );
}

#[test]
fn neither_date_nor_days() {
    assert_eq!(
        errors(gym(json!({ "days": null, "from": null, "until": null }))),
        vec!["Event 1 (Gym): needs either `date`, or `days` with `from` and `until`."]
    );
}

#[test]
fn bad_date() {
    assert_eq!(errors(gym(json!({ "from": "19.10.2026" }))), vec!["Event 1 (Gym): `from` \"19.10.2026\" is not a date like 2026-10-19."]);
}

#[test]
fn bad_time() {
    assert_eq!(errors(gym(json!({ "start": "10am" }))), vec!["Event 1 (Gym): `start` \"10am\" is not a time like 09:30."]);
}

#[test]
fn until_before_from() {
    assert_eq!(errors(gym(json!({ "until": "2026-10-01" }))), vec!["Event 1 (Gym): `until` 2026-10-01 is before `from` 2026-10-19."]);
}

#[test]
fn all_day_with_times() {
    assert_eq!(errors(gym(json!({ "allDay": true }))), vec!["Event 1 (Gym): an `allDay` event has no `start`, `end` or `due`."]);
}

#[test]
fn missing_times() {
    assert_eq!(errors(gym(json!({ "start": null, "end": null }))), vec!["Event 1 (Gym): needs `start` and `end`, `due` for a deadline, or `allDay`: true."]);
}

#[test]
fn a_deadline_is_a_moment() {
    let essay = one(json!({ "title": "Essay", "date": "2026-11-27", "due": "17:00" }));
    assert!(schema_accepts(&essay));
    let file = check_schedule(essay.to_string().as_bytes()).unwrap();
    let r = DateRange { from: d("2026-11-23"), to: d("2026-11-30") };
    let v = expand_schedule(&file, "uni", chrono_tz::Europe::Berlin, &r);
    assert_eq!((v[0].start, v[0].end, v[0].all_day), (at("2026-11-27T17:00"), at("2026-11-27T17:00"), false));
    // One at the window's first midnight still shows.
    let midnight = one(json!({ "title": "Form", "date": "2026-11-23", "due": "00:00" }));
    assert_eq!(expand_schedule(&check_schedule(midnight.to_string().as_bytes()).unwrap(), "uni", chrono_tz::Europe::Berlin, &r).len(), 1);
}

#[test]
fn a_deadline_has_due_alone() {
    assert_eq!(errors(gym(json!({ "due": "17:00" }))), vec!["Event 1 (Gym): a deadline has `due` alone, without `start` or `end`."]);
    assert_eq!(errors(gym(json!({ "start": null, "end": null, "due": "5pm" }))), vec!["Event 1 (Gym): `due` \"5pm\" is not a time like 09:30."]);
    assert_eq!(errors(gym(json!({ "end": "18:00" }))), vec!["Event 1 (Gym): `end` 18:00 is the same as `start` 18:00; for a deadline, write `due` instead."]);
}

#[test]
fn bad_skip() {
    assert_eq!(
        errors(gym(json!({ "skip": ["Christmas"] }))),
        vec!["Event 1 (Gym): `skip` \"Christmas\" is not a date or a range like 2026-12-21/2027-01-03."]
    );
}

#[test]
fn bad_every() {
    assert_eq!(errors(gym(json!({ "every": 0 }))), vec!["Event 1 (Gym): `every` must be a whole number, 1 or more."]);
    assert_eq!(errors(gym(json!({ "every": 1.5 }))), vec!["Event 1 (Gym): `every` must be a whole number, 1 or more."]);
}

#[test]
fn a_colour_of_its_own() {
    let red = gym(json!({ "color": "#e06C9F" }));
    assert!(schema_accepts(&red));
    let file = check_schedule(red.to_string().as_bytes()).unwrap();
    let v = expand_schedule(&file, "x", chrono_tz::Europe::Berlin, &DateRange { from: d("2026-11-23"), to: d("2026-11-24") });
    assert_eq!(v[0].color.as_deref(), Some("#e06C9F"));
    for bad in ["red", "#FFF", "#12345G", "5A8CF0#"] {
        assert!(!schema_accepts(&gym(json!({ "color": bad }))));
        assert_eq!(errors(gym(json!({ "color": bad }))), vec![format!("Event 1 (Gym): `color` \"{bad}\" is not a colour like #5A8CF0.")]);
    }
}

#[test]
fn a_deadline_or_an_event_that_says_so_is_counted_down_to() {
    let on = |now: &str, event: Value| {
        assert!(schema_accepts(&one(event.clone())), "{event}");
        let file = check_schedule(one(event).to_string().as_bytes()).unwrap();
        counted_down(&file, "c", chrono_tz::Europe::Berlin, at(now)).iter().map(|o| o.start.format("%Y-%m-%dT%H:%M").to_string()).collect::<Vec<_>>().join(" ")
    };
    let essay = json!({ "title": "Essay", "date": "2026-12-18", "due": "17:00" });
    assert_eq!(on("2026-11-25T10:00", essay.clone()), "2026-12-18T17:00", "a deadline by itself");
    assert_eq!(on("2026-12-18T16:59", essay.clone()), "2026-12-18T17:00");
    assert_eq!(on("2026-12-18T17:00", essay), "", "over");
    assert_eq!(on("2026-11-25T10:00", json!({ "title": "Essay", "date": "2026-12-18", "due": "17:00", "countdown": false })), "");
    // One that comes back is a chore, and an event is only what is on.
    assert_eq!(on("2026-11-25T10:00", json!({ "title": "Bins", "date": "2026-11-26", "due": "08:00", "repeat": "weekly" })), "");
    assert_eq!(on("2026-11-25T10:00", json!({ "title": "Exam", "date": "2027-02-12", "start": "09:00", "end": "11:00" })), "");
    assert_eq!(on("2026-11-25T10:00", json!({ "title": "Exam", "date": "2027-02-12", "start": "09:00", "end": "11:00", "countdown": true })), "2027-02-12T09:00");
    // A birthday counts to the next one, and a trip to its first day.
    assert_eq!(on("2026-11-25T10:00", json!({ "title": "Mia", "date": "2004-05-03", "repeat": "yearly", "allDay": true, "countdown": true })), "2027-05-03T00:00");
    let rome = json!({ "title": "Rome", "date": "2026-12-04", "repeat": "daily", "until": "2026-12-08", "allDay": true, "countdown": true });
    assert_eq!(on("2026-11-25T10:00", rome.clone()), "2026-12-04T00:00");
    assert_eq!(on("2026-12-04T10:00", rome.clone()), "2026-12-04T00:00");
    assert_eq!(on("2026-12-05T10:00", rome), "");
    let wrong = gym(json!({ "countdown": "yes" }));
    assert!(!schema_accepts(&wrong));
    assert_eq!(errors(wrong), vec!["Event 1 (Gym): `countdown` must be true or false."]);
}

#[test]
fn missing_title() {
    assert_eq!(errors(one(json!({ "date": "2026-11-24", "start": "10:00", "end": "11:00" }))), vec!["Event 1: `title` is missing."]);
}

#[test]
fn file_level_errors() {
    assert_eq!(errors(json!({ "backlith": 2, "name": "X", "events": [{ "title": "A", "date": "2026-11-24", "allDay": true }] })), vec!["`backlith` must be 1."]);
    assert_eq!(errors(json!({ "backlith": 1, "events": [{ "title": "A", "date": "2026-11-24", "allDay": true }] })), vec!["`name` is missing."]);
    assert_eq!(errors(json!({ "backlith": 1, "name": "X", "events": [] })), vec!["`events` must list at least one event."]);
    assert_eq!(
        errors(json!({ "backlith": 1, "name": "X", "timezone": "Mars/Base", "events": [{ "title": "A", "date": "2026-11-24", "allDay": true }] })),
        vec!["`timezone` \"Mars/Base\" is not a time zone name like \"Europe/Berlin\"."]
    );
}

#[test]
fn not_json() {
    let e = check_schedule(b"{ backlith: 1 }").unwrap_err();
    assert_eq!(e.len(), 1);
    assert!(e[0].to_string().starts_with("This is not valid JSON: "), "{}", e[0]);
}

#[test]
fn too_big() {
    let big = vec![b' '; MAX_SCHEDULE_BYTES + 1];
    let e: Vec<String> = check_schedule(&big).unwrap_err().iter().map(ToString::to_string).collect();
    assert_eq!(e, vec!["The file is larger than 1 MB."]);
}

#[test]
fn all_errors_at_once() {
    let file = json!({ "backlith": 1, "name": "Uni", "events": [
        { "title": "A", "date": "24.11.2026", "start": "10:00", "end": "11:00" },
        { "title": "B", "date": "2026-11-24", "start": "10:00", "end": "11:00", "room": "1" },
        { "title": "C", "date": "2026-11-24", "start": "11:00", "end": "10:00" }
    ]});
    assert_eq!(
        errors(file),
        vec![
            "Event 1 (A): `date` \"24.11.2026\" is not a date like 2026-10-19.",
            "Event 2 (B): unknown field `room`.",
            "Event 3 (C): `end` 10:00 is before `start` 11:00",
        ]
    );
}

#[test]
fn expands_weekly_with_skip_and_every() {
    let file = check_schedule(EXAMPLE.as_bytes()).unwrap();
    let r = DateRange { from: d("2026-12-14"), to: d("2027-01-11") };
    let starts: Vec<_> = expand_schedule(&file, "uni", chrono_tz::Europe::Berlin, &r).into_iter().map(|o| o.start).collect();
    assert_eq!(starts, vec![at("2026-12-14T10:00"), at("2026-12-17T10:00"), at("2027-01-04T10:00"), at("2027-01-07T10:00")]);

    let fortnightly = gym(json!({ "every": 2, "until": "2026-11-30" }));
    let file = check_schedule(fortnightly.to_string().as_bytes()).unwrap();
    let r = DateRange { from: d("2026-10-19"), to: d("2026-11-23") };
    let starts: Vec<_> = expand_schedule(&file, "gym", chrono_tz::Europe::Berlin, &r).into_iter().map(|o| o.start).collect();
    assert_eq!(starts, vec![at("2026-10-19T18:00"), at("2026-11-02T18:00"), at("2026-11-16T18:00")]);
}

#[test]
fn file_zone_converts_to_viewer() {
    let file = check_schedule(EXAMPLE.as_bytes()).unwrap();
    let r = DateRange { from: d("2027-02-18"), to: d("2027-02-19") };
    let v = expand_schedule(&file, "uni", chrono_tz::Europe::London, &r);
    assert_eq!(v.len(), 1);
    assert_eq!((v[0].start, v[0].end), (at("2027-02-18T08:00"), at("2027-02-18T10:00")));
    assert_eq!(v[0].title, "Exam: Databases");
}

#[test]
fn all_day_events_stay_on_their_date() {
    let file = check_schedule(one(json!({ "title": "Holiday", "date": "2026-12-24", "allDay": true })).to_string().as_bytes()).unwrap();
    let r = DateRange { from: d("2026-12-21"), to: d("2026-12-28") };
    let v = expand_schedule(&file, "h", chrono_tz::Pacific::Auckland, &r);
    assert!(v[0].all_day);
    assert_eq!((v[0].start, v[0].end), (at("2026-12-24T00:00"), at("2026-12-25T00:00")));
}

/// The dates of one event within `[from, to)`, as `MM-DD`.
fn dates(event: Value, from: &str, to: &str) -> String {
    let file = check_schedule(one(event).to_string().as_bytes()).unwrap();
    let v = expand_schedule(&file, "mine", chrono_tz::Europe::Berlin, &DateRange { from: d(from), to: d(to) });
    v.iter().map(|o| o.start.format("%m-%d").to_string()).collect::<Vec<_>>().join(" ")
}

#[test]
fn repeats_every_day_week_or_month_from_its_date() {
    let from = |date: &str, repeat: &str| json!({ "title": "Laundry", "date": date, "repeat": repeat, "start": "18:00", "end": "19:00" });
    assert_eq!(dates(from("2026-11-25", "daily"), "2026-11-23", "2026-11-28"), "11-25 11-26 11-27", "not before its first day");
    assert_eq!(dates(from("2026-11-04", "weekly"), "2026-11-23", "2026-12-07"), "11-25 12-02");
    assert_eq!(dates(from("2026-01-31", "monthly"), "2027-01-01", "2027-05-01"), "01-31 02-28 03-31 04-30", "a 31st falls on a short month's last day");
    let mut ends = from("2026-11-25", "daily");
    ends["until"] = "2026-11-26".into();
    assert_eq!(dates(ends, "2026-11-23", "2026-11-30"), "11-25 11-26");
}

#[test]
fn every_kind_of_repeat_can_be_every_other_one_and_leave_days_out() {
    let from = |date: &str, repeat: &str, more: Value| {
        let mut e = json!({ "title": "Laundry", "date": date, "repeat": repeat, "every": 2, "start": "18:00", "end": "19:00" });
        e.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
        e
    };
    assert_eq!(dates(from("2026-11-24", "daily", json!({ "skip": ["2026-11-28"] })), "2026-11-23", "2026-12-04"), "11-24 11-26 11-30 12-02");
    assert_eq!(dates(from("2026-11-25", "weekly", json!({ "skip": ["2026-12-20/2026-12-24"] })), "2026-11-23", "2027-01-11"), "11-25 12-09 01-06");
    assert_eq!(dates(from("2026-08-31", "monthly", json!({})), "2026-08-01", "2027-03-01"), "08-31 10-31 12-31 02-28");
    assert_eq!(dates(from("2024-02-29", "yearly", json!({})), "2026-01-01", "2028-12-31"), "02-28 02-29", "a 29 February falls on the 28th in other years");
    // Weekdays without a last day go on for good.
    let gym = json!({ "title": "Gym", "days": ["mon", "fri"], "from": "2026-11-26", "start": "18:00", "end": "19:00" });
    assert_eq!(dates(gym, "2036-11-24", "2036-12-01"), "11-24 11-28");
}

#[test]
fn an_occurrence_says_which_event_it_is_and_on_which_of_its_days() {
    let file = check_schedule(EXAMPLE.as_bytes()).unwrap();
    // Late on a Sunday evening in California it is Monday morning in Berlin, where the lecture is.
    let v = expand_schedule(&file, "uni", chrono_tz::America::Los_Angeles, &DateRange { from: d("2027-02-07"), to: d("2027-02-19") });
    let of = |i: usize| (v[i].start, v[i].event.clone().map(|e| (e.index, e.date)));
    assert_eq!(of(0), (at("2027-02-08T01:00"), Some((0, d("2027-02-08")))));
    assert_eq!(v.last().unwrap().event.clone().map(|e| (e.index, e.date)), Some((1, d("2027-02-18"))));
    let late = one(json!({ "title": "Late", "date": "2027-02-08", "start": "02:00", "end": "03:00" }));
    let late = check_schedule(json!({ "backlith": 1, "name": "x", "timezone": "Europe/Berlin", "events": late["events"] }).to_string().as_bytes()).unwrap();
    let v = expand_schedule(&late, "uni", chrono_tz::America::Los_Angeles, &DateRange { from: d("2027-02-07"), to: d("2027-02-08") });
    assert_eq!((v[0].start, v[0].event.as_ref().unwrap().date), (at("2027-02-07T17:00"), d("2027-02-08")), "the day it is on in its own zone");
}

#[test]
fn schema_and_checker_agree_on_repeat_and_remind() {
    let rent = |extra: Value| {
        let mut e = json!({ "title": "Rent", "date": "2026-11-01", "due": "12:00" });
        e.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        one(e)
    };
    for good in [
        rent(json!({ "repeat": "monthly" })),
        rent(json!({ "repeat": "monthly", "until": "2027-03-01", "remind": 0 })),
        rent(json!({ "repeat": "yearly", "every": 2, "skip": ["2027-11-01"] })),
        gym(json!({ "until": null })),
    ] {
        assert!(schema_accepts(&good) && check_schedule(good.to_string().as_bytes()).is_ok(), "{good}");
    }
    for (bad, message) in [
        (rent(json!({ "repeat": "hourly" })), "Event 1 (Rent): `repeat` is \"hourly\"; use daily, weekly, monthly or yearly."),
        (rent(json!({ "until": "2027-03-01" })), "Event 1 (Rent): `until` goes with `days`, or with `date` and `repeat`."),
        (rent(json!({ "every": 2 })), "Event 1 (Rent): `every` goes with `days`, or with `date` and `repeat`."),
        (rent(json!({ "skip": ["2026-11-08"] })), "Event 1 (Rent): `skip` goes with `days`, or with `date` and `repeat`."),
        (gym(json!({ "from": null })), "Event 1 (Gym): `days` needs `from`, and `from` and `until` need `days`."),
        (rent(json!({ "remind": -5 })), "Event 1 (Rent): `remind` must be a whole number of minutes, 0 or more."),
        (gym(json!({ "repeat": "daily" })), "Event 1 (Gym): `repeat` goes with `date`; `days` already repeats every week."),
    ] {
        assert!(!schema_accepts(&bad), "schema let through {bad}");
        assert_eq!(errors(bad), vec![message]);
    }
    assert_eq!(errors(rent(json!({ "repeat": "monthly", "until": "2026-10-01" }))), vec!["Event 1 (Rent): `until` 2026-10-01 is before `date` 2026-11-01."]);
}

#[test]
fn a_reminder_comes_due_once_its_lead_time_before_each_repeat() {
    let file = json!({ "backlith": 1, "name": "Mine", "events": [
        { "title": "Laundry", "date": "2026-11-07", "repeat": "weekly", "start": "10:00", "end": "11:00", "remind": 1440 },
        { "title": "Call", "date": "2026-11-27", "due": "10:00", "remind": 0 },
        { "title": "Quiet", "date": "2026-11-27", "due": "10:00" }
    ]});
    let file = check_schedule(file.to_string().as_bytes()).unwrap();
    let due = |after: &str, now: &str| {
        due_reminders(&file, chrono_tz::Europe::Berlin, at(after), at(now)).iter().map(|o| format!("{} {}", o.title, o.start.format("%d %H:%M"))).collect::<Vec<_>>()
    };
    // Friday 27 November, 10:00: the day before Saturday's laundry, and the call itself.
    assert_eq!(due("2026-11-27T09:59", "2026-11-27T10:00"), ["Laundry 28 10:00", "Call 27 10:00"]);
    assert!(due("2026-11-27T09:58", "2026-11-27T09:59").is_empty(), "not early");
    assert!(due("2026-11-27T10:00", "2026-11-27T10:01").is_empty(), "not twice");
}

#[test]
fn prompt_carries_schema_and_example() {
    let p = llm_prompt();
    assert!(p.contains(SCHEMA.trim()));
    assert!(p.contains("\"backlith\": 1"));
}
