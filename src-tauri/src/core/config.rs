use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ImageFormat {
    Png,
    Jpg,
    Webp,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum VideoQuality {
    Standard,
    High,
    Lossless,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ThemeMode {
    System,
    Light,
    Dark,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default, rename_all = "camelCase")]
pub struct ShortcutSettings {
    pub capture_overlay: String,
    pub capture_fullscreen: String,
    pub toggle_recording: String,
}

impl Default for ShortcutSettings {
    fn default() -> Self {
        Self {
            capture_overlay: "Alt+S".to_string(),
            capture_fullscreen: "Alt+Shift+S".to_string(),
            toggle_recording: "Alt+R".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default, rename_all = "camelCase")]
pub struct CaptureSettings {
    pub image_format: ImageFormat,
    pub copy_to_clipboard: bool,
    pub include_cursor: bool,
    pub show_notification: bool,
    pub show_preview_after_capture: bool,
}

impl Default for CaptureSettings {
    fn default() -> Self {
        Self {
            image_format: ImageFormat::Png,
            copy_to_clipboard: true,
            include_cursor: false,
            show_notification: true,
            show_preview_after_capture: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default, rename_all = "camelCase")]
pub struct RecordingSettings {
    pub fps: u32,
    pub quality: VideoQuality,
    pub record_system_audio: bool,
    pub record_microphone: bool,
    pub ffmpeg_path: String,
}

impl Default for RecordingSettings {
    fn default() -> Self {
        Self {
            fps: 30,
            quality: VideoQuality::High,
            record_system_audio: false,
            record_microphone: false,
            ffmpeg_path: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default, rename_all = "camelCase")]
pub struct StorageSettings {
    pub save_directory: String,
    pub filename_prefix: String,
}

impl Default for StorageSettings {
    fn default() -> Self {
        Self {
            save_directory: String::new(),
            filename_prefix: "klipr".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default, rename_all = "camelCase")]
pub struct AppPreferences {
    pub theme: ThemeMode,
    pub show_quick_dock: bool,
    pub minimize_to_tray: bool,
    pub launch_at_startup: bool,
    pub open_library_after_capture: bool,
}

impl Default for AppPreferences {
    fn default() -> Self {
        Self {
            theme: ThemeMode::System,
            show_quick_dock: true,
            minimize_to_tray: true,
            launch_at_startup: false,
            open_library_after_capture: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct KliprConfig {
    pub shortcuts: ShortcutSettings,
    pub capture: CaptureSettings,
    pub recording: RecordingSettings,
    pub storage: StorageSettings,
    pub app: AppPreferences,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FfmpegStatus {
    pub available: bool,
    pub version: Option<String>,
    pub resolved_path: String,
}

impl KliprConfig {
    pub fn with_default_save_dir(default_dir: &Path) -> Self {
        let mut cfg = Self::default();
        cfg.storage.save_directory = default_dir.to_string_lossy().to_string();
        cfg
    }

    pub fn load_or_create(config_path: &Path, default_save_dir: &Path) -> Result<Self, String> {
        if config_path.exists() {
            let raw = fs::read_to_string(config_path)
                .map_err(|e| format!("Failed to read config file: {e}"))?;
            let mut parsed: Self = serde_json::from_str(&raw)
                .map_err(|e| format!("Failed to parse config JSON: {e}"))?;
            if parsed.storage.save_directory.trim().is_empty() {
                parsed.storage.save_directory = default_save_dir.to_string_lossy().to_string();
            }
            Ok(parsed)
        } else {
            let config = Self::with_default_save_dir(default_save_dir);
            config.save_to(config_path)?;
            Ok(config)
        }
    }

    pub fn save_to(&self, config_path: &Path) -> Result<(), String> {
        if let Some(parent) = config_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create config directory: {e}"))?;
        }

        let serialized = serde_json::to_string_pretty(self)
            .map_err(|e| format!("Failed to serialize config: {e}"))?;

        let tmp_path = config_path.with_extension("json.tmp");
        fs::write(&tmp_path, serialized)
            .map_err(|e| format!("Failed to write temporary config: {e}"))?;
        fs::rename(&tmp_path, config_path)
            .or_else(|_| {
                let _ = fs::remove_file(config_path);
                fs::rename(&tmp_path, config_path)
            })
            .map_err(|e| format!("Failed to persist config file: {e}"))?;

        Ok(())
    }

    pub fn resolved_save_dir(&self, fallback: &Path) -> PathBuf {
        let trimmed = self.storage.save_directory.trim();
        if trimmed.is_empty() {
            fallback.to_path_buf()
        } else {
            PathBuf::from(trimmed)
        }
    }
}

pub fn check_ffmpeg(custom_path: &str) -> FfmpegStatus {
    let bin = if custom_path.trim().is_empty() {
        "ffmpeg"
    } else {
        custom_path.trim()
    };

    let mut cmd = Command::new(bin);
    cmd.arg("-version");

    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    match cmd.output() {
        Ok(output) if output.status.success() => {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let first_line = stdout.lines().next().unwrap_or("").trim();
            let version = first_line
                .strip_prefix("ffmpeg version ")
                .and_then(|rest| rest.split_whitespace().next())
                .map(ToString::to_string);

            FfmpegStatus {
                available: true,
                version,
                resolved_path: bin.to_string(),
            }
        }
        _ => FfmpegStatus {
            available: false,
            version: None,
            resolved_path: bin.to_string(),
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system clock after epoch")
            .as_nanos();
        std::env::temp_dir().join(format!("klipr_test_{label}_{nanos}"))
    }

    #[test]
    fn config_round_trip_persists_changes() {
        let dir = unique_temp_dir("roundtrip");
        let cfg_path = dir.join("config.json");
        let default_save = dir.join("captures");

        let mut cfg = KliprConfig::load_or_create(&cfg_path, &default_save)
            .expect("should create default config");
        assert_eq!(cfg.shortcuts.capture_overlay, "Alt+S");
        assert_eq!(cfg.capture.image_format, ImageFormat::Png);

        cfg.shortcuts.capture_overlay = "Ctrl+Shift+X".to_string();
        cfg.recording.fps = 60;
        cfg.capture.image_format = ImageFormat::Webp;
        cfg.save_to(&cfg_path).expect("should persist config");

        let reloaded = KliprConfig::load_or_create(&cfg_path, &default_save)
            .expect("should reload persisted config");
        assert_eq!(reloaded, cfg);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn partial_json_fills_missing_fields_with_defaults() {
        let partial = r#"{"shortcuts": {"captureOverlay": "F9"}}"#;
        let parsed: KliprConfig =
            serde_json::from_str(partial).expect("partial JSON should deserialize");

        assert_eq!(parsed.shortcuts.capture_overlay, "F9");
        assert_eq!(parsed.shortcuts.toggle_recording, "Alt+R");
        assert_eq!(parsed.recording.fps, 30);
        assert!(parsed.capture.copy_to_clipboard);
    }
}
