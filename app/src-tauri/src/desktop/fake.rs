// SPDX-License-Identifier: GPL-3.0-or-later
//! A pretend Windows desktop: a 1920×1080 screen with a 48 px taskbar, a
//! 100 px icon grid and twelve icons, two of them named "New folder".

use std::path::Path;
use std::sync::Mutex;

use backlith_core::{DesktopIcon, IconGrid, PointPx, RectPx};

use super::Desktop;

struct State {
    icons: Vec<DesktopIcon>,
    auto_arrange: bool,
    align_to_grid: bool,
    cell: i32,
    start_at_sign_in: Option<bool>,
    wallpaper: Option<String>,
    notified: Vec<String>,
}

pub struct FakeDesktop {
    state: Mutex<State>,
}

const NAMES: [&str; 10] = ["Recycle Bin", "Projects", "Downloads", "Notes.txt", "Report.pdf", "Photos", "Terminal", "Music", "Budget.xlsx", "Slides.pptx"];

impl FakeDesktop {
    pub fn new(wallpaper: Option<String>) -> Self {
        let mut icons: Vec<DesktopIcon> = NAMES
            .iter()
            .enumerate()
            .map(|(i, n)| DesktopIcon { id: format!("C:\\Users\\me\\Desktop\\{n}"), name: n.to_string(), position: PointPx { x: 0, y: i as i32 * 100 } })
            .collect();
        icons.push(DesktopIcon { id: "C:\\Users\\me\\Desktop\\New folder".into(), name: "New folder".into(), position: PointPx { x: 100, y: 0 } });
        icons.push(DesktopIcon { id: "C:\\Users\\Public\\Desktop\\New folder".into(), name: "New folder".into(), position: PointPx { x: 100, y: 100 } });
        Self { state: Mutex::new(State { icons, auto_arrange: true, align_to_grid: true, cell: 100, start_at_sign_in: None, wallpaper, notified: Vec::new() }) }
    }

    /// What Backlith last asked for, if anything (for tests).
    pub fn starts_at_sign_in(&self) -> Option<bool> {
        self.state().start_at_sign_in
    }

    /// Another icon size, as by Ctrl and the wheel on the desktop (for tests).
    pub fn set_cell(&self, px: i32) {
        self.state().cell = px;
    }

    /// The reminders shown since the last call, as "title: text" (for tests).
    pub fn take_notified(&self) -> Vec<String> {
        std::mem::take(&mut self.state().notified)
    }

    fn state(&self) -> std::sync::MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
    }
}

impl Desktop for FakeDesktop {
    fn screen(&self) -> anyhow::Result<RectPx> {
        Ok(RectPx { x: 0, y: 0, w: 1920, h: 1080 })
    }
    fn work_area(&self) -> anyhow::Result<RectPx> {
        Ok(RectPx { x: 0, y: 0, w: 1920, h: 1032 })
    }
    fn icon_grid(&self) -> anyhow::Result<IconGrid> {
        let cell = self.state().cell;
        Ok(IconGrid { cell_w: cell, cell_h: cell, scale: 1.0 })
    }
    fn list_icons(&self) -> anyhow::Result<Vec<DesktopIcon>> {
        Ok(self.state().icons.clone())
    }
    fn auto_arrange(&self) -> anyhow::Result<bool> {
        Ok(self.state().auto_arrange)
    }
    fn set_auto_arrange(&self, on: bool) -> anyhow::Result<()> {
        self.state().auto_arrange = on;
        Ok(())
    }
    fn align_to_grid(&self) -> anyhow::Result<bool> {
        Ok(self.state().align_to_grid)
    }
    fn set_align_to_grid(&self, on: bool) -> anyhow::Result<()> {
        self.state().align_to_grid = on;
        Ok(())
    }
    fn move_icons(&self, moves: &[(String, PointPx)]) -> anyhow::Result<()> {
        let mut s = self.state();
        if s.auto_arrange {
            anyhow::bail!("icons can't be moved while Auto arrange is on");
        }
        for (id, at) in moves {
            if let Some(icon) = s.icons.iter_mut().find(|i| &i.id == id) {
                icon.position = *at;
            }
        }
        Ok(())
    }
    fn current_wallpaper(&self) -> anyhow::Result<Option<String>> {
        Ok(self.state().wallpaper.clone())
    }
    fn clear_wallpaper(&self) -> anyhow::Result<()> {
        self.state().wallpaper = None;
        Ok(())
    }
    fn set_wallpaper(&self, png: &Path) -> anyhow::Result<()> {
        eprintln!("[pretend desktop] wallpaper set to {}", png.display());
        self.state().wallpaper = Some(png.display().to_string());
        Ok(())
    }
    fn set_start_at_sign_in(&self, on: bool) -> anyhow::Result<()> {
        self.state().start_at_sign_in = Some(on);
        Ok(())
    }
    fn notify(&self, title: &str, text: &str) -> anyhow::Result<()> {
        eprintln!("[pretend desktop] reminder: {title}: {text}");
        self.state().notified.push(format!("{title}: {text}"));
        Ok(())
    }
    fn battery_saver(&self) -> bool {
        false
    }
    fn session_locked(&self) -> bool {
        false
    }
}
