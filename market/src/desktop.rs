use crate::market;
use std::{
    borrow::Cow,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
    thread,
};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::WindowBuilder,
};
use wry::{http::Response, WebContext, WebViewBuilder};
include!(concat!(env!("OUT_DIR"), "/files.rs"));
pub fn run() {
    let dir = std::env::var_os("LOCALAPPDATA")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(std::env::temp_dir)
        .join("ZoneMarketRU");
    let _ = std::fs::create_dir_all(&dir);
    let Ok(single) = std::fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(dir.join("market-instance.lock"))
    else {
        crate::notify("Не удалось открыть профиль рынка. Проверь доступ к папке ZoneMarketRU.");
        std::process::exit(1);
    };
    if single.try_lock().is_err() {
        crate::notify("Рынок уже открыт. Проверь панель задач.");
        return;
    }
    let event_loop = EventLoopBuilder::<String>::with_user_event().build();
    let win = WindowBuilder::new()
        .with_window_icon(
            tao::window::Icon::from_rgba(include_bytes!("../mark.rgba").to_vec(), 64, 64).ok(),
        )
        .with_title("STALZONE   /   Market")
        .with_inner_size(LogicalSize::new(1360., 885.))
        .with_min_inner_size(LogicalSize::new(840., 620.))
        .build(&event_loop)
        .unwrap();
    let proxy = event_loop.create_proxy();
    let active = Arc::new(AtomicBool::new(false));

    let saved = crate::radar::archive(&dir, None).filter(|s| !s.is_empty()).unwrap_or_else(|| "null".into());
    let saved = serde_json::to_string(&saved).unwrap();
    let folder = dir.clone();
    let feed_active = Arc::new(AtomicBool::new(false));
    let mut context = WebContext::new(Some(dir));
    let timer = proxy.clone();
    let mut ready = false;
    let web = WebViewBuilder::new_with_web_context(&mut context)
        .with_custom_protocol("zone".into(), move |_, req| {
            let path = req.uri().path().trim_start_matches('/');
            let file = if path.is_empty() { "index.html" } else { path };
            let mime = if file.ends_with(".webp") {
                "image/webp"
            } else if file.ends_with(".webmanifest") {
                "application/manifest+json"
            } else if file.ends_with(".png") {
                "image/png"
            } else if file.ends_with(".js") {
                "text/javascript; charset=utf-8"
            } else if file.ends_with(".txt") {
                "text/plain; charset=utf-8"
            } else if file.ends_with(".css") {
                "text/css"
            } else {
                "text/html; charset=utf-8"
            };
            let data: Option<&'static [u8]> = match file {
                "LICENSE.txt" => Some(include_bytes!("../../LICENSE")),
                "THIRD-PARTY-NOTICES.txt" => Some(include_bytes!("../../THIRD-PARTY-NOTICES.txt")),
                _ => asset(file),
            };
            Response::builder()
                .status(if data.is_some() { 200 } else { 404 })
                .header("Content-Type", mime)
                .header("Cache-Control", "no-store")
                .body(Cow::Borrowed(data.unwrap_or_default()))
                .unwrap()
        })
        .with_ipc_handler(move |req| {
            if req.body() == "market-ready" {
                let _ = proxy.send_event("market-ready".into());
                return;
            }
            if req.body() == "return-to-launcher" {
                let _ = proxy.send_event("return-to-launcher".into());
                return;
            }
            if req.body() == "analysis-feed" {
                if !feed_active.swap(true, Ordering::AcqRel) {
                    let busy = feed_active.clone();
                    let events = proxy.clone();
                    thread::spawn(move || {
                        let js = crate::radar::feeds();
                        busy.store(false, Ordering::Release);
                        let _ = events.send_event(js);
                    });
                }
                return;
            }
            if let Some(payload) = req.body().strip_prefix("radar-save:") {
                if crate::radar::archive(&folder, Some(payload)).is_none() {
                    let _ = proxy.send_event("toast('Архив SQLite недоступен. Проверьте локальное хранилище.')".into());
                }
                return;
            }
            let Ok(keys) = serde_json::from_str::<Vec<String>>(req.body()) else {
                return;
            };
            if keys.is_empty()
                || keys.len() > 3
                || !keys.iter().all(|id| market::allowed(id))
                || active.swap(true, Ordering::AcqRel)
            {
                return;
            }
            let busy = active.clone();
            let events = proxy.clone();
            thread::spawn(move || {
                thread::scope(|s| {
                    for id in keys {
                        let tx = &events;
                        s.spawn(move || {
                            if let Some(v) = market::download(&id) {
                                let payload = serde_json::to_string(&v.to_string()).unwrap();
                                let _ = tx.send_event(format!(
                                    "nativeQuote('{id}',JSON.parse({payload}))"
                                ));
                            }
                        });
                    }
                });
                busy.store(false, Ordering::Release);
                let _ = events.send_event("finishSync()".to_owned());
            });
        })
        .with_initialization_script(format!(
            "window.marketVersion='{}';try{{window.radarArchive=JSON.parse({saved})}}catch{{}}",
            option_env!("STALZONE_VERSION").unwrap_or(env!("CARGO_PKG_VERSION"))
        ))
        .with_url("zone://localhost/index.html")
        .with_background_color((16, 14, 21, 255))
        .build(&win)
        .unwrap_or_else(|e| {
            crate::notify(&format!("Не удалось открыть рынок. Проверь установку Microsoft Edge WebView2 Runtime.\n\n{e}"));
            std::process::exit(1);
        });
    thread::spawn(move || {
        thread::sleep(std::time::Duration::from_secs(20));
        let _ = timer.send_event("startup-timeout".into());
    });
    event_loop.run(move |e, _, flow| {
        let _keep_lock = &single;
        *flow = ControlFlow::Wait;
        match e {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => *flow = ControlFlow::Exit,
            Event::UserEvent(js) if js == "return-to-launcher" => *flow = ControlFlow::Exit,
            Event::UserEvent(js) if js == "market-ready" => ready = true,
            Event::UserEvent(js) if js == "startup-timeout" => {
                if !ready {
                    crate::notify("Интерфейс рынка не загрузился за 20 секунд. Закрой окно рынка и повтори запуск. Если проблема повторится, проверь WebView2 Runtime или верни предыдущую версию в лаунчере.");
                }
            }
            Event::UserEvent(js) => {
                let _ = web.evaluate_script(&js);
            }
            _ => {}
        }
    })
}
