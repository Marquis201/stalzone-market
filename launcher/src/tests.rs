use super::*;
use serde_json::json;
use std::io::Cursor;
fn package(v: &str) -> Package {
    let file = |dll: bool| {
        let mut d = vec![0u8; 2048];
        d[..2].copy_from_slice(b"MZ");
        d[60] = 128;
        d[128..134].copy_from_slice(b"PE\0\0\x64\x86");
        d[151] = if dll { 32 } else { 0 };
        d[152] = 11;
        d[153] = 2;
        d
    };
    let exe = file(false);
    let dll = file(true);
    let m = json!({"product":"stalzone-market-ru-win64-v1","version":v,"notes":"Тест","exe":sha(&exe),"dll":sha(&dll)});
    let mut z = zip::ZipWriter::new(Cursor::new(Vec::new()));
    for (name, data) in [
        ("market.json", serde_json::to_vec(&m).unwrap()),
        (APP, exe),
        (DLL, dll),
    ] {
        z.start_file(name, zip::write::SimpleFileOptions::default())
            .unwrap();
        z.write_all(&data).unwrap()
    }
    Package::parse(z.finish().unwrap().into_inner()).unwrap()
}
fn temp() -> PathBuf {
    std::env::temp_dir().join(format!(
        "launcher-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ))
}
#[test]
fn upgrade_restart_rollback_and_repair() {
    let dir = temp();
    let a = package("2.1.0");
    let b = package("2.10.0");
    let mut s = Store::open(dir.clone(), &a).unwrap();
    assert!(Store::open(dir.clone(), &a).is_err());
    let path = s.prepare().unwrap();
    fs::write(&path, b"broken").unwrap();
    assert_eq!(fs::read(s.prepare().unwrap()).unwrap(), a.exe);
    s.configure("https://github.com/example/market.git".into(), true)
        .unwrap();
    s.install(&b).unwrap();
    assert!(s.install(&a).is_err());
    drop(s);
    let mut s = Store::open(dir.clone(), &a).unwrap();
    assert_eq!(s.active().unwrap().info.version, "2.10.0");
    assert_eq!(s.state.repo, "example/market");
    assert!(s.state.auto);
    s.rollback().unwrap();
    assert_eq!(s.active().unwrap().info.version, "2.1.0");
    s.rollback().unwrap();
    fs::write(s.pkg(&b.hash), b"broken").unwrap();
    drop(s);
    let s = Store::open(dir.clone(), &a).unwrap();
    assert_eq!(s.active().unwrap().hash, a.hash);
    drop(s);
    fs::remove_dir_all(dir).unwrap()
}
#[test]
fn malformed_zip() {
    assert!(Package::parse(vec![1; 999]).is_err());
    let mut d = package("2.1.0").bytes;
    d.truncate(d.len() / 2);
    assert!(Package::parse(d).is_err())
}
#[test]
fn github_release() {
    let a = package("2.10.0");
    let body = serde_json::to_vec(&json!({
        "draft": false,
        "prerelease": false,
        "tag_name": "v2.10.0",
        "assets": [{
            "name": "StalzoneMarket-Update-2.10.0.zip",
            "size": a.bytes.len(),
            "digest": format!("sha256:{}", a.hash)
        }]
    }))
    .unwrap();
    assert!(github::parse("a/b", "2.10.0", &body).unwrap().is_none());
    let offer = github::parse("a/b", "2.9.9", &body).unwrap().unwrap();
    assert!(offer.verify(a.bytes.clone()).is_ok());
    let mut bad = a.bytes;
    bad[40] ^= 1;
    assert!(offer.verify(bad).is_err());
}
#[test]
fn invalid_sources() {
    for s in [
        "https://other.invalid/x",
        "a/..",
        "user/x?token",
        "ab/c/d",
        "a/b%20",
        "a/",
        "https://github.com/a/proj#x",
    ] {
        assert!(github::repository(s).is_err(), "{s}")
    }
    for v in ["2.0", "2.0.1-rc", "01.0.2", "a.b.c", "2.1.0.3"] {
        assert!(ver(v).is_err())
    }
}
#[test]
#[ignore]
fn release_fixture() {
    let p = Package::load(Path::new(&std::env::var("MARKET_ZIP").unwrap())).unwrap();
    let dir = temp();
    let mut s = Store::open(dir.clone(), &package("2.0.0")).unwrap();
    s.install(&p).unwrap();
    assert_eq!(fs::read(s.prepare().unwrap()).unwrap(), p.exe);
    s.rollback().unwrap();
    assert_eq!(s.active().unwrap().info.version, "2.0.0");
    drop(s);
    fs::remove_dir_all(dir).unwrap()
}

#[test]
fn defaults_and_bundle_upgrade() {
    let dir = temp();
    let old = package("2.1.1");
    let new = package("2.2.0");
    let mut s = Store::open(dir.clone(), &old).unwrap();
    s.apply_defaults("").unwrap();
    assert!(!s.state.auto);
    drop(s);
    let mut s = Store::open(dir.clone(), &new).unwrap();
    s.apply_defaults("example/market").unwrap();
    assert!(s.state.auto);
    assert_eq!(s.state.repo, "example/market");
    assert_eq!(s.active().unwrap().info.version, "2.2.0");
    s.configure("example/custom".into(), false).unwrap();
    s.apply_defaults("example/market").unwrap();
    assert_eq!(s.state.repo, "example/custom");
    assert!(!s.state.auto);
    s.rollback().unwrap();
    s.configure(String::new(), false).unwrap();
    drop(s);
    let mut s = Store::open(dir.clone(), &new).unwrap();
    s.apply_defaults("example/market").unwrap();
    assert!(s.state.repo.is_empty());
    assert_eq!(s.active().unwrap().info.version, "2.1.1");
    drop(s);
    fs::remove_dir_all(dir).unwrap();
}
