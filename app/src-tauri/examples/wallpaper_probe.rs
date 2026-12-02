// SPDX-License-Identifier: GPL-3.0-or-later
//! The primary monitor's wallpaper (plan 2, spike 3). With no arguments it
//! prints the current file. `wallpaper_probe set <file>` sets it; run that
//! only with the author's yes.

#[cfg(windows)]
fn main() -> anyhow::Result<()> {
    use backlith_app::desktop::windows as desk;
    unsafe { windows::Win32::System::Com::CoInitializeEx(None, windows::Win32::System::Com::COINIT_APARTMENTTHREADED).ok()? };
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] => println!("{}", desk::current_wallpaper()?.unwrap_or_else(|| "(none)".into())),
        [cmd, file] if cmd == "set" => desk::set_wallpaper(std::path::Path::new(file))?,
        _ => anyhow::bail!("usage: wallpaper_probe [set <file>]"),
    }
    Ok(())
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Windows only.");
}
