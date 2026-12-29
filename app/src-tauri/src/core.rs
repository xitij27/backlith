// SPDX-License-Identifier: GPL-3.0-or-later
//! Everything the planner's commands, the tray and the timers do, kept out
//! of Tauri so it can be tested on its own.
//!
//! Files in the data folder: `settings.json`, `undo.json`, `reminded.json`
//! (when reminders were last shown), `base/` (a copy of the wallpaper from
//! before Backlith), `calendars/` (uploaded files) and `cache/` (fetched
//! calendar links). Calendar links themselves are in the secret store only.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use backlith_core::{
    build_week, check_schedule, coming, counted_down, day_name, decide_redraw, due_cards, due_reminders, expand_schedule, first_run_layout, ics_to_schedule, llm_prompt, load_json, next_change, plan_icons, read_ics,
    same_days, save_json, secret_key, settings_version, shown_days, validate_layout, Base, BoardColumn, CalendarSource, CalendarToolSettings, ComingEvent, DateRange, DesktopIcon, IcsError,
    IconGrid, IconPlan, ItemKind, Layout, Occurrence, RectPx, RedrawDecision, RedrawState, RenderInput, Repeat, same_picture, ScheduleEvent, ScheduleFile, Settings, SettingsError, SourceKind, Times,
    UndoRecord, WeekView, When, ZoneOverflow,
};
use backlith_sources::{normalize_link, FetchOutcome, Fetcher, SecretStore, MAX_CALENDAR_BYTES};
use chrono::{Duration, NaiveDate, NaiveDateTime, NaiveTime};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::desktop::Desktop;

/// Calendar colours offered to new sources, chosen so neighbours differ in
/// lightness and not only in hue.
pub const PALETTE: [&str; 8] = ["#5A8CF0", "#F5B65C", "#4FBF9F", "#E06C9F", "#9B8CF0", "#F08A5A", "#8FD15A", "#5AC8E0"];

/// The file in `calendars/` holding the events added on the planner's preview,
/// in the schedule format. The file name marks the "My events"
/// calendar, rather than a new kind of source, so older versions of
/// Backlith can still read settings.json.
pub const MY_EVENTS_FILE: &str = "my-events.json";

/// One event of a schedule file, as the planner changes it. The fields are the
/// schedule format's own, as text, so the file's checker is the one that
/// judges them, with one shape for what the format writes in several.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(deny_unknown_fields)]
#[ts(export)]
pub struct PlannedEvent {
    pub title: String,
    /// `YYYY-MM-DD`: its day, or the first day it can be on when it repeats.
    pub date: String,
    /// `HH:MM`, 24-hour. A deadline has `end` equal to `start`, its due time,
    /// as zero-length events have everywhere else. An all-day event has neither.
    #[serde(default)]
    pub start: String,
    #[serde(default)]
    pub end: String,
    /// Repeats from `date`, up to `until` if it's given, except on the days in `skip`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub repeat: Option<Repeat>,
    /// The weekdays of a weekly one, `mon` to `sun`. Without any, the weekday of `date`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub days: Option<Vec<String>>,
    /// 2 is every other day, week, month or year.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub every: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub until: Option<String>,
    /// Days left out: dates, or a first and a last like `2026-12-21/2027-01-03`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub skip: Option<Vec<String>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub location: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub notes: Option<String>,
    /// `#RRGGBB`, when it isn't its calendar's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub color: Option<String>,
    /// Whether Countdown shows the days left to it. When it doesn't say, a deadline that comes once does.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub countdown: Option<bool>,
    /// Minutes before the start to show a notification.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub remind: Option<u32>,
}

/// The events of one calendar kept in Backlith's own format, which the planner can change.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EventList {
    pub calendar_id: String,
    /// The time zone its times are in, when that isn't the computer's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub time_zone: Option<String>,
    /// In the file's order, which is what an `EventRef` counts in.
    pub events: Vec<PlannedEvent>,
}

impl PlannedEvent {
    /// The event as the schedule format writes it: `due` for a deadline,
    /// `allDay` for one without times, and `days` with `from` for weekdays.
    pub fn as_written(&self) -> serde_json::Value {
        let mut event = serde_json::json!(self);
        let fields = event.as_object_mut().expect("a struct is an object");
        if self.start == self.end {
            fields.remove("start");
            fields.remove("end");
            if self.start.is_empty() {
                fields.insert("allDay".into(), true.into());
            } else {
                fields.insert("due".into(), self.start.clone().into());
            }
        }
        if self.repeat == Some(Repeat::Weekly) && self.days.is_some() {
            fields.remove("repeat");
            if let Some(first) = fields.remove("date") {
                fields.insert("from".into(), first);
            }
        }
        event
    }
}

impl From<ScheduleEvent> for PlannedEvent {
    fn from(e: ScheduleEvent) -> Self {
        let day = |d: NaiveDate| d.format("%Y-%m-%d").to_string();
        let time = |t: NaiveTime| t.format("%H:%M").to_string();
        let (start, end) = match e.times {
            Times::Span { start, end } => (time(start), time(end)),
            Times::Due(due) => (time(due), time(due)),
            Times::AllDay => Default::default(),
        };
        let event = Self { title: e.title, start, end, location: e.location, notes: e.notes, color: e.color, countdown: e.countdown, remind: e.remind, ..Self::default() };
        match e.when {
            When::Once(date) => Self { date: day(date), ..event },
            When::Every(s) => Self {
                date: day(s.first),
                repeat: Some(s.repeat),
                days: (!s.days.is_empty()).then(|| s.days.iter().map(|d| day_name(*d).to_string()).collect()),
                every: (s.every > 1).then_some(s.every),
                until: s.until.map(day),
                skip: (!s.skip.is_empty()).then(|| s.skip.iter().map(|(a, b)| if a == b { day(*a) } else { format!("{}/{}", day(*a), day(*b)) }).collect()),
                ..event
            },
        }
    }
}

