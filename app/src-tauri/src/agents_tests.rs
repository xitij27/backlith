// SPDX-License-Identifier: GPL-3.0-or-later
use std::sync::Arc;

use backlith_core::{validate_layout, CalendarSource, CalendarStyle, SourceKind};
use backlith_sources::MemoryStore;
use tempfile::TempDir;

use super::*;
use crate::desktop::fake::FakeDesktop;

fn at(s: &str) -> NaiveDateTime {
    NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").unwrap()
}

/// A Backlith on the pretend desktop that is set up. It is Wednesday 25 November 2026, 13:40.
fn applied() -> (AppCore, TempDir) {
    let dir = tempfile::tempdir().unwrap();
    let core = AppCore::new(Arc::new(FakeDesktop::new(None)), Arc::new(MemoryStore::default()), dir.path().join("data")).unwrap().with_time_zone(chrono_tz::Europe::Berlin);
    core.save_layout(core.settings().layout).unwrap();
    core.apply_layout().unwrap();
    (core, dir)
}

fn run(core: &AppCore, tool: &str, args: Value) -> Result<String, String> {
    call(core, false, tool, args, at("2026-11-25T13:40"))
}
fn overview_of(core: &AppCore) -> Value {
    serde_json::from_str(&run(core, "get_overview", json!({})).unwrap()).unwrap()
}
fn cards(core: &AppCore, board: usize) -> Vec<Vec<String>> {
    boards(&core.settings().layout).nth(board).unwrap().1.columns.iter().map(|c| c.cards.clone()).collect()
}

#[test]
fn an_agent_can_set_a_week_up_and_read_it_back() {
    let (core, _dir) = applied();
    let laundry = json!({ "title": "Laundry", "date": "2026-11-28", "start": "10:00", "end": "11:00", "repeat": "weekly", "remind": 60 });
    let essay = json!({ "title": "Essay", "date": "2026-11-27", "due": "17:00", "remind": 1440 });
    let said = run(&core, "change_events", json!({ "add": [laundry, essay] })).unwrap();
    assert_eq!(said, "Saved: 2 added, 0 removed. The wallpaper follows within a few seconds.");
    run(&core, "add_board", json!({ "name": "Internship" })).unwrap();
    run(&core, "change_cards", json!({ "board": "internship", "put": [{ "text": "Weekly report", "column": "to do" }] })).unwrap();
    run(&core, "change_calendar", json!({ "days": "14", "style": "dayStacks" })).unwrap();

    let seen = overview_of(&core);
    assert_eq!(seen["now"], "Wednesday 2026-11-25 13:40");
    // Written as they were given, so they can be copied into `remove`.
    assert_eq!(seen["ownEvents"], json!([essay, laundry]));
    assert_eq!(seen["boards"][0], json!({ "name": "Internship", "columns": [{ "name": "To do", "cards": ["Weekly report"] }, { "name": "Doing", "cards": [] }, { "name": "Done", "cards": [] }] }));
    assert_eq!((&seen["calendarLooks"]["days"], &seen["calendarLooks"]["style"]), (&json!("14"), &json!("dayStacks")));
    assert_eq!(seen["comingDays"].as_array().unwrap().len(), 7);
    assert_eq!(seen["comingDays"][2]["events"], json!([{ "title": "Essay", "due": "17:00", "calendar": "My events" }]));
    assert!(core.tick(at("2026-11-25T13:41")).is_some(), "the wallpaper is redrawn");
}

