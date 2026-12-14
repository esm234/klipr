mod commands;
mod core;
mod shortcuts;
mod tray;

use commands::capture::{prewarm_background_windows, OverlayState};
use commands::recorder::{stop_recording_if_active, RecorderState};
use commands::settings::SettingsState;
use commands::windows::{promote_quick_dock_topmost, PreviewState};
use tauri::http::{header, Response, StatusCode};
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_main_window(app);
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .manage(OverlayState::default())
        .manage(RecorderState::default())
        .manage(PreviewState::default())
        .register_uri_scheme_protocol("klipr-frame", |ctx, _request| {
            let app = ctx.app_handle();
            let overlay_state = app.state::<OverlayState>();
            let maybe_bytes = overlay_state
                .session
                .lock()
                .ok()
                .and_then(|g| g.as_ref().map(|s| s.preview_bmp.clone()));

            match maybe_bytes {
                Some(bytes) => Response::builder()
                    .status(StatusCode::OK)
                    .header(header::CONTENT_TYPE, "image/bmp")
                    .header(header::CACHE_CONTROL, "no-store")
                    .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                    .body(bytes)
                    .unwrap_or_else(|_| Response::new(Vec::new())),
                None => Response::builder()
                    .status(StatusCode::NOT_FOUND)
                    .body(Vec::new())
                    .unwrap_or_else(|_| Response::new(Vec::new())),
            }
        })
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
            prewarm_background_windows(app.handle().clone(), initial_config.app.show_quick_dock);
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
                        let _ = window.hide();
                        api.prevent_close();
                        let handle = window.app_handle().clone();
                        std::thread::spawn(move || {
                            std::thread::sleep(std::time::Duration::from_millis(80));
                            promote_quick_dock_topmost(&handle);
                        });
                    } else {
                        let handle = window.app_handle().clone();
                        std::thread::spawn(move || {
                            stop_recording_if_active(&handle);
                            handle.exit(0);
                        });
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
            commands::windows::get_preview_capture,
            commands::windows::close_preview_window,
            commands::windows::open_main_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Klipr application");
}
