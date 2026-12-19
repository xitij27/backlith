// SPDX-License-Identifier: GPL-3.0-or-later
use std::sync::Arc;

use backlith_core::{load_json, plan_icons, secret_key, Base, ItemKind, LayoutError, UndoRecord};
use backlith_sources::{MemoryStore, SecretStore};
use chrono::{Duration, NaiveDateTime};
use httpmock::prelude::*;
use tempfile::TempDir;

use super::*;
use crate::desktop::fake::FakeDesktop;

const WEEKLY: &str = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:w\r\nDTSTART;TZID=Europe/Berlin:20261102T100000\r\nDTEND;TZID=Europe/Berlin:20261102T110000\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:Weekly\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
const EXAMPLE: &str = include_str!("../../../schemas/schedule-v1.example.json");

fn at(s: &str) -> NaiveDateTime {
    NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").unwrap()
}

struct Env {
    core: AppCore,
    desktop: Arc<FakeDesktop>,
    secrets: Arc<MemoryStore>,
    dir: TempDir,
}

fn env() -> Env {
    let dir = tempfile::tempdir().unwrap();
    let wallpaper = dir.path().join("old-wallpaper.jpg");
    std::fs::write(&wallpaper, b"not really a jpeg").unwrap();
    let desktop = Arc::new(FakeDesktop::new(Some(wallpaper.display().to_string())));
    let secrets = Arc::new(MemoryStore::default());
    let core = AppCore::new(desktop.clone(), secrets.clone(), dir.path().join("data")).unwrap().with_time_zone(chrono_tz::Europe::Berlin);
    Env { core, desktop, secrets, dir }
}

fn positions(d: &FakeDesktop) -> Vec<(String, backlith_core::PointPx)> {
    let mut v: Vec<_> = d.list_icons().unwrap().into_iter().map(|i| (i.id, i.position)).collect();
    v.sort();
    v
}

fn applied(e: &Env) {
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    e.core.save_layout(state.settings.layout).unwrap();
    e.core.apply_layout().unwrap();
}

/// What a picture drawn now would be drawn from.
fn drawn(e: &Env) -> RenderInput {
    e.core.render_input(at("2026-11-25T13:40")).unwrap()
}

async fn calendar_server() -> MockServer {
    let server = MockServer::start_async().await;
    server
        .mock_async(|when, then| {
            when.method(GET).path("/cal.ics");
            then.status(200).body(WEEKLY);
        })
        .await;
    server
}

#[test]
fn first_run_proposes_a_layout_that_fits_every_icon() {
    let e = env();
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    assert!(state.first_run && e.core.is_first_run());
    assert_eq!(state.icons.len(), 12);
    assert!(plan_icons(&state.settings.layout, &state.icons, &state.work_area, &state.grid).overflow.is_empty());
}

#[test]
fn first_run_keeps_a_copy_of_the_wallpaper() {
    let e = env();
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    let Base::Image { path } = state.settings.layout.base else { panic!("expected an image base") };
    assert!(path.starts_with(&e.dir.path().join("data").join("base").display().to_string()), "{path}");
    assert_eq!(std::fs::read(&path).unwrap(), b"not really a jpeg");
}

#[test]
fn save_layout_refuses_bad_layouts() {
    let e = env();
    let mut layout = e.core.planner_state(at("2026-11-25T13:40")).unwrap().settings.layout;
    let cal = layout.items.iter().find(|i| matches!(i.item, ItemKind::Calendar(_))).unwrap().clone();
    layout.items.push(backlith_core::LayoutItem { id: "second".into(), ..cal });
    assert_eq!(e.core.save_layout(layout), Err(LayoutError::TwoCalendars.to_string()));
}

#[test]
fn apply_takes_the_undo_record_only_once() {
    let e = env();
    let original = positions(&e.desktop);
    applied(&e);
    assert_ne!(positions(&e.desktop), original);
    e.desktop.move_icons(&[("C:\\Users\\me\\Desktop\\Music".into(), backlith_core::PointPx { x: 1500, y: 500 })]).unwrap();
    e.core.apply_layout().unwrap();
    let record: UndoRecord = load_json(&e.dir.path().join("data").join("undo.json")).unwrap().unwrap();
    let mut kept = record.icons.clone();
    kept.sort();
    assert_eq!(kept, original);
    assert!(record.wallpaper.unwrap().ends_with("old-wallpaper.jpg"));
}

