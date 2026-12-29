// SPDX-License-Identifier: GPL-3.0-or-later
//! A calendar file becomes events of Backlith's own format that draw the same.
use backlith_core::{expand_schedule, ics_to_schedule, read_ics, same_days, DateRange, Repeat, ScheduleEvent, ScheduleFile, Times, When};
use chrono::{Duration, NaiveDate};

const BERLIN: chrono_tz::Tz = chrono_tz::Europe::Berlin;

fn d(s: &str) -> NaiveDate {
    NaiveDate::parse_from_str(s, "%Y-%m-%d").unwrap()
}
/// A Wednesday.
fn today() -> NaiveDate {
    d("2026-11-25")
}
fn calendar(events: &[String]) -> String {
    format!("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n{}END:VCALENDAR\r\n", events.concat())
}
/// A `VEVENT` with these lines and a UID of its own.
fn event(uid: usize, title: &str, lines: &[&str]) -> String {
    format!("BEGIN:VEVENT\r\nUID:{uid}\r\nSUMMARY:{title}\r\n{}\r\nEND:VEVENT\r\n", lines.join("\r\n"))
}
/// Converted, after making sure that it draws the same as the file for two and a half years.
fn converted(text: &str) -> Vec<ScheduleEvent> {
    let events = ics_to_schedule(text, BERLIN, today()).unwrap();
    let range = DateRange { from: today() - Duration::days(60), to: today() + Duration::days(900) };
    let file = ScheduleFile { name: "x".into(), timezone: Some(BERLIN), events: events.clone() };
    let (before, after) = (read_ics(text, "c", BERLIN, &range).unwrap(), expand_schedule(&file, "c", BERLIN, &range));
    assert!(same_days(&before, &after, &range), "{text}\n{} times became {} with {} events, such as {:#?}", before.len(), after.len(), events.len(), whens(&events[..events.len().min(4)]));
    events
}
/// When an event is, in one line.
fn when(e: &ScheduleEvent) -> String {
    let times = match &e.times {
        Times::AllDay => "all day".to_string(),
        Times::Span { start, end } => format!("{}-{}", start.format("%H:%M"), end.format("%H:%M")),
        Times::Due(due) => format!("due {}", due.format("%H:%M")),
    };
    let days = match &e.when {
        When::Once(date) => date.to_string(),
        When::Every(s) => {
            let on: Vec<String> = s.days.iter().map(ToString::to_string).collect();
            let skip: Vec<String> = s.skip.iter().map(|(a, _)| a.format("%d.%m").to_string()).collect();
            format!("{:?}/{} {} {}..{} -[{}]", s.repeat, s.every, on.join("+"), s.first, s.until.map(|u| u.to_string()).unwrap_or_default(), skip.join(" "))
        }
    };
    format!("{} {days} {times}", e.title)
}
fn whens(events: &[ScheduleEvent]) -> Vec<String> {
    events.iter().map(when).collect()
}

#[test]
fn lectures_written_out_one_by_one_become_one_lecture() {
    // As university calendars export them: Mondays and Thursdays, without the holidays.
    let lectures: Vec<String> = (0..16)
        .flat_map(|week| [week * 7, week * 7 + 3])
        .map(|n| d("2026-10-19") + Duration::days(n))
        .filter(|day| !(d("2026-12-21")..=d("2027-01-03")).contains(day))
        .enumerate()
        .map(|(i, day)| event(i, "Databases", &[&format!("DTSTART;TZID=Europe/Berlin:{}T100000", day.format("%Y%m%d")), &format!("DTEND;TZID=Europe/Berlin:{}T114000", day.format("%Y%m%d")), "LOCATION:Room A1", "DESCRIPTION:Bring the book"]))
        .collect();
    let events = converted(&calendar(&lectures));
    assert_eq!(whens(&events), ["Databases Weekly/1 Mon+Thu 2026-10-19..2027-02-04 -[21.12 24.12 28.12 31.12] 10:00-11:40"]);
    assert_eq!((events[0].location.as_deref(), events[0].notes.as_deref()), (Some("Room A1"), Some("Bring the book")));
}

#[test]
fn a_repeating_event_keeps_its_exceptions() {
    let events = converted(include_str!("fixtures/weekly_with_exdate_and_override.ics"));
    assert_eq!(whens(&events), ["Team meeting Weekly/1 Mon 2026-11-02.. -[16.11 23.11] 10:00-11:00", "Team meeting (moved) 2026-11-23 14:00-15:00"]);
}

#[test]
fn what_goes_past_midnight_is_written_day_by_day() {
    let night = event(1, "Night shift", &["DTSTART;TZID=Europe/Berlin:20261127T220000", "DTEND;TZID=Europe/Berlin:20261128T060000", "RRULE:FREQ=WEEKLY;COUNT=4"]);
    let conference = event(2, "Conference", &["DTSTART;TZID=Europe/Berlin:20261207T090000", "DTEND;TZID=Europe/Berlin:20261209T170000"]);
    let party = event(3, "Party", &["DTSTART;TZID=Europe/Berlin:20261205T200000", "DTEND;TZID=Europe/Berlin:20261206T000000"]);
    assert_eq!(whens(&converted(&calendar(&[night, conference, party]))), [
        "Night shift Weekly/1 Fri 2026-11-27..2026-12-18 -[] 22:00-23:59",
        "Night shift Weekly/1 Sat 2026-11-28..2026-12-19 -[] 00:00-06:00",
        "Conference 2026-12-07 09:00-23:59",
        "Conference 2026-12-08 00:00-23:59",
        "Conference 2026-12-09 00:00-17:00",
        "Party 2026-12-05 20:00-23:59",
    ]);
}

