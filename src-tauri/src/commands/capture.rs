use crate::commands::settings::SettingsState;
use crate::commands::windows::{
    build_or_show_quick_dock, hide_preview_window, open_post_capture_preview,
    park_quick_dock_for_capture, restore_quick_dock_after_capture, window_build_guard,
};
use crate::core::capture::{
    build_preview_url, capture_primary_monitor, crop_normalized, encode_fast_bmp, save_screenshot,
    ActiveOverlaySession, NormalizedRegion, OverlaySessionInfo,
};
use crate::core::library::CaptureItem;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::window::Color;
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder};

static NEXT_SESSION_ID: AtomicU64 = AtomicU64::new(1);

#[derive(Default)]
pub struct OverlayState {
    pub session: Mutex<Option<ActiveOverlaySession>>,
    pub restore_main_on_cancel: Mutex<bool>,
}

fn should_show_quick_dock(app: &AppHandle) -> bool {
    app.try_state::<SettingsState>()
        .and_then(|s| s.config.lock().ok().map(|c| c.app.show_quick_dock))
        .unwrap_or(true)
}

fn build_overlay_window(app: &AppHandle) -> Result<(), String> {
    let _guard = window_build_guard();

    if app.get_webview_window("overlay").is_some() {
        return Ok(());
    }

    WebviewWindowBuilder::new(app, "overlay", WebviewUrl::App("overlay.html".into()))
        .title("Klipr Capture")
        .decorations(false)
        .shadow(false)
        .background_color(Color(0, 0, 0, 0))
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .fullscreen(true)
        .visible(false)
        .focused(false)
        .build()
        .map_err(|e| format!("Failed to create capture overlay window: {e}"))?;

    Ok(())
}

/// Pre-warms the hidden overlay WebView2 window and optional Quick Dock serially
/// after startup so Windows WebView2 never experiences concurrent COM init races.
pub fn prewarm_background_windows(app: AppHandle, show_quick_dock: bool) {
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(550));
        let _ = build_overlay_window(&app);
        if show_quick_dock {
            std::thread::sleep(Duration::from_millis(250));
            let _ = build_or_show_quick_dock(&app);
        }
    });
}

fn hide_floating_chrome_for_capture(app: &AppHandle, hide_main: bool) -> (bool, bool) {
    let mut hid_any = false;
    let mut hid_main = false;

    if hide_main {
        if let Some(main_win) = app.get_webview_window("main") {
            if main_win.is_visible().unwrap_or(false) {
                let _ = main_win.hide();
                hid_main = true;
                hid_any = true;
            }
        }
    }

    if park_quick_dock_for_capture(app) {
        hid_any = true;
    }

    if let Some(preview_win) = app.get_webview_window("preview") {
        if preview_win.is_visible().unwrap_or(false) {
            hide_preview_window(app);
            hid_any = true;
        }
    }

    (hid_main, hid_any)
}

pub fn open_capture_overlay_inner(
    app: &AppHandle,
    hide_main: bool,
    initial_mode: &str,
) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("overlay") {
        if existing.is_visible().unwrap_or(false) {
            let _ = existing.set_focus();
            return Ok(());
        }
    }

    let (hid_main, hid_any) = hide_floating_chrome_for_capture(app, hide_main);
    if hid_any {
        std::thread::sleep(Duration::from_millis(70));
    }

    let (image, monitor_x, monitor_y) = capture_primary_monitor()?;
    let screen_width = image.width();
    let screen_height = image.height();
    let preview_bmp = encode_fast_bmp(&image)?;
    let session_id = NEXT_SESSION_ID.fetch_add(1, Ordering::Relaxed);
    let mode_str = if initial_mode == "video" {
        "video".to_string()
    } else {
        "screenshot".to_string()
    };

    let session_info = OverlaySessionInfo {
        session_id,
        preview_url: build_preview_url(session_id),
        initial_mode: mode_str.clone(),
        screen_width,
        screen_height,
        monitor_x,
        monitor_y,
    };

    let overlay_state = app.state::<OverlayState>();
    {
        let mut session_guard = overlay_state
            .session
            .lock()
            .map_err(|_| "Overlay session lock poisoned".to_string())?;
        *session_guard = Some(ActiveOverlaySession {
            session_id,
            initial_mode: mode_str,
            image,
            preview_bmp,
            monitor_x,
            monitor_y,
            screen_width,
            screen_height,
        });
    }
    if let Ok(mut restore_guard) = overlay_state.restore_main_on_cancel.lock() {
        *restore_guard = hid_main;
    }

    let already_warm = app.get_webview_window("overlay").is_some();
    if !already_warm {
        build_overlay_window(app)?;
    }

    let _ = app.emit_to("overlay", "overlay-session-ready", &session_info);

    // Wake and focus the overlay window directly from Rust so a hidden WebView2
    // suspended by Chromium occlusion never stalls Alt+S waiting for JS onLoad.
    if let Some(overlay_win) = app.get_webview_window("overlay") {
        let _ = overlay_win.show();
        let _ = overlay_win.set_focus();
    }

    Ok(())
}

