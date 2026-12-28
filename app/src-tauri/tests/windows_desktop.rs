// SPDX-License-Identifier: GPL-3.0-or-later
//! The real Windows desktop. The plain tests only read it. The `#[ignore]`d
//! ones change it and put it back; run them by name, and only with the
//! author's yes (plan 2's rule): `cargo xwin test … -- --ignored <name>`.
#![cfg(windows)]

use backlith_app::desktop::windows::WindowsDesktop;
use backlith_app::desktop::Desktop;
use backlith_core::PointPx;

fn desktop() -> WindowsDesktop {
    WindowsDesktop::new().expect("desktop")
}

#[test]
fn screen_and_work_area_are_physical_and_nested() {
    let d = desktop();
    let (screen, work) = (d.screen().unwrap(), d.work_area().unwrap());
    assert!(screen.w > 0 && screen.h > 0);
    assert!(work.x >= screen.x && work.y >= screen.y && work.x + work.w <= screen.x + screen.w && work.y + work.h <= screen.y + screen.h);
    let grid = d.icon_grid().unwrap();
    assert!(grid.scale >= 1.0 && grid.cell_w > 0 && grid.cell_h > 0);
    println!("screen {screen:?}, work area {work:?}, grid {grid:?}");
}

#[test]
fn icons_have_unique_ids_and_real_files() {
    let icons = desktop().list_icons().unwrap();
    let mut ids: Vec<&str> = icons.iter().map(|i| i.id.as_str()).collect();
    ids.sort();
    ids.dedup();
    assert_eq!(ids.len(), icons.len(), "two icons share an id");
    for icon in &icons {
        // Shell items like This PC have `::{GUID}` ids; the rest are paths.
        assert!(icon.id.starts_with("::") || std::path::Path::new(&icon.id).exists(), "{} has no file", icon.id);
        println!("{:>5},{:>5}  {}", icon.position.x, icon.position.y, icon.name);
    }
}

#[test]
fn wallpaper_is_readable_and_unlocked_session() {
    let d = desktop();
    if let Some(path) = d.current_wallpaper().unwrap() {
        assert!(std::path::Path::new(&path).exists(), "{path} is missing");
    }
    assert!(!d.session_locked(), "tests run in an unlocked session");
    let _ = d.battery_saver();
}

/// Windows accepts the notification, with the texts as written, whatever they hold. Shows nothing.
#[test]
fn a_reminder_holds_its_texts() {
    let _com = desktop();
    let (title, text) = ("Essay <draft> & \"notes\" 📝", "Due in 1 hour");
    let xml = backlith_app::desktop::windows::reminder(title, text).unwrap();
    let lines = xml.GetElementsByTagName(&"text".into()).unwrap();
    assert_eq!((lines.Item(0).unwrap().InnerText().unwrap(), lines.Item(1).unwrap().InnerText().unwrap()), (title.into(), text.into()));
}

/// Backlith has to be installed: Windows shows notifications only from an app it knows.
#[test]
#[ignore = "shows a real notification; run only with the author's yes"]
fn shows_a_reminder() {
    desktop().notify("Backlith test", "In 10 minutes").unwrap();
}

/// Moves the first icon one cell right and back. Needs Auto arrange off.
#[test]
#[ignore = "moves a real icon; run only with the author's yes"]
fn moves_an_icon_and_reads_it_back() {
    let d = desktop();
    assert!(!d.auto_arrange().unwrap(), "turn Auto arrange off first");
    let (icons, grid) = (d.list_icons().unwrap(), d.icon_grid().unwrap());
    let taken: Vec<PointPx> = icons.iter().map(|i| i.position).collect();
    // An icon whose right-hand cell is free, so Windows doesn't nudge it.
    let icon = icons
        .iter()
        .find(|i| !taken.contains(&PointPx { x: i.position.x + grid.cell_w, y: i.position.y }))
        .expect("an icon with a free cell to its right");
    let to = PointPx { x: icon.position.x + grid.cell_w, y: icon.position.y };
    d.move_icons(&[(icon.id.clone(), to)]).unwrap();
    let moved = d.list_icons().unwrap().into_iter().find(|i| i.id == icon.id).unwrap().position;
    d.move_icons(&[(icon.id.clone(), icon.position)]).unwrap();
    let back = d.list_icons().unwrap().into_iter().find(|i| i.id == icon.id).unwrap().position;
    assert_eq!(moved, to);
    assert_eq!(back, icon.position);
}

/// Sets a plain picture as the wallpaper and puts the old one back.
#[test]
#[ignore = "changes the real wallpaper; run only with the author's yes"]
fn sets_the_wallpaper_and_restores_it() {
    let d = desktop();
    let old = d.current_wallpaper().unwrap().expect("a wallpaper file to restore");
    // A 1×1 dark BMP: Windows takes BMP wallpapers, and it needs no checksums.
    let file = std::env::temp_dir().join("backlith-test-wallpaper.bmp");
    let mut bmp = b"BM".to_vec();
    for v in [58u32, 0, 54, 40, 1, 1] {
        bmp.extend(v.to_le_bytes());
    }
    bmp.extend(1u16.to_le_bytes());
    bmp.extend(24u16.to_le_bytes());
    for v in [0u32, 4, 2835, 2835, 0, 0] {
        bmp.extend(v.to_le_bytes());
    }
    bmp.extend([0x30, 0x20, 0x10, 0]);
    std::fs::write(&file, bmp).unwrap();
    let set = d.set_wallpaper(&file).and_then(|()| d.current_wallpaper());
    d.set_wallpaper(std::path::Path::new(&old)).unwrap();
    assert_eq!(set.unwrap().as_deref(), Some(file.to_str().unwrap()));
    assert_eq!(d.current_wallpaper().unwrap().as_deref(), Some(old.as_str()));
}

#[test]
fn both_desktop_folders_are_found() {
    let folders = backlith_app::desktop::windows::desktop_folders().unwrap();
    assert_eq!(folders.len(), 2);
    for f in &folders {
        assert!(f.is_dir(), "{} is not a folder", f.display());
    }
}

/// Creates a file on the user's Desktop, expects the watcher to report it,
/// and deletes it again.
#[test]
#[ignore = "creates a file on the real Desktop; run only with the author's yes"]
fn the_watcher_reports_a_new_desktop_file() {
    use backlith_app::desktop::windows::{desktop_folders, watch, DesktopChange};
    let (tx, rx) = std::sync::mpsc::channel();
    watch(move |c| {
        let _ = tx.send(c);
    })
    .unwrap();
    let file = desktop_folders().unwrap()[0].join("backlith-watch-test.txt");
    std::fs::write(&file, b"Backlith's watcher test; safe to delete.").unwrap();
    let got = rx.recv_timeout(std::time::Duration::from_secs(10));
    std::fs::remove_file(&file).unwrap();
    assert_eq!(got, Ok(DesktopChange::Files));
}

/// Writes, reads and deletes a test value under the user's Run key.
#[test]
#[ignore = "writes to the user's Run key and removes it; run only with the author's yes"]
fn run_entries_are_written_read_and_removed() {
    use backlith_app::desktop::windows::{run_entry, set_run_entry};
    let name = "BacklithTest";
    set_run_entry(name, Some(r#""C:\Program Files\Backlith Test\backlith.exe""#)).unwrap();
    let read = run_entry(name);
    set_run_entry(name, None).unwrap();
    assert_eq!(read.unwrap().as_deref(), Some(r#""C:\Program Files\Backlith Test\backlith.exe""#));
    assert_eq!(run_entry(name).unwrap(), None);
    set_run_entry(name, None).unwrap(); // deleting what isn't there is fine
}