#[test]
fn trips_birthdays_and_deadlines() {
    let rome = event(1, "Rome", &["DTSTART;VALUE=DATE:20261204", "DTEND;VALUE=DATE:20261209"]);
    let birthday = event(2, "Mia", &["DTSTART;VALUE=DATE:20040503", "RRULE:FREQ=YEARLY"]);
    let essay = event(3, "Essay", &["DTSTART;TZID=Europe/Berlin:20261218T235900", "DTEND;TZID=Europe/Berlin:20261218T235900"]);
    let rent = event(4, "Rent", &["DTSTART;VALUE=DATE:20260131", "RRULE:FREQ=MONTHLY;BYMONTHDAY=-1"]);
    assert_eq!(whens(&converted(&calendar(&[rome, birthday, essay, rent]))), [
        "Rome Daily/1  2026-12-04..2026-12-08 -[] all day",
        "Mia Yearly/1  2026-05-03.. -[] all day",
        "Essay 2026-12-18 due 23:59",
        "Rent Monthly/1  2026-01-31.. -[] all day",
    ]);
}

#[test]
fn what_no_event_can_say_is_written_out() {
    let jour_fixe = event(1, "Jour fixe", &["DTSTART;TZID=Europe/Berlin:20261109T100000", "DTEND;TZID=Europe/Berlin:20261109T110000", "RRULE:FREQ=MONTHLY;BYDAY=2MO"]);
    // In New York the clocks change on other days, so for some weeks it is an hour later in Berlin.
    let call = event(2, "Call", &["DTSTART;TZID=America/New_York:20260105T090000", "DTEND;TZID=America/New_York:20260105T100000", "RRULE:FREQ=WEEKLY"]);
    let events = converted(&calendar(&[jour_fixe, call]));
    let of = |title: &str| events.iter().filter(|e| e.title == title).collect::<Vec<_>>();
    assert_eq!(of("Jour fixe").len(), 37, "for three years");
    assert!(of("Jour fixe").iter().all(|e| matches!(e.when, When::Once(_))));
    let main = of("Call").into_iter().find(|e| matches!(&e.when, When::Every(s) if s.repeat == Repeat::Weekly && s.until.is_none())).unwrap();
    assert!(when(main).ends_with("15:00-16:00"), "{}", when(main));
}

#[test]
fn it_draws_the_same_however_it_repeats() {
    let mut uid = 0;
    for rule in ["DAILY", "DAILY;INTERVAL=3", "DAILY;INTERVAL=14", "WEEKLY", "WEEKLY;BYDAY=MO,WE,FR", "WEEKLY;INTERVAL=2;BYDAY=TU,TH", "WEEKLY;INTERVAL=5", "MONTHLY", "MONTHLY;INTERVAL=2", "MONTHLY;BYDAY=-1FR", "MONTHLY;BYMONTHDAY=1,15", "YEARLY", "YEARLY;INTERVAL=2"] {
        for end in ["", ";COUNT=1", ";COUNT=2", ";COUNT=9", ";UNTIL=20270315T120000Z"] {
            for (start, finish) in [("20261026T100000", "20261026T113000"), ("20260831T220000", "20260901T013000"), ("20250228T000000", "20250228T000000"), ("20260929T233000", "20261002T000000")] {
                for exdate in ["", "EXDATE;TZID=Europe/Berlin:20261130T100000,20261202T100000"] {
                    for zone in ["Europe/Berlin", "America/New_York"] {
                        uid += 1;
                        let (start, finish, rule) = (format!("DTSTART;TZID={zone}:{start}"), format!("DTEND;TZID={zone}:{finish}"), format!("RRULE:FREQ={rule}{end}"));
                        let lines: Vec<&str> = [start.as_str(), finish.as_str(), rule.as_str(), exdate].into_iter().filter(|l| !l.is_empty()).collect();
                        converted(&calendar(&[event(uid, "It", &lines)]));
                    }
                }
            }
        }
    }
}

#[test]
fn something_twice_at_the_same_time_stays_twice() {
    let twice: Vec<String> = [1, 2].map(|uid| event(uid, "Lab", &["DTSTART;TZID=Europe/Berlin:20261126T100000", "DTEND;TZID=Europe/Berlin:20261126T110000"])).into();
    assert_eq!(converted(&calendar(&twice)).len(), 2);
    let range = DateRange { from: today(), to: d("2026-12-01") };
    let read = |events: &[String]| read_ics(&calendar(events), "c", BERLIN, &range).unwrap();
    assert!(!same_days(&read(&twice), &read(&twice[..1]), &range));
}
