use serde_json::{json, Value as V};
pub fn allowed(id: &str) -> bool {
    id == "summary" || include_str!("../ids.txt").lines().any(|key| key == id)
}
pub fn parse(page: &str, id: &str) -> Option<V> {
    let body = page
        .split_once("id=\"__NEXT_DATA__\"")?
        .1
        .split_once('>')?
        .1
        .split_once("</script>")?
        .0;
    let root: V = serde_json::from_str(body).ok()?;
    let p = &root["props"]["pageProps"];
    if id == "summary" {
        let d = &p["data"];
        d["rows"].as_array()?;
        return Some(json!({"data":{"pulse":d["pulse"],"rows":d["rows"]}}));
    }
    let item = &p["initialItem"];
    if item["id"].as_str()? != id {
        return None;
    }
    Some(
        json!({"initialItem":{"id":id,"on_auction":item["on_auction"],"addStats":item["add_info"]["addStats"]},"initialAuction":p["initialAuction"]}),
    )
}
#[cfg(any(windows, test))]
pub fn download(id: &str) -> Option<V> {
    if !allowed(id) {
        return None;
    }
    #[cfg(windows)]
    let mut cmd = std::process::Command::new(
        std::path::PathBuf::from(std::env::var_os("SystemRoot")?).join("System32/curl.exe"),
    );
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    #[cfg(not(windows))]
    let mut cmd = std::process::Command::new("curl");
    let out = cmd
        .args([
            "-q",
            "--silent",
            "--fail",
            "--max-time",
            "14",
            "--max-filesize",
            "4000000",
            "-A",
            "ZoneMarket/2.0 (personal desktop price viewer)",
        ])
        .arg(if id == "summary" {
            "https://sctools.tech/auction".to_owned()
        } else {
            format!("https://sctools.tech/items/{id}")
        })
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    parse(std::str::from_utf8(&out.stdout).ok()?, id)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_bad() {
        assert!(parse("html", "401j").is_none());
        assert!(download("x/../").is_none());
    }
    #[test]
    fn catalog() {
        assert_eq!(include_str!("../ids.txt").lines().count(), 2438);
        assert!(allowed("kqgy") && allowed("summary") && allowed("7l127"));
        assert!(!allowed("") && !allowed("7l127?x"));
    }
    #[test]
    fn checks_item() {
        let html = r#"<script id="__NEXT_DATA__">{"props":{"pageProps":{"initialItem":{"id":"wj4lp","on_auction":false}}}}</script>"#;
        assert!(parse(html, "kqgy").is_none());
        assert_eq!(
            parse(html, "wj4lp").unwrap()["initialItem"]["on_auction"],
            false
        )
    }
    #[test]
    #[ignore]
    fn online() {
        assert_eq!(
            download("7l127").unwrap()["initialAuction"]["stats"]["item_id"],
            "7l127"
        );
        assert!(
            download("summary").unwrap()["data"]["rows"]
                .as_array()
                .unwrap()
                .len()
                > 100
        )
    }
}