#[test]
fn apply_turns_off_auto_arrange_and_grid_alignment() {
    let e = env();
    assert!(e.desktop.auto_arrange().unwrap());
    assert!(e.desktop.align_to_grid().unwrap());
    applied(&e);
    assert!(!e.desktop.auto_arrange().unwrap());
    // Otherwise Windows snaps icons onto the zone's label (first real run).
    assert!(!e.desktop.align_to_grid().unwrap());
    assert!(!e.core.is_first_run());
}

#[test]
fn put_icons_back_restores_positions() {
    let e = env();
    let original = positions(&e.desktop);
    applied(&e);
    assert!(!e.desktop.auto_arrange().unwrap() && !e.desktop.align_to_grid().unwrap());
    e.core.put_icons_back().unwrap();
    assert_eq!(positions(&e.desktop), original);
    // The settings Apply turned off come back too (found by the uninstall test).
    assert!(e.desktop.align_to_grid().unwrap() && e.desktop.auto_arrange().unwrap());
}

#[test]
fn an_undo_record_from_before_the_settings_were_kept_still_loads() {
    let old = r#"{"version":1,"icons":[],"wallpaper":null,"takenAt":"2026-12-02T07:12:56"}"#;
    let record: UndoRecord = serde_json::from_str(old).unwrap();
    assert_eq!((record.auto_arrange, record.align_to_grid), (None, None));
}

#[test]
fn restore_wallpaper_puts_the_old_one_back() {
    let e = env();
    assert!(e.core.restore_wallpaper().is_err(), "nothing to restore before the first apply");
    applied(&e);
    e.desktop.set_wallpaper(std::path::Path::new("/tmp/backlith-wallpaper-a.png")).unwrap();
    e.core.restore_wallpaper().unwrap();
    assert!(e.desktop.current_wallpaper().unwrap().unwrap().ends_with("old-wallpaper.jpg"));
}

#[tokio::test]
async fn add_link_keeps_the_url_out_of_settings() {
    let e = env();
    let server = calendar_server().await;
    let url = server.url("/cal.ics");
    let status = e.core.add_link("Work".into(), "#F5B65C".into(), url.clone()).await.unwrap();
    assert!(status.ok);
    assert_eq!(status.event_count, 8);
    let settings = std::fs::read_to_string(e.dir.path().join("data").join("settings.json")).unwrap();
    assert!(!settings.contains("http"), "{settings}");
    assert_eq!(e.secrets.get(&secret_key(&status.id)).unwrap(), Some(url));
}

#[tokio::test]
async fn add_link_refuses_what_is_not_a_link() {
    let e = env();
    let err = e.core.add_link("Work".into(), "#F5B65C".into(), "my calendar".into()).await.unwrap_err();
    assert_eq!(err, "That doesn't look like a calendar link. It should start with https:// or webcal://.");
}

#[test]
fn upload_reports_schedule_errors() {
    let e = env();
    let bad = r#"{ "backlith": 1, "name": "Gym", "events": [ { "title": "Gym", "date": "2026-11-24", "start": "10am", "end": "11:00" } ] }"#;
    assert_eq!(
        e.core.upload("gym.json".into(), bad.as_bytes().to_vec(), false),
        Err(UploadError::Invalid { errors: vec!["Event 1 (Gym): `start` \"10am\" is not a time like 09:30.".into()] })
    );
}

#[test]
fn upload_same_name_needs_replace() {
    let e = env();
    e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), false).unwrap();
    assert_eq!(
        e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), false),
        Err(UploadError::Exists { name: "University timetable, winter 2026/27".into() })
    );
    e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), true).unwrap();
    assert_eq!(e.core.planner_state(at("2026-11-25T13:40")).unwrap().settings.calendars.len(), 1);
}

