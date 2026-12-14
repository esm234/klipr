use crate::core::library::CaptureItem;
use std::sync::{Mutex, OnceLock};
use tauri::window::Color;
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder};

/// Serializes WebView2 window creation on Windows so two secondary windows
/// (e.g. dock, overlay, preview, recording pill) never race COM initialization.
static WINDOW_BUILD_LOCK: OnceLock<Mutex<()>> = OnceLock::new();

pub fn window_build_guard() -> std::sync::MutexGuard<'static, ()> {
    WINDOW_BUILD_LOCK
        .get_or_init(|| Mutex::new(()))
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

#[derive(Default)]
pub struct PreviewState {
    pub item: Mutex<Option<CaptureItem>>,
}

pub fn build_or_show_quick_dock(app: &AppHandle) -> Result<(), String> {
    let _guard = window_build_guard();

    if let Some(win) = app.get_webview_window("dock") {
        let _ = win.show();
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

    builder
        .build()
        .map_err(|e| format!("Failed to create Quick Dock window: {e}"))?;
    Ok(())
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
