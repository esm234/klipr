use crate::commands::settings::SettingsState;
use crate::core::capture::{
    capture_primary_monitor, crop_normalized, save_screenshot, ActiveOverlaySession,
    NormalizedRegion, OverlaySessionInfo,
};
use crate::core::library::CaptureItem;
use image::ImageFormat;
use std::fs;
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder};

pub struct OverlayState {
    pub session: Mutex<Option<ActiveOverlaySession>>,
    pub restore_main_on_cancel: Mutex<bool>,
}

impl Default for OverlayState {
    fn default() -> Self {
        Self {
            session: Mutex::new(None),
            restore_main_on_cancel: Mutex::new(false),
        }
    }
}

pub fn open_capture_overlay_inner(app: &AppHandle, hide_main: bool) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("overlay") {
        let _ = existing.set_focus();
        return Ok(());
    }

    let mut hid_main = false;
    if hide_main {
        if let Some(main_win) = app.get_webview_window("main") {
            if main_win.is_visible().unwrap_or(false) {
                let _ = main_win.hide();
                hid_main = true;
                std::thread::sleep(Duration::from_millis(160));
            }
        }
    }

    let (image, monitor_x, monitor_y) = capture_primary_monitor()?;
    let screen_width = image.width();
    let screen_height = image.height();

    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let preview_path = std::env::temp_dir().join(format!("klipr-overlay-{nanos}.png"));
    image
        .save_with_format(&preview_path, ImageFormat::Png)
        .map_err(|e| format!("Failed to write overlay preview image: {e}"))?;

    let overlay_state = app.state::<OverlayState>();
    {
        let mut session_guard = overlay_state
            .session
            .lock()
            .map_err(|_| "Overlay session lock poisoned".to_string())?;
        if let Some(old) = session_guard.take() {
            let _ = fs::remove_file(old.preview_path);
        }
        *session_guard = Some(ActiveOverlaySession {
            image,
            preview_path,
            monitor_x,
            monitor_y,
            screen_width,
            screen_height,
        });
    }
    if let Ok(mut restore_guard) = overlay_state.restore_main_on_cancel.lock() {
        *restore_guard = hid_main;
    }

    let _window = WebviewWindowBuilder::new(app, "overlay", WebviewUrl::App("overlay.html".into()))
        .title("Klipr Capture")
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .fullscreen(true)
        .visible(false)
        .focused(true)
        .build()
        .map_err(|e| format!("Failed to create capture overlay window: {e}"))?;

    Ok(())
}

#[tauri::command]
pub fn show_overlay_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("overlay") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn capture_fullscreen_instant_inner(app: &AppHandle) -> Result<CaptureItem, String> {
    let (image, _, _) = capture_primary_monitor()?;
    let settings_state = app.state::<SettingsState>();
    let (config, save_dir) = {
        let guard = settings_state
            .config
            .lock()
            .map_err(|_| "Settings state lock poisoned".to_string())?;
        let dir = guard.resolved_save_dir(&settings_state.default_save_dir);
        (guard.clone(), dir)
    };

    let item = save_screenshot(&image, &config, &save_dir)?;
    let _ = app.emit("captures-updated", &item);

    if config.app.open_library_after_capture {
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.unminimize();
            let _ = main_win.show();
            let _ = main_win.set_focus();
        }
    }

    Ok(item)
}

pub fn cleanup_overlay_window(app: &AppHandle, restore_main: bool) {
    if let Some(overlay_win) = app.get_webview_window("overlay") {
        let _ = overlay_win.close();
    }

    let overlay_state = app.state::<OverlayState>();
    if let Ok(mut guard) = overlay_state.session.lock() {
        if let Some(session) = guard.take() {
            let _ = fs::remove_file(session.preview_path);
        }
    }

    let should_restore = overlay_state
        .restore_main_on_cancel
        .lock()
        .map(|mut flag| {
            let was = *flag;
            *flag = false;
            was
        })
        .unwrap_or(false);

    if restore_main && should_restore {
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.unminimize();
            let _ = main_win.show();
            let _ = main_win.set_focus();
        }
    }
}

#[tauri::command]
pub async fn open_capture_overlay(app: AppHandle, hide_main: Option<bool>) -> Result<(), String> {
    let should_hide = hide_main.unwrap_or(true);
    tauri::async_runtime::spawn_blocking(move || open_capture_overlay_inner(&app, should_hide))
        .await
        .map_err(|e| format!("Capture overlay task failed: {e}"))?
}

#[tauri::command]
pub fn get_overlay_session(
    state: State<'_, OverlayState>,
) -> Result<Option<OverlaySessionInfo>, String> {
    let guard = state
        .session
        .lock()
        .map_err(|_| "Overlay session lock poisoned".to_string())?;
    Ok(guard.as_ref().map(|s| OverlaySessionInfo {
        preview_path: s.preview_path.to_string_lossy().to_string(),
        screen_width: s.screen_width,
        screen_height: s.screen_height,
        monitor_x: s.monitor_x,
        monitor_y: s.monitor_y,
    }))
}

#[tauri::command]
pub async fn confirm_screenshot_capture(
    region: Option<NormalizedRegion>,
    app: AppHandle,
) -> Result<CaptureItem, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let overlay_state = app.state::<OverlayState>();
        let settings_state = app.state::<SettingsState>();

        let captured_image = {
            let guard = overlay_state
                .session
                .lock()
                .map_err(|_| "Overlay session lock poisoned".to_string())?;
            let session = guard
                .as_ref()
                .ok_or_else(|| "No active capture session".to_string())?;
            match region {
                Some(ref norm) => crop_normalized(&session.image, norm)?,
                None => session.image.clone(),
            }
        };

        let (config, save_dir) = {
            let guard = settings_state
                .config
                .lock()
                .map_err(|_| "Settings state lock poisoned".to_string())?;
            let dir = guard.resolved_save_dir(&settings_state.default_save_dir);
            (guard.clone(), dir)
        };

        let item = save_screenshot(&captured_image, &config, &save_dir)?;
        let restore_main = config.app.open_library_after_capture;
        cleanup_overlay_window(&app, restore_main);

        if config.app.open_library_after_capture {
            if let Some(main_win) = app.get_webview_window("main") {
                let _ = main_win.unminimize();
                let _ = main_win.show();
                let _ = main_win.set_focus();
            }
        }

        let _ = app.emit("captures-updated", &item);
        Ok(item)
    })
    .await
    .map_err(|e| format!("Screenshot save task failed: {e}"))?
}

#[tauri::command]
pub async fn cancel_capture_overlay(app: AppHandle) {
    let _ = tauri::async_runtime::spawn_blocking(move || {
        cleanup_overlay_window(&app, true);
    })
    .await;
}

#[tauri::command]
pub async fn capture_fullscreen_now(app: AppHandle) -> Result<CaptureItem, String> {
    tauri::async_runtime::spawn_blocking(move || capture_fullscreen_instant_inner(&app))
        .await
        .map_err(|e| format!("Fullscreen capture task failed: {e}"))?
}
