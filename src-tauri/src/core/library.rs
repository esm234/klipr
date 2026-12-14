use arboard::{Clipboard, ImageData};
use serde::Serialize;
use std::borrow::Cow;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Mutex, OnceLock};
use std::time::UNIX_EPOCH;

type DimensionCacheKey = (u64, u64);
type DimensionCacheEntry = (DimensionCacheKey, Option<(u32, u32)>);

static IMAGE_DIM_CACHE: OnceLock<Mutex<HashMap<PathBuf, DimensionCacheEntry>>> = OnceLock::new();

fn cached_image_dimensions(
    path: &Path,
    modified_ms: u64,
    size_bytes: u64,
) -> (Option<u32>, Option<u32>) {
    let cache = IMAGE_DIM_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let key = (modified_ms, size_bytes);

    if let Ok(guard) = cache.lock() {
        if let Some((cached_key, dims)) = guard.get(path) {
            if *cached_key == key {
                return match dims {
                    Some((w, h)) => (Some(*w), Some(*h)),
                    None => (None, None),
                };
            }
        }
    }

    let dims = image::image_dimensions(path).ok();
    if let Ok(mut guard) = cache.lock() {
        if guard.len() > 2048 {
            guard.clear();
        }
        guard.insert(path.to_path_buf(), (key, dims));
    }

    match dims {
        Some((w, h)) => (Some(w), Some(h)),
        None => (None, None),
    }
}

pub const THUMBS_DIR_NAME: &str = ".klipr-thumbs";

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum CaptureKind {
    Screenshot,
    Recording,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CaptureItem {
    pub id: String,
    pub name: String,
    pub path: String,
    pub kind: CaptureKind,
    pub extension: String,
    pub size_bytes: u64,
    pub created_at_ms: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub thumbnail_path: Option<String>,
}

pub fn classify_extension(ext: &str) -> Option<CaptureKind> {
    match ext.to_ascii_lowercase().as_str() {
        "png" | "jpg" | "jpeg" | "webp" => Some(CaptureKind::Screenshot),
        "mp4" | "webm" | "mkv" | "mov" => Some(CaptureKind::Recording),
        _ => None,
    }
}

pub fn thumbnail_path_for(save_dir: &Path, media_path: &Path) -> Option<PathBuf> {
    let stem = media_path.file_stem()?.to_str()?;
    Some(save_dir.join(THUMBS_DIR_NAME).join(format!("{stem}.jpg")))
}

pub fn scan_captures(save_dir: &Path) -> Result<Vec<CaptureItem>, String> {
    if !save_dir.exists() {
        fs::create_dir_all(save_dir)
            .map_err(|e| format!("Failed to create captures directory: {e}"))?;
        return Ok(Vec::new());
    }

    let entries =
        fs::read_dir(save_dir).map_err(|e| format!("Failed to read captures directory: {e}"))?;

    let mut items = Vec::new();

    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }

        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if name.starts_with('.') {
            continue;
        }

        let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
            continue;
        };
        let Some(kind) = classify_extension(ext) else {
            continue;
        };

        let Ok(metadata) = entry.metadata() else {
            continue;
        };

        let created_at_ms = metadata
            .modified()
            .or_else(|_| metadata.created())
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        let (width, height) = if kind == CaptureKind::Screenshot {
            cached_image_dimensions(&path, created_at_ms, metadata.len())
        } else {
            (None, None)
        };

        let thumbnail_path = if kind == CaptureKind::Recording {
            thumbnail_path_for(save_dir, &path)
                .filter(|thumb| thumb.is_file())
                .map(|thumb| thumb.to_string_lossy().to_string())
        } else {
            None
        };

        items.push(CaptureItem {
            id: name.to_string(),
            name: name.to_string(),
            path: path.to_string_lossy().to_string(),
            kind,
            extension: ext.to_ascii_lowercase(),
            size_bytes: metadata.len(),
            created_at_ms,
            width,
            height,
            thumbnail_path,
        });
    }

    items.sort_by(|a, b| {
        b.created_at_ms
            .cmp(&a.created_at_ms)
            .then_with(|| b.name.cmp(&a.name))
    });

    Ok(items)
}

pub fn safe_delete_capture(save_dir: &Path, target_path: &Path) -> Result<(), String> {
    let canonical_root = fs::canonicalize(save_dir)
        .map_err(|e| format!("Failed to resolve captures directory: {e}"))?;
    let canonical_target =
        fs::canonicalize(target_path).map_err(|e| format!("Capture file does not exist: {e}"))?;

    if !canonical_target.starts_with(&canonical_root) || !canonical_target.is_file() {
        return Err("Refusing to delete file outside the Klipr captures directory".to_string());
    }

    fs::remove_file(&canonical_target)
        .map_err(|e| format!("Failed to delete capture file: {e}"))?;

    if let Some(thumb) = thumbnail_path_for(&canonical_root, &canonical_target) {
        if thumb.is_file() {
            let _ = fs::remove_file(thumb);
        }
    }

    Ok(())
}

