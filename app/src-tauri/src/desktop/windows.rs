// SPDX-License-Identifier: GPL-3.0-or-later
//! The real Windows desktop. Icons go through the desktop's shell view
//! (`IFolderView2`), the wallpaper through `IDesktopWallpaper`. The free
//! functions must run on a COM thread (STA); [`WindowsDesktop`] owns one.
//! Findings behind the numbers here are in docs/decisions.md, spikes 2–4.

use std::path::Path;
use std::sync::mpsc;
use std::sync::Mutex;

use backlith_core::{DesktopIcon, IconGrid, PointPx, RectPx};
use windows::core::{Interface, HSTRING, PWSTR};
use windows::Win32::Foundation::POINT;
use windows::Win32::System::Variant::{VARIANT, VT_I4};
use windows::Win32::System::Com::{CoCreateInstance, CoTaskMemFree, IServiceProvider, CLSCTX_LOCAL_SERVER};
use windows::Win32::UI::Shell::Common::{ITEMIDLIST, STRRET};
use windows::Win32::UI::Shell::{
    DesktopWallpaper, IDesktopWallpaper, IFolderView2, IShellBrowser, IShellFolder, IShellWindows, ShellWindows, StrRetToStrW, FOLDERFLAGS, FWF_AUTOARRANGE, FWF_SNAPTOGRID, SHGDNF, SHGDN_FORPARSING,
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
        let mut result = (0..view.ItemCount(SVGIO_ALLVIEW)?).try_for_each(|i| -> anyhow::Result<()> {
            let item = view.Item(i)?;
            let id = display_name(&folder, item, SHGDN_FORPARSING);
            match id.as_ref().ok().and_then(|id| moves.iter().find(|(m, _)| m == id)) {
                Some((_, at)) => {
                    items.push(item as *const ITEMIDLIST);
                    points.push(POINT { x: at.x, y: at.y });
                }
                None => CoTaskMemFree(Some(item as _)),
            }
            id.map(drop)
        });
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
            if wallpaper.GetMonitorRECT(&id).is_ok_and(|r| r.left == 0 && r.top == 0) {
                return Ok(id);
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

/// No picture: Windows shows its background colour. An empty path is
/// `SPI_SETDESKWALLPAPER`'s documented way to remove the wallpaper.
pub fn clear_wallpaper() -> anyhow::Result<()> {
    use windows::Win32::UI::WindowsAndMessaging::{SystemParametersInfoW, SPIF_SENDCHANGE, SPIF_UPDATEINIFILE, SPI_SETDESKWALLPAPER};
    let empty: [u16; 1] = [0];
    unsafe { SystemParametersInfoW(SPI_SETDESKWALLPAPER, 0, Some(empty.as_ptr() as *mut _), SPIF_UPDATEINIFILE | SPIF_SENDCHANGE)? };
    Ok(())
}

pub fn set_wallpaper(file: &Path) -> anyhow::Result<()> {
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

pub fn set_auto_arrange(view: &IFolderView2, on: bool) -> anyhow::Result<()> {
    set_flag(view, FWF_AUTOARRANGE, on)
}

/// "Align icons to grid".
pub fn align_to_grid(view: &IFolderView2) -> anyhow::Result<bool> {
    Ok(unsafe { view.GetCurrentFolderFlags()? } & FWF_SNAPTOGRID.0 as u32 != 0)
}

pub fn set_align_to_grid(view: &IFolderView2, on: bool) -> anyhow::Result<()> {
    set_flag(view, FWF_SNAPTOGRID, on)
}

fn set_flag(view: &IFolderView2, flag: FOLDERFLAGS, on: bool) -> anyhow::Result<()> {
    let flag = flag.0 as u32;
    unsafe { view.SetCurrentFolderFlags(flag, if on { flag } else { 0 })? };
    Ok(())
}

/// The icon image's size, unscaled like `GetSpacing` (48 for medium icons).
pub fn icon_size(view: &IFolderView2) -> anyhow::Result<i32> {
    let (mut mode, mut size) = (Default::default(), 0);
    unsafe { view.GetViewModeAndIconSize(&mut mode, &mut size)? };
    Ok(size)
}

/// The icon grid in physical pixels, and where an icon sits inside its
/// cell. Spike 4: `GetSpacing` and the icon size are unscaled, positions are
/// physical; the icon is centred across its cell and 2 px from its top at
/// 100%, 125% and 150%.
pub fn grid(view: &IFolderView2, scale: f64) -> anyhow::Result<(IconGrid, PointPx)> {
    let spacing = spacing(view)?;
    let px = |v: i32| (f64::from(v) * scale).round() as i32;
    let grid = IconGrid { cell_w: px(spacing.x), cell_h: px(spacing.y), scale };
    let inset = PointPx { x: (grid.cell_w - px(icon_size(view)?)) / 2, y: 2 };
    Ok((grid, inset))
}

/// Battery saver is on.
pub fn battery_saver() -> bool {
    use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    let mut status = SYSTEM_POWER_STATUS::default();
    unsafe { GetSystemPowerStatus(&mut status) }.is_ok() && status.SystemStatusFlag == 1
}

/// The session is locked (or another desktop, like a UAC prompt, has the
/// input): the input desktop can't be opened or switched to.
pub fn session_locked() -> bool {
    use windows::Win32::System::StationsAndDesktops::{CloseDesktop, OpenInputDesktop, SwitchDesktop, DESKTOP_CONTROL_FLAGS, DESKTOP_SWITCHDESKTOP};
    unsafe {
        match OpenInputDesktop(DESKTOP_CONTROL_FLAGS(0), false, DESKTOP_SWITCHDESKTOP) {
            Ok(desk) => {
                let locked = SwitchDesktop(desk).is_err();
                let _ = CloseDesktop(desk);
                locked
            }
            Err(_) => true,
        }
    }
}

/// What changed on the desktop, for [`watch`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DesktopChange {
    /// A file or folder appeared in, left or was renamed in a desktop folder.
    Files,
    /// Explorer restarted and its desktop is back.
    ExplorerRestarted,
}

/// The user's Desktop folder and the Public Desktop, wherever they live
/// (the user's may be redirected, for example to OneDrive).
pub fn desktop_folders() -> anyhow::Result<Vec<std::path::PathBuf>> {
    use windows::Win32::UI::Shell::{SHGetKnownFolderPath, FOLDERID_Desktop, FOLDERID_PublicDesktop, KF_FLAG_DEFAULT};
    [FOLDERID_Desktop, FOLDERID_PublicDesktop]
        .iter()
        .map(|id| unsafe {
            let path = SHGetKnownFolderPath(id, KF_FLAG_DEFAULT, None)?;
            let s = path.to_string();
            CoTaskMemFree(Some(path.0 as _));
            Ok(std::path::PathBuf::from(s?))
        })
        .collect()
}

/// Explorer's process (the one owning the desktop's shell window), to wait on.
fn explorer_process() -> Option<windows::Win32::Foundation::HANDLE> {
    use windows::Win32::System::Threading::{OpenProcess, PROCESS_SYNCHRONIZE};
    use windows::Win32::UI::WindowsAndMessaging::{GetShellWindow, GetWindowThreadProcessId};
    unsafe {
        let shell = GetShellWindow();
        if shell.is_invalid() {
            return None;
        }
        let mut pid = 0;
        GetWindowThreadProcessId(shell, Some(&mut pid));
        OpenProcess(PROCESS_SYNCHRONIZE, false, pid).ok()
    }
}

/// Calls `on_change` from a thread of its own when the desktop folders
/// change (once things have been quiet for 2 s, so Explorer has shown the
/// new icon) and when Explorer is back after a restart. The thread waits
/// inside Windows, so it costs nothing between changes.
pub fn watch(on_change: impl Fn(DesktopChange) + Send + 'static) -> anyhow::Result<()> {
    use std::time::Duration;
    use windows::core::HSTRING;
    use windows::Win32::Foundation::{CloseHandle, WAIT_OBJECT_0, WAIT_TIMEOUT};
    use windows::Win32::Storage::FileSystem::{
        FindFirstChangeNotificationW, FindNextChangeNotification, FILE_NOTIFY_CHANGE_DIR_NAME, FILE_NOTIFY_CHANGE_FILE_NAME,
    };
    use windows::Win32::System::Threading::{WaitForMultipleObjects, INFINITE};
    use windows::Win32::UI::WindowsAndMessaging::GetShellWindow;

    let folders = desktop_folders()?;
    let watches = folders
        .iter()
        .map(|f| unsafe {
            FindFirstChangeNotificationW(&HSTRING::from(f.as_os_str()), false, FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_DIR_NAME)
        })
        .collect::<windows::core::Result<Vec<_>>>()?;
    // Raw handles aren't Send; they're only used on the watcher thread from here.
    let raw: Vec<usize> = watches.iter().map(|h| h.0 as usize).collect();
    std::thread::Builder::new().name("backlith-desktop-watch".into()).spawn(move || {
        let watches: Vec<_> = raw.into_iter().map(|h| windows::Win32::Foundation::HANDLE(h as _)).collect();
        let index = |r: windows::Win32::Foundation::WAIT_EVENT| r.0.wrapping_sub(WAIT_OBJECT_0.0) as usize;
        loop {
            let explorer = explorer_process();
            let mut handles = watches.clone();
            handles.extend(explorer);
            // Without Explorer to wait on, look for it again every 5 s.
            let r = unsafe { WaitForMultipleObjects(&handles, false, if explorer.is_some() { INFINITE } else { 5000 }) };
            if let Some(e) = explorer {
                let _ = unsafe { CloseHandle(e) };
            }
            let i = index(r);
            if i < watches.len() {
                let _ = unsafe { FindNextChangeNotification(watches[i]) };
                // Let a burst of changes settle.
                loop {
                    let r = unsafe { WaitForMultipleObjects(&watches, false, 2000) };
                    let j = index(r);
                    if r == WAIT_TIMEOUT || j >= watches.len() {
                        break;
                    }
                    let _ = unsafe { FindNextChangeNotification(watches[j]) };
                }
                on_change(DesktopChange::Files);
            } else if explorer.is_some() && i == watches.len() {
                // Explorer exited: wait for its new desktop, then let it settle.
                for _ in 0..120 {
                    std::thread::sleep(Duration::from_millis(500));
                    if !unsafe { GetShellWindow() }.is_invalid() {
                        break;
                    }
                }
                std::thread::sleep(Duration::from_secs(2));
                on_change(DesktopChange::ExplorerRestarted);
            } else if r != WAIT_TIMEOUT {
                eprintln!("Backlith: watching the desktop failed; trying again in 5 s");
                std::thread::sleep(Duration::from_secs(5));
            }
        }
    })?;
    Ok(())
}

/// Backlith's app ID: `identifier` in tauri.conf.json. The installer puts it on
/// the Start menu shortcut, and Windows shows notifications only from an ID it
/// finds on one, so a build that was never installed shows none.
const APP_ID: &str = "dev.backlith.app";

/// Stays on screen until it's answered; Windows itself snoozes and dismisses it, and names the buttons.
const REMINDER: &str = r#"<toast scenario="reminder"><visual><binding template="ToastGeneric"><text/><text/></binding></visual><actions><action activationType="system" arguments="snooze" content=""/><action activationType="system" arguments="dismiss" content=""/></actions></toast>"#;

pub fn reminder(title: &str, text: &str) -> anyhow::Result<windows::Data::Xml::Dom::XmlDocument> {
    let xml = windows::Data::Xml::Dom::XmlDocument::new()?;
    xml.LoadXml(&HSTRING::from(REMINDER))?;
    let lines = xml.GetElementsByTagName(&HSTRING::from("text"))?;
    lines.Item(0)?.SetInnerText(&HSTRING::from(title))?;
    lines.Item(1)?.SetInnerText(&HSTRING::from(text))?;
    Ok(xml)
}

pub fn notify(title: &str, text: &str) -> anyhow::Result<()> {
    use windows::UI::Notifications::{ToastNotification, ToastNotificationManager};
    let toast = ToastNotification::CreateToastNotification(&reminder(title, text)?)?;
    ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(APP_ID))?.Show(&toast)?;
    Ok(())
}

/// Opens a web page in the user's browser.
pub fn open_in_browser(url: &str) -> anyhow::Result<()> {
    use windows::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
    let result = unsafe { ShellExecuteW(None, windows::core::w!("open"), &HSTRING::from(url), None, None, SW_SHOWNORMAL) };
    // Above 32 is success, says its documentation.
    anyhow::ensure!(result.0 as usize > 32, "Windows could not open your browser.");
    Ok(())
}

const RUN_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";

/// Sets or deletes a value under the current user's `Run` key: a program
/// Windows starts when the user signs in.
pub fn set_run_entry(name: &str, command: Option<&str>) -> anyhow::Result<()> {
    use windows::Win32::Foundation::{ERROR_FILE_NOT_FOUND, ERROR_SUCCESS};
    use windows::Win32::System::Registry::{RegDeleteKeyValueW, RegSetKeyValueW, HKEY_CURRENT_USER, REG_SZ};
    let (key, value) = (HSTRING::from(RUN_KEY), HSTRING::from(name));
    let result = match command {
        Some(command) => {
            let data: Vec<u16> = command.encode_utf16().chain([0]).collect();
            unsafe { RegSetKeyValueW(HKEY_CURRENT_USER, &key, &value, REG_SZ.0, Some(data.as_ptr().cast()), (data.len() * 2) as u32) }
        }
        None => match unsafe { RegDeleteKeyValueW(HKEY_CURRENT_USER, &key, &value) } {
            ERROR_FILE_NOT_FOUND => ERROR_SUCCESS,
            other => other,
        },
    };
    Ok(result.ok()?)
}

/// The command under a `Run` value, if there is one.
pub fn run_entry(name: &str) -> anyhow::Result<Option<String>> {
    use windows::Win32::Foundation::ERROR_FILE_NOT_FOUND;
    use windows::Win32::System::Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_SZ};
    let (key, value) = (HSTRING::from(RUN_KEY), HSTRING::from(name));
    let mut buf = vec![0u16; 1024];
    let mut size = (buf.len() * 2) as u32;
    match unsafe { RegGetValueW(HKEY_CURRENT_USER, &key, &value, RRF_RT_REG_SZ, None, Some(buf.as_mut_ptr().cast()), Some(&mut size)) } {
        ERROR_FILE_NOT_FOUND => Ok(None),
        e => {
            e.ok()?;
            Ok(Some(String::from_utf16_lossy(&buf[..(size as usize / 2).saturating_sub(1)])))
        }
    }
}

