// SPDX-License-Identifier: GPL-3.0-or-later
//! The real Windows desktop. Icons go through the desktop's shell view
//! (`IFolderView2`). Every function here must run on a COM thread (STA).

use backlith_core::{DesktopIcon, PointPx, RectPx};
use windows::core::{Interface, HSTRING, PWSTR};
use windows::Win32::Foundation::POINT;
use windows::Win32::System::Variant::{VARIANT, VT_I4};
use windows::Win32::System::Com::{CoCreateInstance, CoTaskMemFree, IServiceProvider, CLSCTX_LOCAL_SERVER};
use windows::Win32::UI::Shell::Common::{ITEMIDLIST, STRRET};
use windows::Win32::UI::Shell::{
    DesktopWallpaper, IDesktopWallpaper, IFolderView2, IShellBrowser, IShellFolder, IShellWindows, ShellWindows, StrRetToStrW, FWF_AUTOARRANGE, SHGDNF, SHGDN_FORPARSING,
    SHGDN_NORMAL, SID_STopLevelBrowser, SVGIO_ALLVIEW, SVSI_POSITIONITEM, SWC_DESKTOP, SWFO_NEEDDISPATCH,
};

/// The desktop's folder view, found the documented way: the shell window
/// of class "desktop", its top-level browser, and its active view.
pub fn folder_view() -> anyhow::Result<IFolderView2> {
    unsafe {
        let windows: IShellWindows = CoCreateInstance(&ShellWindows, None, CLSCTX_LOCAL_SERVER)?;
        // CSIDL_DESKTOP as a VT_I4 VARIANT: zero, typed as a 4-byte integer.
        let (mut loc, root) = (VARIANT::default(), VARIANT::default());
        (*loc.Anonymous.Anonymous).vt = VT_I4;
        let mut hwnd = 0;
        let dispatch = windows.FindWindowSW(&loc, &root, SWC_DESKTOP, &mut hwnd, SWFO_NEEDDISPATCH)?;
        let browser: IShellBrowser = dispatch.cast::<IServiceProvider>()?.QueryService(&SID_STopLevelBrowser)?;
        Ok(browser.QueryActiveShellView()?.cast()?)
    }
}

fn display_name(folder: &IShellFolder, item: *const ITEMIDLIST, flags: SHGDNF) -> anyhow::Result<String> {
    unsafe {
        let mut strret = STRRET::default();
        folder.GetDisplayNameOf(item, flags, &mut strret)?;
        let mut text = PWSTR::null();
        StrRetToStrW(&mut strret, Some(item), &mut text)?;
        let s = text.to_string();
        CoTaskMemFree(Some(text.0 as _));
        Ok(s?)
    }
}

/// Every icon on the desktop. `id` is the item's parsing name (its full
/// path, or a shell GUID path for items like the Recycle Bin).
pub fn icons(view: &IFolderView2) -> anyhow::Result<Vec<DesktopIcon>> {
    unsafe {
        let folder: IShellFolder = view.GetFolder()?;
        let mut out = Vec::new();
        for i in 0..view.ItemCount(SVGIO_ALLVIEW)? {
            let item = view.Item(i)?;
            let result = (|| -> anyhow::Result<DesktopIcon> {
                let at = view.GetItemPosition(item)?;
                Ok(DesktopIcon {
                    id: display_name(&folder, item, SHGDN_FORPARSING)?,
                    name: display_name(&folder, item, SHGDN_NORMAL)?,
                    position: PointPx { x: at.x, y: at.y },
                })
            })();
            CoTaskMemFree(Some(item as _));
            out.push(result?);
        }
        Ok(out)
    }
}

/// Moves icons, by id, to view coordinates. Ids that aren't on the desktop
/// are skipped. Positions only stick with Auto arrange off.
pub fn move_icons(view: &IFolderView2, moves: &[(String, PointPx)]) -> anyhow::Result<()> {
    if auto_arrange(view)? {
        anyhow::bail!("icons can't be moved while Auto arrange is on");
    }
    unsafe {
        let folder: IShellFolder = view.GetFolder()?;
        let (mut items, mut points) = (Vec::new(), Vec::new());
        let mut result = Ok(());
        for i in 0..view.ItemCount(SVGIO_ALLVIEW)? {
            let item = view.Item(i)?;
            match display_name(&folder, item, SHGDN_FORPARSING) {
                Ok(id) => match moves.iter().find(|(m, _)| *m == id) {
                    Some((_, at)) => {
                        items.push(item as *const ITEMIDLIST);
                        points.push(POINT { x: at.x, y: at.y });
                        continue;
                    }
                    None => {}
                },
                Err(e) => result = Err(e),
            }
            CoTaskMemFree(Some(item as _));
        }
        if result.is_ok() && !items.is_empty() {
            result = view
                .SelectAndPositionItems(items.len() as u32, items.as_ptr(), Some(points.as_ptr()), SVSI_POSITIONITEM.0 as u32)
                .map_err(Into::into);
        }
        for item in items {
            CoTaskMemFree(Some(item as _));
        }
        result
    }
}