#[test]
fn upload_rejects_other_files() {
    let e = env();
    assert_eq!(
        e.core.upload("timetable.pdf".into(), b"%PDF-1.7".to_vec(), false),
        Err(UploadError::Invalid { errors: vec!["Use a .json schedule or an .ics calendar file.".into()] })
    );
    assert_eq!(
        e.core.upload("cal.ics".into(), b"<html>Sign in</html>".to_vec(), false),
        Err(UploadError::Invalid { errors: vec!["This file is not a calendar.".into()] })
    );
}

#[test]
fn uploaded_schedule_shows_in_the_week() {
    let e = env();
    e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), false).unwrap();
    let week = e.core.planner_state(at("2026-11-25T13:40")).unwrap().week;
    let lectures = week.days.iter().flat_map(|d| &d.events).filter(|ev| ev.title == "Machine Learning (lecture)").count();
    assert_eq!(lectures, 2, "Monday 23 and Thursday 26 November");
}

#[test]
fn switched_off_sources_leave_the_week() {
    let e = env();
    let status = e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), false).unwrap();
    e.core.update_source(status.id.clone(), "Uni".into(), "#4FBF9F".into(), false).unwrap();
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    assert!(state.week.days.iter().all(|d| d.booked_minutes == 0));
    assert_eq!(state.settings.calendars[0].name, "Uni");
}

#[tokio::test]
async fn remove_source_deletes_its_secret() {
    let e = env();
    let server = calendar_server().await;
    let status = e.core.add_link("Work".into(), "#F5B65C".into(), server.url("/cal.ics")).await.unwrap();
    e.core.remove_source(status.id.clone()).unwrap();
    assert_eq!(e.secrets.get(&secret_key(&status.id)).unwrap(), None);
    assert!(e.core.planner_state(at("2026-11-25T13:40")).unwrap().settings.calendars.is_empty());
}

#[tokio::test]
async fn sources_report_since_when() {
    let e = env();
    let server = MockServer::start_async().await;
    let good = server
        .mock_async(|when, then| {
            when.method(GET).path("/cal.ics");
            then.status(200).body(WEEKLY);
        })
        .await;
    let status = e.core.add_link("Work".into(), "#F5B65C".into(), server.url("/cal.ics")).await.unwrap();
    good.delete_async().await;
    server
        .mock_async(|when, then| {
            when.method(GET).path("/cal.ics");
            then.status(500);
        })
        .await;
    e.core.refresh_links(at("2026-11-25T10:20")).await;
    e.core.refresh_links(at("2026-11-25T10:35")).await;
    let state = e.core.planner_state(at("2026-11-25T10:40")).unwrap();
    let s = state.sources.iter().find(|s| s.id == status.id).unwrap();
    assert!(!s.ok);
    assert_eq!(s.message.as_deref(), Some("unreachable since 10:20"));
    assert!(state.week.days.iter().flat_map(|d| &d.events).any(|ev| ev.title == "Weekly"), "events kept from the cache");
}

#[test]
fn tick_redraws_when_dirty_then_waits() {
    let e = env();
    let now = at("2026-11-25T13:40");
    applied(&e);
    assert!(e.core.tick(now).is_some());
    assert!(e.core.tick(now + Duration::minutes(1)).is_none());
    e.core.mark_dirty();
    assert!(e.core.tick(now + Duration::minutes(2)).is_some());
    assert!(e.core.toggle_pause());
    e.core.mark_dirty();
    assert!(e.core.tick(now + Duration::minutes(3)).is_none());
    assert!(!e.core.toggle_pause());
    assert!(e.core.tick(now + Duration::minutes(4)).is_some());
}

#[test]
fn a_timed_redraw_is_skipped_when_the_picture_would_be_the_same() {
    let e = env();
    // Before 7 am the time grid has no now line, so nothing drawn changes with the clock.
    let now = at("2026-11-25T03:00");
    applied(&e);
    let input = e.core.tick(now).unwrap();
    e.core.show_picture(input, b"one".to_vec()).unwrap();
    assert!(e.core.tick(now + Duration::minutes(5)).is_none(), "same picture: no redraw");
    e.core.mark_dirty();
    assert!(e.core.tick(now + Duration::minutes(6)).is_some(), "a change always redraws");
    assert!(e.core.tick(at("2026-11-25T08:00")).is_some(), "the now line moved onto the grid");
}

