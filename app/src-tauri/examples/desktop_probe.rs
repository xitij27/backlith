// SPDX-License-Identifier: GPL-3.0-or-later
//! A look at the real desktop (plan 2, spike 2). With no arguments it only
//! reads: the icons, their positions, the grid spacing and Auto arrange.
//! `desktop_probe move <id> <x> <y>` moves one icon, and
//! `desktop_probe align on|off` sets "Align icons to grid"; run those only
//! with the author's yes.

#[cfg(windows)]
fn main() -> anyhow::Result<()> {
    use backlith_app::desktop::windows as desk;
    use backlith_core::PointPx;
    unsafe { windows::Win32::System::Com::CoInitializeEx(None, windows::Win32::System::Com::COINIT_APARTMENTTHREADED).ok()? };
    // Physical pixels, as in the app (tao makes Tauri apps per-monitor aware).
    unsafe { windows::Win32::UI::HiDpi::SetProcessDpiAwarenessContext(windows::Win32::UI::HiDpi::DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2)? };
    let (screen, work, scale) = desk::primary_screen()?;
    println!("screen: {screen:?}\nwork area: {work:?}\nscale: {scale}");
    let view = desk::folder_view()?;
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] => {}
        [cmd, id, x, y] if cmd == "move" => desk::move_icons(&view, &[(id.clone(), PointPx { x: x.parse()?, y: y.parse()? })])?,
        [cmd, on] if cmd == "align" => desk::set_align_to_grid(&view, on == "on")?,
        _ => anyhow::bail!("usage: desktop_probe [move <id> <x> <y> | align on|off]"),
    }
    println!("auto arrange: {}", desk::auto_arrange(&view)?);
    println!("align to grid: {}", desk::align_to_grid(&view)?);
    let s = desk::spacing(&view)?;
    println!("spacing: {} x {}", s.x, s.y);
    for icon in desk::icons(&view)? {
        println!("{:>5},{:>5}  {}  <{}>", icon.position.x, icon.position.y, icon.name, icon.id);
    }
    Ok(())
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Windows only.");
}