#[test]
fn events_change_all_or_nothing() {
    let (core, _dir) = applied();
    let gym = json!({ "title": "Gym", "date": "2026-11-26", "start": "18:00", "end": "19:00" });
    run(&core, "change_events", json!({ "add": [gym] })).unwrap();
    // A lost answer makes agents send the same call again.
    assert!(run(&core, "change_events", json!({ "add": [gym] })).unwrap().starts_with("Saved: 0 added"));
    let later = json!({ "title": "Gym", "date": "2026-11-26", "start": "19:00", "end": "20:00" });
    for (bad, says) in [
        (json!({ "remove": [gym], "add": [{ "title": "Gym", "date": "2026-11-26", "start": "19:00", "end": "18:00" }] }), "`end` 18:00 is before `start` 19:00"),
        (json!({ "remove": [later] }), "There is no such event to remove"),
        (json!({ "add": [{ "title": "Gym", "date": "2026-11-26", "start": "19:00", "end": "20:00", "room": "Hall 2" }] }), "unknown field `room`"),
        (json!({ "add": [{ "title": "Gym", "date": "tomorrow", "due": "19:00" }] }), "`date` \"tomorrow\" is not a date like 2026-10-19."),
        (json!({ "add": [{ "title": "Gym", "date": "2026-11-26", "due": "19:00", "end": "20:00" }] }), "a deadline has `due` alone"),
        (json!({ "events": [later] }), "unknown field `events`"),
    ] {
        let error = run(&core, "change_events", bad.clone()).unwrap_err();
        assert!(error.contains(says), "{bad} says: {error}");
        assert_eq!(overview_of(&core)["ownEvents"], json!([gym]), "nothing changed by {bad}");
    }
    run(&core, "change_events", json!({ "remove": [gym], "add": [later] })).unwrap();
    assert_eq!(overview_of(&core)["ownEvents"], json!([later]));
}

#[test]
fn one_day_of_a_timetable_can_be_cancelled_and_moved() {
    let (core, _dir) = applied();
    let lecture = json!({ "title": "Databases", "location": "Room A1", "days": ["mon", "thu"], "from": "2026-10-19", "until": "2027-02-12", "start": "10:00", "end": "11:40" });
    run(&core, "add_timetable", json!({ "name": "Winter semester", "events": [lecture] })).unwrap();
    assert_eq!(overview_of(&core)["timetables"], json!([{ "name": "Winter semester", "timeZone": null, "events": [lecture] }]));
    let mut without = lecture.clone();
    without["skip"] = json!(["2026-11-26"]);
    let moved = json!({ "title": "Databases", "location": "Room B2", "date": "2026-11-27", "start": "14:00", "end": "15:40" });
    let said = run(&core, "change_events", json!({ "calendar": "winter semester", "remove": [lecture], "add": [without, moved] })).unwrap();
    assert!(said.starts_with("Saved: 2 added, 1 removed."), "{said}");
    let seen = overview_of(&core);
    assert_eq!((&seen["timetables"][0]["events"], &seen["ownEvents"]), (&json!([without, moved]), &json!([])));
    let on = |day: usize| seen["comingDays"][day]["events"].as_array().unwrap().len();
    assert_eq!((on(1), on(2)), (0, 1), "not on Thursday, but on Friday");
    let error = run(&core, "change_events", json!({ "calendar": "Summer", "add": [moved] })).unwrap_err();
    assert_eq!(error, "There is no timetable called “Summer”. Those that can be changed: Winter semester.");
}

#[test]
fn an_agent_is_told_only_what_isnt_over_and_not_too_much() {
    let (core, _dir) = applied();
    let day = |n: i64| (chrono::NaiveDate::from_ymd_opt(2026, 12, 1).unwrap() + chrono::Duration::days(n)).to_string();
    let mut events: Vec<Value> = (0..320).map(|n| json!({ "title": format!("Talk {n}"), "date": day(n), "due": "10:00" })).collect();
    events.extend([
        json!({ "title": "Old", "date": "2026-11-24", "due": "10:00" }),
        json!({ "title": "Old lecture", "days": ["mon"], "from": "2026-04-13", "until": "2026-07-17", "start": "10:00", "end": "11:00" }),
        json!({ "title": "Lecture", "days": ["mon"], "from": "2026-10-19", "until": "2027-02-12", "start": "10:00", "end": "11:00" }),
        json!({ "title": "Today", "date": "2026-11-25", "due": "09:00" }),
    ]);
    run(&core, "add_timetable", json!({ "name": "Uni", "events": events })).unwrap();
    let uni = &overview_of(&core)["timetables"][0];
    let titles: Vec<&str> = uni["events"].as_array().unwrap().iter().map(|e| e["title"].as_str().unwrap()).collect();
    assert_eq!((titles.len(), &titles[..3], &uni["notListed"]), (300, &["Lecture", "Today", "Talk 0"][..], &json!("22 later events")));
}

