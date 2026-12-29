use serde_json::Value;
use std::ffi::{c_char, c_int, c_void, CStr, CString};
use std::path::Path;
use std::ptr::{null, null_mut};

type Handle = *mut c_void;
#[cfg_attr(windows, link(name = "winsqlite3", kind = "raw-dylib"))]
#[cfg_attr(target_os = "linux", link(name = "libsqlite3.so.0", kind = "dylib", modifiers = "+verbatim"))]
#[cfg_attr(not(any(windows, target_os = "linux")), link(name = "sqlite3"))]
extern "C" {
    fn sqlite3_open(file: *const c_char, db: *mut Handle) -> c_int;
    fn sqlite3_close(db: Handle) -> c_int;
    fn sqlite3_prepare_v2(db: Handle, sql: *const c_char, n: c_int, stmt: *mut Handle, tail: *mut *const c_char) -> c_int;
    fn sqlite3_bind_text(stmt: Handle, idx: c_int, value: *const c_char, n: c_int, destructor: Option<unsafe extern "C" fn(Handle)>) -> c_int;
    fn sqlite3_step(stmt: Handle) -> c_int;
    fn sqlite3_column_text(stmt: Handle, n: c_int) -> *const c_char;
    fn sqlite3_finalize(stmt: Handle) -> c_int;
}

struct Connection(Handle);
impl Drop for Connection {
    fn drop(&mut self) {
        unsafe { sqlite3_close(self.0); }
    }
}
impl Connection {
    fn run(&self, sql: &CStr, text: Option<&str>) -> Option<String> {
        let mut stmt = null_mut();
        unsafe {
            if sqlite3_prepare_v2(self.0, sql.as_ptr(), -1, &mut stmt, null_mut()) != 0 {
                return None;
            }
            let bound = text.is_none_or(|s| sqlite3_bind_text(stmt, 1, s.as_ptr().cast(), s.len() as i32, None) == 0);
            let result = if !bound { None } else {
                match sqlite3_step(stmt) {
                    100 => {
                        let p = sqlite3_column_text(stmt, 0);
                        if p.is_null() { None } else { CStr::from_ptr(p).to_str().ok().map(str::to_owned) }
                    }
                    101 => Some(String::new()),
                    _ => None,
                }
            };
            sqlite3_finalize(stmt);
            result
        }
    }
}

pub fn archive(dir: &Path, update: Option<&str>) -> Option<String> {
    let path = dir.join("analytics.sqlite3");
    let file = CString::new(path.to_str()?).ok()?;
    let mut db = Connection(null_mut());
    if unsafe { sqlite3_open(file.as_ptr(), &mut db.0) } != 0 { return None; }
    db.run(c"CREATE TABLE IF NOT EXISTS radar(id INTEGER PRIMARY KEY, payload TEXT NOT NULL)", None)?;
    if let Some(data) = update {
        if data.len() > 2_000_000 { return None; }
        let v: Value = serde_json::from_str(data).ok()?;
        v["records"].as_array()?;
        v["paper"].as_array()?;
        db.run(c"INSERT OR REPLACE INTO radar VALUES(1, ?1)", Some(data))
    } else {
        db.run(c"SELECT payload FROM radar WHERE id=1 AND length(payload)<=2000000", None)
    }
}

#[cfg(windows)]
pub fn feeds() -> String {
    use std::{os::windows::process::CommandExt, process::Command, thread};
    let sources = [
        ("exbo","https://forum.exbo.net/api/discussions?filter%5Btag%5D=news-updates&include=firstPost&sort=-createdAt&page%5Blimit%5D=10"),
        ("steam","https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1818450&count=10&maxlength=7500&feeds=steam_community_announcements&l=russian"),
        ("tg","https://t.me/s/stalcraft"),
        ("db","https://api.github.com/repos/EXBO-Studio/stalzone-database/commits?per_page=3"),
    ];
    let mut data = serde_json::Map::new();
    thread::scope(|s| {
        let jobs = sources.map(|(key,url)| s.spawn(move || {
            let curl = std::path::PathBuf::from(std::env::var_os("SystemRoot")?).join("System32/curl.exe");
            let result = Command::new(curl).creation_flags(0x08000000).args([
                "-q", "--silent", "--fail", "--compressed", "--max-time", "14",
                "--max-filesize", "1500000", "-A", "ZoneMarket/3.0", url
            ]).output().ok()?;
            if !result.status.success() || result.stdout.len() > 1500000 { return None; }
            Some((key, String::from_utf8(result.stdout).ok()?))
        }));
        for (key, value) in jobs.into_iter().filter_map(|j| j.join().ok().flatten()) {
            data.insert(key.to_owned(), Value::String(value));
        }
    });
    let encoded = serde_json::to_string(&Value::Object(data).to_string()).unwrap();
    format!("Radar.ingest(JSON.parse({encoded}))")
}
#[cfg(test)]
mod tests {
    #[test]
    fn archive_survives_bad_input() {
        let dir = std::env::temp_dir().join(format!("market-radar-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let data = r#"{"records":[],"paper":[],"name":"Ёлка ' ₽"}"#;
        assert!(super::archive(&dir, Some(data)).is_some());
        assert!(super::archive(&dir, Some("{}")).is_none());
        assert_eq!(super::archive(&dir, None).as_deref(), Some(data));
        let _ = std::fs::remove_file(dir.join("analytics.sqlite3"));
        let _ = std::fs::remove_dir(dir);
    }
}