#[test]
fn preview_week_uses_the_given_settings_without_saving() {
    let e = env();
    e.core.upload("uni.json".into(), EXAMPLE.as_bytes().to_vec(), false).unwrap();
    let tool = backlith_core::CalendarToolSettings {
        week: backlith_core::WeekOptions { show_weekend: false, ..Default::default() },
        ..Default::default()
    };
    let week = e.core.preview_week(at("2026-11-25T13:40"), tool, 0);
    assert_eq!(week.days.len(), 5);
    assert_eq!(e.core.planner_state(at("2026-11-25T13:40")).unwrap().week.days.len(), 7, "settings unchanged");
}

#[test]
fn no_redraw_before_the_first_apply() {
    // Until then the user's own wallpaper must stay, so the undo record keeps it.
    let e = env();
    assert!(e.core.tick(at("2026-11-25T13:40")).is_none());
    applied(&e);
    assert!(e.core.tick(at("2026-11-25T13:41")).is_some());
}

#[test]
fn restoring_the_wallpaper_stays_paused_after_a_restart() {
    let e = env();
    applied(&e);
    e.core.restore_wallpaper().unwrap();
    let again = AppCore::new(e.desktop.clone(), e.secrets.clone(), e.dir.path().join("data")).unwrap();
    assert!(again.planner_state(at("2026-11-25T13:40")).unwrap().settings.paused);
    assert!(again.tick(at("2026-11-25T13:40")).is_none());
}

#[test]
fn restore_uses_the_saved_copy_when_the_original_is_gone() {
    let e = env();
    applied(&e);
    std::fs::remove_file(e.dir.path().join("old-wallpaper.jpg")).unwrap();
    e.core.restore_wallpaper().unwrap();
    let now_set = e.desktop.current_wallpaper().unwrap().unwrap();
    assert!(now_set.starts_with(&e.dir.path().join("data").join("base").display().to_string()), "{now_set}");
}

#[test]
fn a_damaged_settings_file_starts_fresh_and_is_kept_aside() {
    let dir = tempfile::tempdir().unwrap();
    let data = dir.path().join("data");
    std::fs::create_dir_all(&data).unwrap();
    std::fs::write(data.join("settings.json"), "{ \"version\": 1, \"layo").unwrap();
    let core = AppCore::new(Arc::new(FakeDesktop::new(None)), Arc::new(MemoryStore::default()), data.clone()).unwrap();
    assert!(core.is_first_run());
    let kept = std::fs::read_dir(&data).unwrap().filter_map(|e| e.ok()).any(|e| e.file_name().to_string_lossy().starts_with("settings.json.damaged"));
    assert!(kept, "the damaged file is kept for the user");
}

#[test]
fn an_unreadable_calendar_file_says_so_plainly() {
    let e = env();
    let broken = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:x\r\n";
    assert_eq!(
        e.core.upload("cal.ics".into(), broken.as_bytes().to_vec(), false),
        Err(UploadError::Invalid { errors: vec!["This calendar file could not be read.".into()] })
    );
}

#[test]
fn pictures_alternate_files_and_identical_ones_are_not_set_again() {
    let e = env();
    applied(&e);
    assert_eq!(e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap(), WallpaperOutcome::Set);
    let first = e.desktop.current_wallpaper().unwrap().unwrap();
    assert!(first.ends_with("wallpaper-a.png"), "{first}");
    assert_eq!(e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap(), WallpaperOutcome::Unchanged);
    assert_eq!(e.core.show_picture(drawn(&e), b"two".to_vec()).unwrap(), WallpaperOutcome::Set);
    let second = e.desktop.current_wallpaper().unwrap().unwrap();
    assert!(second.ends_with("wallpaper-b.png"), "{second}");
    assert_eq!(std::fs::read(&second).unwrap(), b"two");
}

