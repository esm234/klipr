mod commands;
mod core;
mod shortcuts;
mod tray;

use commands::capture::OverlayState;
use commands::recorder::RecorderState;
use commands::settings::SettingsState;
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .manage(OverlayState::default())
        .manage(RecorderState::default())
        .setup(|app| {
            let settings_state = commands::settings::init_settings_state(app.handle())?;
            let initial_config = settings_state
                .config
                .lock()
                .map(|g| g.clone())
                .unwrap_or_default();
            app.manage(settings_state);

            tray::setup_tray(app.handle())?;
            shortcuts::sync_global_shortcuts(app.handle(), &initial_config);
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    let minimize_to_tray = window
                        .app_handle()
                        .try_state::<SettingsState>()
                        .and_then(|s| s.config.lock().ok().map(|c| c.app.minimize_to_tray))
                        .unwrap_or(false);

                    if minimize_to_tray {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::settings::get_settings,
            commands::settings::update_settings,
            commands::settings::reset_settings,
            commands::settings::check_ffmpeg_status,
            commands::settings::open_save_directory,
            commands::library::list_captures,
            commands::library::delete_capture,
            commands::library::copy_capture_to_clipboard,
            commands::library::reveal_capture,
            commands::library::save_edited_image,
            commands::library::copy_edited_image,
            commands::capture::open_capture_overlay,
            commands::capture::show_overlay_window,
            commands::capture::get_overlay_session,
            commands::capture::confirm_screenshot_capture,
            commands::capture::cancel_capture_overlay,
            commands::capture::capture_fullscreen_now,
            commands::recorder::start_video_recording,
            commands::recorder::stop_video_recording,
            commands::recorder::get_recording_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Klipr application");
}