type Job = Box<dyn FnOnce() + Send>;

/// The real desktop. Every call runs on one COM thread owned by this value.
/// The folder view is looked up on each call, so an Explorer restart is
/// picked up without anything to reset.
pub struct WindowsDesktop {
    jobs: Mutex<mpsc::Sender<Job>>,
}

impl WindowsDesktop {
    pub fn new() -> anyhow::Result<Self> {
        use windows::Win32::System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED};
        use windows::Win32::UI::HiDpi::{SetProcessDpiAwarenessContext, DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2};
        // Physical pixels everywhere. Fails harmlessly if already set (tao sets the same).
        let _ = unsafe { SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2) };
        let (tx, rx) = mpsc::channel::<Job>();
        let (ready_tx, ready_rx) = mpsc::channel();
        std::thread::Builder::new().name("backlith-desktop".into()).spawn(move || {
            let _ = ready_tx.send(unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.ok());
            for job in rx {
                job();
            }
        })?;
        ready_rx.recv()??;
        Ok(Self { jobs: Mutex::new(tx) })
    }

    fn on_com<T: Send + 'static>(&self, f: impl FnOnce() -> anyhow::Result<T> + Send + 'static) -> anyhow::Result<T> {
        let (tx, rx) = mpsc::channel();
        let jobs = self.jobs.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        jobs.send(Box::new(move || {
            let _ = tx.send(f());
        }))
        .map_err(|_| anyhow::anyhow!("the desktop thread has stopped"))?;
        drop(jobs);
        rx.recv().map_err(|_| anyhow::anyhow!("the desktop thread has stopped"))?
    }

    fn view_and_grid() -> anyhow::Result<(IFolderView2, IconGrid, PointPx)> {
        let view = folder_view()?;
        let (grid, inset) = grid(&view, primary_screen()?.2)?;
        Ok((view, grid, inset))
    }
}