#[test]
fn boards_are_placed_beside_the_calendar_until_the_screen_is_full() {
    let (core, _dir) = applied();
    for name in ["Internship", "House", "Studies"] {
        run(&core, "add_board", json!({ "name": name })).unwrap();
        assert_eq!(validate_layout(&core.settings().layout), Ok(()));
    }
    assert_eq!(run(&core, "add_board", json!({ "name": " house " })).unwrap_err(), "There is already a board called “house”.");
    assert!(run(&core, "add_board", json!({ "name": "Hobbies" })).unwrap_err().starts_with("There is no room for it on the screen."));
    let ids: std::collections::HashSet<String> = core.settings().layout.items.iter().map(|i| i.id.clone()).collect();
    assert_eq!(ids.len(), core.settings().layout.items.len(), "every block has its own id");
}

#[test]
fn cards_are_put_where_they_belong_all_or_nothing() {
    let (core, _dir) = applied();
    run(&core, "add_board", json!({ "name": "House" })).unwrap();
    let put = |text: &str, column: &str| json!({ "text": text, "column": column });
    run(&core, "change_cards", json!({ "board": "House", "put": [put("Laundry", "To do"), put("Vacuum", "To do"), put("Bins", "Done")] })).unwrap();
    // Moving one to Done puts it on top; putting one where it is changes nothing.
    run(&core, "change_cards", json!({ "board": "House", "put": [put("laundry", "Done"), put("Vacuum", "To do")] })).unwrap();
    assert_eq!(cards(&core, 0), [vec!["Vacuum"], vec![], vec!["laundry", "Bins"]]);
    for (bad, says) in [
        (json!({ "board": "Home", "put": [put("Dishes", "To do")] }), "There is no board called “Home”. The boards are: House."),
        (json!({ "board": "House", "put": [put("Dishes", "To do"), put("Vacuum", "Doen")] }), "House has no column “Doen”. Its columns are: To do, Doing, Done."),
        (json!({ "board": "House", "remove": ["Vacuum", "Windows"] }), "There is no card “Windows” on House."),
        (json!({ "board": "House", "put": [put(" ", "To do")] }), "A card needs a text."),
    ] {
        assert_eq!(run(&core, "change_cards", bad).unwrap_err(), says);
        assert_eq!(cards(&core, 0), [vec!["Vacuum"], vec![], vec!["laundry", "Bins"]], "nothing changed");
    }
    run(&core, "change_cards", json!({ "board": "House", "remove": ["Vacuum"], "put": [put("Vacuum the stairs", "Doing")] })).unwrap();
    assert_eq!(cards(&core, 0)[..2], [vec![], vec!["Vacuum the stairs"]]);
}

#[test]
fn a_board_that_is_one_list_has_no_card_done() {
    let (core, _dir) = applied();
    run(&core, "add_board", json!({ "name": "House" })).unwrap();
    let mut layout = core.settings().layout;
    for item in &mut layout.items {
        if let ItemKind::Board(board) = &mut item.item {
            board.columns.truncate(1);
        }
    }
    core.save_layout(layout).unwrap();
    let put = |text: &str| json!({ "text": text, "column": "To do" });
    run(&core, "change_cards", json!({ "board": "House", "put": [put("Laundry"), put("Vacuum")] })).unwrap();
    assert_eq!(cards(&core, 0), [vec!["Laundry", "Vacuum"]], "in the order given, not the newest first as in Done");
}

