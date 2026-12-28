#![cfg_attr(windows, windows_subsystem = "windows")]
#[cfg(windows)]
mod desktop;
#[cfg(windows)]
mod view;
#[cfg(windows)]
fn main() {
    let test = std::env::args_os()
        .nth(1)
        .is_some_and(|s| s == "--self-test");
    if let Err(e) = desktop::start(test) {
        if test {
            std::process::exit(1)
        }
        desktop::alert(&e)
    }
}
#[cfg(not(windows))]
fn main() {
    println!("Launcher requires Windows x64. Run cargo test to verify the updater.");
}
