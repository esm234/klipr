use crate::core::library::CaptureItem;
use std::sync::{Mutex, OnceLock};
use tauri::window::Color;
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder,
};

/// Serializes WebView2 window creation on Windows so two secondary windows
/// (e.g. dock, overlay, preview, recording pill) never race COM initialization.
static WINDOW_BUILD_LOCK: OnceLock<Mutex<()>> = OnceLock::new();
static SAVED_DOCK_POS: OnceLock<Mutex<Option<PhysicalPosition<i32>>>> = OnceLock::new();

pub fn window_build_guard() -> std::sync::MutexGuard<'static, ()> {
    WINDOW_BUILD_LOCK
        .get_or_init(|| Mutex::new(()))
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

#[cfg(target_os = "windows")]
#[link(name = "user32")]
extern "system" {
    fn SetWindowDisplayAffinity(hwnd: isize, dw_affinity: u32) -> i32;
    fn SetWindowPos(
        hwnd: isize,
        hwnd_insert_after: isize,
        x: i32,
        y: i32,
        cx: i32,
        cy: i32,
        flags: u32,
    ) -> i32;
}

/// Re-asserts `HWND_TOPMOST` (optionally moving to `pos`) so floating utility bars
/// remain clickable and draggable even if placed over the Windows taskbar region.
pub fn promote_window_topmost(window: &WebviewWindow, pos: Option<PhysicalPosition<i32>>) {
    #[cfg(target_os = "windows")]
    {
        const HWND_TOPMOST: isize = -1;
        const SWP_NOSIZE: u32 = 0x0001;
        const SWP_NOMOVE: u32 = 0x0002;
        const SWP_NOACTIVATE: u32 = 0x0010;
        const SWP_SHOWWINDOW: u32 = 0x0040;

        if let Ok(hwnd) = window.hwnd() {
            let (x, y, flags) = match pos {
                Some(p) => (p.x, p.y, SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW),
                None => (0, 0, SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE),
            };
            unsafe {
                let _ = SetWindowPos(hwnd.0 as isize, HWND_TOPMOST, x, y, 0, 0, flags);
            }
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        if let Some(p) = pos {
            let _ = window.set_position(p);
        }
        let _ = window.set_always_on_top(true);
    }
}

pub fn promote_quick_dock_topmost(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("dock") {
        if win.is_visible().unwrap_or(false) {
            promote_window_topmost(&win, None);
        }
    }
}

/// Excludes a floating utility window (Quick Dock, Recording Pill) from OS screen
/// capture APIs on Windows 10 2004+ / Windows 11 (`WDA_EXCLUDEFROMCAPTURE`) so it
/// remains visible to the user but never appears inside screenshots or recordings.
pub fn exclude_window_from_capture(window: &WebviewWindow) {
    #[cfg(target_os = "windows")]
    {
        const WDA_EXCLUDEFROMCAPTURE: u32 = 0x0000_0011;
        if let Ok(hwnd) = window.hwnd() {
            unsafe {
                let _ = SetWindowDisplayAffinity(hwnd.0 as isize, WDA_EXCLUDEFROMCAPTURE);
            }
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = window;
    }
}

#[derive(Default)]
pub struct PreviewState {
    pub item: Mutex<Option<CaptureItem>>,
}

pub fn build_or_show_quick_dock(app: &AppHandle) -> Result<(), String> {
    let _guard = window_build_guard();

    if let Some(win) = app.get_webview_window("dock") {
        let saved = SAVED_DOCK_POS
            .get_or_init(|| Mutex::new(None))
            .lock()
            .ok()
            .and_then(|mut g| g.take());
        let _ = win.show();
        exclude_window_from_capture(&win);
        promote_window_topmost(&win, saved);
        return Ok(());
    }

    let dock_w = 216.0;
    let dock_h = 42.0;

    let mut builder = WebviewWindowBuilder::new(app, "dock", WebviewUrl::App("dock.html".into()))
        .title("Klipr Quick Dock")
        .inner_size(dock_w, dock_h)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .background_color(Color(0, 0, 0, 0))
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false);

    if let Ok(Some(monitor)) = app.primary_monitor() {
        let scale = monitor.scale_factor();
        let size = monitor.size();
        let logical_w = f64::from(size.width) / scale;
        let logical_h = f64::from(size.height) / scale;
        let x = ((logical_w - dock_w) / 2.0).max(16.0);
        let y = (logical_h - dock_h - 62.0).max(16.0);
        builder = builder.position(x, y);
    }

    let win = builder
        .build()
        .map_err(|e| format!("Failed to create Quick Dock window: {e}"))?;
    exclude_window_from_capture(&win);
    promote_window_topmost(&win, None);
    Ok(())
}

/// Temporarily parks the Quick Dock off-screen during capture or recording without
/// calling `SW_HIDE`, avoiding Windows WebView2 transparent-window hide/show glitches
/// while preserving the user's exact dragged position.
pub fn park_quick_dock_for_capture(app: &AppHandle) -> bool {
    let Some(win) = app.get_webview_window("dock") else {
        return false;
    };
    if !win.is_visible().unwrap_or(false) {
        return false;
    }

    if let Ok(pos) = win.outer_position() {
        if pos.x > -10_000 && pos.y > -10_000 {
            if let Ok(mut guard) = SAVED_DOCK_POS.get_or_init(|| Mutex::new(None)).lock() {
                *guard = Some(pos);
            }
        }
    }

    let _ = win.set_position(PhysicalPosition::new(-32_000, -32_000));
    true
}

pub fn restore_quick_dock_after_capture(app: &AppHandle) {
    let Some(win) = app.get_webview_window("dock") else {
        return;
    };
    let saved = SAVED_DOCK_POS
        .get_or_init(|| Mutex::new(None))
        .lock()
        .ok()
        .and_then(|mut g| g.take());
    exclude_window_from_capture(&win);
    promote_window_topmost(&win, saved);
}

pub fn hide_quick_dock(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("dock") {
        let _ = win.hide();
    }
}

pub fn sync_quick_dock(app: &AppHandle, enabled: bool) {
    if enabled {
        let handle = app.clone();
        std::thread::spawn(move || {
            let _ = build_or_show_quick_dock(&handle);
        });
    } else {
        hide_quick_dock(app);
    }
}

pub fn open_post_capture_preview(app: &AppHandle, item: &CaptureItem) -> Result<(), String> {
    {
        let state = app.state::<PreviewState>();
        let mut guard = state
            .item
            .lock()
            .map_err(|_| "Preview state lock poisoned".to_string())?;
        *guard = Some(item.clone());
    }

    let _guard = window_build_guard();

    if let Some(win) = app.get_webview_window("preview") {
        let _ = app.emit_to("preview", "preview-capture-ready", item);
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        return Ok(());
    }

    let win = WebviewWindowBuilder::new(app, "preview", WebviewUrl::App("preview.html".into()))
        .title("Klipr Preview")
        .inner_size(940.0, 640.0)
        .min_inner_size(640.0, 460.0)
        .center()
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .background_color(Color(0, 0, 0, 0))
        .always_on_top(true)
        .resizable(true)
        .focused(true)
        .build()
        .map_err(|e| format!("Failed to create Quick Preview window: {e}"))?;

    let _ = app.emit_to("preview", "preview-capture-ready", item);
    let _ = win.set_focus();
    Ok(())
}

pub fn hide_preview_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("preview") {
        let _ = win.hide();
    }
    if let Some(state) = app.try_state::<PreviewState>() {
        if let Ok(mut guard) = state.item.lock() {
            guard.take();
        }
    }
}

#[tauri::command]
pub fn get_preview_capture(state: State<'_, PreviewState>) -> Result<Option<CaptureItem>, String> {
    let guard = state
        .item
        .lock()
        .map_err(|_| "Preview state lock poisoned".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn close_preview_window(app: AppHandle) {
    hide_preview_window(&app);
}

#[tauri::command]
pub fn open_main_window(app: AppHandle, section: Option<String>) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
    if let Some(sec) = section {
        let _ = app.emit_to("main", "navigate-section", sec);
    }
}
