use crate::commands::capture::{cleanup_overlay_window, OverlayState};
use crate::commands::settings::SettingsState;
use crate::commands::windows::{
    exclude_window_from_capture, park_quick_dock_for_capture, restore_quick_dock_after_capture,
    window_build_guard,
};
use crate::core::capture::NormalizedRegion;
use crate::core::library::CaptureItem;
use crate::core::recorder::{
    finalize_recording, resolve_recording_region, spawn_recording, ActiveRecording, RecordingStatus,
};
use std::sync::Mutex;
use std::time::Duration;
use tauri::window::Color;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use xcap::Monitor;

#[derive(Default)]
pub struct RecorderState {
    pub active: Mutex<Option<ActiveRecording>>,
}

fn primary_monitor_geometry() -> Result<(i32, i32, u32, u32), String> {
    let monitors = Monitor::all().map_err(|e| format!("Failed to enumerate displays: {e}"))?;
    let monitor = monitors
        .iter()
        .find(|m| m.is_primary().unwrap_or(false))
        .or_else(|| monitors.first())
        .ok_or_else(|| "No active display found".to_string())?;

    let x = monitor.x().unwrap_or(0);
    let y = monitor.y().unwrap_or(0);
    let w = monitor.width().unwrap_or(1920);
    let h = monitor.height().unwrap_or(1080);
    Ok((x, y, w, h))
}

fn close_recording_pill(app: &AppHandle) {
    if let Some(pill) = app.get_webview_window("recording") {
        let _ = pill.hide();
    }
}

fn open_recording_pill(app: &AppHandle) {
    let _guard = window_build_guard();

    if let Some(pill) = app.get_webview_window("recording") {
        exclude_window_from_capture(&pill);
        let _ = pill.show();
        return;
    }

    let pill_w = 228.0;
    let pill_h = 42.0;

    let mut builder =
        WebviewWindowBuilder::new(app, "recording", WebviewUrl::App("recording.html".into()))
            .title("Klipr Recording")
            .inner_size(pill_w, pill_h)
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
        let x = ((logical_w - pill_w) / 2.0).max(12.0);
        let y = (logical_h - pill_h - 60.0).max(12.0);
        builder = builder.position(x, y);
    }

    if let Ok(pill) = builder.build() {
        exclude_window_from_capture(&pill);
    }
}

pub fn current_recording_status(app: &AppHandle) -> RecordingStatus {
    let state = app.state::<RecorderState>();
    let guard = match state.active.lock() {
        Ok(g) => g,
        Err(_) => {
            return RecordingStatus {
                is_recording: false,
                elapsed_ms: 0,
                output_path: None,
            }
        }
    };

    match guard.as_ref() {
        Some(rec) => RecordingStatus {
            is_recording: true,
            elapsed_ms: rec.started_at.elapsed().as_millis() as u64,
            output_path: Some(rec.output_path.to_string_lossy().to_string()),
        },
        None => RecordingStatus {
            is_recording: false,
            elapsed_ms: 0,
            output_path: None,
        },
    }
}

pub fn start_recording_inner(
    app: &AppHandle,
    region: Option<NormalizedRegion>,
) -> Result<RecordingStatus, String> {
    let recorder_state = app.state::<RecorderState>();
    {
        let guard = recorder_state
            .active
            .lock()
            .map_err(|_| "Recorder state lock poisoned".to_string())?;
        if guard.is_some() {
            return Err("A screen recording is already in progress".to_string());
        }
    }

    // Read display bounds from active overlay session if present, else query primary display.
    let geometry = {
        let overlay_state = app.state::<OverlayState>();
        let maybe_session = overlay_state.session.lock().ok().and_then(|g| {
            g.as_ref()
                .map(|s| (s.monitor_x, s.monitor_y, s.screen_width, s.screen_height))
        });
        match maybe_session {
            Some(geom) => geom,
            None => primary_monitor_geometry()?,
        }
    };

    // Ensure the capture overlay and quick dock are out of the way before FFmpeg grabs frame 1.
    if app.get_webview_window("overlay").is_some() {
        cleanup_overlay_window(app, false);
    }
    park_quick_dock_for_capture(app);
    std::thread::sleep(Duration::from_millis(80));

    let settings_state = app.state::<SettingsState>();
    let (config, save_dir) = {
        let guard = settings_state
            .config
            .lock()
            .map_err(|_| "Settings state lock poisoned".to_string())?;
        let dir = guard.resolved_save_dir(&settings_state.default_save_dir);
        (guard.clone(), dir)
    };

    let (mx, my, sw, sh) = geometry;
    let phys_region = resolve_recording_region(mx, my, sw, sh, region.as_ref());
    let active = spawn_recording(phys_region, &config, &save_dir)?;

    let status = RecordingStatus {
        is_recording: true,
        elapsed_ms: 0,
        output_path: Some(active.output_path.to_string_lossy().to_string()),
    };

    {
        let mut guard = recorder_state
            .active
            .lock()
            .map_err(|_| "Recorder state lock poisoned".to_string())?;
        *guard = Some(active);
    }

    open_recording_pill(app);
    let _ = app.emit("recording-state-changed", &status);
    Ok(status)
}

pub fn stop_recording_inner(app: &AppHandle) -> Result<CaptureItem, String> {
    let active = {
        let recorder_state = app.state::<RecorderState>();
        let mut guard = recorder_state
            .active
            .lock()
            .map_err(|_| "Recorder state lock poisoned".to_string())?;
        guard
            .take()
            .ok_or_else(|| "No active recording to stop".to_string())?
    };

    close_recording_pill(app);

    let show_dock = app
        .try_state::<SettingsState>()
        .and_then(|s| s.config.lock().ok().map(|c| c.app.show_quick_dock))
        .unwrap_or(true);
    if show_dock {
        restore_quick_dock_after_capture(app);
    }

    let item = finalize_recording(active)?;

    let status = RecordingStatus {
        is_recording: false,
        elapsed_ms: 0,
        output_path: None,
    };
    let _ = app.emit("recording-state-changed", &status);
    let _ = app.emit("captures-updated", &item);

    let open_library = app
        .try_state::<SettingsState>()
        .and_then(|s| {
            s.config
                .lock()
                .ok()
                .map(|c| c.app.open_library_after_capture)
        })
        .unwrap_or(false);

    if open_library {
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.unminimize();
            let _ = main_win.show();
            let _ = main_win.set_focus();
        }
    }

    Ok(item)
}

pub fn toggle_recording_inner(app: &AppHandle) {
    let is_recording = current_recording_status(app).is_recording;
    if is_recording {
        let _ = stop_recording_inner(app);
    } else {
        let _ = start_recording_inner(app, None);
    }
}

pub fn stop_recording_if_active(app: &AppHandle) {
    if current_recording_status(app).is_recording {
        let _ = stop_recording_inner(app);
    }
}

#[tauri::command]
pub async fn start_video_recording(
    region: Option<NormalizedRegion>,
    app: AppHandle,
) -> Result<RecordingStatus, String> {
    tauri::async_runtime::spawn_blocking(move || start_recording_inner(&app, region))
        .await
        .map_err(|e| format!("Start recording task failed: {e}"))?
}

#[tauri::command]
pub async fn stop_video_recording(app: AppHandle) -> Result<CaptureItem, String> {
    tauri::async_runtime::spawn_blocking(move || stop_recording_inner(&app))
        .await
        .map_err(|e| format!("Stop recording task failed: {e}"))?
}

#[tauri::command]
pub fn get_recording_status(app: AppHandle) -> RecordingStatus {
    current_recording_status(&app)
}
