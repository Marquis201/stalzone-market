use std::{
    os::windows::ffi::OsStringExt,
    path::PathBuf,
    ptr::{null, null_mut},
    sync::atomic::{AtomicU32, Ordering},
};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::*,
        Graphics::{Dwm::*, Gdi::*},
        System::{LibraryLoader::GetModuleHandleW, SystemInformation::GetLocalTime},
        UI::{
            Controls::{Dialogs::*, *},
            HiDpi::*,
            Input::KeyboardAndMouse::EnableWindow,
            Shell::*,
            WindowsAndMessaging::*,
        },
    },
};

pub const LAUNCH: i32 = 101;
pub const REMOTE: i32 = 102;
pub const PICK: i32 = 103;
pub const SETTINGS: i32 = 104;
pub const BACK: i32 = 105;
pub const AUTO: i32 = 106;
pub const CLEAR: i32 = 107;
pub const LOG: i32 = 113;
const HEADING: i32 = 114;
const BAR: i32 = 115;
const FOOTER: i32 = 116;
const RULE: i32 = 117;
pub const HERO: i32 = 110;
pub const STATUS: i32 = 111;
pub const SOURCE: i32 = 112;
pub const COMMAND: u32 = WM_APP + 1;
const BG: u32 = 0x150e10;
const PANEL: u32 = 0x2d1b20;
const LILAC: u32 = 0xff9bc5;
const WHITE: u32 = 0xfff3f6;
const MUTED: u32 = 0xcab4bf;
static HOVER: AtomicU32 = AtomicU32::new(0);
static FRAME: AtomicU32 = AtomicU32::new(0);
static FILL: AtomicU32 = AtomicU32::new(0);
static MOTION: AtomicU32 = AtomicU32::new(1);
static PAINTED: AtomicU32 = AtomicU32::new(0);

