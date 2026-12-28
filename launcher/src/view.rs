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
        System::LibraryLoader::GetModuleHandleW,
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
pub const HERO: i32 = 110;
pub const STATUS: i32 = 111;
pub const SOURCE: i32 = 112;
pub const COMMAND: u32 = WM_APP + 1;
const BG: u32 = 0x150e10;
const PANEL: u32 = 0x2d1b20;
const LILAC: u32 = 0xff9bc5;
const WHITE: u32 = 0xfff3f6;
const MUTED: u32 = 0xcab4bf;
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
unsafe fn draw(d: &DRAWITEMSTRUCT) {
    let dc = d.hDC;
    let saved = SaveDC(dc);
    let r = d.rcItem;
    let height = r.bottom - r.top;
    let width = r.right - r.left;
    let id = d.CtlID as i32;
    let hero = id == HERO;
    let active = id == LAUNCH;
    let pressed = d.itemState & ODS_SELECTED != 0;
    let disabled = d.itemState & ODS_DISABLED != 0;
    let bg = match (hero, disabled, active, pressed) {
        (true, ..) => PANEL,
        (_, true, ..) => 0x241d21,
        (_, _, true, true) => 0xee81b2,
        (_, _, true, _) => LILAC,
        (_, _, _, true) => 0x493040,
        _ => 0x30252a,
    };
    let fg = if disabled {
        0x887683
    } else if active {
        BG
    } else {
        WHITE
    };
    let brush = GetStockObject(DC_BRUSH);
    SelectObject(dc, brush);
    SelectObject(dc, GetStockObject(DC_PEN));
    SetDCBrushColor(dc, BG);
    FillRect(dc, &r, brush);
    SetDCBrushColor(dc, bg);
    SetDCPenColor(
        dc,
        if d.itemState & ODS_FOCUS != 0 {
            WHITE
        } else if active {
            bg
        } else {
            0x453440
        },
    );
    let radius = if hero { height / 5 } else { height / 3 };
    RoundRect(dc, 0, 0, width, height, radius, radius);
    let caption = get_text(d.hwndItem);
    if hero {
        let pad = height / 6;
        let icon_size = height - 2 * pad;
        let icon = LoadImageW(
            GetModuleHandleW(null()),
            1usize as _,
            IMAGE_ICON,
            icon_size,
            icon_size,
            LR_SHARED,
        );
        DrawIconEx(
            dc,
            width - icon_size - pad,
            pad,
            icon,
            icon_size,
            icon_size,
            0,
            null_mut(),
            DI_NORMAL,
        );
        let area = RECT {
            left: pad,
            top: height / 7,
            right: width - icon_size - 2 * pad,
            bottom: height * 6 / 10,
        };
        label(
            dc,
            "STALZONE Market",
            area,
            height * 23 / 100,
            WHITE,
            true,
            false,
        );
        label(
            dc,
            &caption,
            RECT {
                top: height * 6 / 10,
                bottom: height * 83 / 100,
                ..area
            },
            height / 9,
            LILAC,
            false,
            false,
        );
        PAINTED.fetch_or(1, Ordering::Relaxed);
    } else {
        label(dc, &caption, r, height * 36 / 100, fg, true, true);
        if id == LAUNCH {
            PAINTED.fetch_or(2, Ordering::Relaxed);
        }
    }
    RestoreDC(dc, saved);
}
unsafe extern "system" fn procedure(h: HWND, msg: u32, wp: usize, lp: isize) -> isize {
    match msg {
        WM_INITDIALOG => {
            theme(h);
            DragAcceptFiles(h, 1);
            1
        }
        WM_CTLCOLORDLG | WM_CTLCOLORSTATIC => {
            let dc = wp as HDC;
            SetBkColor(dc, BG);
            SetTextColor(
                dc,
                if msg == WM_CTLCOLORSTATIC && GetDlgCtrlID(lp as HWND) == SOURCE {
                    MUTED
                } else {
                    WHITE
                },
            );
            SetDCBrushColor(dc, BG);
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
        if SetTimer(h, 1, 180, None) == 0 {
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
        PAINTED.load(Ordering::Relaxed) == 3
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