#[test]
fn the_calendars_look_changes_only_as_asked() {
    let (core, _dir) = applied();
    let look = || calendar_settings(&core.settings().layout);
    let before = look();
    run(&core, "change_calendar", json!({ "days": 3, "showWeekend": false })).unwrap();
    assert_eq!(look(), CalendarToolSettings { week: WeekOptions { mode: WeekMode::Next7Days, days: 3, show_weekend: false, ..before.week.clone() }, ..before.clone() });
    run(&core, "change_calendar", json!({ "days": "week", "style": "skyline", "dayStartHour": 6 })).unwrap();
    assert_eq!((look().week.mode, look().style, look().day_start_hour), (WeekMode::ThisWeek, CalendarStyle::Skyline, 6));
    for (bad, says) in [(json!({ "days": "40" }), "from 1 to 31"), (json!({ "style": "grid" }), "expected one of `timeGrid`"), (json!({ "dayStartHour": 23 }), "The day must start before it ends."), (json!({ "colour": "red" }), "no setting called `colour`")] {
        let error = run(&core, "change_calendar", bad).unwrap_err();
        assert!(error.contains(says), "{error}");
    }
    assert_eq!(look().day_start_hour, 6);
}

#[test]
fn without_the_calendar_on_the_wallpaper_events_are_kept_and_the_agent_is_told() {
    let (core, _dir) = applied();
    assert_eq!(overview_of(&core)["calendarOnWallpaper"], true);
    let mut layout = core.settings().layout;
    layout.items.retain(|i| !matches!(i.item, ItemKind::Calendar(_)));
    core.save_layout(layout).unwrap();
    let gym = json!({ "title": "Gym", "date": "2026-11-26", "start": "18:00", "end": "19:00" });
    let said = run(&core, "change_events", json!({ "add": [gym] })).unwrap();
    assert!(said.starts_with("Saved: 1 added, 0 removed. It won't show on the wallpaper"), "{said}");
    assert!(run(&core, "change_calendar", json!({ "style": "skyline" })).unwrap_err().contains("add it back in Backlith's planner"));
    let seen = overview_of(&core);
    assert_eq!((&seen["calendarOnWallpaper"], &seen["ownEvents"]), (&json!(false), &json!([gym])));
    assert_eq!(seen["comingDays"][1]["events"][0]["title"], "Gym");
    // A board needs no calendar, and the wallpaper is drawn without one.
    assert!(run(&core, "add_board", json!({ "name": "House" })).unwrap().ends_with("The wallpaper follows within a few seconds."));
    assert!(core.tick(at("2026-11-25T13:41")).is_some());
}

#[test]
fn a_note_is_added_once_and_then_rewritten() {
    let (core, _dir) = applied();
    let note = |heading: &str, text: &str| run(&core, "write_note", json!({ "heading": heading, "text": text })).unwrap();
    assert!(note("Shopping", "Oat milk").starts_with("Added the note “Shopping”. The wallpaper follows"));
    assert!(note(" shopping ", "Oat milk\nEggs").starts_with("Rewrote the note “shopping”."));
    assert!(run(&core, "write_note", json!({ "text": "Sleep" })).unwrap().starts_with("Added the note without a heading."));
    assert_eq!(overview_of(&core)["notes"], json!([{ "heading": "Shopping", "text": "Oat milk\nEggs" }, { "heading": "", "text": "Sleep" }]));
    assert_eq!(validate_layout(&core.settings().layout), Ok(()));
    assert!(core.tick(at("2026-11-25T13:41")).is_some(), "the wallpaper is redrawn");
}

#[test]
fn a_countdown_and_what_it_counts_to_can_be_put_up_together() {
    let (core, _dir) = applied();
    assert!(run(&core, "add_component", json!({ "kind": "countdown" })).unwrap().starts_with("Added it."));
    assert!(run(&core, "add_component", json!({ "kind": "countdown" })).unwrap().starts_with("It is there already."));
    assert!(run(&core, "add_component", json!({ "kind": "upNext" })).is_ok());
    assert_eq!(run(&core, "add_component", json!({ "kind": "weather" })).unwrap_err(), "`kind` is “weather”; use upNext or countdown.");
    let exam = json!({ "title": "Exam", "date": "2027-02-12", "start": "09:00", "end": "11:00", "countdown": true });
    run(&core, "change_events", json!({ "add": [exam] })).unwrap();
    let seen = overview_of(&core);
    assert_eq!((&seen["ownEvents"], &seen["countdownOnWallpaper"], &seen["upNextOnWallpaper"]), (&json!([exam]), &json!(true), &json!(true)));
    let drawn = core.render_input(at("2026-11-25T13:40")).unwrap();
    assert_eq!((drawn.counted.len(), drawn.counted[0].in_days), (1, 79));
}

