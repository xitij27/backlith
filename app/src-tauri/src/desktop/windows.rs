// SPDX-License-Identifier: GPL-3.0-or-later
//! The real Windows desktop. Icons go through the desktop's shell view
//! (`IFolderView2`). Every function here must run on a COM thread (STA).

use backlith_core::{DesktopIcon, PointPx};
use windows::core::{Interface, PWSTR};
use windows::Win32::Foundation::POINT;
use windows::Win32::System::Variant::{VARIANT, VT_I4};
use windows::Win32::System::Com::{CoCreateInstance, CoTaskMemFree, IServiceProvider, CLSCTX_LOCAL_SERVER};
use windows::Win32::UI::Shell::Common::{ITEMIDLIST, STRRET};
use windows::Win32::UI::Shell::{
    IFolderView2, IShellBrowser, IShellFolder, IShellWindows, ShellWindows, StrRetToStrW, FWF_AUTOARRANGE, SHGDNF, SHGDN_FORPARSING,
    SHGDN_NORMAL, SID_STopLevelBrowser, SVGIO_ALLVIEW, SWC_DESKTOP, SWFO_NEEDDISPATCH,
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

/// The icon grid's cell size, in the view's coordinates.
pub fn spacing(view: &IFolderView2) -> anyhow::Result<PointPx> {
    let mut p = POINT::default();
    unsafe { view.GetSpacing(&mut p)? };
    Ok(PointPx { x: p.x, y: p.y })
}

pub fn auto_arrange(view: &IFolderView2) -> anyhow::Result<bool> {
    Ok(unsafe { view.GetCurrentFolderFlags()? } & FWF_AUTOARRANGE.0 as u32 != 0)
}
