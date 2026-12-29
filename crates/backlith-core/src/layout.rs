// SPDX-License-Identifier: GPL-3.0-or-later
//! The layout of the background: what sits behind the tools, and where each
//! tool and icon zone is. Rectangles are stored as fractions of the work
//! area (the screen minus the taskbar), so a layout survives a change of
//! resolution or scaling.

use chrono::{Duration, NaiveDate, NaiveTime};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::week::{Occurrence, WeekOptions};

/// A rectangle in fractions (0..1) of the work area.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct RectF {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

/// A rectangle in physical screen pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct RectPx {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct PointPx {
    pub x: i32,
    pub y: i32,
}

/// Windows' desktop icon grid, in physical pixels, and the display scaling.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct IconGrid {
    pub cell_w: i32,
    pub cell_h: i32,
    pub scale: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum CalendarStyle {
    TimeGrid,
    DayStacks,
    Skyline,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CalendarToolSettings {
    pub style: CalendarStyle,
    pub week: WeekOptions,
    /// The calendars shown. Empty means every enabled calendar.
    pub calendar_ids: Vec<String>,
    pub show_titles: bool,
    /// The Time grid's first hour; it starts earlier for an earlier event.
    /// Missing from settings saved before it could be changed.
    #[serde(default = "default_day_start_hour")]
    pub day_start_hour: u8,
    /// The Time grid's last hour (24 is midnight); it ends later for a later event.
    #[serde(default = "default_day_end_hour")]
    pub day_end_hour: u8,
}

fn default_day_start_hour() -> u8 {
    7
}

fn default_day_end_hour() -> u8 {
    22
}

impl Default for CalendarToolSettings {
    fn default() -> Self {
        Self {
            style: CalendarStyle::TimeGrid,
            week: WeekOptions::default(),
            calendar_ids: Vec::new(),
            show_titles: true,
            day_start_hour: default_day_start_hour(),
            day_end_hour: default_day_end_hour(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ZoneSettings {
    pub name: String,
    /// New desktop icons are moved into this zone. Exactly one zone has it.
    pub takes_new_icons: bool,
    /// Icon ids in the order they fill the zone, row by row.
    pub icon_order: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct BoardColumn {
    pub name: String,
    /// Each card's text, from the top down.
    pub cards: Vec<String>,
}

/// A Kanban board for one part of the user's life, such as an internship or
/// the house. The last column holds what's done. With only one column it is a
/// list of what's to do, shown without the column's name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct BoardSettings {
    pub name: String,
    pub columns: Vec<BoardColumn>,
}

/// What a card says, and the day it is due when it ends in that:
/// `Report (due 2027-01-08)`. So a card is still plain text, for an older
/// Backlith and for AI agents too. The same as readCard in app/src/render/format.ts.
pub fn read_card(card: &str) -> (&str, Option<NaiveDate>) {
    let parts = card.strip_suffix(')').and_then(|c| c.rsplit_once("(due "));
    let due = parts.and_then(|(text, day)| Some((text.trim_end(), NaiveDate::parse_from_str(day, "%Y-%m-%d").ok().filter(|_| day.len() == 10)?)));
    match due {
        Some((text, day)) if !text.is_empty() => (text, Some(day)),
        _ => (card, None),
    }
}

/// The cards that are due and not done yet, each on its day, as what lasts all
/// day in a calendar with its board's id.
pub fn due_cards(layout: &Layout) -> Vec<Occurrence> {
    let mut out = Vec::new();
    for item in &layout.items {
        let ItemKind::Board(board) = &item.item else { continue };
        // The last of several columns holds what's done.
        let open = if board.columns.len() > 1 { board.columns.len() - 1 } else { 1 };
        for card in board.columns.iter().take(open).flat_map(|c| &c.cards) {
            let (text, Some(day)) = read_card(card) else { continue };
            let start = day.and_time(NaiveTime::MIN);
            out.push(Occurrence { calendar_id: item.id.clone(), title: text.to_string(), location: None, start, end: start + Duration::days(1), all_day: true, counts_as_busy: false, color: None, event: None });
        }
    }
    out
}

/// A few lines of text, with a heading if they need one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct NoteSettings {
    /// Its heading. Can be empty.
    pub name: String,
    pub text: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum ItemKind {
    Calendar(CalendarToolSettings),
    IconZone(ZoneSettings),
    Board(BoardSettings),
    /// What is on now and what comes next, in every calendar that is on.
    UpNext,
    /// The days left to deadlines, and to events that say so.
    Countdown,
    Note(NoteSettings),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct LayoutItem {
    pub id: String,
    pub rect: RectF,
    pub item: ItemKind,
}

/// What sits behind the tools.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Base {
    Color { hex: String },
    Image { path: String },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct Layout {
    pub version: u32,
    pub base: Base,
    pub items: Vec<LayoutItem>,
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum LayoutError {
    #[error("A layout can hold only one {0}.")]
    Two(&'static str),
    #[error("“{0}” and “{1}” overlap.")]
    Overlap(String, String),
    #[error("“{0}” goes past the edge of the screen.")]
    OutOfBounds(String),
    #[error("Exactly one icon zone must take new icons.")]
    NewIconsZone,
    #[error("The day must start before it ends.")]
    DayHours,
}

/// Slack for comparing fractions, far below a pixel on any screen.
const EPS: f64 = 1e-9;

pub fn to_px(r: &RectF, work_area: &RectPx) -> RectPx {
    let (w, h) = (f64::from(work_area.w), f64::from(work_area.h));
    RectPx {
        x: work_area.x + (r.x * w).round() as i32,
        y: work_area.y + (r.y * h).round() as i32,
        w: (r.w * w).round() as i32,
        h: (r.h * h).round() as i32,
    }
}

pub fn to_fraction(r: &RectPx, work_area: &RectPx) -> RectF {
    let (w, h) = (f64::from(work_area.w.max(1)), f64::from(work_area.h.max(1)));
    RectF {
        x: f64::from(r.x - work_area.x) / w,
        y: f64::from(r.y - work_area.y) / h,
        w: f64::from(r.w) / w,
        h: f64::from(r.h) / h,
    }
}

fn round_to(value: i32, step: i32) -> i32 {
    ((f64::from(value) / f64::from(step)).round() as i32) * step
}

/// Rounds a rectangle onto the icon grid, at least one cell each way, inside the work area.
pub fn snap_to_grid(r: &RectPx, work_area: &RectPx, grid: &IconGrid) -> RectPx {
    let (x, right) = snap_span(r.x, r.x + r.w, grid.cell_w.max(1), work_area.x, work_area.x + work_area.w);
    let (y, bottom) = snap_span(r.y, r.y + r.h, grid.cell_h.max(1), work_area.y, work_area.y + work_area.h);
    RectPx { x, y, w: right - x, h: bottom - y }
}

/// The nearest of: the grid line near `v`, or either end of `lo..=hi`. The
/// work area is rarely a whole number of cells, so its edges must be snap
/// points too, or a block could never reach the taskbar again once moved.
fn snap_edge(v: i32, cell: i32, lo: i32, hi: i32) -> i32 {
    let grid = lo + round_to(v - lo, cell);
    [lo, hi].into_iter().fold(grid, |best, c| if (c - v).abs() < (best - v).abs() { c } else { best }).clamp(lo, hi)
}

/// Snaps both ends of a span, keeping it at least one cell long and inside `lo..=hi`.
fn snap_span(start: i32, end: i32, cell: i32, lo: i32, hi: i32) -> (i32, i32) {
    let (mut a, mut b) = (snap_edge(start, cell, lo, hi), snap_edge(end, cell, lo, hi));
    if b - a < cell {
        b = hi.min(a + cell);
        a = lo.max(b - cell);
    }
    (a, b)
}

/// Room for something new, for when the planner isn't there to place it: the
/// first free spot, row by row on the icon grid, or else the calendar's right
/// end, with the calendar narrowed for it. What's left under it goes to it when
/// that's too low for another one. None when making room would leave the
/// calendar under 8 cells wide, or it is too short. Keep in step with
/// NEW_PX, findFreeSpot, fill and makeRoom in app/src/planner/geometry.ts.
pub fn room_for(item: &ItemKind, layout: &Layout, work_area: &RectPx, grid: &IconGrid) -> Option<(Layout, RectPx)> {
    // In CSS px. The planner places calendars and icon zones itself.
    let (w, h) = match item {
        ItemKind::Board(_) => (440.0, 300.0),
        ItemKind::UpNext => (300.0, 300.0),
        _ => (300.0, 200.0),
    };
    let cells = |css: f64, cell: i32| (css * grid.scale / f64::from(cell)).ceil() as i32 * cell;
    let (cw, ch) = (grid.cell_w.max(1), grid.cell_h.max(1));
    let (w, h) = (cells(w, cw), cells(h, ch));
    let (right, bottom) = (work_area.x + work_area.w, work_area.y + work_area.h);
    let taken: Vec<RectPx> = layout.items.iter().map(|i| to_px(&i.rect, work_area)).collect();
    let fill = |room: i32| if room - h < h { room } else { h };
    for y in (work_area.y..=bottom - h).step_by(ch as usize) {
        for x in (work_area.x..=right - w).step_by(cw as usize) {
            let w = if right - (x + w) < cw { right - x } else { w };
            if !taken.iter().any(|o| x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h) {
                let floor = taken.iter().filter(|o| o.y >= y + h && o.x < x + w && x < o.x + o.w).map(|o| o.y).fold(bottom, i32::min);
                return Some((layout.clone(), RectPx { x, y, w, h: fill(floor - y) }));
            }
        }
    }
    let at = layout.items.iter().position(|i| matches!(i.item, ItemKind::Calendar(_)))?;
    let calendar = taken[at];
    let edge = calendar.x + calendar.w;
    let x = work_area.x + (edge - w - work_area.x).div_euclid(cw) * cw;
    if x - calendar.x < 8 * cw || h > calendar.h {
        return None;
    }
    let mut layout = layout.clone();
    layout.items[at].rect = to_fraction(&RectPx { w: x - calendar.x, ..calendar }, work_area);
    Some((layout, RectPx { x, y: calendar.y, w: edge - x, h: fill(calendar.h) }))
}

fn overlaps(a: &RectF, b: &RectF) -> bool {
    a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS
}

/// Pairs of item ids whose rectangles overlap. Touching edges don't count.
pub fn find_overlaps(layout: &Layout) -> Vec<(String, String)> {
    let items = &layout.items;
    let mut pairs = Vec::new();
    for (i, a) in items.iter().enumerate() {
        for b in &items[i + 1..] {
            if overlaps(&a.rect, &b.rect) {
                pairs.push((a.id.clone(), b.id.clone()));
            }
        }
    }
    pairs
}

pub fn validate_layout(layout: &Layout) -> Result<(), LayoutError> {
    // They show all there is, so a second one would only repeat the first.
    let count = |is: fn(&ItemKind) -> bool| layout.items.iter().filter(|i| is(&i.item)).count();
    for (n, name) in [
        (count(|i| matches!(i, ItemKind::Calendar(_))), "calendar"),
        (count(|i| matches!(i, ItemKind::UpNext)), "Up next"),
        (count(|i| matches!(i, ItemKind::Countdown)), "countdown"),
    ] {
        if n > 1 {
            return Err(LayoutError::Two(name));
        }
    }
    if layout.items.iter().any(|i| matches!(&i.item, ItemKind::Calendar(c) if c.day_start_hour >= c.day_end_hour || c.day_end_hour > 24)) {
        return Err(LayoutError::DayHours);
    }
    if let Some(bad) = layout.items.iter().find(|i| {
        let r = &i.rect;
        r.w <= 0.0 || r.h <= 0.0 || r.x < -EPS || r.y < -EPS || r.x + r.w > 1.0 + EPS || r.y + r.h > 1.0 + EPS
    }) {
        return Err(LayoutError::OutOfBounds(bad.id.clone()));
    }
    if let Some((a, b)) = find_overlaps(layout).into_iter().next() {
        return Err(LayoutError::Overlap(a, b));
    }
    let zones: Vec<&ZoneSettings> = layout
        .items
        .iter()
        .filter_map(|i| match &i.item {
            ItemKind::IconZone(z) => Some(z),
            _ => None,
        })
        .collect();
    if !zones.is_empty() && zones.iter().filter(|z| z.takes_new_icons).count() != 1 {
        return Err(LayoutError::NewIconsZone);
    }
    Ok(())
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    pub(crate) const WA: RectPx = RectPx { x: 0, y: 0, w: 1920, h: 1032 };
    pub(crate) const GRID: IconGrid = IconGrid { cell_w: 100, cell_h: 100, scale: 1.0 };

    pub(crate) fn zone(id: &str, rect: RectF, takes_new: bool, order: &[&str]) -> LayoutItem {
        LayoutItem {
            id: id.into(),
            rect,
            item: ItemKind::IconZone(ZoneSettings {
                name: id.into(),
                takes_new_icons: takes_new,
                icon_order: order.iter().map(|s| s.to_string()).collect(),
            }),
        }
    }
    pub(crate) fn calendar(id: &str, rect: RectF) -> LayoutItem {
        LayoutItem { id: id.into(), rect, item: ItemKind::Calendar(CalendarToolSettings::default()) }
    }
    pub(crate) fn layout(items: Vec<LayoutItem>) -> Layout {
        Layout { version: 1, base: Base::Color { hex: "#0D1117".into() }, items }
    }
    fn f(x: f64, y: f64, w: f64, h: f64) -> RectF {
        RectF { x, y, w, h }
    }

    #[test]
    fn fractions_round_trip_within_a_pixel() {
        let wa = RectPx { x: 0, y: 40, w: 2560, h: 1400 };
        for r in [RectPx { x: 0, y: 40, w: 300, h: 1400 }, RectPx { x: 333, y: 777, w: 1001, h: 99 }] {
            let back = to_px(&to_fraction(&r, &wa), &wa);
            assert!((back.x - r.x).abs() <= 1 && (back.y - r.y).abs() <= 1 && (back.w - r.w).abs() <= 1 && (back.h - r.h).abs() <= 1, "{r:?} → {back:?}");
        }
    }

    #[test]
    fn snapping_aligns_to_cells() {
        // Each edge goes to its nearest grid line; the bottom at 350 is halfway and rounds to 400.
        assert_eq!(snap_to_grid(&RectPx { x: 130, y: 40, w: 290, h: 310 }, &WA, &GRID), RectPx { x: 100, y: 0, w: 300, h: 400 });
        // At least one cell, and never past the work area.
        assert_eq!(snap_to_grid(&RectPx { x: 1880, y: 1000, w: 20, h: 20 }, &WA, &GRID), RectPx { x: 1820, y: 932, w: 100, h: 100 });
        // The work area's edges are snap points too (1032 isn't a whole number of cells).
        assert_eq!(snap_to_grid(&RectPx { x: 200, y: 100, w: 1000, h: 925 }, &WA, &GRID), RectPx { x: 200, y: 100, w: 1000, h: 932 });
        assert_eq!(snap_to_grid(&RectPx { x: 200, y: 0, w: 1000, h: 1032 }, &WA, &GRID), RectPx { x: 200, y: 0, w: 1000, h: 1032 });
    }

    #[test]
    fn a_card_says_when_it_is_due_until_it_is_done() {
        let day = NaiveDate::from_ymd_opt(2027, 1, 8);
        assert_eq!(read_card("Report (due 2027-01-08)"), ("Report", day));
        for plain in ["Report", "(due 2027-01-08)", "Report (due 2027-13-08)", "Report (due Friday)", "Report (due 2027-01-08) now", "Report (due 27-1-8)"] {
            assert_eq!(read_card(plain), (plain, None));
        }
        let column = |cards: &[&str]| BoardColumn { name: String::new(), cards: cards.iter().map(|c| c.to_string()).collect() };
        let due = |columns: Vec<BoardColumn>| {
            let board = LayoutItem { id: "house".into(), rect: f(0.0, 0.0, 1.0, 1.0), item: ItemKind::Board(BoardSettings { name: "House".into(), columns }) };
            due_cards(&layout(vec![board])).iter().map(|o| format!("{} {} {}", o.calendar_id, o.title, o.start.date())).collect::<Vec<_>>()
        };
        let cards = ["Rent (due 2027-01-01)", "Bins"];
        assert_eq!(due(vec![column(&cards)]), ["house Rent 2027-01-01"]);
        assert_eq!(due(vec![column(&[]), column(&cards)]), Vec::<String>::new(), "done");
        assert_eq!(due(vec![column(&cards), column(&["Taxes (due 2027-05-31)"]), column(&cards)]), ["house Rent 2027-01-01", "house Taxes 2027-05-31"]);
    }

    #[test]
    fn touching_edges_do_not_overlap() {
        let a = calendar("cal", f(0.0, 0.0, 0.5, 1.0));
        let b = zone("zone", f(0.5, 0.0, 0.5, 1.0), true, &[]);
        assert!(find_overlaps(&layout(vec![a.clone(), b])).is_empty());
        let c = zone("zone", f(0.5 - 1.0 / 1920.0, 0.0, 0.5, 1.0), true, &[]);
        assert_eq!(find_overlaps(&layout(vec![a, c])), vec![("cal".to_string(), "zone".to_string())]);
    }

    #[test]
    fn layout_rules() {
        let two = layout(vec![calendar("a", f(0.0, 0.0, 0.4, 1.0)), calendar("b", f(0.5, 0.0, 0.4, 1.0))]);
        assert_eq!(validate_layout(&two), Err(LayoutError::Two("calendar")));
        let item = |id: &str, x: f64, item: &ItemKind| LayoutItem { id: id.into(), rect: f(x, 0.0, 0.2, 0.2), item: item.clone() };
        let pair = |kind: ItemKind| validate_layout(&layout(vec![item("a", 0.0, &kind), item("b", 0.5, &kind)]));
        assert_eq!(pair(ItemKind::UpNext), Err(LayoutError::Two("Up next")));
        assert_eq!(pair(ItemKind::Countdown), Err(LayoutError::Two("countdown")));
        assert_eq!(pair(ItemKind::Note(NoteSettings { name: String::new(), text: "Milk".into() })), Ok(()));
        let none_new = layout(vec![zone("z", f(0.0, 0.0, 0.2, 1.0), false, &[])]);
        assert_eq!(validate_layout(&none_new), Err(LayoutError::NewIconsZone));
        let two_new = layout(vec![zone("z1", f(0.0, 0.0, 0.2, 0.5), true, &[]), zone("z2", f(0.0, 0.5, 0.2, 0.5), true, &[])]);
        assert_eq!(validate_layout(&two_new), Err(LayoutError::NewIconsZone));
        let mut backwards = calendar("cal", f(0.0, 0.0, 0.5, 1.0));
        if let ItemKind::Calendar(c) = &mut backwards.item {
            (c.day_start_hour, c.day_end_hour) = (9, 9);
        }
        assert_eq!(validate_layout(&layout(vec![backwards])), Err(LayoutError::DayHours));
        let late = layout(vec![calendar("cal", f(0.0, 0.0, 0.5, 1.0))]);
        let mut late_json = serde_json::to_value(&late).unwrap();
        late_json["items"][0]["item"]["dayEndHour"] = 25.into();
        assert_eq!(validate_layout(&serde_json::from_value(late_json).unwrap()), Err(LayoutError::DayHours));
        // Settings saved before the hours could be changed keep 7 am to 10 pm.
        let mut old = serde_json::to_value(CalendarToolSettings::default()).unwrap();
        old.as_object_mut().unwrap().retain(|k, _| !k.starts_with("day"));
        let read: CalendarToolSettings = serde_json::from_value(old).unwrap();
        assert_eq!((read.day_start_hour, read.day_end_hour), (7, 22));
        let past = layout(vec![calendar("cal", f(0.7, 0.0, 0.4, 1.0))]);
        assert_eq!(validate_layout(&past), Err(LayoutError::OutOfBounds("cal".into())));
        let overlap = layout(vec![calendar("cal", f(0.1, 0.0, 0.5, 1.0)), zone("z", f(0.0, 0.0, 0.2, 1.0), true, &[])]);
        assert_eq!(validate_layout(&overlap), Err(LayoutError::Overlap("cal".into(), "z".into())));
        let fine = layout(vec![zone("z", f(0.0, 0.0, 0.2, 1.0), true, &[]), calendar("cal", f(0.25, 0.0, 0.75, 1.0))]);
        assert_eq!(validate_layout(&fine), Ok(()));
        assert_eq!(validate_layout(&layout(vec![])), Ok(()));
    }

    /// The same places as in "three boards fit under each other" in app/src/planner/__tests__/geometry.test.ts.
    #[test]
    fn boards_get_the_places_the_planner_would_give_them() {
        let px = |x, w| f(f64::from(x) / 1920.0, 0.0, f64::from(w) / 1920.0, 1.0);
        let mut l = layout(vec![zone("zone", px(0, 100), true, &[]), calendar("cal", px(200, 1720))]);
        let mut spots = Vec::new();
        let board = ItemKind::Board(BoardSettings { name: String::new(), columns: Vec::new() });
        for n in 0..3 {
            let (next, spot) = room_for(&board, &l, &WA, &GRID).unwrap();
            l = next;
            l.items.push(LayoutItem { id: format!("b{n}"), rect: to_fraction(&spot, &WA), item: board.clone() });
            spots.push(spot);
        }
        // The last one takes the 132 px left under it, too low for another.
        assert_eq!(spots, [(0, 300), (300, 300), (600, 432)].map(|(y, h)| RectPx { x: 1400, y, w: 520, h }));
        assert_eq!(to_px(&l.items[1].rect, &WA), RectPx { x: 200, y: 0, w: 1200, h: 1032 });
        assert_eq!(validate_layout(&l), Ok(()));
        // A fourth would leave the calendar 700 px, under 8 cells.
        assert_eq!(room_for(&board, &l, &WA, &GRID), None);
        // The same sizes as in "what is new is as large on every way onto the desktop" there.
        let size = |item: ItemKind| room_for(&item, &layout(vec![]), &WA, &GRID).map(|(_, r)| (r.w, r.h));
        assert_eq!([size(board), size(ItemKind::UpNext), size(ItemKind::Countdown), size(ItemKind::Note(NoteSettings { name: String::new(), text: String::new() }))], [(500, 300), (300, 300), (300, 200), (300, 200)].map(Some));
    }

    #[test]
    fn items_serialise_with_a_kind_tag() {
        let json = serde_json::to_value(zone("z", f(0.0, 0.0, 0.2, 1.0), true, &["a"])).unwrap();
        assert_eq!(json["item"]["kind"], "iconZone");
        assert_eq!(json["item"]["takesNewIcons"], true);
    }
}
