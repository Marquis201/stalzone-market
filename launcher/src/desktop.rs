use crate::view::*;
use market_launcher::{
    github::{self, Offer},
    ver, Package, Res, Store,
};
use std::{
    path::PathBuf,
    process::Command,
    ptr::null_mut,
    sync::{
        atomic::{AtomicU32, Ordering},
        mpsc::{channel, Sender},
        Arc,
    },
    thread,
};
use windows_sys::Win32::{Foundation::HWND, UI::WindowsAndMessaging::*};

pub fn alert(e: &str) {
    message(null_mut(), e, MB_ICONERROR);
}
enum Event {
    Checked(Res<Option<Offer>>),
    Fetched(Res<Package>),
    Exited(bool),
}
struct App {
    h: HWND,
    store: Store,
    base: Package,
    offer: Option<Offer>,
    busy: bool,
    running: bool,
    status: String,
    transfer: Arc<AtomicU32>,
    previous_status: String,
    tx: Sender<Event>,
}
impl App {
    fn refresh(&mut self) {
        let h = self.h;
        let s = &self.store.state;
        let v = self
            .store
            .active()
            .map(|p| p.info.version)
            .unwrap_or_else(|_| "повреждена".into());
        text(h, HERO, &format!("Market   /   {v}"));
        text(
            h,
            AUTO,
            if s.auto {
                "Автопроверка  ·  Вкл"
            } else {
                "Автопроверка  ·  Выкл"
            },
        );
        if self.previous_status != self.status {
            record(h, &self.status);
            self.previous_status.clone_from(&self.status);
        }
        progress(h, self.transfer.load(Ordering::Relaxed));
        text(h, STATUS, &self.status);
        text(
            h,
            SOURCE,
            &if s.repo.is_empty() {
                format!(
                    "Лаунчер {}   •   Локальные обновления",
                    env!("CARGO_PKG_VERSION")
                )
            } else {
                format!("GitHub   /   {}       •       Рынок  {v}", s.repo)
            },
        );
        text(
            h,
            REMOTE,
            &match &self.offer {
                Some(o) => format!("Скачать {}", o.version),
                None if s.repo.is_empty() => "Подключить GitHub".into(),
                _ => "Проверить обновления".into(),
            },
        );
        let previous = self.store.load(&s.previous).ok();
        if let Some(p) = &previous {
            text(h, BACK, &format!("Вернуть {}", p.info.version))
        }
        unsafe {
            ShowWindow(
                GetDlgItem(h, BACK),
                if previous.is_some() { SW_SHOW } else { SW_HIDE },
            );
        }
        for id in [REMOTE, PICK, SETTINGS, BACK, AUTO] {
            enable(h, id, !self.busy && !self.running)
        }
        enable(
            h,
            LAUNCH,
            !self.running && (!self.busy || self.offer.is_none()),
        )
    }
    fn confirm(&mut self, p: Package, source: &str) -> Res<()> {
        if let Ok(old) = self.store.active() {
            if ver(&old.info.version)? > ver(&p.info.version)? {
                return Err("Пакет старее установленного. Откат выполняется отдельно.".into());
            }
        }
        let question = format!(
            "Установить версию {}?\n\n{}\n\n{}\n\nSHA-256\n{}",
            p.info.version, p.info.notes, source, p.hash
        );
        if message(
            self.h,
            &question,
            MB_YESNO | MB_ICONQUESTION | MB_DEFBUTTON2,
        ) == IDYES
        {
            self.store.install(&p)?;
            self.offer = None;
            self.status = format!("Версия {} установлена.", p.info.version)
        } else {
            self.status = "Установка отменена.".into()
        }
        Ok(())
    }
    fn settings(&mut self) -> Res<()> {
        let s = &self.store.state;
        let mut c = Config {
            repo: s.repo.clone(),
            auto: s.auto,
        };
        match configure(self.h, &mut c) {
            1 => {
                self.store.configure(c.repo, c.auto)?;
                self.offer = None;
                self.status = "Настройки сохранены.".into();
                if !self.store.state.repo.is_empty() {
                    self.check()?
                }
            }
            203 => self.confirm(
                Package::parse(self.base.bytes.clone())?,
                "Пакет из комплекта лаунчера.",
            )?,
            -1 => return Err("Не удалось открыть настройки".into()),
            _ => {}
        }
        Ok(())
    }
    fn check(&mut self) -> Res<()> {
        let tx = self.tx.clone();
        let repo = self.store.state.repo.clone();
        if repo.is_empty() {
            return self.settings();
        }
        let current = self.store.active()?.info.version;
        self.busy = true;
        self.transfer.store(101, Ordering::Relaxed);
        self.status = "Проверяю GitHub Releases…".into();
        thread::spawn(move || {
            let _ = tx.send(Event::Checked(github::check(&repo, &current)));
        });
        Ok(())
    }
    fn command(&mut self, id: i32, drop: isize) -> Res<()> {
        let file = if id == PICK && drop != 0 {
            Some(dropped(drop).ok_or("Нужен один ZIP-файл")?)
        } else {
            None
        };
        if id == CLEAR {
            text(self.h, LOG, "");
            return Ok(());
        }
        if self.running || (self.busy && (self.offer.is_some() || !matches!(id, LAUNCH | IDOK))) {
            return Ok(());
        }
        let tx = self.tx.clone();
        match id {
            LAUNCH | IDOK => {
                let exe = self.store.prepare()?;
                let mut child = Command::new(&exe)
                    .arg("--from-launcher")
                    .current_dir(exe.parent().unwrap())
                    .spawn()
                    .map_err(|e| format!("Ошибка запуска. {e}"))?;
                record(self.h, "Открываю рынок…");
                self.running = true;
                unsafe {
                    ShowWindow(self.h, SW_HIDE);
                }
                thread::spawn(move || {
                    let _ = tx.send(Event::Exited(child.wait().is_ok_and(|s| s.success())));
                });
            }
            REMOTE => {
                if let Some(o) = self.offer.clone() {
                    self.busy = true;
                    self.status = format!("Загрузка версии {}…", o.version);
                    self.transfer.store(0, Ordering::Relaxed);
                    let transfer = self.transfer.clone();
                    thread::spawn(move || {
                        let _ = tx.send(Event::Fetched(o.download(|n| {
                            transfer.store(if n == 100 { 102 } else { n }, Ordering::Relaxed)
                        })));
                    });
                } else {
                    self.check()?
                }
            }
            AUTO => {
                let s = &self.store.state;
                if s.repo.is_empty() {
                    self.settings()?
                } else {
                    self.store.configure(s.repo.clone(), !s.auto)?;
                    self.status = if self.store.state.auto {
                        "Проверка обновлений при запуске включена."
                    } else {
                        "Проверка обновлений при запуске отключена."
                    }
                    .into();
                }
            }
            SETTINGS => self.settings()?,
            PICK => {
                if let Some(path) = file.or_else(|| pick(self.h)) {
                    if !path.is_file()
                        || !path
                            .extension()
                            .is_some_and(|s| s.eq_ignore_ascii_case("zip"))
                    {
                        return Err("Выбери ZIP обновления".into());
                    }
                    self.confirm(
                        Package::load(&path)?,
                        "Пакет без подписи. Используй только доверенные источники.",
                    )?
                }
            }
            BACK => {
                if message(
                    self.h,
                    "Вернуть предыдущую версию рынка? Журнал и настройки сохранятся.",
                    MB_YESNO | MB_DEFBUTTON2 | MB_ICONQUESTION,
                ) == IDYES
                {
                    self.store.rollback()?;
                    self.offer = None;
                    self.status = "Версия переключена.".into()
                }
            }
            _ => {}
        }
        Ok(())
    }
    fn handle(&mut self, e: Event) -> Res<()> {
        match e {
            Event::Checked(r) => {
                self.busy = false;
                self.offer = r?;
                self.transfer.store(105, Ordering::Relaxed);
                self.status = if self.offer.is_some() {
                    "Доступна новая версия рынка."
                } else {
                    "Установлена последняя версия рынка."
                }
                .into()
            }
            Event::Fetched(r) => {
                self.busy = false;
                let p = r?;
                self.transfer.store(105, Ordering::Relaxed);
                record(
                    self.h,
                    "Размер, версия и контрольная сумма пакета проверены.",
                );
                if self.running {
                    self.status = "Повтори загрузку после закрытия рынка.".into()
                } else {
                    self.confirm(p, "Размер и SHA-256 совпали с данными релиза GitHub.")?
                }
            }
            Event::Exited(ok) => {
                self.running = false;
                unsafe {
                    ShowWindow(self.h, SW_RESTORE);
                    SetForegroundWindow(self.h);
                }
                let message = match (ok, self.offer.is_some()) {
                    (false, _) => {
                        "Ошибка рынка. Проверь WebView2 Runtime или верни предыдущую версию."
                    }
                    (true, true) => "Доступна новая версия рынка.",
                    _ => "Рынок закрыт. Можно обновлять.",
                };
                self.status = message.into();
            }
        }
        Ok(())
    }
}
pub fn start(test: bool) -> Res<()> {
    let path = PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("Нет LOCALAPPDATA")?)
        .join("StalzoneMarketLauncher");
    let base = include_bytes!(concat!(env!("OUT_DIR"), "/Market.zip"));
    if base.is_empty() {
        return Err("Нужна полная сборка лаунчера с пакетом рынка.".into());
    }
    let base = Package::parse(base.to_vec())?;
    let mut store = Store::open(path, &base)?;
    store.apply_defaults(option_env!("STALZONE_REPOSITORY").unwrap_or(""))?;
    let (tx, rx) = channel();
    let h = open()?;
    let mut app = App {
        store,
        base,
        tx,
        h,
        offer: None,
        status: "Рынок готов к запуску.".into(),
        previous_status: String::new(),
        transfer: Arc::new(AtomicU32::new(104)),
        busy: false,
        running: false,
    };
    app.refresh();
    unsafe {
        ShowWindow(h, SW_SHOW);
        if test {
            let ok = verify(h) && app.store.prepare().is_ok_and(|exe| exe.is_file());
            DestroyWindow(h);
            return if ok {
                Ok(())
            } else {
                Err("Не отрисованы элементы окна".into())
            };
        }
        if app.store.state.auto && !app.store.state.repo.is_empty() {
            app.check()?;
            app.refresh()
        }
        let mut msg: MSG = std::mem::zeroed();
        loop {
            match GetMessageW(&mut msg, null_mut(), 0, 0) {
                -1 => return Err("Ошибка очереди Windows".into()),
                0 => break,
                _ => {}
            }
            let result = if msg.hwnd == h && msg.message == COMMAND {
                if msg.wParam == IDCANCEL as usize {
                    break;
                }
                app.command(msg.wParam as i32, msg.lParam)
            } else if msg.hwnd == h && msg.message == WM_TIMER {
                tick(h);
                progress(h, app.transfer.load(Ordering::Relaxed));
                match rx.try_recv() {
                    Ok(e) => app.handle(e),
                    Err(_) => continue,
                }
            } else {
                if IsDialogMessageW(h, &msg) == 0 {
                    TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
                continue;
            };
            if let Err(e) = result {
                app.transfer.store(103, Ordering::Relaxed);
                app.status = e
            }
            app.refresh()
        }
        DestroyWindow(h);
    }
    Ok(())
}
