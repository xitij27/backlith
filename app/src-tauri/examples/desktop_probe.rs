// SPDX-License-Identifier: GPL-3.0-or-later
//! Read-only look at the real desktop (plan 2, spike 2): the icons, their
//! positions, the grid spacing and Auto arrange. Changes nothing.

#[cfg(windows)]
fn main() -> anyhow::Result<()> {
    use backlith_app::desktop::windows as desk;
    unsafe { windows::Win32::System::Com::CoInitializeEx(None, windows::Win32::System::Com::COINIT_APARTMENTTHREADED).ok()? };
    let view = desk::folder_view()?;
    println!("auto arrange: {}", desk::auto_arrange(&view)?);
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
