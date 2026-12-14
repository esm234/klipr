use crate::core::config::{ImageFormat, KliprConfig};
use crate::core::library::{copy_image_to_clipboard, CaptureItem, CaptureKind};
use chrono::Local;
use image::{DynamicImage, ImageFormat as ImgFmt, RgbaImage};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;
use xcap::Monitor;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NormalizedRegion {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlaySessionInfo {
    pub preview_path: String,
    pub screen_width: u32,
    pub screen_height: u32,
    pub monitor_x: i32,
    pub monitor_y: i32,
}

pub struct ActiveOverlaySession {
    pub image: RgbaImage,
    pub preview_path: PathBuf,
    pub monitor_x: i32,
    pub monitor_y: i32,
    pub screen_width: u32,
    pub screen_height: u32,
}

pub fn capture_primary_monitor() -> Result<(RgbaImage, i32, i32), String> {
    let monitors = Monitor::all().map_err(|e| format!("Failed to enumerate displays: {e}"))?;
    let monitor = monitors
        .iter()
        .find(|m| m.is_primary().unwrap_or(false))
        .or_else(|| monitors.first())
        .ok_or_else(|| "No active display found".to_string())?;

    let x = monitor.x().unwrap_or(0);
    let y = monitor.y().unwrap_or(0);
    let image = monitor
        .capture_image()
        .map_err(|e| format!("Failed to capture display: {e}"))?;

    Ok((image, x, y))
}

pub fn crop_normalized(img: &RgbaImage, region: &NormalizedRegion) -> Result<RgbaImage, String> {
    let total_w = img.width();
    let total_h = img.height();

    let rx = region.x.clamp(0.0, 1.0);
    let ry = region.y.clamp(0.0, 1.0);
    let rw = region.width.clamp(0.0, 1.0 - rx);
    let rh = region.height.clamp(0.0, 1.0 - ry);

    let x = (rx * f64::from(total_w)).round() as u32;
    let y = (ry * f64::from(total_h)).round() as u32;
    let width = ((rw * f64::from(total_w)).round() as u32)
        .max(1)
        .min(total_w.saturating_sub(x));
    let height = ((rh * f64::from(total_h)).round() as u32)
        .max(1)
        .min(total_h.saturating_sub(y));

    if width == 0 || height == 0 {
        return Err("Selected capture region is empty".to_string());
    }

    let cropped = image::imageops::crop_imm(img, x, y, width, height).to_image();
    Ok(cropped)
}

pub fn save_screenshot(
    img: &RgbaImage,
    config: &KliprConfig,
    save_dir: &Path,
) -> Result<CaptureItem, String> {
    fs::create_dir_all(save_dir)
        .map_err(|e| format!("Failed to create captures directory: {e}"))?;

    let ext = match config.capture.image_format {
        ImageFormat::Png => "png",
        ImageFormat::Jpg => "jpg",
        ImageFormat::Webp => "webp",
    };

    let prefix = if config.storage.filename_prefix.trim().is_empty() {
        "klipr"
    } else {
        config.storage.filename_prefix.trim()
    };

    let timestamp = Local::now().format("%Y%m%d-%H%M%S");
    let mut candidate = save_dir.join(format!("{prefix}-{timestamp}.{ext}"));
    let mut counter = 1u32;
    while candidate.exists() {
        candidate = save_dir.join(format!("{prefix}-{timestamp}-{counter}.{ext}"));
        counter += 1;
    }

    let dynamic = DynamicImage::ImageRgba8(img.clone());
    match config.capture.image_format {
        ImageFormat::Png => dynamic
            .save_with_format(&candidate, ImgFmt::Png)
            .map_err(|e| format!("Failed to save PNG screenshot: {e}"))?,
        ImageFormat::Jpg => dynamic
            .to_rgb8()
            .save_with_format(&candidate, ImgFmt::Jpeg)
            .map_err(|e| format!("Failed to save JPG screenshot: {e}"))?,
        ImageFormat::Webp => dynamic
            .save_with_format(&candidate, ImgFmt::WebP)
            .map_err(|e| format!("Failed to save WebP screenshot: {e}"))?,
    }

    if config.capture.copy_to_clipboard {
        let _ = copy_image_to_clipboard(&candidate);
    }

    let metadata =
        fs::metadata(&candidate).map_err(|e| format!("Failed to inspect saved screenshot: {e}"))?;
    let created_at_ms = metadata
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    let name = candidate
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("screenshot")
        .to_string();

    Ok(CaptureItem {
        id: name.clone(),
        name,
        path: candidate.to_string_lossy().to_string(),
        kind: CaptureKind::Screenshot,
        extension: ext.to_string(),
        size_bytes: metadata.len(),
        created_at_ms,
        width: Some(img.width()),
        height: Some(img.height()),
        thumbnail_path: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgba;

    #[test]
    fn crop_normalized_extracts_expected_subregion() {
        let mut img = RgbaImage::from_pixel(100, 80, Rgba([0, 0, 0, 255]));
        img.put_pixel(50, 40, Rgba([255, 10, 20, 255]));

        let region = NormalizedRegion {
            x: 0.25,
            y: 0.25,
            width: 0.5,
            height: 0.5,
        };
        let cropped = crop_normalized(&img, &region).expect("crop should succeed");
        assert_eq!(cropped.width(), 50);
        assert_eq!(cropped.height(), 40);
        assert_eq!(*cropped.get_pixel(25, 20), Rgba([255, 10, 20, 255]));
    }
}