#[test]
fn a_timetable_becomes_a_calendar_and_is_replaced_only_when_asked() {
    let (core, _dir) = applied();
    let lectures = |start: &str| json!({ "name": "Winter semester", "events": [{ "title": "Databases", "days": ["mon", "thu"], "from": "2026-10-19", "until": "2027-02-12", "skip": ["2026-12-21/2027-01-03"], "start": start, "end": "11:40", "location": "A1" }] });
    let said = run(&core, "add_timetable", lectures("10:00")).unwrap();
    assert!(said.starts_with("Added the calendar “Winter semester”, with"), "{said}");
    assert!(run(&core, "add_timetable", lectures("09:00")).unwrap_err().contains("\"replace\": true"));
    assert_eq!(run(&core, "add_timetable", json!({ "name": "Bad", "events": [{ "title": "Lab", "days": ["monday"], "from": "2026-10-19", "until": "2027-02-12", "start": "10:00", "end": "11:00" }] })).unwrap_err(), "Event 1 (Lab): `days` has \"monday\"; use mon, tue, wed, thu, fri, sat or sun.");
    let mut again = lectures("09:00");
    again["replace"] = true.into();
    run(&core, "add_timetable", again).unwrap();
    assert_eq!(core.settings().calendars.len(), 1);
    assert_eq!(overview_of(&core)["comingDays"][1]["events"][0], json!({ "title": "Databases", "start": "09:00", "end": "11:40", "calendar": "Winter semester" }));
}

#[test]
fn nothing_changes_while_the_planner_is_open_or_before_the_first_apply() {
    let (core, _dir) = applied();
    let add = json!({ "add": [{ "title": "Gym", "date": "2026-11-26", "due": "18:00" }] });
    assert!(call(&core, true, "change_events", add.clone(), at("2026-11-25T13:40")).unwrap_err().contains("Ask the user to close that window"));
    assert!(core.planned_events().is_empty());
    assert!(call(&core, true, "get_overview", json!({}), at("2026-11-25T13:40")).is_ok(), "reading is fine");
    core.pause().unwrap();
    assert!(run(&core, "change_events", add.clone()).unwrap().ends_with("Backlith is paused, so the wallpaper won't show it until the user resumes Backlith."));

    let dir = tempfile::tempdir().unwrap();
    let fresh = AppCore::new(Arc::new(FakeDesktop::new(None)), Arc::new(MemoryStore::default()), dir.path().join("data")).unwrap();
    assert!(run(&fresh, "change_events", add).unwrap_err().contains("Put it on my desktop"));
}

#[test]
fn an_agent_never_sees_a_calendar_link() {
    let dir = tempfile::tempdir().unwrap();
    let secrets = Arc::new(MemoryStore::default());
    backlith_sources::SecretStore::set(&*secrets, &backlith_core::secret_key("work"), "https://calendar.example.com/private-abc123/basic.ics").unwrap();
    let data = dir.path().join("data");
    let mut settings = AppCore::new(Arc::new(FakeDesktop::new(None)), secrets.clone(), data.clone()).unwrap().settings();
    settings.calendars.push(CalendarSource { id: "work".into(), name: "Work".into(), color: "#5A8CF0".into(), enabled: true, kind: SourceKind::Link });
    backlith_core::save_json(&data.join("settings.json"), &settings).unwrap();
    let core = AppCore::new(Arc::new(FakeDesktop::new(None)), secrets, data).unwrap();
    let seen = run(&core, "get_overview", json!({ "days": 31 })).unwrap();
    assert!(seen.contains("\"Work\"") && !seen.contains("http") && !seen.contains("abc123"), "{seen}");
}

// ---------- MCP ----------

fn ask_server(message: Value) -> Option<Value> {
    answer(&message.to_string(), |tool, args| if args["fail"] == true { Err("no".into()) } else { Ok(format!("{tool} ran")) })
}