pub fn is_my_events(source: &CalendarSource) -> bool {
    matches!(&source.kind, SourceKind::Schedule { file } if file == MY_EVENTS_FILE)
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourceStatus {
    pub id: String,
    pub ok: bool,
    /// For example "unreachable since 10:20".
    pub message: Option<String>,
    pub event_count: usize,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PlannerState {
    pub settings: Settings,
    pub icons: Vec<DesktopIcon>,
    pub screen: RectPx,
    pub work_area: RectPx,
    pub grid: IconGrid,
    pub week: WeekView,
    /// Every event the planner can change, as `week` shows them.
    pub events: Vec<EventList>,
    /// What Up next shows, or would.
    pub coming: Vec<ComingEvent>,
    /// What Countdown shows, or would.
    pub counted: Vec<ComingEvent>,
    pub sources: Vec<SourceStatus>,
    pub auto_arrange: bool,
    pub align_to_grid: bool,
    pub first_run: bool,
    /// Backlith has placed no icons, or has put them back: it moves none until the user asks.
    pub icons_left_alone: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct ApplyResult {
    pub moved: usize,
    pub overflow: Vec<ZoneOverflow>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum UploadError {
    /// A calendar with this name exists; upload again with `replace` to replace it.
    Exists { name: String },
    Invalid { errors: Vec<String> },
    TooBig,
}

struct CoreState {
    settings: Settings,
    first_run: bool,
    /// When each failing link first failed, and why.
    failures: HashMap<String, (NaiveDateTime, String)>,
    redraw: RedrawState,
    /// The picture Backlith last set as the wallpaper.
    last_wallpaper: Option<Shown>,
    /// Every reminder that came due up to here has been shown.
    reminded: NaiveDateTime,
    /// Goes up with every change to a calendar's own file: `WeekView::events_version`.
    events_version: u32,
}

/// A picture Backlith set as the wallpaper: its file, its bytes and what it was drawn from.
struct Shown {
    path: PathBuf,
    png: Vec<u8>,
    input: RenderInput,
}

/// What [`AppCore::show_picture`] did.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WallpaperOutcome {
    Set,
    /// The same picture as last time; Windows wasn't asked again.
    Unchanged,
    /// Someone else replaced the wallpaper, so Backlith paused instead of fighting.
    Replaced,
}

pub struct AppCore {
    desktop: Arc<dyn Desktop>,
    secrets: Arc<dyn SecretStore>,
    fetcher: Fetcher,
    data_dir: PathBuf,
    tz: Tz,
    state: Mutex<CoreState>,
    /// Wakes the timer when a redraw is marked due, so changes show at once.
    changed: tokio::sync::Notify,
}

/// The computer's time zone, or UTC if it can't be read.
fn system_zone() -> Tz {
    iana_time_zone::get_timezone().ok().and_then(|name| name.parse().ok()).unwrap_or(chrono_tz::UTC)
}

fn local_now() -> NaiveDateTime {
    chrono::Local::now().naive_local()
}

pub fn calendar_settings(layout: &Layout) -> CalendarToolSettings {
    layout
        .items
        .iter()
        .find_map(|i| match &i.item {
            ItemKind::Calendar(c) => Some(c.clone()),
            _ => None,
        })
        .unwrap_or_default()
}

/// When a reminded event is, for its notification: "In 10 minutes", "Due now", "35 minutes ago".
fn reminder_text(event: &Occurrence, now: NaiveDateTime) -> String {
    // To the nearest minute: the check runs just after each minute starts.
    let minutes = ((event.start - now).num_seconds() + 30).div_euclid(60);
    let span = match minutes.abs() {
        1 => "1 minute".to_string(),
        60 => "1 hour".to_string(),
        m @ 0..120 => format!("{m} minutes"),
        m @ 120..1440 => format!("{} hours", m / 60),
        1440..2880 => "1 day".to_string(),
        m => format!("{} days", m / 1440),
    };
    let deadline = event.start == event.end;
    match minutes {
        0 if deadline => "Due now".into(),
        0 => "Now".into(),
        1.. if deadline => format!("Due in {span}"),
        1.. => format!("In {span}"),
        _ if deadline => format!("Was due {span} ago"),
        _ => format!("{span} ago"),
    }
}

fn extension(file_name: &str) -> String {
    Path::new(file_name).extension().and_then(|e| e.to_str()).unwrap_or_default().to_ascii_lowercase()
}

fn upcoming(today: NaiveDate) -> DateRange {
    DateRange { from: today, to: today + Duration::weeks(8) }
}

impl AppCore {
    pub fn new(desktop: Arc<dyn Desktop>, secrets: Arc<dyn SecretStore>, data_dir: PathBuf) -> anyhow::Result<Self> {
        let path = data_dir.join("settings.json");
        let saved: Option<Settings> = match load_json(&path) {
            Ok(s) => s,
            // A damaged file must not stop Backlith starting. Keep it aside
            // for the user and start as on a first run.
            Err(SettingsError::Corrupt(_)) => {
                let aside = data_dir.join(format!("settings.json.damaged-{}", chrono::Local::now().format("%Y%m%d-%H%M%S")));
                let _ = std::fs::rename(&path, &aside);
                None
            }
            Err(e) => return Err(e.into()),
        };
        let (settings, first_run) = match saved {
            Some(s) => (s, false),
            None => {
                let icons = desktop.list_icons()?;
                let base = Self::keep_wallpaper_copy(&*desktop, &data_dir);
                let layout = first_run_layout(&icons, &desktop.work_area()?, &desktop.icon_grid()?, base);
                (Settings::new(layout), true)
            }
        };
        let reminded = load_json(&data_dir.join("reminded.json")).ok().flatten().unwrap_or_else(local_now);
        Ok(Self {
            fetcher: Fetcher::new(data_dir.join("cache")),
            desktop,
            secrets,
            data_dir,
            tz: system_zone(),
            state: Mutex::new(CoreState { settings, first_run, failures: HashMap::new(), redraw: RedrawState::default(), last_wallpaper: None, reminded, events_version: 0 }),
            changed: tokio::sync::Notify::new(),
        })
    }

    /// Uses `tz` as the viewer's zone instead of the computer's.
    pub fn with_time_zone(mut self, tz: Tz) -> Self {
        self.tz = tz;
        self
    }

    /// Copies the current wallpaper into `base/`, so the base survives the
    /// user changing or deleting the original.
    fn keep_wallpaper_copy(desktop: &dyn Desktop, data_dir: &Path) -> Option<String> {
        let original = PathBuf::from(desktop.current_wallpaper().ok()??);
        let name = original.file_name()?;
        let dir = data_dir.join("base");
        std::fs::create_dir_all(&dir).ok()?;
        let copy = dir.join(name);
        std::fs::copy(&original, &copy).ok()?;
        Some(copy.display().to_string())
    }

    fn lock(&self) -> MutexGuard<'_, CoreState> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn save(&self, state: &CoreState) -> Result<(), String> {
        save_json(&self.data_dir.join("settings.json"), &state.settings).map_err(|e| e.to_string())
    }

    pub fn is_first_run(&self) -> bool {
        self.lock().first_run
    }

    pub fn settings(&self) -> Settings {
        self.lock().settings.clone()
    }

    /// Whether the layout was ever put on the desktop. Nothing is drawn before that, so
    /// the undo record holds their own wallpaper, never one Backlith drew.
    pub fn is_applied(&self) -> bool {
        self.undo_path().exists()
    }

    fn calendars_dir(&self) -> PathBuf {
        self.data_dir.join("calendars")
    }

    /// One source's occurrences within `range`.
    fn occurrences(&self, source: &CalendarSource, range: &DateRange) -> Vec<Occurrence> {
        let text = match &source.kind {
            SourceKind::Schedule { .. } => return self.schedule(source).map(|file| expand_schedule(&file, &source.id, self.tz, range)).unwrap_or_default(),
            SourceKind::Link => self.fetcher.cached_text(&source.id),
            SourceKind::IcsFile { file } => self.calendar_file(file),
        };
        text.and_then(|t| read_ics(&t, &source.id, self.tz, range).ok()).unwrap_or_default()
    }

    fn week(&self, state: &CoreState, now: NaiveDateTime) -> WeekView {
        self.week_with(state, &calendar_settings(&state.settings.layout), now, now.date())
    }

    /// The week as the calendar tool would show it with `tool`'s settings,
    /// for the planner before anything is saved, around any day.
    pub fn preview_week(&self, now: NaiveDateTime, tool: CalendarToolSettings, on: NaiveDate) -> WeekView {
        self.week_with(&self.lock(), &tool, now, on)
    }

    fn week_with(&self, state: &CoreState, tool: &CalendarToolSettings, now: NaiveDateTime, on: NaiveDate) -> WeekView {
        let days = shown_days(on, &tool.week);
        // A day either side, for events that run past midnight.
        let range = DateRange { from: days[0] - Duration::days(1), to: days[days.len() - 1] + Duration::days(2) };
        let occurrences: Vec<Occurrence> = state
            .settings
            .calendars
            .iter()
            .filter(|s| s.enabled && (tool.calendar_ids.is_empty() || tool.calendar_ids.contains(&s.id)))
            .flat_map(|s| self.occurrences(s, &range))
            .chain(due_cards(&state.settings.layout))
            .collect();
        WeekView { events_version: state.events_version, ..build_week(&occurrences, now, &tool.week, on) }
    }

    /// The events under way and those of the coming days, in every calendar
    /// that is on. Seven days with today, so that a weekday's name says which.
    fn coming(&self, state: &CoreState, now: NaiveDateTime) -> Vec<ComingEvent> {
        let week = DateRange { from: now.date(), to: now.date() + Duration::days(7) };
        let on = state.settings.calendars.iter().filter(|s| s.enabled);
        coming(on.flat_map(|s| self.occurrences(s, &week)).filter(|o| !o.all_day).collect(), now)
    }

    /// What is counted down to: the cards that are due, and in the calendars in Backlith's own format what says so. In the others, nothing can.
    fn counted(&self, state: &CoreState, now: NaiveDateTime) -> Vec<ComingEvent> {
        let days = state.settings.calendars.iter().filter(|s| s.enabled).filter_map(|s| Some(counted_down(&self.schedule(s)?, &s.id, self.tz, now)));
        coming(days.flatten().chain(due_cards(&state.settings.layout)).collect(), now)
    }

    /// The text of an added calendar file. One that isn't UTF-8 loses its umlauts, not its events.
    fn calendar_file(&self, file: &str) -> Option<String> {
        std::fs::read(self.calendars_dir().join(file)).ok().map(|bytes| String::from_utf8_lossy(&bytes).into_owned())
    }

    /// The file of a calendar in Backlith's own format. None for another, or when it can't be read.
    fn schedule(&self, source: &CalendarSource) -> Option<ScheduleFile> {
        let SourceKind::Schedule { file } = &source.kind else { return None };
        check_schedule(&std::fs::read(self.calendars_dir().join(file)).ok()?).ok()
    }

    /// A schedule file's events, and its own fields (name, time zone) as they
    /// are written. None when there is no such file or it can't be read.
    fn read_events(&self, file: &str) -> Option<(serde_json::Map<String, serde_json::Value>, Vec<PlannedEvent>)> {
        let bytes = std::fs::read(self.calendars_dir().join(file)).ok()?;
        let mut head: serde_json::Map<String, serde_json::Value> = serde_json::from_slice(bytes.strip_prefix(b"\xEF\xBB\xBF").unwrap_or(&bytes)).ok()?;
        // A timetable whose last event went keeps the rest, though the format wants at least one.
        let none_left = head.remove("events")?.as_array()?.is_empty();
        let events = if none_left { Vec::new() } else { check_schedule(&bytes).ok()?.events.into_iter().map(Into::into).collect() };
        Some((head, events))
    }

    /// The events of every calendar in Backlith's own format.
    pub fn event_lists(&self) -> Vec<EventList> {
        self.event_lists_in(&self.lock())
    }

    fn event_lists_in(&self, state: &CoreState) -> Vec<EventList> {
        let zone_of = |head: &serde_json::Map<String, serde_json::Value>| head.get("timezone").and_then(|v| v.as_str()).filter(|z| *z != self.tz.name()).map(String::from);
        let mut lists = Vec::new();
        for source in &state.settings.calendars {
            let SourceKind::Schedule { file } = &source.kind else { continue };
            let list = |time_zone, events| EventList { calendar_id: source.id.clone(), time_zone, events };
            match self.read_events(file) {
                Some((head, events)) => lists.push(list(zone_of(&head), events)),
                // The last event of "My events" takes the file along.
                None if !self.calendars_dir().join(file).exists() => lists.push(list(None, Vec::new())),
                None => {}
            }
        }
        lists
    }

    /// The events the user added in the planner themselves.
    pub fn planned_events(&self) -> Vec<PlannedEvent> {
        self.read_events(MY_EVENTS_FILE).map(|(_, events)| events).unwrap_or_default()
    }

    /// Replaces the events of a calendar in Backlith's own format, checked as
    /// any schedule is. What else its file holds stays. Without a `calendar`
    /// it is "My events", which is made on first use and kept when its last
    /// event goes, so its colour and switch stay.
    pub fn save_planned_events(&self, calendar: Option<&str>, events: Vec<PlannedEvent>) -> Result<(), String> {
        let mut state = self.lock();
        let (file, name) = match calendar {
            None => (MY_EVENTS_FILE.to_string(), "My events".to_string()),
            Some(id) => {
                let source = state.settings.calendars.iter().find(|s| s.id == id).ok_or("That calendar is gone.")?;
                let SourceKind::Schedule { file } = &source.kind else { return Err(format!("Backlith only reads “{}”.", source.name)) };
                (file.clone(), source.name.clone())
            }
        };
        let path = self.calendars_dir().join(&file);
        if events.is_empty() && file == MY_EVENTS_FILE {
            // A schedule needs at least one event, so no events is no file.
            match std::fs::remove_file(&path) {
                Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(e.to_string()),
                _ => {}
            }
        } else {
            let head = self.read_events(&file).map(|(head, _)| head);
            let damaged = head.is_none() && path.exists();
            let written: Vec<_> = events.iter().map(PlannedEvent::as_written).collect();
            let mut content = head.unwrap_or_else(|| serde_json::json!({ "backlith": 1, "name": name }).as_object().expect("an object").clone());
            content.insert("events".into(), written.into());
            let content = serde_json::Value::Object(content);
            if !events.is_empty() {
                check_schedule(content.to_string().as_bytes()).map_err(|errors| errors.iter().map(ToString::to_string).collect::<Vec<_>>().join("\n"))?;
            }
            if damaged {
                // It can't be read, but may be worth something to the user: keep it aside, as with damaged settings.
                let _ = std::fs::rename(&path, path.with_extension(format!("json.damaged-{}", chrono::Local::now().format("%Y%m%d-%H%M%S"))));
            }
            save_json(&path, &content).map_err(|e| e.to_string())?;
        }
        state.events_version += 1;
        // So a restart doesn't show reminders from before these events were written.
        self.keep_reminded(&state);
        if calendar.is_none() && !state.settings.calendars.iter().any(is_my_events) {
            let id = Self::new_id(&state);
            let color = Self::free_color(&state);
            state.settings.calendars.push(CalendarSource { id, name, color, enabled: true, kind: SourceKind::Schedule { file } });
            if let Err(e) = self.save(&state) {
                state.settings.calendars.pop();
                return Err(e);
            }
        }
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(())
    }

    fn keep_reminded(&self, state: &CoreState) {
        if let Err(e) = save_json(&self.data_dir.join("reminded.json"), &state.reminded) {
            eprintln!("Backlith could not note which reminders it has shown: {e}");
        }
    }

    /// Shows a notification for every event whose reminder came due since the
    /// last call. One that came due while the PC slept or was off shows late,
    /// up to a day, and none shows twice. Pausing is about the wallpaper, so
    /// reminders go on.
    pub fn remind(&self, now: NaiveDateTime) {
        let due: Vec<Occurrence> = {
            let mut state = self.lock();
            // After the clock went back (a change of time zone), start again from now.
            let after = state.reminded.clamp(now - Duration::days(1), now);
            state.reminded = now;
            let due: Vec<Occurrence> = state
                .settings
                .calendars
                .iter()
                .filter(|s| s.enabled)
                .filter_map(|s| self.schedule(s))
                .flat_map(|file| due_reminders(&file, self.tz, after, now))
                .collect();
            if !due.is_empty() {
                self.keep_reminded(&state);
            }
            due
        };
        for event in due {
            if let Err(e) = self.desktop.notify(&event.title, &reminder_text(&event, now)) {
                eprintln!("Backlith could not show a reminder: {e}");
            }
        }
    }

    fn status(&self, state: &CoreState, source: &CalendarSource, today: NaiveDate) -> SourceStatus {
        let failure = state.failures.get(&source.id);
        SourceStatus {
            id: source.id.clone(),
            ok: failure.is_none(),
            message: failure.map(|(since, _)| format!("unreachable since {}", since.format("%H:%M"))),
            event_count: self.occurrences(source, &upcoming(today)).len(),
        }
    }

    pub fn planner_state(&self, now: NaiveDateTime) -> anyhow::Result<PlannerState> {
        let state = self.lock();
        let sources = state.settings.calendars.iter().map(|s| self.status(&state, s, now.date())).collect();
        Ok(PlannerState {
            settings: state.settings.clone(),
            icons: self.desktop.list_icons()?,
            screen: self.desktop.screen()?,
            work_area: self.desktop.work_area()?,
            grid: self.desktop.icon_grid()?,
            week: self.week(&state, now),
            events: self.event_lists_in(&state),
            coming: self.coming(&state, now),
            counted: self.counted(&state, now),
            sources,
            auto_arrange: self.desktop.auto_arrange()?,
            align_to_grid: self.desktop.align_to_grid()?,
            first_run: state.first_run,
            icons_left_alone: self.undo_path().exists() && !self.icons_are_ours(),
        })
    }

    pub fn save_layout(&self, layout: Layout) -> Result<(), String> {
        validate_layout(&layout).map_err(|e| e.to_string())?;
        let mut state = self.lock();
        state.settings.version = settings_version(&layout);
        state.settings.layout = layout;
        self.save(&state)?;
        state.first_run = false;
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(())
    }

    /// Saves only the cards of boards, for AI agents.
    /// `cards` holds each board's columns by its item id.
    pub fn save_cards(&self, mut cards: HashMap<String, Vec<BoardColumn>>) -> Result<(), String> {
        let mut state = self.lock();
        let before = state.settings.layout.clone();
        for item in &mut state.settings.layout.items {
            if let (ItemKind::Board(board), Some(columns)) = (&mut item.item, cards.remove(&item.id)) {
                board.columns = columns;
            }
        }
        if let Err(e) = self.save(&state) {
            state.settings.layout = before;
            return Err(e);
        }
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(())
    }

    fn undo_path(&self) -> PathBuf {
        self.data_dir.join("undo.json")
    }

    /// Writes the undo record before the first change to the desktop, and
    /// keeps whether Backlith has taken over the icons (a later
    /// `apply_layout` says so in the record kept from before).
    fn record_undo(&self, moved_icons: bool) -> Result<(), String> {
        let fail = |e: anyhow::Error| e.to_string();
        match load_json::<UndoRecord>(&self.undo_path()).map_err(|e| e.to_string())? {
            Some(mut record) => {
                if moved_icons && record.moved_icons == Some(false) {
                    record.moved_icons = Some(true);
                    save_json(&self.undo_path(), &record).map_err(|e| e.to_string())?;
                }
            }
            None => {
                let record = UndoRecord {
                    version: 1,
                    icons: self.desktop.list_icons().map_err(fail)?.iter().map(|i| (i.id.clone(), i.position)).collect(),
                    wallpaper: self.desktop.current_wallpaper().map_err(fail)?,
                    taken_at: local_now(),
                    auto_arrange: Some(self.desktop.auto_arrange().map_err(fail)?),
                    align_to_grid: Some(self.desktop.align_to_grid().map_err(fail)?),
                    moved_icons: Some(moved_icons),
                };
                save_json(&self.undo_path(), &record).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    /// Whether Backlith keeps icons in their zones: after `apply_layout`, until they are put back.
    fn icons_are_ours(&self) -> bool {
        matches!(load_json::<UndoRecord>(&self.undo_path()), Ok(Some(r)) if r.moved_icons != Some(false))
    }

    pub fn is_paused(&self) -> bool {
        self.lock().settings.paused
    }

    /// Asking to see the layout on the desktop also resumes a pause.
    fn resume_for_apply(state: &mut CoreState) {
        state.settings.paused = false;
        state.last_wallpaper = None;
    }

    /// Sets the layout as the wallpaper but leaves the icons, Auto arrange and
    /// "Align icons to grid" as Windows has them, for a first layout without an
    /// icon zone. Like `apply_layout`, it ends the first run and resumes a pause.
    pub fn apply_without_moving_icons(&self) -> Result<(), String> {
        self.record_undo(false)?;
        let mut state = self.lock();
        Self::resume_for_apply(&mut state);
        state.first_run = false;
        state.redraw.dirty = true;
        self.changed.notify_one();
        self.save(&state)
    }

    /// Puts the saved layout on the desktop, icons included: turns off Windows'
    /// own arranging of them and moves them into their zones.
    pub fn apply_layout(&self) -> Result<ApplyResult, String> {
        let fail = |e: anyhow::Error| e.to_string();
        self.record_undo(true)?;
        let icons = self.desktop.list_icons().map_err(fail)?;
        if self.desktop.auto_arrange().map_err(fail)? {
            self.desktop.set_auto_arrange(false).map_err(fail)?;
        }
        // With it on, Windows snaps icons onto the zone's label.
        if self.desktop.align_to_grid().map_err(fail)? {
            self.desktop.set_align_to_grid(false).map_err(fail)?;
        }
        let mut state = self.lock();
        let plan = self.place_icons(&state.settings.layout, &icons)?;
        Self::resume_for_apply(&mut state);
        state.first_run = false;
        state.redraw.dirty = true;
        self.changed.notify_one();
        self.save(&state)?;
        Ok(ApplyResult { moved: plan.moves.len(), overflow: plan.overflow })
    }

    /// Moves the icons into their zones as `layout` plans them.
    fn place_icons(&self, layout: &Layout, icons: &[DesktopIcon]) -> Result<IconPlan, String> {
        let fail = |e: anyhow::Error| e.to_string();
        let plan = plan_icons(layout, icons, &self.desktop.work_area().map_err(fail)?, &self.desktop.icon_grid().map_err(fail)?);
        self.desktop.move_icons(&plan.moves).map_err(fail)?;
        Ok(plan)
    }

    /// Puts icons back into their zones, for after a change of scaling,
    /// which makes Windows rearrange them. Does nothing before the first
    /// `apply_layout`, while paused, or once the user has turned Auto arrange or
    /// grid alignment back on.
    pub fn keep_icons_in_zones(&self) -> Result<IconPlan, String> {
        let fail = |e: anyhow::Error| e.to_string();
        let layout = {
            let state = self.lock();
            if state.settings.paused || !self.icons_are_ours() {
                return Ok(IconPlan::default());
            }
            state.settings.layout.clone()
        };
        if self.desktop.auto_arrange().map_err(fail)? || self.desktop.align_to_grid().map_err(fail)? {
            return Ok(IconPlan::default());
        }
        self.place_icons(&layout, &self.desktop.list_icons().map_err(fail)?)
    }

    /// Sets a freshly drawn picture as the wallpaper, writing
    /// wallpaper-a.png and wallpaper-b.png in turn (Windows may not reload an
    /// unchanged path). `input` is what it was drawn from.
    pub fn show_picture(&self, input: RenderInput, png: Vec<u8>) -> Result<WallpaperOutcome, String> {
        let fail = |e: anyhow::Error| e.to_string();
        let mut state = self.lock();
        if let Some(shown) = &mut state.last_wallpaper {
            if self.desktop.current_wallpaper().map_err(fail)?.as_deref() != Some(shown.path.to_string_lossy().as_ref()) {
                state.settings.paused = true;
                state.last_wallpaper = None;
                self.save(&state)?;
                return Ok(WallpaperOutcome::Replaced);
            }
            if shown.png == png {
                shown.input = input;
                return Ok(WallpaperOutcome::Unchanged);
            }
        }
        let name = match &state.last_wallpaper {
            Some(shown) if shown.path.ends_with("wallpaper-a.png") => "wallpaper-b.png",
            _ => "wallpaper-a.png",
        };
        let path = self.data_dir.join(name);
        std::fs::write(&path, &png).map_err(|e| e.to_string())?;
        self.desktop.set_wallpaper(&path).map_err(fail)?;
        state.last_wallpaper = Some(Shown { path, png, input });
        Ok(WallpaperOutcome::Set)
    }

    /// The tray's notice for icons that don't fit, e.g. "3 icons don't fit
    /// in Downloads", or None when everything fits.
    pub fn overflow_notice(&self, overflow: &[ZoneOverflow]) -> Option<String> {
        let state = self.lock();
        let name = |id: &str| {
            state.settings.layout.items.iter().find_map(|i| match &i.item {
                ItemKind::IconZone(z) if i.id == id => Some(z.name.clone()),
                _ => None,
            })
        };
        let parts: Vec<String> = overflow
            .iter()
            .filter(|o| !o.icon_ids.is_empty())
            .map(|o| {
                let zone = name(&o.zone_id).unwrap_or_else(|| "a zone".into());
                match o.icon_ids.len() {
                    1 => format!("1 icon doesn't fit in {zone}"),
                    n => format!("{n} icons don't fit in {zone}"),
                }
            })
            .collect();
        (!parts.is_empty()).then(|| parts.join("; "))
    }

    /// After Explorer restarts: a killed Explorer reloads its last saved
    /// state, which can bring back Auto arrange or grid alignment that the
    /// user agreed to turn off with `apply_layout` (first real run, task 6). So turn
    /// them off again, then place the icons. Only here: at other times a
    /// setting turned on is the user's choice and Backlith steps aside.
    pub fn after_explorer_restart(&self) -> Result<IconPlan, String> {
        let fail = |e: anyhow::Error| e.to_string();
        if self.lock().settings.paused || !self.icons_are_ours() {
            return Ok(IconPlan::default());
        }
        if self.desktop.auto_arrange().map_err(fail)? {
            self.desktop.set_auto_arrange(false).map_err(fail)?;
        }
        if self.desktop.align_to_grid().map_err(fail)? {
            self.desktop.set_align_to_grid(false).map_err(fail)?;
        }
        self.keep_icons_in_zones()
    }

    /// Keeps a picture the user chose as the base, in `base/`, after
    /// checking it really is one. Returns where it was saved; the layout
    /// points at it once the planner saves that.
    pub fn save_base_picture(&self, extension: &str, bytes: &[u8]) -> Result<PathBuf, String> {
        const MAX_BYTES: usize = 50 * 1024 * 1024;
        let ext = extension.to_ascii_lowercase();
        let looks_right = match ext.as_str() {
            "png" => bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
            "jpg" | "jpeg" => bytes.starts_with(&[0xFF, 0xD8, 0xFF]),
            "bmp" => bytes.starts_with(b"BM"),
            "webp" => bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP",
            _ => return Err("Choose a PNG, JPEG, BMP or WebP picture.".into()),
        };
        if bytes.len() > MAX_BYTES {
            return Err("The picture is larger than 50 MB.".into());
        }
        if !looks_right {
            return Err("That file isn't the kind of picture its name says.".into());
        }
        let dir = self.data_dir.join("base");
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        // shortcut: earlier chosen pictures are kept in base/; prune unused ones if they ever take real space.
        let path = dir.join(format!("picture-{:x}.{ext}", chrono::Utc::now().timestamp_millis()));
        std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
        Ok(path)
    }

    /// The pictures in base/, newest first, at most `limit`: the ones the user
    /// chose, and the copy of their old wallpaper (which may have no extension).
    pub fn recent_pictures(&self, limit: usize) -> Vec<PathBuf> {
        let Ok(entries) = std::fs::read_dir(self.data_dir.join("base")) else { return Vec::new() };
        let mut files: Vec<_> = entries
            .filter_map(|e| e.ok())
            .filter_map(|e| Some((e.metadata().ok().filter(|m| m.is_file())?.modified().ok()?, e.path())))
            .collect();
        files.sort_by(|a, b| b.cmp(a));
        files.into_iter().take(limit).map(|(_, path)| path).collect()
    }

    pub fn set_start_at_sign_in(&self, on: bool) -> Result<(), String> {
        let mut state = self.lock();
        state.settings.start_at_sign_in = on;
        self.save(&state)?;
        self.desktop.set_start_at_sign_in(on).map_err(|e| e.to_string())
    }

    /// Makes Windows match the setting, at start-up: this also keeps the
    /// path right if Backlith was moved or updated.
    pub fn sync_start_at_sign_in(&self) -> Result<(), String> {
        let on = self.lock().settings.start_at_sign_in;
        self.desktop.set_start_at_sign_in(on).map_err(|e| e.to_string())
    }

    /// Pauses redrawing and keeps it paused across restarts.
    pub fn pause(&self) -> Result<(), String> {
        let mut state = self.lock();
        state.settings.paused = true;
        self.save(&state)
    }

    /// The layout's base picture, when it is one.
    pub fn base_image(&self) -> Option<PathBuf> {
        match &self.lock().settings.layout.base {
            Base::Image { path } => Some(PathBuf::from(path)),
            Base::Color { .. } => None,
        }
    }

    /// The screen, its work area, and its scale and icon spacing, to notice changes.
    pub fn display(&self) -> anyhow::Result<(RectPx, RectPx, IconGrid)> {
        Ok((self.desktop.screen()?, self.desktop.work_area()?, self.desktop.icon_grid()?))
    }

    pub fn data_dir(&self) -> &Path {
        &self.data_dir
    }

    fn undo_record(&self) -> Result<UndoRecord, String> {
        load_json(&self.undo_path())
            .map_err(|e| e.to_string())?
            .ok_or_else(|| "Backlith hasn't changed anything yet, so there is nothing to put back.".to_string())
    }

    /// Puts every icon back where it was before Backlith, and leaves them
    /// there: Backlith stops keeping icons in zones (at start-up, on new
    /// files, after an Explorer restart) until the user chooses to place
    /// them again.
    pub fn put_icons_back(&self) -> Result<(), String> {
        let mut record = self.undo_record()?;
        let fail = |e: anyhow::Error| e.to_string();
        self.desktop.move_icons(&record.icons).map_err(fail)?;
        // Then the settings `apply_layout` turned off, so Windows keeps the icons where they now are.
        if record.align_to_grid == Some(true) {
            self.desktop.set_align_to_grid(true).map_err(fail)?;
        }
        if record.auto_arrange == Some(true) {
            self.desktop.set_auto_arrange(true).map_err(fail)?;
        }
        record.moved_icons = Some(false);
        save_json(&self.undo_path(), &record).map_err(|e| e.to_string())
    }

    /// Puts back the wallpaper from before Backlith. Returns false when there
    /// was no picture to put back (Windows reported none: a solid colour or
    /// Windows Spotlight), and Windows' plain background colour is shown instead.
    pub fn restore_wallpaper(&self) -> Result<bool, String> {
        let record = self.undo_record()?;
        let picture = match record.wallpaper {
            Some(original) => {
                // If the original file is gone, use the copy kept in base/ on first run.
                let path = if Path::new(&original).exists() {
                    PathBuf::from(&original)
                } else {
                    Path::new(&original)
                        .file_name()
                        .map(|name| self.data_dir.join("base").join(name))
                        .filter(|copy| copy.exists())
                        .ok_or_else(|| "Your old wallpaper's file is gone, and Backlith has no copy of it.".to_string())?
                };
                self.desktop.set_wallpaper(&path).map_err(|e| e.to_string())?;
                true
            }
            None => {
                self.desktop.clear_wallpaper().map_err(|e| e.to_string())?;
                false
            }
        };
        // Stay paused, across restarts too, so no redraw covers it again.
        let mut state = self.lock();
        state.settings.paused = true;
        state.last_wallpaper = None;
        self.save(&state)?;
        Ok(picture)
    }

    fn new_id(state: &CoreState) -> String {
        let base = format!("src-{:x}", chrono::Utc::now().timestamp_millis());
        let mut id = base.clone();
        let mut n = 1;
        while state.settings.calendars.iter().any(|s| s.id == id) {
            n += 1;
            id = format!("{base}-{n}");
        }
        id
    }

    /// The first palette colour no calendar uses yet.
    fn free_color(state: &CoreState) -> String {
        let used: Vec<&str> = state.settings.calendars.iter().map(|s| s.color.as_str()).collect();
        PALETTE.iter().find(|c| !used.contains(c)).unwrap_or(&PALETTE[0]).to_string()
    }

    pub async fn add_link(&self, name: String, color: String, url: String) -> Result<SourceStatus, String> {
        let url = normalize_link(&url).map_err(|e| e.to_string())?;
        let now = local_now();
        // Network first, with no lock held across the await.
        let event_count = self.fetcher.check(&url, self.tz, now.date()).await?;
        let id = Self::new_id(&self.lock());
        self.secrets.set(&secret_key(&id), &url).map_err(|e| e.to_string())?;
        if let FetchOutcome::Failed { reason } = self.fetcher.fetch(&id, &url, now).await {
            let _ = self.secrets.delete(&secret_key(&id));
            return Err(reason);
        }
        let mut state = self.lock();
        state.settings.calendars.push(CalendarSource { id: id.clone(), name, color, enabled: true, kind: SourceKind::Link });
        if let Err(e) = self.save(&state) {
            state.settings.calendars.retain(|s| s.id != id);
            let _ = self.secrets.delete(&secret_key(&id));
            return Err(e);
        }
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(SourceStatus { id, ok: true, message: None, event_count })
    }

    /// A calendar file (`.ics`) in Backlith's own format, so that its events
    /// can be changed. None for one that would not be drawn the same: it is
    /// kept as it is, and only read.
    fn in_own_format(&self, name: &str, text: &str, today: NaiveDate) -> Option<Vec<u8>> {
        let events: Vec<_> = ics_to_schedule(text, self.tz, today).ok()?.into_iter().map(|e| PlannedEvent::from(e).as_written()).collect();
        let written = serde_json::to_vec_pretty(&serde_json::json!({ "backlith": 1, "name": name, "timezone": self.tz.name(), "events": events })).ok()?;
        let range = DateRange { from: today - Duration::days(31), to: today + Duration::days(366) };
        let after = expand_schedule(&check_schedule(&written).ok()?, "", self.tz, &range);
        same_days(&read_ics(text, "", self.tz, &range).ok()?, &after, &range).then_some(written)
    }

    /// Calendar files added before Backlith could change them. The file each
    /// came from stays beside it until the calendar is removed.
    pub fn adopt_files(&self) {
        let mut state = self.lock();
        let today = local_now().date();
        let mut adopted = false;
        for source in &mut state.settings.calendars {
            let SourceKind::IcsFile { file } = &source.kind else { continue };
            let Some(text) = self.calendar_file(file) else { continue };
            let Some(written) = self.in_own_format(&source.name, &text, today) else { continue };
            let file = format!("{}.json", source.id);
            if std::fs::write(self.calendars_dir().join(&file), written).is_ok() {
                source.kind = SourceKind::Schedule { file };
                adopted = true;
            }
        }
        if adopted {
            if let Err(e) = self.save(&state) {
                eprintln!("Backlith could not save which calendars it can change now: {e}");
            }
        }
    }

    pub fn upload(&self, file_name: String, bytes: Vec<u8>, replace: bool) -> Result<SourceStatus, UploadError> {
        let today = local_now().date();
        let (name, bytes, own) = match extension(&file_name).as_str() {
            "json" => match check_schedule(&bytes) {
                Ok(file) => (file.name, bytes, true),
                Err(errors) => return Err(UploadError::Invalid { errors: errors.iter().map(ToString::to_string).collect() }),
            },
            "ics" => {
                if bytes.len() > MAX_CALENDAR_BYTES {
                    return Err(UploadError::TooBig);
                }
                let text = String::from_utf8_lossy(&bytes);
                match read_ics(&text, "upload", self.tz, &upcoming(today)) {
                    Ok(_) => {}
                    Err(IcsError::NotCalendar) => return Err(UploadError::Invalid { errors: vec!["This file is not a calendar.".into()] }),
                    Err(IcsError::Parse(_)) => return Err(UploadError::Invalid { errors: vec!["This calendar file could not be read.".into()] }),
                }
                let stem = Path::new(&file_name).file_stem().and_then(|s| s.to_str()).unwrap_or("Calendar").to_string();
                match self.in_own_format(&stem, &text, today) {
                    Some(written) => (stem, written, true),
                    None => (stem, bytes, false),
                }
            }
            _ => return Err(UploadError::Invalid { errors: vec!["Use a .json schedule or an .ics calendar file.".into()] }),
        };

        let mut state = self.lock();
        let existing = state
            .settings
            .calendars
            .iter()
            // The planner's own events are never replaced by an upload of the same name.
            .position(|s| s.name.eq_ignore_ascii_case(&name) && !matches!(s.kind, SourceKind::Link) && !is_my_events(s));
        if existing.is_some() && !replace {
            return Err(UploadError::Exists { name });
        }
        let id = match existing {
            Some(i) => state.settings.calendars[i].id.clone(),
            None => Self::new_id(&state),
        };
        let file = format!("{id}.{}", if own { "json" } else { "ics" });
        let write = std::fs::create_dir_all(self.calendars_dir()).and_then(|()| std::fs::write(self.calendars_dir().join(&file), &bytes));
        if write.is_err() {
            return Err(UploadError::Invalid { errors: vec!["Backlith could not save the file on this computer.".into()] });
        }
        state.events_version += 1;
        let kind = if own { SourceKind::Schedule { file } } else { SourceKind::IcsFile { file } };
        match existing {
            Some(i) => state.settings.calendars[i].kind = kind,
            None => {
                let color = Self::free_color(&state);
                state.settings.calendars.push(CalendarSource { id: id.clone(), name, color, enabled: true, kind });
            }
        }
        self.save(&state).map_err(|e| UploadError::Invalid { errors: vec![e] })?;
        self.keep_reminded(&state);
        state.redraw.dirty = true;
        self.changed.notify_one();
        let source = state.settings.calendars.iter().find(|s| s.id == id).expect("just added").clone();
        Ok(self.status(&state, &source, today))
    }

    pub fn update_source(&self, id: String, name: String, color: String, enabled: bool) -> Result<(), String> {
        let mut state = self.lock();
        let source = state.settings.calendars.iter_mut().find(|s| s.id == id).ok_or("That calendar is gone.")?;
        source.name = name;
        source.color = color;
        source.enabled = enabled;
        self.save(&state)?;
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(())
    }

    /// Deletes every calendar link from the system's password store. The
    /// uninstaller runs it when the user asks to delete Backlith's data.
    pub fn forget_links(&self) -> Result<(), String> {
        let state = self.lock();
        for source in state.settings.calendars.iter().filter(|s| matches!(s.kind, SourceKind::Link)) {
            self.secrets.delete(&secret_key(&source.id)).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn remove_source(&self, id: String) -> Result<(), String> {
        let mut state = self.lock();
        let i = state.settings.calendars.iter().position(|s| s.id == id).ok_or("That calendar is gone.")?;
        let source = state.settings.calendars.remove(i);
        self.save(&state)?;
        match source.kind {
            SourceKind::Link => {
                self.secrets.delete(&secret_key(&id)).map_err(|e| e.to_string())?;
                self.fetcher.forget(&id);
            }
            SourceKind::IcsFile { file } | SourceKind::Schedule { file } => {
                // With the calendar file it may have come from.
                for file in [file, format!("{id}.ics")] {
                    let _ = std::fs::remove_file(self.calendars_dir().join(file));
                }
            }
        }
        state.failures.remove(&id);
        state.redraw.dirty = true;
        self.changed.notify_one();
        Ok(())
    }

    pub fn llm_prompt(&self) -> String {
        llm_prompt()
    }

    pub fn render_input(&self, now: NaiveDateTime) -> anyhow::Result<RenderInput> {
        let state = self.lock();
        let has = |kind: &ItemKind| state.settings.layout.items.iter().any(|i| i.item == *kind);
        Ok(RenderInput {
            layout: state.settings.layout.clone(),
            week: self.week(&state, now),
            coming: if has(&ItemKind::UpNext) { self.coming(&state, now) } else { Vec::new() },
            counted: if has(&ItemKind::Countdown) { self.counted(&state, now) } else { Vec::new() },
            calendars: state.settings.calendars.clone(),
            screen: self.desktop.screen()?,
            work_area: self.desktop.work_area()?,
            scale: self.desktop.icon_grid()?.scale,
        })
    }

    /// Fetches every enabled calendar link. A failure keeps the cached copy
    /// and records when the link first failed.
    pub async fn refresh_links(&self, now: NaiveDateTime) {
        let links: Vec<String> = self
            .lock()
            .settings
            .calendars
            .iter()
            .filter(|s| s.enabled && matches!(s.kind, SourceKind::Link))
            .map(|s| s.id.clone())
            .collect();
        for id in links {
            let Ok(Some(url)) = self.secrets.get(&secret_key(&id)) else {
                self.lock().failures.entry(id).or_insert((now, "the link is missing from the secret store".into()));
                continue;
            };
            let outcome = self.fetcher.fetch(&id, &url, now).await;
            let mut state = self.lock();
            match outcome {
                FetchOutcome::Updated => {
                    state.failures.remove(&id);
                    state.redraw.dirty = true;
                    self.changed.notify_one();
                }
                FetchOutcome::NotModified => {
                    state.failures.remove(&id);
                }
                FetchOutcome::Failed { reason } => {
                    state.failures.entry(id).or_insert((now, reason));
                }
            }
        }
    }

    /// Called every minute: the render input when the wallpaper is due a redraw.
    /// A timed redraw that would draw the picture already shown is skipped, so
    /// no web engine is started for it.
    pub fn tick(&self, now: NaiveDateTime) -> Option<RenderInput> {
        if !self.is_applied() {
            return None;
        }
        let dirty = {
            let mut state = self.lock();
            state.redraw.locked = self.desktop.session_locked();
            state.redraw.battery_saver = self.desktop.battery_saver();
            state.redraw.paused = state.settings.paused;
            if decide_redraw(now, &state.redraw) != RedrawDecision::Now {
                return None;
            }
            state.redraw.last_redraw = Some(now);
            std::mem::take(&mut state.redraw.dirty)
        };
        let input = self.render_input(now).ok()?;
        self.lock().redraw.next_change = next_change(&input.coming, now);
        let shown = self.lock().last_wallpaper.as_ref().is_some_and(|s| same_picture(&s.input, &input));
        if shown && !dirty {
            return None;
        }
        Some(input)
    }

    pub fn mark_dirty(&self) {
        self.lock().redraw.dirty = true;
        self.changed.notify_one();
    }

    /// Waits until something marks a redraw due, or `limit` passes.
    pub async fn wait_for_change(&self, limit: std::time::Duration) {
        let _ = tokio::time::timeout(limit, self.changed.notified()).await;
    }

    /// Pauses or resumes redrawing. Returns whether Backlith is now paused.
    pub fn toggle_pause(&self) -> bool {
        if self.lock().settings.paused {
            let _ = self.resume();
            false
        } else {
            let _ = self.pause();
            true
        }
    }

    /// Redraws again and keeps doing so across restarts.
    pub fn resume(&self) -> Result<(), String> {
        let mut state = self.lock();
        state.settings.paused = false;
        state.redraw.dirty = true;
        // Resuming takes the wallpaper back from whatever is there now.
        state.last_wallpaper = None;
        self.changed.notify_one();
        self.save(&state)
    }
}

#[cfg(test)]
#[path = "core_tests.rs"]
mod tests;