pub fn safe_save_edited_image(
    save_dir: &Path,
    original_path: &Path,
    png_bytes: &[u8],
    save_as_copy: bool,
) -> Result<CaptureItem, String> {
    let canonical_root = fs::canonicalize(save_dir)
        .map_err(|e| format!("Failed to resolve captures directory: {e}"))?;
    let canonical_orig = fs::canonicalize(original_path)
        .map_err(|e| format!("Original image does not exist: {e}"))?;

    if !canonical_orig.starts_with(&canonical_root) || !canonical_orig.is_file() {
        return Err("Refusing to write image outside the Klipr captures directory".to_string());
    }

    let decoded = image::load_from_memory(png_bytes)
        .map_err(|e| format!("Invalid edited image data: {e}"))?;

    let target_path = if save_as_copy {
        let stem = canonical_orig
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("capture");
        let mut candidate = canonical_root.join(format!("{stem}-edited.png"));
        let mut idx = 2u32;
        while candidate.exists() {
            candidate = canonical_root.join(format!("{stem}-edited-{idx}.png"));
            idx += 1;
        }
        candidate
    } else {
        canonical_orig.clone()
    };

    let ext = target_path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png")
        .to_ascii_lowercase();

    match ext.as_str() {
        "jpg" | "jpeg" => decoded
            .to_rgb8()
            .save_with_format(&target_path, image::ImageFormat::Jpeg)
            .map_err(|e| format!("Failed to save edited JPG: {e}"))?,
        "webp" => decoded
            .save_with_format(&target_path, image::ImageFormat::WebP)
            .map_err(|e| format!("Failed to save edited WebP: {e}"))?,
        _ => decoded
            .save_with_format(&target_path, image::ImageFormat::Png)
            .map_err(|e| format!("Failed to save edited PNG: {e}"))?,
    }

    let metadata =
        fs::metadata(&target_path).map_err(|e| format!("Failed to read saved file: {e}"))?;
    let created_at_ms = metadata
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    let name = target_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("edited.png")
        .to_string();

    Ok(CaptureItem {
        id: name.clone(),
        name,
        path: target_path.to_string_lossy().to_string(),
        kind: CaptureKind::Screenshot,
        extension: ext,
        size_bytes: metadata.len(),
        created_at_ms,
        width: Some(decoded.width()),
        height: Some(decoded.height()),
        thumbnail_path: None,
    })
}

pub fn copy_png_bytes_to_clipboard(png_bytes: &[u8]) -> Result<(), String> {
    let dynamic = image::load_from_memory(png_bytes)
        .map_err(|e| format!("Failed to decode edited image: {e}"))?;
    let rgba = dynamic.to_rgba8();
    let (width, height) = rgba.dimensions();

    let mut clipboard =
        Clipboard::new().map_err(|e| format!("Failed to access system clipboard: {e}"))?;
    clipboard
        .set_image(ImageData {
            width: width as usize,
            height: height as usize,
            bytes: Cow::Owned(rgba.into_raw()),
        })
        .map_err(|e| format!("Failed to copy edited image to clipboard: {e}"))?;
    Ok(())
}

pub fn copy_image_to_clipboard(path: &Path) -> Result<(), String> {
    let dynamic = image::open(path).map_err(|e| format!("Failed to decode image: {e}"))?;
    let rgba = dynamic.to_rgba8();
    let (width, height) = rgba.dimensions();

    let mut clipboard =
        Clipboard::new().map_err(|e| format!("Failed to access system clipboard: {e}"))?;
    clipboard
        .set_image(ImageData {
            width: width as usize,
            height: height as usize,
            bytes: Cow::Owned(rgba.into_raw()),
        })
        .map_err(|e| format!("Failed to copy image to clipboard: {e}"))?;

    Ok(())
}

pub fn reveal_in_file_manager(path: &Path) -> Result<(), String> {
    if !path.exists() {
        return Err("File no longer exists on disk".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(format!("/select,{}", path.display()))
            .spawn()
            .map_err(|e| format!("Failed to launch File Explorer: {e}"))?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("-R")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {e}"))?;
        Ok(())
    }

    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        let parent = path.parent().unwrap_or(path);
        Command::new("xdg-open")
            .arg(parent)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {e}"))?;
        Ok(())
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
        std::env::temp_dir().join(format!("klipr_lib_{label}_{nanos}"))
    }

    #[test]
    fn scan_filters_supported_media_and_ignores_hidden_files() {
        let dir = unique_temp_dir("scan");
        fs::create_dir_all(&dir).expect("create temp dir");

        fs::write(dir.join("shot.png"), b"not-a-real-png").expect("write png");
        fs::write(dir.join("clip.mp4"), b"fake-mp4").expect("write mp4");
        fs::write(dir.join("notes.txt"), b"ignore me").expect("write txt");
        fs::write(dir.join(".hidden.png"), b"ignore hidden").expect("write hidden");

        let items = scan_captures(&dir).expect("scan should succeed");
        assert_eq!(items.len(), 2);
        assert!(items
            .iter()
            .any(|i| i.name == "shot.png" && i.kind == CaptureKind::Screenshot));
        assert!(items
            .iter()
            .any(|i| i.name == "clip.mp4" && i.kind == CaptureKind::Recording));

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn safe_delete_rejects_files_outside_save_directory() {
        let root = unique_temp_dir("safe_delete");
        let captures_dir = root.join("captures");
        fs::create_dir_all(&captures_dir).expect("create captures dir");

        let outside_file = root.join("secret.png");
        fs::write(&outside_file, b"keep").expect("write outside file");

        let result = safe_delete_capture(&captures_dir, &outside_file);
        assert!(result.is_err());
        assert!(outside_file.exists());

        let inside_file = captures_dir.join("ok.png");
        fs::write(&inside_file, b"remove").expect("write inside file");
        safe_delete_capture(&captures_dir, &inside_file).expect("delete inside file");
        assert!(!inside_file.exists());

        let _ = fs::remove_dir_all(&root);
    }
}
