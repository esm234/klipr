pub mod capture;
pub mod library;
pub mod recorder;
pub mod settings;
pub mod windows;

use crate::core::AppInfo;

#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        name: "Klipr".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
    }
}