/// The primary monitor's device path for `IDesktopWallpaper`: the monitor
/// whose rectangle starts at (0, 0).
fn primary_monitor(wallpaper: &IDesktopWallpaper) -> anyhow::Result<HSTRING> {
    unsafe {
        for i in 0..wallpaper.GetMonitorDevicePathCount()? {
            let path = wallpaper.GetMonitorDevicePathAt(i)?;
            let id = HSTRING::from_wide(path.as_wide());
            CoTaskMemFree(Some(path.0 as _));
            // A detached monitor has no rectangle; skip it.
            if let Ok(r) = wallpaper.GetMonitorRECT(&id) {
                if r.left == 0 && r.top == 0 {
                    return Ok(id);
                }
            }
        }
    }
    anyhow::bail!("no primary monitor found")
}

fn desktop_wallpaper() -> anyhow::Result<IDesktopWallpaper> {
    Ok(unsafe { CoCreateInstance(&DesktopWallpaper, None, CLSCTX_LOCAL_SERVER)? })
}

/// The primary monitor's wallpaper file, or None for a solid colour.
pub fn current_wallpaper() -> anyhow::Result<Option<String>> {
    let wallpaper = desktop_wallpaper()?;
    let id = primary_monitor(&wallpaper)?;
    unsafe {
        let path = wallpaper.GetWallpaper(&id)?;
        let s = path.to_string();
        CoTaskMemFree(Some(path.0 as _));
        let s = s?;
        Ok((!s.is_empty()).then_some(s))
    }
}

pub fn set_wallpaper(file: &std::path::Path) -> anyhow::Result<()> {
    let wallpaper = desktop_wallpaper()?;
    let id = primary_monitor(&wallpaper)?;
    unsafe { wallpaper.SetWallpaper(&id, &HSTRING::from(file.as_os_str()))? };
    Ok(())
}

/// The primary monitor: its whole rectangle, its work area (without the
/// taskbar), both in physical pixels, and its scale (1.0 at 100%). Physical
/// only in a per-monitor DPI aware process, which Tauri apps are.
pub fn primary_screen() -> anyhow::Result<(RectPx, RectPx, f64)> {
    use windows::Win32::Graphics::Gdi::{GetMonitorInfoW, MonitorFromPoint, MONITORINFO, MONITOR_DEFAULTTOPRIMARY};
    use windows::Win32::UI::HiDpi::{GetDpiForMonitor, MDT_EFFECTIVE_DPI};
    let rect = |r: windows::Win32::Foundation::RECT| RectPx { x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top };
    unsafe {
        let monitor = MonitorFromPoint(POINT { x: 0, y: 0 }, MONITOR_DEFAULTTOPRIMARY);
        let mut info = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
        anyhow::ensure!(GetMonitorInfoW(monitor, &mut info).as_bool(), "could not read the primary monitor");
        let (mut dpi, mut _y) = (0, 0);
        GetDpiForMonitor(monitor, MDT_EFFECTIVE_DPI, &mut dpi, &mut _y)?;
        Ok((rect(info.rcMonitor), rect(info.rcWork), dpi as f64 / 96.0))
    }
}

/// The icon grid's cell size, in the view's coordinates.
pub fn spacing(view: &IFolderView2) -> anyhow::Result<PointPx> {
    let mut p = POINT::default();
    unsafe { view.GetSpacing(&mut p)? };
    Ok(PointPx { x: p.x, y: p.y })
}

pub fn auto_arrange(view: &IFolderView2) -> anyhow::Result<bool> {
    Ok(unsafe { view.GetCurrentFolderFlags()? } & FWF_AUTOARRANGE.0 as u32 != 0)
}
