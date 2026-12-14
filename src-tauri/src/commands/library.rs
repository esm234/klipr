use crate::commands::settings::SettingsState;
use crate::core::library::{
    copy_image_to_clipboard, reveal_in_file_manager, safe_delete_capture, scan_captures,
    CaptureItem,
};
use std::path::PathBuf;
use tauri::State;

fn resolve_save_dir(state: &State<'_, SettingsState>) -> Result<PathBuf, String> {
    let guard = state
        .config
        .lock()
        .map_err(|_| "Settings state lock poisoned".to_string())?;
    Ok(guard.resolved_save_dir(&state.default_save_dir))
}

#[tauri::command]
pub fn list_captures(state: State<'_, SettingsState>) -> Result<Vec<CaptureItem>, String> {
    let save_dir = resolve_save_dir(&state)?;
    scan_captures(&save_dir)
}

#[tauri::command]
pub fn delete_capture(path: String, state: State<'_, SettingsState>) -> Result<(), String> {
    let save_dir = resolve_save_dir(&state)?;
    safe_delete_capture(&save_dir, &PathBuf::from(path))
}

#[tauri::command]
pub fn copy_capture_to_clipboard(path: String) -> Result<(), String> {
    copy_image_to_clipboard(&PathBuf::from(path))
}

#[tauri::command]
pub fn reveal_capture(path: String) -> Result<(), String> {
    reveal_in_file_manager(&PathBuf::from(path))
}