#[test]
fn apps_that_open_with_a_handshake_are_answered_in_their_own_version() {
    let hello = |version: &str| ask_server(json!({ "jsonrpc": "2.0", "id": 0, "method": "initialize", "params": { "protocolVersion": version, "capabilities": {}, "clientInfo": { "name": "test", "version": "1" } } })).unwrap();
    assert_eq!(hello("2025-06-18")["result"]["protocolVersion"], "2025-06-18");
    assert_eq!(hello("1999-01-01")["result"]["protocolVersion"], "2025-11-25");
    assert_eq!(hello("2025-06-18")["result"]["serverInfo"]["name"], "backlith");
    assert_eq!(ask_server(json!({ "jsonrpc": "2.0", "method": "notifications/initialized" })), None, "a notification gets no answer");
    assert_eq!(answer("not json", |_, _| unreachable!()), None);
    assert_eq!(ask_server(json!({ "jsonrpc": "2.0", "id": "p", "method": "ping" })).unwrap()["id"], "p");
}

#[test]
fn apps_that_name_the_version_in_each_request_are_answered_without_a_handshake() {
    let request = |method: &str, version: &str, mut params: Value| {
        params["_meta"] = json!({ "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {} });
        ask_server(json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params })).unwrap()
    };
    let found = &request("server/discover", "2026-07-28", json!({}))["result"];
    assert_eq!((&found["supportedVersions"], &found["resultType"], &found["cacheScope"]), (&json!(["2026-07-28"]), &json!("complete"), &json!("public")));
    let refused = &request("server/discover", "2030-01-01", json!({}))["error"];
    assert_eq!((&refused["code"], &refused["data"]), (&json!(-32022), &json!({ "supported": ["2026-07-28"], "requested": "2030-01-01" })));
    let ran = &request("tools/call", "2026-07-28", json!({ "name": "get_overview", "arguments": {} }))["result"];
    assert_eq!((&ran["content"][0]["text"], &ran["isError"], &ran["resultType"]), (&json!("get_overview ran"), &json!(false), &json!("complete")));
    assert_eq!(ran.get("cacheScope"), None, "what is in a calendar is not for caching");
}

#[test]
fn a_tool_that_fails_tells_the_agent_and_an_unknown_one_is_refused() {
    let call = |name: &str| ask_server(json!({ "jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { "name": name, "arguments": { "fail": true } } })).unwrap();
    assert_eq!((&call("add_board")["result"]["isError"], &call("add_board")["result"]["content"][0]["text"]), (&json!(true), &json!("no")));
    assert_eq!(call("format_disk")["error"]["code"], -32602);
    assert_eq!(ask_server(json!({ "jsonrpc": "2.0", "id": 1, "method": "resources/list" })).unwrap()["error"]["code"], -32601);
}

/// Every tool offered is one that runs, and its schema keeps to keywords every agent's model takes.
#[test]
fn every_tool_offered_exists() {
    let (core, _dir) = applied();
    fn plain(schema: &Value) -> bool {
        const KEYWORDS: [&str; 10] = ["type", "properties", "required", "additionalProperties", "description", "enum", "items", "minimum", "maximum", "title"];
        schema.as_object().is_none_or(|o| o.iter().all(|(k, v)| if k == "properties" { v.as_object().unwrap().values().all(plain) } else { KEYWORDS.contains(&k.as_str()) && (k != "items" || plain(v)) }))
    }
    for tool in tools().as_array().unwrap() {
        let name = tool["name"].as_str().unwrap();
        let error = run(&core, name, json!({ "no such field": 1 })).unwrap_err();
        assert!(!error.contains("no tool called"), "{name}: {error}");
        assert_eq!(tool["inputSchema"]["type"], "object");
        assert!(plain(&tool["inputSchema"]), "{name}");
        assert!(tool["description"].as_str().unwrap().len() > 40);
        // Some agents' apps don't ask the user before a tool that only reads or adds.
        let (reads, adds) = (tool["annotations"]["readOnlyHint"] == true, tool["annotations"]["destructiveHint"] == false);
        assert_eq!((reads, adds), (name == "get_overview", matches!(name, "add_board" | "add_component")), "{name}");
    }
}
