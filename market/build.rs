use std::{env, fs, path::Path};
fn main() {
    if std::env::var("TARGET").unwrap() == "x86_64-pc-windows-gnu" {
        let obj = std::path::PathBuf::from(env::var("OUT_DIR").unwrap()).join("mark.o");
        if std::process::Command::new("x86_64-w64-mingw32-windres")
            .args(["-i", "mark.rc", "-O", "coff", "-o"])
            .arg(&obj)
            .status()
            .is_ok_and(|s| s.success())
        {
            println!("cargo:rustc-link-arg={}", obj.display());
        }
    }
    println!("cargo:rerun-if-changed=mark.ico");

    println!("cargo:rerun-if-changed=ui");
    let mut src = String::from("fn asset(key:&str)->Option<&'static [u8]>{match key{\n");
    for f in fs::read_dir("ui").unwrap() {
        let f = f.unwrap();
        let name = f.file_name().into_string().unwrap();
        if f.path().is_file() {
            src.push_str(&format!(
                "{:?}=>Some(include_bytes!({:?})),\n",
                name,
                f.path().canonicalize().unwrap()
            ));
        }
    }
    src.push_str("_=>None}}");
    fs::write(
        Path::new(&env::var("OUT_DIR").unwrap()).join("files.rs"),
        src,
    )
    .unwrap();
}