pub fn wide(t: &str) -> Vec<u16> {
    t.encode_utf16().chain([0]).collect()
}
pub fn message(owner: HWND, msg: &str, flags: u32) -> i32 {
    unsafe { MessageBoxW(owner, wide(msg).as_ptr(), w!("STALZONE Market"), flags) }
}
pub fn text(hwnd: HWND, id: i32, t: &str) {
    unsafe {
        SetDlgItemTextW(hwnd, id, wide(t).as_ptr());
        InvalidateRect(GetDlgItem(hwnd, id), null(), 1);
    }
}
pub fn enable(hwnd: HWND, id: i32, on: bool) {
    unsafe {
        EnableWindow(GetDlgItem(hwnd, id), on as i32);
    }
}
unsafe fn get_text(h: HWND) -> String {
    let mut v = [0u16; 512];
    let n = GetWindowTextW(h, v.as_mut_ptr(), v.len() as i32);
    String::from_utf16_lossy(&v[..n as usize])
}
unsafe fn theme(h: HWND) {
    let on = 1u32;
    DwmSetWindowAttribute(
        h,
        DWMWA_USE_IMMERSIVE_DARK_MODE as u32,
        (&on as *const u32).cast(),
        4,
    );
    let icon = LoadIconW(GetModuleHandleW(null()), 1usize as _);
    SendMessageW(h, WM_SETICON, ICON_BIG as usize, icon as isize);
}
unsafe fn label(dc: HDC, t: &str, mut r: RECT, size: i32, color: u32, bold: bool, center: bool) {
    let font = CreateFontW(
        -size,
        0,
        0,
        0,
        if bold { 650 } else { 400 },
        0,
        0,
        0,
        DEFAULT_CHARSET as u32,
        0,
        0,
        CLEARTYPE_QUALITY as u32,
        0,
        w!("Segoe UI"),
    );
    let old = SelectObject(dc, font);
    SetBkMode(dc, TRANSPARENT as i32);
    SetTextColor(dc, color);
    let flags = DT_SINGLELINE
        | DT_VCENTER
        | DT_NOPREFIX
        | DT_END_ELLIPSIS
        | if center { DT_CENTER } else { DT_LEFT };
    DrawTextW(dc, wide(t).as_ptr(), -1, &mut r, flags);
    SelectObject(dc, old);
    DeleteObject(font);
}
pub fn record(h: HWND, entry: &str) {
    unsafe {
        let log = GetDlgItem(h, LOG);
        let mut now = SYSTEMTIME::default();
        GetLocalTime(&mut now);
        let msg = format!(
            "{:02}:{:02}:{:02}   {}\r\n\r\n",
            now.wHour, now.wMinute, now.wSecond, entry
        );
        let count = GetWindowTextLengthW(log).min(25000);
        let mut lines = vec![0u16; count as usize + 1];
        let n = GetWindowTextW(log, lines.as_mut_ptr(), count + 1);
        lines.truncate(n as usize);
        if n >= 25000 {
            lines.clear();
        }
        lines.extend(wide(&msg));
        SetWindowTextW(log, lines.as_ptr());
        let end = lines.len() - 1;
        SendMessageW(log, EM_SETSEL, end, end as isize);
        SendMessageW(log, EM_SCROLLCARET, 0, 0);
    }
}
pub fn progress(h: HWND, value: u32) {
    if FILL.swap(value, Ordering::Relaxed) == value {
        return;
    }
    let line = match value {
        101 => "Проверка обновлений…".to_string(),
        102 => "Проверка целостности пакета…".to_string(),
        103 => "Обновление не завершено".to_string(),
        104 => "Перетащи ZIP в окно для ручной установки".to_string(),
        105 => "Готово".to_string(),
        n => format!("Загрузка обновления    {n} %"),
    };
    text(h, FOOTER, &line);
    unsafe {
        InvalidateRect(GetDlgItem(h, BAR), null(), 0);
    }
}
pub fn tick(h: HWND) {
    unsafe {
        let mut pt = POINT::default();
        let mut id = 0;
        if GetCursorPos(&mut pt) != 0 && IsWindowVisible(h) != 0 {
            let at = WindowFromPoint(pt);
            if GetParent(at) == h {
                id = GetDlgCtrlID(at);
            }
        }
        let old = HOVER.swap(id as u32, Ordering::Relaxed) as i32;
        if old != id {
            for c in [old, id] {
                if (LAUNCH..=CLEAR).contains(&c) {
                    InvalidateRect(GetDlgItem(h, c), null(), 0);
                }
            }
        }
        if matches!(FILL.load(Ordering::Relaxed), 101 | 102) && MOTION.load(Ordering::Relaxed) != 0
        {
            FRAME.fetch_add(1, Ordering::Relaxed);
            InvalidateRect(GetDlgItem(h, BAR), null(), 0);
        }
    }
}
unsafe fn draw(d: &DRAWITEMSTRUCT) {
    let dc = d.hDC;
    let saved = SaveDC(dc);
    let r = d.rcItem;
    let (w, h) = (r.right - r.left, r.bottom - r.top);
    let id = d.CtlID as i32;
    let brush = GetStockObject(DC_BRUSH);
    SelectObject(dc, brush);
    SelectObject(dc, GetStockObject(DC_PEN));
    SetDCBrushColor(dc, BG);
    FillRect(dc, &r, brush);
    let caption = get_text(d.hwndItem);
    match id {
        HERO => {
            let size = h * 45 / 100;
            let icon = LoadImageW(
                GetModuleHandleW(null()),
                1usize as _,
                IMAGE_ICON,
                size,
                size,
                LR_SHARED,
            );
            DrawIconEx(
                dc,
                (w - size) / 2,
                0,
                icon,
                size,
                size,
                0,
                null_mut(),
                DI_NORMAL,
            );
            label(
                dc,
                "STALZONE",
                RECT {
                    top: h * 46 / 100,
                    bottom: h * 73 / 100,
                    ..r
                },
                h * 19 / 100,
                WHITE,
                true,
                true,
            );
            label(
                dc,
                &caption,
                RECT {
                    top: h * 74 / 100,
                    ..r
                },
                h * 12 / 100,
                LILAC,
                false,
                true,
            );
            PAINTED.fetch_or(1, Ordering::Relaxed);
        }
        HEADING => label(dc, &caption, r, h * 63 / 100, WHITE, true, false),
        BAR | RULE => {
            SetDCBrushColor(dc, 0x382a30);
            FillRect(dc, &r, brush);
            if id == BAR {
                let v = FILL.load(Ordering::Relaxed);
                let mut fill = r;
                match v {
                    101 | 102 => {
                        let pos = FRAME.load(Ordering::Relaxed) % 60;
                        fill.left = (30 - (pos as i32 - 30).abs()) * w / 40;
                        fill.right = fill.left + w / 4;
                    }
                    103 | 105 => {}
                    104 => fill.right = 0,
                    _ => fill.right = w * (v as i32) / 100,
                }
                SetDCBrushColor(
                    dc,
                    match v {
                        103 => 0x8280ff,
                        105 => 0xabdf57,
                        _ => LILAC,
                    },
                );
                FillRect(dc, &fill, brush);
                PAINTED.fetch_or(4, Ordering::Relaxed);
            }
        }
        _ => {
            let hovered = HOVER.load(Ordering::Relaxed) == d.CtlID;
            let pressed = d.itemState & ODS_SELECTED != 0;
            let disabled = d.itemState & ODS_DISABLED != 0;
            let active = id == LAUNCH;
            let bg = if disabled {
                0x231b20
            } else if active {
                if pressed {
                    0xea7fb0
                } else if hovered {
                    0xffb8d7
                } else {
                    LILAC
                }
            } else if pressed {
                0x533446
            } else if hovered {
                0x432d39
            } else if id == REMOTE {
                PANEL
            } else {
                0x251b20
            };
            let fg = if disabled {
                0x947f8c
            } else if active {
                BG
            } else if id == REMOTE || hovered {
                LILAC
            } else {
                WHITE
            };
            let border = if d.itemState & ODS_FOCUS != 0 {
                WHITE
            } else if hovered || id == REMOTE {
                LILAC
            } else if active {
                bg
            } else {
                0x41323a
            };
            SetDCBrushColor(dc, bg);
            SetDCPenColor(dc, border);
            let inset = if pressed { 2 } else { 0 };
            RoundRect(dc, inset, inset, w - inset, h - inset, h / 4, h / 4);
            let size = match id {
                LAUNCH => h * 34 / 100,
                REMOTE => h * 33 / 100,
                CLEAR => h * 40 / 100,
                _ => h * 36 / 100,
            };
            label(dc, &caption, r, size, fg, active || id == REMOTE, true);
            if active {
                PAINTED.fetch_or(2, Ordering::Relaxed);
            }
        }
    }
    RestoreDC(dc, saved);
}
unsafe extern "system" fn procedure(h: HWND, msg: u32, wp: usize, lp: isize) -> isize {
    match msg {
        WM_INITDIALOG => {
            theme(h);
            DragAcceptFiles(h, 1);
            let mut motion = 1u32;
            SystemParametersInfoW(
                SPI_GETCLIENTAREAANIMATION,
                0,
                (&mut motion as *mut u32).cast(),
                0,
            );
            MOTION.store(motion, Ordering::Relaxed);
            let log = GetDlgItem(h, LOG);
            SetWindowTheme(log, w!("DarkMode_Explorer"), null());
            let font = CreateFontW(
                -((GetDpiForWindow(h) * 14 / 96) as i32),
                0,
                0,
                0,
                400,
                0,
                0,
                0,
                DEFAULT_CHARSET as u32,
                0,
                0,
                CLEARTYPE_QUALITY as u32,
                0,
                w!("Consolas"),
            );
            if !font.is_null() {
                SetWindowLongPtrW(h, GWLP_USERDATA, font as isize);
                SendMessageW(log, WM_SETFONT, font as usize, 1);
            }
            1
        }
        WM_DESTROY => {
            let font = GetWindowLongPtrW(h, GWLP_USERDATA);
            if font != 0 {
                DeleteObject(font as _);
            }
            0
        }
        WM_CTLCOLORDLG | WM_CTLCOLORSTATIC | WM_CTLCOLOREDIT => {
            let dc = wp as HDC;
            let id = if lp != 0 { GetDlgCtrlID(lp as HWND) } else { 0 };
            let bg = if id == LOG { 0x1e161a } else { BG };
            SetBkColor(dc, bg);
            SetTextColor(
                dc,
                match id {
                    LOG => 0xb5e794,
                    SOURCE | FOOTER => MUTED,
                    _ => WHITE,
                },
            );
            SetDCBrushColor(dc, bg);
            GetStockObject(DC_BRUSH) as isize
        }
        WM_DRAWITEM if lp != 0 => {
            draw(&*(lp as *const DRAWITEMSTRUCT));
            1
        }
        WM_COMMAND if (wp >> 16) == 0 => {
            PostMessageW(h, COMMAND, wp & 65535, 0);
            1
        }
        WM_CLOSE => {
            PostMessageW(h, COMMAND, IDCANCEL as usize, 0);
            1
        }
        WM_DROPFILES => {
            if PostMessageW(h, COMMAND, PICK as usize, wp as isize) == 0 {
                DragFinish(wp as _);
            }
            1
        }
        _ => 0,
    }
}
pub fn open() -> Result<HWND, String> {
    unsafe {
        SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
        let h = CreateDialogParamW(
            GetModuleHandleW(null()),
            100usize as _,
            null_mut(),
            Some(procedure),
            0,
        );
        if h.is_null() {
            return Err(format!(
                "Не удалось открыть окно. {}",
                std::io::Error::last_os_error()
            ));
        }
        if SetTimer(h, 1, 50, None) == 0 {
            return Err("Не удалось запустить обработку событий".into());
        }
        Ok(h)
    }
}
pub fn verify(h: HWND) -> bool {
    unsafe {
        RedrawWindow(
            h,
            null(),
            null_mut(),
            RDW_INVALIDATE | RDW_UPDATENOW | RDW_ALLCHILDREN,
        );
        (PAINTED.load(Ordering::Relaxed) & 7) == 7
            && [LAUNCH, REMOTE, PICK, SETTINGS, HERO, STATUS]
                .iter()
                .all(|id| {
                    let c = GetDlgItem(h, *id);
                    !c.is_null() && IsWindowVisible(c) != 0 && !get_text(c).is_empty()
                })
            && get_text(GetDlgItem(h, LAUNCH)) == "Открыть рынок"
    }
}
pub fn pick(h: HWND) -> Option<PathBuf> {
    unsafe {
        let mut path = vec![0u16; 32768];
        let mut o = OPENFILENAMEW {
            lStructSize: std::mem::size_of::<OPENFILENAMEW>() as u32,
            hwndOwner: h,
            lpstrFilter: w!("Пакет обновления (*.zip)\0*.zip\0"),
            lpstrTitle: w!("Выбрать обновление"),
            lpstrFile: path.as_mut_ptr(),
            nMaxFile: path.len() as u32,
            Flags: OFN_FILEMUSTEXIST
                | OFN_NOCHANGEDIR
                | OFN_PATHMUSTEXIST
                | OFN_EXPLORER
                | OFN_DONTADDTORECENT,
            ..Default::default()
        };
        if GetOpenFileNameW(&mut o) == 0 {
            return None;
        }
        Some(std::ffi::OsString::from_wide(&path[..path.iter().position(|v| *v == 0)?]).into())
    }
}
pub fn dropped(handle: isize) -> Option<PathBuf> {
    unsafe {
        let drop = handle as HDROP;
        let mut path = vec![0u16; 32768];
        let n = if DragQueryFileW(drop, u32::MAX, null_mut(), 0) == 1 {
            DragQueryFileW(drop, 0, path.as_mut_ptr(), path.len() as u32)
        } else {
            0
        };
        DragFinish(drop);
        (n > 0).then(|| std::ffi::OsString::from_wide(&path[..n as usize]).into())
    }
}
pub struct Config {
    pub repo: String,
    pub auto: bool,
}
unsafe extern "system" fn settings(h: HWND, msg: u32, wp: usize, lp: isize) -> isize {
    match msg {
        WM_INITDIALOG => {
            theme(h);
            SetWindowLongPtrW(h, GWLP_USERDATA, lp);
            let data = &*(lp as *const Config);
            SendDlgItemMessageW(h, 201, EM_SETLIMITTEXT, 180, 0);
            text(h, 201, &data.repo);
            CheckDlgButton(h, 202, data.auto as u32);
            1
        }
        WM_COMMAND if wp == IDOK as usize => {
            let data = GetWindowLongPtrW(h, GWLP_USERDATA) as *mut Config;
            if !data.is_null() {
                (*data).repo = get_text(GetDlgItem(h, 201));
                (*data).auto = IsDlgButtonChecked(h, 202) == BST_CHECKED;
            }
            EndDialog(h, 1);
            1
        }
        WM_COMMAND if wp == IDCANCEL as usize || wp == 203 => {
            EndDialog(h, wp as isize);
            1
        }
        WM_CLOSE => {
            EndDialog(h, 0);
            1
        }
        _ => 0,
    }
}
pub fn configure(h: HWND, c: &mut Config) -> isize {
    unsafe {
        DialogBoxParamW(
            GetModuleHandleW(null()),
            200usize as _,
            h,
            Some(settings),
            (c as *mut Config) as isize,
        )
    }
}