impl super::Desktop for WindowsDesktop {
    fn screen(&self) -> anyhow::Result<RectPx> {
        self.on_com(|| Ok(primary_screen()?.0))
    }
    fn work_area(&self) -> anyhow::Result<RectPx> {
        self.on_com(|| Ok(primary_screen()?.1))
    }
    fn icon_grid(&self) -> anyhow::Result<IconGrid> {
        self.on_com(|| Ok(Self::view_and_grid()?.1))
    }
    /// Positions are cell corners, as the core plans them: Windows' own
    /// position minus where the icon sits inside its cell.
    fn list_icons(&self) -> anyhow::Result<Vec<DesktopIcon>> {
        self.on_com(|| {
            let (view, _, inset) = Self::view_and_grid()?;
            let mut list = icons(&view)?;
            for icon in &mut list {
                icon.position = PointPx { x: icon.position.x - inset.x, y: icon.position.y - inset.y };
            }
            Ok(list)
        })
    }
    fn auto_arrange(&self) -> anyhow::Result<bool> {
        self.on_com(|| auto_arrange(&folder_view()?))
    }
    fn set_auto_arrange(&self, on: bool) -> anyhow::Result<()> {
        self.on_com(move || set_auto_arrange(&folder_view()?, on))
    }
    fn align_to_grid(&self) -> anyhow::Result<bool> {
        self.on_com(|| align_to_grid(&folder_view()?))
    }
    fn set_align_to_grid(&self, on: bool) -> anyhow::Result<()> {
        self.on_com(move || set_align_to_grid(&folder_view()?, on))
    }
    fn move_icons(&self, moves: &[(String, PointPx)]) -> anyhow::Result<()> {
        let moves = moves.to_vec();
        self.on_com(move || {
            let (view, _, inset) = Self::view_and_grid()?;
            let moves: Vec<_> = moves.into_iter().map(|(id, at)| (id, PointPx { x: at.x + inset.x, y: at.y + inset.y })).collect();
            move_icons(&view, &moves)
        })
    }
    fn current_wallpaper(&self) -> anyhow::Result<Option<String>> {
        self.on_com(current_wallpaper)
    }
    fn clear_wallpaper(&self) -> anyhow::Result<()> {
        self.on_com(clear_wallpaper)
    }
    fn set_wallpaper(&self, png: &Path) -> anyhow::Result<()> {
        let png = png.to_path_buf();
        self.on_com(move || set_wallpaper(&png))
    }
    /// Debug builds leave the registry alone, so a test build run from a
    /// temporary folder never starts with Windows.
    fn set_start_at_sign_in(&self, on: bool) -> anyhow::Result<()> {
        if cfg!(debug_assertions) {
            return Ok(());
        }
        let command = on.then(|| std::env::current_exe().map(|exe| format!("\"{}\"", exe.display()))).transpose()?;
        set_run_entry("Backlith", command.as_deref())
    }
    fn notify(&self, title: &str, text: &str) -> anyhow::Result<()> {
        let (title, text) = (title.to_string(), text.to_string());
        self.on_com(move || notify(&title, &text))
    }
    fn battery_saver(&self) -> bool {
        battery_saver()
    }
    fn session_locked(&self) -> bool {
        session_locked()
    }
}
