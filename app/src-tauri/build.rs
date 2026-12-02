// SPDX-License-Identifier: GPL-3.0-or-later
fn main() {
    tauri_build::build();
    // tauri-build links its Windows resource (with the Common Controls v6
    // manifest) into binaries only. Examples and tests need it as well, or
    // they die at start with STATUS_ENTRYPOINT_NOT_FOUND. (Cargo accepts the
    // tests line only because the package has a tests/ folder.)
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let lib = format!("{}/resource.lib", std::env::var("OUT_DIR").unwrap());
        println!("cargo:rustc-link-arg-examples={lib}");
        println!("cargo:rustc-link-arg-tests={lib}");
    }
}
