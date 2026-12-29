#![cfg_attr(windows, windows_subsystem = "windows")]
#[cfg(any(windows, test))]
mod market;
#[cfg(any(windows, test))]
mod radar;
#[cfg(not(windows))]
fn main() {
    eprintln!("Windows app. Run cargo test to verify the parser.");
}
#[cfg(windows)]
mod desktop;
#[cfg(windows)]
fn main() {
    if std::env::args_os().nth(1).as_deref() != Some(std::ffi::OsStr::new("--from-launcher")) {
        notify("Открой STALZONE Market через лаунчер.");
        return;
    }
    desktop::run()
}
#[cfg(windows)]
fn notify(message: &str) {
    #[link(name = "user32")]
    extern "system" {
        fn MessageBoxW(owner: isize, msg: *const u16, title: *const u16, style: u32) -> i32;
    }
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<_>>();
    unsafe {
        MessageBoxW(
            0,
            wide(message).as_ptr(),
            wide("STALZONE Market").as_ptr(),
            64,
        );
    }
}
