use crate::commands::capture::{capture_fullscreen_instant_inner, open_capture_overlay_inner};
use crate::commands::recorder::toggle_recording_inner;
use crate::core::config::KliprConfig;
use tauri::AppHandle;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

fn parse_shortcut(raw: &str) -> Option<Shortcut> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    trimmed.parse::<Shortcut>().ok()
}

pub fn sync_global_shortcuts(app: &AppHandle, config: &KliprConfig) {
    let manager = app.global_shortcut();
    let _ = manager.unregister_all();

    if let Some(overlay_shortcut) = parse_shortcut(&config.shortcuts.capture_overlay) {
        let _ = manager.on_shortcut(overlay_shortcut, |app_handle, _shortcut, event| {
            if event.state == ShortcutState::Pressed {
                let handle = app_handle.clone();
                std::thread::spawn(move || {
                    let _ = open_capture_overlay_inner(&handle, false, "screenshot");
                });
            }
        });
    }

    if let Some(fullscreen_shortcut) = parse_shortcut(&config.shortcuts.capture_fullscreen) {
        let _ = manager.on_shortcut(fullscreen_shortcut, |app_handle, _shortcut, event| {
            if event.state == ShortcutState::Pressed {
                let handle = app_handle.clone();
                std::thread::spawn(move || {
                    let _ = capture_fullscreen_instant_inner(&handle);
                });
            }
        });
    }

    if let Some(record_shortcut) = parse_shortcut(&config.shortcuts.toggle_recording) {
        let _ = manager.on_shortcut(record_shortcut, |app_handle, _shortcut, event| {
            if event.state == ShortcutState::Pressed {
                let handle = app_handle.clone();
                std::thread::spawn(move || {
                    toggle_recording_inner(&handle);
                });
            }
        });
    }
}
