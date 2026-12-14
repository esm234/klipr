use crate::commands::windows::sync_quick_dock;
use crate::core::config::{check_ffmpeg, FfmpegStatus, KliprConfig};
use crate::shortcuts::sync_global_shortcuts;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;

pub struct SettingsState {
    pub config: Mutex<KliprConfig>,
    pub config_path: PathBuf,
    pub default_save_dir: PathBuf,
}

#[tauri::command]
pub fn get_settings(state: State<'_, SettingsState>) -> Result<KliprConfig, String> {
    let guard = state
        .config
        .lock()
        .map_err(|_| "Settings state lock poisoned".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn update_settings(
    settings: KliprConfig,
    app: AppHandle,
    state: State<'_, SettingsState>,
) -> Result<KliprConfig, String> {
    let mut next = settings;
    if next.storage.save_directory.trim().is_empty() {
        next.storage.save_directory = state.default_save_dir.to_string_lossy().to_string();
    }
    if next.recording.fps != 30 && next.recording.fps != 60 {
        next.recording.fps = 30;
    }

    next.save_to(&state.config_path)?;

    let mut guard = state
        .config
        .lock()
        .map_err(|_| "Settings state lock poisoned".to_string())?;
    *guard = next.clone();
    drop(guard);

    sync_global_shortcuts(&app, &next);
    sync_quick_dock(&app, next.app.show_quick_dock);
    Ok(next)
}

#[tauri::command]
pub fn reset_settings(
    app: AppHandle,
    state: State<'_, SettingsState>,
) -> Result<KliprConfig, String> {
    let defaults = KliprConfig::with_default_save_dir(&state.default_save_dir);
    defaults.save_to(&state.config_path)?;

    let mut guard = state
        .config
        .lock()
        .map_err(|_| "Settings state lock poisoned".to_string())?;
    *guard = defaults.clone();
    drop(guard);

    sync_global_shortcuts(&app, &defaults);
    sync_quick_dock(&app, defaults.app.show_quick_dock);
    Ok(defaults)
}

#[tauri::command]
pub fn check_ffmpeg_status(state: State<'_, SettingsState>) -> Result<FfmpegStatus, String> {
    let custom_path = {
        let guard = state
            .config
            .lock()
            .map_err(|_| "Settings state lock poisoned".to_string())?;
        guard.recording.ffmpeg_path.clone()
    };

    Ok(check_ffmpeg(&custom_path))
}

#[tauri::command]
pub fn open_save_directory(app: AppHandle, state: State<'_, SettingsState>) -> Result<(), String> {
    let target_dir = {
        let guard = state
            .config
            .lock()
            .map_err(|_| "Settings state lock poisoned".to_string())?;
        guard.resolved_save_dir(&state.default_save_dir)
    };

    fs::create_dir_all(&target_dir).map_err(|e| format!("Failed to create save directory: {e}"))?;

    app.opener()
        .open_path(target_dir.to_string_lossy().to_string(), None::<&str>)
        .map_err(|e| format!("Failed to open directory: {e}"))
}

pub fn init_settings_state(app: &AppHandle) -> Result<SettingsState, String> {
    let config_dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Could not resolve app config directory: {e}"))?;
    let config_path = config_dir.join("config.json");

    let default_save_dir = app
        .path()
        .picture_dir()
        .or_else(|_| app.path().document_dir())
        .map(|base| base.join("Klipr"))
        .map_err(|e| format!("Could not resolve default captures directory: {e}"))?;

    let config = KliprConfig::load_or_create(&config_path, &default_save_dir)?;

    Ok(SettingsState {
        config: Mutex::new(config),
        config_path,
        default_save_dir,
    })
}
