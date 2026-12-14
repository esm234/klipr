mod commands;
mod core;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let settings_state = commands::settings::init_settings_state(app.handle())?;
            app.manage(settings_state);
            Ok(())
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Klipr application");
}