pub fn capture_fullscreen_instant_inner(app: &AppHandle) -> Result<CaptureItem, String> {
    let (_, hid_any) = hide_floating_chrome_for_capture(app, false);
    if hid_any {
        std::thread::sleep(Duration::from_millis(60));
    }

    let (image, _, _) = capture_primary_monitor()?;

    if should_show_quick_dock(app) {
        restore_quick_dock_after_capture(app);
    }

    let settings_state = app.state::<SettingsState>();
    let (config, save_dir) = {
        let guard = settings_state
            .config
            .lock()
            .map_err(|_| "Settings state lock poisoned".to_string())?;
        let dir = guard.resolved_save_dir(&settings_state.default_save_dir);
        (guard.clone(), dir)
    };

    let item = save_screenshot(image, &config, &save_dir)?;
    let _ = app.emit("captures-updated", &item);

    if config.capture.show_preview_after_capture {
        let _ = open_post_capture_preview(app, &item);
    } else if config.app.open_library_after_capture {
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.unminimize();
            let _ = main_win.show();
            let _ = main_win.set_focus();
        }
    }

    Ok(item)
}

/// Hides the pre-warmed overlay window (preserving WebView2 warm state) and drops
/// the heavy frame buffers from memory immediately.
pub fn cleanup_overlay_window(app: &AppHandle, restore_main: bool) {
    if let Some(overlay_win) = app.get_webview_window("overlay") {
        let _ = overlay_win.hide();
    }
    let _ = app.emit_to("overlay", "overlay-cleared", ());

    let overlay_state = app.state::<OverlayState>();
    if let Ok(mut guard) = overlay_state.session.lock() {
        guard.take();
    }

    if should_show_quick_dock(app) {
        restore_quick_dock_after_capture(app);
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
pub async fn open_capture_overlay(
    app: AppHandle,
    hide_main: Option<bool>,
    initial_mode: Option<String>,
) -> Result<(), String> {
    let should_hide = hide_main.unwrap_or(true);
    let mode = initial_mode.unwrap_or_else(|| "screenshot".to_string());
    tauri::async_runtime::spawn_blocking(move || {
        open_capture_overlay_inner(&app, should_hide, &mode)
    })
    .await
    .map_err(|e| format!("Capture overlay task failed: {e}"))?
}

#[tauri::command]
pub fn show_overlay_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("overlay") {
        let _ = window.show();
        let _ = window.set_focus();
    }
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
        session_id: s.session_id,
        preview_url: build_preview_url(s.session_id),
        initial_mode: s.initial_mode.clone(),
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

        let session_image = {
            let mut guard = overlay_state
                .session
                .lock()
                .map_err(|_| "Overlay session lock poisoned".to_string())?;
            guard
                .take()
                .ok_or_else(|| "No active capture session".to_string())?
                .image
        };

        let (config, save_dir) = {
            let guard = settings_state
                .config
                .lock()
                .map_err(|_| "Settings state lock poisoned".to_string())?;
            let dir = guard.resolved_save_dir(&settings_state.default_save_dir);
            (guard.clone(), dir)
        };

        cleanup_overlay_window(
            &app,
            config.app.open_library_after_capture && !config.capture.show_preview_after_capture,
        );

        let final_image = match region {
            Some(ref norm) => crop_normalized(&session_image, norm)?,
            None => session_image,
        };

        let item = save_screenshot(final_image, &config, &save_dir)?;
        let _ = app.emit("captures-updated", &item);

        if config.capture.show_preview_after_capture {
            let _ = open_post_capture_preview(&app, &item);
        } else if config.app.open_library_after_capture {
            if let Some(main_win) = app.get_webview_window("main") {
                let _ = main_win.unminimize();
                let _ = main_win.show();
                let _ = main_win.set_focus();
            }
        }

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
