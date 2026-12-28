use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File},
    io::{Cursor, Read, Write},
    path::{Path, PathBuf},
};
pub mod github;
pub type Res<T> = Result<T, String>;
pub const APP: &str = "StalzoneMarket.exe";
pub const DLL: &str = "WebView2Loader.dll";
pub const LIMIT: u64 = 48 * 1024 * 1024;
pub fn sha(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}
pub fn ver(v: &str) -> Res<[u32; 3]> {
    let bad = "Нужна версия формата 2.1.0";
    let parts = v
        .split('.')
        .map(|s| {
            let n = s.parse::<u32>().map_err(|_| bad)?;
            if n.to_string() != s {
                return Err(bad);
            }
            Ok(n)
        })
        .collect::<Result<Vec<_>, _>>()?;
    parts.try_into().map_err(|_| bad.to_owned())
}
pub fn read(p: &Path, limit: u64) -> Res<Vec<u8>> {
    let f = File::open(p).map_err(|e| format!("Не удалось открыть файл. {e}"))?;
    let mut b = vec![];
    f.take(limit + 1)
        .read_to_end(&mut b)
        .map_err(|e| e.to_string())?;
    if b.len() as u64 > limit {
        return Err("Слишком большой файл".into());
    }
    Ok(b)
}
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Manifest {
    pub product: String,
    pub version: String,
    pub exe: String,
    pub dll: String,
    pub notes: String,
}
pub struct Package {
    pub bytes: Vec<u8>,
    pub hash: String,
    pub info: Manifest,
    exe: Vec<u8>,
    dll: Vec<u8>,
}
fn pe64(data: &[u8], dll: bool) -> bool {
    if data.len() < 1024 || !data.starts_with(b"MZ") {
        return false;
    }
    let off = u32::from_le_bytes(data[60..64].try_into().unwrap()) as usize;
    off + 26 <= data.len()
        && &data[off..off + 6] == b"PE\0\0\x64\x86"
        && (data[off + 23] & 32 != 0) == dll
        && data[off + 24..off + 26] == [11, 2]
}
impl Package {
    pub fn parse(bytes: Vec<u8>) -> Res<Self> {
        let bad = "Некорректный ZIP. Выбери пакет StalzoneMarket-Update, а не архив исходников.";
        if bytes.len() as u64 > LIMIT {
            return Err(bad.into());
        }
        let mut z = zip::ZipArchive::new(Cursor::new(&bytes)).map_err(|_| bad)?;
        if z.len() != 3 {
            return Err(bad.into());
        }
        let mut get = |name: &str, limit: u64| -> Res<Vec<u8>> {
            let f = z.by_name(name).map_err(|_| bad)?;
            let len = f.size();
            if f.name_raw() != name.as_bytes()
                || f.encrypted()
                || !f.is_file()
                || len > limit
                || f.is_symlink()
            {
                return Err(bad.into());
            }
            let mut data = vec![];
            f.take(limit + 1)
                .read_to_end(&mut data)
                .map_err(|_| "Архив повреждён")?;
            if data.len() as u64 != len {
                return Err(bad.into());
            }
            Ok(data)
        };
        let info: Manifest =
            serde_json::from_slice(&get("market.json", 16384)?).map_err(|_| bad)?;
        if info.product != "stalzone-market-ru-win64-v1" || info.notes.len() > 4096 {
            return Err(bad.into());
        }
        ver(&info.version)?;
        let exe = get(APP, 40 * 1024 * 1024)?;
        let dll = get(DLL, 4 * 1024 * 1024)?;
        if !pe64(&exe, false) || !pe64(&dll, true) {
            return Err("Пакет не предназначен для Windows x64".into());
        }
        if sha(&exe) != info.exe || sha(&dll) != info.dll {
            return Err("Контрольная сумма файла не совпала".into());
        }
        let hash = sha(&bytes);
        Ok(Self {
            bytes,
            hash,
            info,
            exe,
            dll,
        })
    }
    pub fn load(path: &Path) -> Res<Self> {
        Self::parse(read(path, LIMIT)?)
    }
}
#[derive(Default, Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct State {
    pub current: String,
    pub previous: String,
    pub repo: String,
    pub auto: bool,
    pub source_configured: bool,
    pub installed_bundle: String,
}
pub struct Store {
    dir: PathBuf,
    pub state: State,
    _lock: File,
}
fn io(e: std::io::Error) -> String {
    format!("Ошибка записи. {e}")
}
fn atomic(path: &Path, data: &[u8]) -> Res<()> {
    let temp = path.with_extension("tmp");
    if temp.exists() {
        fs::remove_file(&temp).map_err(io)?
    }
    let mut f = File::create_new(&temp).map_err(io)?;
    f.write_all(data).map_err(io)?;
    f.sync_all().map_err(io)?;
    drop(f);
    fs::rename(&temp, path).map_err(io)
}
impl Store {
    pub fn open(dir: PathBuf, base: &Package) -> Res<Self> {
        fs::create_dir_all(&dir).map_err(io)?;
        let lock = File::options()
            .create(true)
            .truncate(false)
            .read(true)
            .write(true)
            .open(dir.join("instance.lock"))
            .map_err(io)?;
        lock.try_lock()
            .map_err(|_| "Лаунчер уже открыт. Проверь панель задач.")?;
        let state = read(&dir.join("state.json"), 8192)
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default();
        let mut store = Self {
            dir,
            state,
            _lock: lock,
        };
        if store.active().is_err() {
            let mut next = store.state.clone();
            if store.load(&next.previous).is_ok() {
                next.current = std::mem::take(&mut next.previous);
            } else {
                store.save_package(base)?;
                next.current = base.hash.clone();
                next.previous.clear()
            }
            store.commit(next)?;
        }
        if store.state.installed_bundle != base.hash {
            let current = store.active()?;
            if ver(&base.info.version)? > ver(&current.info.version)? {
                store.install(base)?;
            }
            let mut next = store.state.clone();
            next.installed_bundle = base.hash.clone();
            store.commit(next)?;
        }
        Ok(store)
    }
    pub fn apply_defaults(&mut self, default_repo: &str) -> Res<()> {
        if self.state.repo.is_empty() && !self.state.source_configured && !default_repo.is_empty() {
            self.configure(default_repo.to_owned(), true)?;
        }
        Ok(())
    }
    fn pkg(&self, k: &str) -> PathBuf {
        self.dir.join(format!("{k}.zip"))
    }
    pub fn load(&self, k: &str) -> Res<Package> {
        if k.len() != 64 || !k.bytes().all(|v| v.is_ascii_hexdigit()) {
            return Err("Нет сохранённой версии".into());
        }
        let p = Package::load(&self.pkg(k))?;
        if p.hash != k {
            return Err("Сохранённая версия повреждена".into());
        }
        Ok(p)
    }
    pub fn active(&self) -> Res<Package> {
        self.load(&self.state.current)
    }
    fn save_package(&self, p: &Package) -> Res<()> {
        atomic(&self.pkg(&p.hash), &p.bytes)?;
        self.load(&p.hash)?;
        Ok(())
    }
    fn commit(&mut self, state: State) -> Res<()> {
        atomic(
            &self.dir.join("state.json"),
            &serde_json::to_vec_pretty(&state).map_err(|e| e.to_string())?,
        )?;
        self.state = state;
        Ok(())
    }
    pub fn configure(&mut self, repo: String, auto: bool) -> Res<()> {
        let mut next = self.state.clone();
        next.repo = github::repository(&repo)?;
        next.auto = auto && !next.repo.is_empty();
        next.source_configured = true;
        self.commit(next)
    }
    pub fn install(&mut self, p: &Package) -> Res<()> {
        if let Ok(old) = self.active() {
            if ver(&old.info.version)? > ver(&p.info.version)? {
                return Err("Пакет старее установленного. Для возврата используй откат.".into());
            }
        }
        self.save_package(p)?;
        let mut state = self.state.clone();
        if state.current != p.hash {
            state.previous = std::mem::replace(&mut state.current, p.hash.clone());
        }
        self.commit(state)
    }
    pub fn rollback(&mut self) -> Res<()> {
        self.load(&self.state.previous)?;
        let mut next = self.state.clone();
        std::mem::swap(&mut next.current, &mut next.previous);
        self.commit(next)
    }
    pub fn prepare(&self) -> Res<PathBuf> {
        let p = self.active()?;
        let root = self.dir.join("run").join(&p.hash);
        fs::create_dir_all(&root).map_err(io)?;
        for (name, data) in [(APP, &p.exe), (DLL, &p.dll)] {
            let path = root.join(name);
            if read(&path, LIMIT).ok().as_ref() != Some(data) {
                atomic(&path, data)?
            }
        }
        Ok(root.join(APP))
    }
}
#[cfg(test)]
mod tests;