#[test]
fn a_wallpaper_replaced_by_someone_else_pauses_backlith() {
    let e = env();
    applied(&e);
    e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap();
    e.desktop.set_wallpaper(std::path::Path::new("/tmp/spotlight.jpg")).unwrap();
    assert_eq!(e.core.show_picture(drawn(&e), b"two".to_vec()).unwrap(), WallpaperOutcome::Replaced);
    assert!(e.core.planner_state(at("2026-11-25T13:40")).unwrap().settings.paused);
    assert_eq!(e.desktop.current_wallpaper().unwrap().as_deref(), Some("/tmp/spotlight.jpg"));
    // Resuming takes the wallpaper back, even with the same picture.
    assert!(!e.core.toggle_pause());
    assert_eq!(e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap(), WallpaperOutcome::Set);
}

#[test]
fn restoring_then_resuming_draws_again() {
    let e = env();
    applied(&e);
    e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap();
    e.core.restore_wallpaper().unwrap();
    assert!(!e.core.toggle_pause());
    assert_eq!(e.core.show_picture(drawn(&e), b"one".to_vec()).unwrap(), WallpaperOutcome::Set);
}

#[test]
fn icons_go_back_into_zones_only_after_apply() {
    let e = env();
    e.desktop.set_auto_arrange(false).unwrap();
    e.desktop.move_icons(&[("C:\\Users\\me\\Desktop\\Notes.txt".into(), backlith_core::PointPx { x: 1500, y: 700 })]).unwrap();
    assert!(e.core.keep_icons_in_zones().unwrap().moves.is_empty(), "nothing moves before the first Apply");
    applied(&e);
    let placed = positions(&e.desktop);
    e.desktop.move_icons(&[("C:\\Users\\me\\Desktop\\Notes.txt".into(), backlith_core::PointPx { x: 1500, y: 700 })]).unwrap();
    assert_eq!(e.core.keep_icons_in_zones().unwrap().moves.len(), 1);
    assert_eq!(positions(&e.desktop), placed);
    // Once the user turns grid alignment back on, Backlith stops fighting it.
    e.desktop.set_align_to_grid(true).unwrap();
    e.desktop.move_icons(&[("C:\\Users\\me\\Desktop\\Notes.txt".into(), backlith_core::PointPx { x: 1500, y: 700 })]).unwrap();
    assert!(e.core.keep_icons_in_zones().unwrap().moves.is_empty());
}

#[tokio::test]
async fn a_change_wakes_the_timer_at_once() {
    let e = env();
    applied(&e);
    let start = std::time::Instant::now();
    e.core.wait_for_change(std::time::Duration::from_secs(10)).await;
    assert!(start.elapsed() < std::time::Duration::from_secs(1), "Apply should wake the timer");
    let start = std::time::Instant::now();
    e.core.wait_for_change(std::time::Duration::from_millis(200)).await;
    assert!(start.elapsed() >= std::time::Duration::from_millis(200), "nothing changed, so it waits");
}

#[test]
fn overflow_notices_name_the_zone_and_count() {
    let e = env();
    let zone = |id: &str, n: usize| ZoneOverflow { zone_id: id.into(), icon_ids: (0..n).map(|i| format!("icon-{i}")).collect() };
    assert_eq!(e.core.overflow_notice(&[]), None);
    assert_eq!(e.core.overflow_notice(&[zone("zone-1", 3)]).as_deref(), Some("3 icons don't fit in Shortcuts"));
    assert_eq!(e.core.overflow_notice(&[zone("zone-1", 1)]).as_deref(), Some("1 icon doesn't fit in Shortcuts"));
}

#[test]
fn after_an_explorer_restart_backlith_takes_back_what_apply_changed() {
    let e = env();
    applied(&e);
    let placed = positions(&e.desktop);
    // A killed Explorer reloads its last saved state: grid alignment on, icons where they were.
    e.desktop.set_align_to_grid(true).unwrap();
    e.desktop.move_icons(&[("C:\\Users\\me\\Desktop\\Notes.txt".into(), backlith_core::PointPx { x: 1500, y: 700 })]).unwrap();
    assert!(e.core.keep_icons_in_zones().unwrap().moves.is_empty(), "an ordinary change doesn't fight the user");
    e.core.after_explorer_restart().unwrap();
    assert!(!e.desktop.align_to_grid().unwrap());
    assert_eq!(positions(&e.desktop), placed);
}

