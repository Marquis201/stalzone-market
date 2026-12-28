use super::{sha, ver, Package, Res, LIMIT};
use serde::Deserialize;
use std::{
    io::Read,
    process::{Command, Stdio},
};
pub fn repository(input: &str) -> Res<String> {
    let s = input.trim();
    if s.is_empty() {
        return Ok(String::new());
    }
    let s = s
        .strip_prefix("https://github.com/")
        .unwrap_or(s)
        .trim_end_matches('/');
    let s = s.strip_suffix(".git").unwrap_or(s);
    let invalid = "Укажи GitHub в формате владелец/репозиторий";
    let (a, b) = s.split_once('/').ok_or(invalid)?;
    if a.is_empty()
        || b.is_empty()
        || a.len() > 39
        || b.len() > 100
        || matches!(b, "." | "..")
        || !a.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
        || !b
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c))
    {
        return Err(invalid.into());
    }
    Ok(s.to_owned())
}
#[derive(Deserialize)]
struct Release {
    draft: bool,
    prerelease: bool,
    tag_name: String,
    assets: Vec<Asset>,
}
#[derive(Deserialize)]
struct Asset {
    name: String,
    size: u64,
    digest: Option<String>,
}
#[derive(Clone, Debug)]
pub struct Offer {
    pub version: String,
    repo: String,
    digest: String,
    size: u64,
}
fn fetch(url: &str, max: u64, mut progress: impl FnMut(u64)) -> Res<Vec<u8>> {
    #[cfg(windows)]
    let mut cmd = Command::new(
        std::path::PathBuf::from(std::env::var_os("SystemRoot").ok_or("Windows недоступна")?)
            .join("System32/curl.exe"),
    );
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    #[cfg(not(windows))]
    let mut cmd = Command::new("curl");
    let error = "Нет ответа GitHub. Проверь соединение, публичность репозитория и наличие релиза.";
    let mut child = cmd
        .args([
            "-q",
            "--silent",
            "--fail",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--location",
            "--max-redirs",
            "4",
            "--connect-timeout",
            "10",
            "--max-time",
            "80",
            "--max-filesize",
            &max.to_string(),
            "-A",
            concat!("StalzoneMarketLauncher/", env!("CARGO_PKG_VERSION")),
            url,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "Не найден системный curl.exe")?;
    let mut data = vec![];
    let mut pipe = child.stdout.take().ok_or(error)?.take(max + 1);
    let mut chunk = [0; 32768];
    let result = loop {
        match pipe.read(&mut chunk) {
            Ok(0) => break true,
            Ok(n) => {
                data.extend_from_slice(&chunk[..n]);
                progress(data.len() as u64);
            }
            Err(e) if e.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(_) => break false,
        }
    };
    if !result || data.len() as u64 > max {
        let _ = child.kill();
        let _ = child.wait();
        return Err(error.into());
    }
    if !child.wait().map_err(|_| error)?.success() {
        return Err(error.into());
    }
    Ok(data)
}
pub fn parse(repo: &str, current: &str, bytes: &[u8]) -> Res<Option<Offer>> {
    let repo = repository(repo)?;
    if repo.is_empty() {
        return Err("Укажи репозиторий".into());
    }
    let r: Release = serde_json::from_slice(bytes).map_err(|_| "Не удалось прочитать релиз")?;
    let v = r
        .tag_name
        .strip_prefix('v')
        .ok_or("Ожидается тег вида v2.1.0")?;
    if r.draft || r.prerelease {
        return Err("Это предварительная версия".into());
    }
    if ver(v)? <= ver(current)? {
        return Ok(None);
    }
    let a = r
        .assets
        .into_iter()
        .find(|a| a.name == format!("StalzoneMarket-Update-{v}.zip"))
        .ok_or("В релизе отсутствует ZIP обновления для Windows")?;
    let digest = a
        .digest
        .as_deref()
        .and_then(|d| d.strip_prefix("sha256:"))
        .filter(|d| d.len() == 64 && d.bytes().all(|c| c.is_ascii_hexdigit()))
        .ok_or("Нет SHA-256 от GitHub. Скачай и проверь пакет вручную.")?;
    if a.size == 0 || a.size > LIMIT {
        return Err("Недопустимый размер обновления".into());
    }
    Ok(Some(Offer {
        repo,
        version: v.to_owned(),
        digest: digest.to_ascii_lowercase(),
        size: a.size,
    }))
}
pub fn check(repo: &str, current: &str) -> Res<Option<Offer>> {
    let repo = repository(repo)?;
    if repo.is_empty() {
        return Err("Сначала укажи публичный репозиторий".into());
    }
    let bytes = fetch(
        &format!("https://api.github.com/repos/{repo}/releases/latest"),
        2_000_000,
        |_| {},
    )?;
    parse(&repo, current, &bytes)
}
impl Offer {
    pub fn verify(&self, bytes: Vec<u8>) -> Res<Package> {
        if bytes.len() as u64 != self.size || sha(&bytes) != self.digest {
            return Err("ZIP не совпал с контрольной суммой GitHub".into());
        }
        let p = Package::parse(bytes)?;
        if p.info.version != self.version {
            return Err("Версия пакета не совпала с тегом".into());
        }
        Ok(p)
    }
    pub fn download(&self, progress: impl Fn(u32)) -> Res<Package> {
        let v = &self.version;
        self.verify(fetch(
            &format!(
                "https://github.com/{}/releases/download/v{v}/StalzoneMarket-Update-{v}.zip",
                self.repo
            ),
            self.size,
            |n| progress(((n * 100 / self.size).min(100)) as u32),
        )?)
    }
}
