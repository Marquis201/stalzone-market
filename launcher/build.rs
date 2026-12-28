use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-env-changed=MARKET_ZIP");
    if env::var("TARGET").unwrap() != "x86_64-pc-windows-gnu" {
        return;
    }
    let out = PathBuf::from(env::var("OUT_DIR").unwrap());
    let obj = out.join("mark.o");
    assert!(Command::new("x86_64-w64-mingw32-windres")
        .args(["--codepage=65001", "-i", "mark.rc", "-O", "coff", "-o"])
        .arg(&obj)
        .status()
        .expect("windres")
        .success());
    println!("cargo:rustc-link-arg={}", obj.display());
    println!("cargo:rerun-if-changed=mark.rc");
    println!("cargo:rerun-if-changed=mark.ico");
    let bundle = out.join("Market.zip");
    if let Some(path) = env::var_os("MARKET_ZIP") {
        println!("cargo:rerun-if-changed={}", PathBuf::from(&path).display());
        fs::copy(path, bundle).expect("Market.zip");
    } else {
        fs::write(bundle, []).unwrap()
    }
}