#[test]
fn an_explorer_restart_changes_nothing_before_apply_or_while_paused() {
    let e = env();
    e.core.after_explorer_restart().unwrap();
    assert!(e.desktop.align_to_grid().unwrap() && e.desktop.auto_arrange().unwrap());
    applied(&e);
    e.desktop.set_align_to_grid(true).unwrap();
    e.core.toggle_pause();
    e.core.after_explorer_restart().unwrap();
    assert!(e.desktop.align_to_grid().unwrap());
}

#[test]
fn start_at_sign_in_follows_the_setting() {
    let e = env();
    e.core.sync_start_at_sign_in().unwrap();
    assert_eq!(e.desktop.starts_at_sign_in(), Some(true), "on by default");
    e.core.set_start_at_sign_in(false).unwrap();
    assert_eq!(e.desktop.starts_at_sign_in(), Some(false));
    assert!(!e.core.planner_state(at("2026-11-25T13:40")).unwrap().settings.start_at_sign_in);
    // Kept across restarts.
    let again = AppCore::new(e.desktop.clone(), e.secrets.clone(), e.dir.path().join("data")).unwrap();
    again.sync_start_at_sign_in().unwrap();
    assert_eq!(e.desktop.starts_at_sign_in(), Some(false));
}

#[test]
fn a_base_picture_is_checked_and_kept_in_base() {
    let e = env();
    let png = [&b"\x89PNG\r\n\x1a\n"[..], &[0u8; 32]].concat();
    let path = e.core.save_base_picture("png", &png).unwrap();
    assert!(path.starts_with(e.dir.path().join("data").join("base")), "{}", path.display());
    assert_eq!(std::fs::read(&path).unwrap(), png);
    assert!(e.core.save_base_picture("png", b"<html>not a picture</html>").is_err(), "the bytes must be a picture");
    assert!(e.core.save_base_picture("exe", &png).is_err(), "only picture types");
    assert!(e.core.save_base_picture("jpg", b"\xFF\xD8\xFF\xE0rest").is_ok());
    let huge = [&b"BM"[..], &vec![0u8; 50 * 1024 * 1024]].concat();
    assert!(e.core.save_base_picture("bmp", &huge).is_err(), "over 50 MB");
}

#[test]
fn recent_pictures_are_the_newest_three_in_base() {
    let e = env();
    let old = e.dir.path().join("data").join("base").join("old-wallpaper.jpg");
    assert_eq!(e.core.recent_pictures(3), vec![old.clone()], "the first run's copy of the old wallpaper");
    let png = [&b"\x89PNG\r\n\x1a\n"[..], &[0u8; 8]].concat();
    let mut saved = Vec::new();
    for _ in 0..4 {
        saved.push(e.core.save_base_picture("png", &png).unwrap());
        // Distinct names and modified times.
        std::thread::sleep(std::time::Duration::from_millis(20));
    }
    saved.reverse();
    assert_eq!(e.core.recent_pictures(3), saved[..3].to_vec());
    assert_eq!(e.core.recent_pictures(10).last(), Some(&old));
}

#[test]
fn forget_links_deletes_every_link_from_the_password_store() {
    let e = env();
    e.secrets.set(&backlith_core::secret_key("a"), "https://example.com/a.ics").unwrap();
    {
        let mut state = e.core.lock();
        state.settings.calendars.push(CalendarSource { id: "a".into(), name: "A".into(), color: "#5A8CF0".into(), enabled: true, kind: SourceKind::Link });
    }
    e.core.forget_links().unwrap();
    assert_eq!(e.secrets.get(&backlith_core::secret_key("a")).unwrap(), None);
}

fn planned(title: &str, date: &str, start: &str, end: &str) -> PlannedEvent {
    PlannedEvent { title: title.into(), date: date.into(), start: start.into(), end: end.into() }
}

#[test]
fn planned_events_make_one_my_events_calendar_shown_in_the_week() {
    let e = env();
    e.core.save_planned_events(vec![planned("Gym", "2026-11-26", "18:00", "19:00"), planned("Call", "2026-11-24", "09:00", "09:30")]).unwrap();
    e.core.save_planned_events(vec![planned("Gym", "2026-11-26", "18:00", "19:30")]).unwrap();
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    assert_eq!(state.settings.calendars.iter().filter(|s| s.name == "My events").count(), 1);
    assert_eq!(e.core.planned_events(), vec![planned("Gym", "2026-11-26", "18:00", "19:30")]);
    let gym = state.week.days.iter().flat_map(|d| &d.events).find(|ev| ev.title == "Gym").unwrap();
    assert_eq!((gym.start_minute, gym.end_minute), (18 * 60, 19 * 60 + 30));
}

#[test]
fn planned_events_are_sorted_and_checked() {
    let e = env();
    e.core.save_planned_events(vec![planned("B", "2026-11-26", "10:00", "11:00"), planned("A", "2026-11-24", "09:00", "09:30")]).unwrap();
    assert_eq!(e.core.planned_events().iter().map(|p| p.title.as_str()).collect::<Vec<_>>(), ["A", "B"]);
    let err = e.core.save_planned_events(vec![planned("Late", "2026-11-26", "11:00", "10:00")]).unwrap_err();
    assert!(err.contains("`end` 10:00 is before `start` 11:00"), "{err}");
    assert_eq!(e.core.planned_events().len(), 2, "a refused save changes nothing");
}

#[test]
fn a_planned_deadline_is_saved_as_due_and_books_no_time() {
    let e = env();
    e.core.save_planned_events(vec![planned("Essay", "2026-11-26", "17:00", "17:00")]).unwrap();
    let file: serde_json::Value = serde_json::from_slice(&std::fs::read(e.core.calendars_dir().join(MY_EVENTS_FILE)).unwrap()).unwrap();
    assert_eq!(file["events"][0], serde_json::json!({ "title": "Essay", "date": "2026-11-26", "due": "17:00" }));
    assert_eq!(e.core.planned_events(), vec![planned("Essay", "2026-11-26", "17:00", "17:00")]);
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    let thu = state.week.days.iter().find(|d| d.date == "2026-11-26").unwrap();
    assert_eq!((thu.events[0].start_minute, thu.events[0].end_minute, thu.booked_minutes), (17 * 60, 17 * 60, 0));
}

#[test]
fn removing_the_last_planned_event_keeps_the_calendar() {
    let e = env();
    e.core.save_planned_events(vec![planned("Gym", "2026-11-26", "18:00", "19:00")]).unwrap();
    e.core.save_planned_events(Vec::new()).unwrap();
    assert!(e.core.planned_events().is_empty());
    let state = e.core.planner_state(at("2026-11-25T13:40")).unwrap();
    assert!(state.settings.calendars.iter().any(|s| s.name == "My events"));
    assert!(state.week.days.iter().all(|d| d.booked_minutes == 0));
}

#[test]
fn an_upload_named_my_events_does_not_replace_the_planners_events() {
    let e = env();
    e.core.save_planned_events(vec![planned("Gym", "2026-11-26", "18:00", "19:00")]).unwrap();
    let mine = EXAMPLE.replace("University timetable, winter 2026/27", "My events");
    e.core.upload("mine.json".into(), mine.into_bytes(), false).unwrap();
    assert_eq!(e.core.planned_events().len(), 1);
}

#[test]
fn resume_after_restoring_redraws_and_stays_resumed() {
    let e = env();
    let now = at("2026-11-25T13:40");
    applied(&e);
    assert!(e.core.tick(now).is_some());
    e.core.restore_wallpaper().unwrap();
    assert!(e.core.tick(now + Duration::minutes(1)).is_none(), "paused after restoring");
    e.core.resume().unwrap();
    assert!(e.core.tick(now + Duration::minutes(2)).is_some(), "redraws at once");
    let saved: Settings = load_json(&e.dir.path().join("data").join("settings.json")).unwrap().unwrap();
    assert!(!saved.paused, "kept across restarts");
}

#[test]
fn saving_without_moving_icons_still_draws_the_wallpaper_and_leaves_icons_alone() {
    let e = env();
    let now = at("2026-11-25T13:40");
    let original = positions(&e.desktop);
    let state = e.core.planner_state(now).unwrap();
    e.core.save_layout(state.settings.layout).unwrap();
    e.core.apply_without_moving_icons().unwrap();
    assert!(!e.core.is_first_run());
    assert!(e.core.tick(now).is_some(), "the wallpaper is drawn (critique F1)");
    assert!(e.desktop.auto_arrange().unwrap() && e.desktop.align_to_grid().unwrap(), "Windows' settings untouched");
    // Not even after an Explorer restart, which otherwise turns them off again.
    e.core.after_explorer_restart().unwrap();
    assert!(e.desktop.auto_arrange().unwrap() && e.desktop.align_to_grid().unwrap());
    assert_eq!(positions(&e.desktop), original);
    // The undo record keeps the wallpaper from before, so Restore works.
    e.core.restore_wallpaper().unwrap();
    // A later real Apply takes over the icons, and keeps them after a restart.
    e.core.apply_layout().unwrap();
    e.desktop.set_auto_arrange(true).unwrap();
    e.core.resume().unwrap();
    e.core.after_explorer_restart().unwrap();
    assert!(!e.desktop.auto_arrange().unwrap());
}

#[test]
fn apply_resumes_a_pause() {
    let e = env();
    let now = at("2026-11-25T13:40");
    applied(&e);
    e.core.restore_wallpaper().unwrap();
    assert!(e.core.is_paused());
    e.core.apply_layout().unwrap();
    assert!(!e.core.is_paused(), "critique F2: Apply reported success while paused");
    assert!(e.core.tick(now).is_some());
}

#[test]
fn preview_week_can_look_ahead_for_adding_events() {
    let e = env();
    e.core.save_planned_events(vec![planned("Next week", "2026-12-01", "10:00", "11:00")]).unwrap();
    let tool = backlith_core::CalendarToolSettings::default();
    let later = e.core.preview_week(at("2026-11-28T18:00"), tool.clone(), 1);
    assert_eq!(later.days[0].date, "2026-11-30");
    assert_eq!(later.days[1].events[0].title, "Next week");
    assert_eq!(e.core.preview_week(at("2026-11-28T18:00"), tool, 0).days[0].date, "2026-11-23");
}

#[test]
fn restore_without_a_recorded_picture_shows_the_plain_background() {
    // Windows reported no wallpaper file at the first Apply: a solid colour or Windows Spotlight (the author's PC).
    let dir = tempfile::tempdir().unwrap();
    let desktop = Arc::new(FakeDesktop::new(None));
    let core = AppCore::new(desktop.clone(), Arc::new(MemoryStore::default()), dir.path().join("data")).unwrap();
    let state = core.planner_state(at("2026-11-25T13:40")).unwrap();
    core.save_layout(state.settings.layout).unwrap();
    core.apply_layout().unwrap();
    desktop.set_wallpaper(std::path::Path::new("/tmp/backlith-wallpaper-a.png")).unwrap();
    assert_eq!(core.restore_wallpaper(), Ok(false), "no picture to put back, but no error either");
    assert_eq!(desktop.current_wallpaper().unwrap(), None);
    assert!(core.is_paused());
}

#[test]
fn leaving_icons_alone_is_remembered_until_a_real_apply() {
    let e = env();
    let now = at("2026-11-25T13:40");
    assert!(!e.core.planner_state(now).unwrap().icons_left_alone);
    e.core.apply_without_moving_icons().unwrap();
    assert!(e.core.planner_state(now).unwrap().icons_left_alone);
    e.core.apply_layout().unwrap();
    assert!(!e.core.planner_state(now).unwrap().icons_left_alone);
}

#[test]
fn put_icons_back_lasts_until_icons_are_placed_again() {
    let e = env();
    let original = positions(&e.desktop);
    applied(&e);
    e.core.put_icons_back().unwrap();
    // Found by the fourth critique: these used to move the icons into the zones again.
    e.desktop.set_auto_arrange(false).unwrap();
    e.desktop.set_align_to_grid(false).unwrap();
    e.core.keep_icons_in_zones().unwrap();
    e.core.after_explorer_restart().unwrap();
    assert_eq!(positions(&e.desktop), original);
    assert!(e.core.planner_state(at("2026-11-25T13:40")).unwrap().icons_left_alone);
    e.core.apply_layout().unwrap();
    assert_ne!(positions(&e.desktop), original, "a real Apply places them again");
}
