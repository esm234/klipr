use crate::core::capture::NormalizedRegion;
use crate::core::config::{KliprConfig, VideoQuality};
use crate::core::library::{thumbnail_path_for, CaptureItem, CaptureKind, THUMBS_DIR_NAME};
use chrono::Local;
use serde::Serialize;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::thread;
use std::time::{Duration, Instant, UNIX_EPOCH};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RecordingRegion {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordingStatus {
    pub is_recording: bool,
    pub elapsed_ms: u64,
    pub output_path: Option<String>,
}

pub struct ActiveRecording {
    pub child: Child,
    pub output_path: PathBuf,
    pub save_dir: PathBuf,
    pub ffmpeg_bin: String,
    pub started_at: Instant,
}

pub fn resolve_recording_region(
    monitor_x: i32,
    monitor_y: i32,
    screen_width: u32,
    screen_height: u32,
    normalized: Option<&NormalizedRegion>,
) -> RecordingRegion {
    let (raw_x, raw_y, raw_w, raw_h) = match normalized {
        Some(norm) => {
            let rx = norm.x.clamp(0.0, 1.0);
            let ry = norm.y.clamp(0.0, 1.0);
            let rw = norm.width.clamp(0.0, 1.0 - rx);
            let rh = norm.height.clamp(0.0, 1.0 - ry);

            let offset_x = (rx * f64::from(screen_width)).round() as i32;
            let offset_y = (ry * f64::from(screen_height)).round() as i32;
            let w = (rw * f64::from(screen_width)).round() as u32;
            let h = (rh * f64::from(screen_height)).round() as u32;
            (monitor_x + offset_x, monitor_y + offset_y, w, h)
        }
        None => (monitor_x, monitor_y, screen_width, screen_height),
    };

    // H.264 with yuv420p requires even width and height (minimum 16x16).
    let max_w = screen_width.saturating_sub((raw_x - monitor_x).max(0) as u32);
    let max_h = screen_height.saturating_sub((raw_y - monitor_y).max(0) as u32);

    let clamped_w = raw_w.clamp(16, max_w.max(16));
    let clamped_h = raw_h.clamp(16, max_h.max(16));

    let even_w = (clamped_w & !1).max(16);
    let even_h = (clamped_h & !1).max(16);

    RecordingRegion {
        x: raw_x,
        y: raw_y,
        width: even_w,
        height: even_h,
    }
}

pub fn quality_to_crf(quality: &VideoQuality) -> &'static str {
    match quality {
        VideoQuality::Standard => "26",
        VideoQuality::High => "20",
        VideoQuality::Lossless => "14",
    }
}

pub fn build_ffmpeg_args(
    region: RecordingRegion,
    config: &KliprConfig,
    output_path: &Path,
) -> Vec<String> {
    let fps = if config.recording.fps == 60 { 60 } else { 30 };
    let draw_mouse = if config.capture.include_cursor {
        "1"
    } else {
        "0"
    };

    let mut args = vec!["-y".to_string()];

    #[cfg(target_os = "windows")]
    {
        args.extend([
            "-f".to_string(),
            "gdigrab".to_string(),
            "-framerate".to_string(),
            fps.to_string(),
            "-draw_mouse".to_string(),
            draw_mouse.to_string(),
            "-offset_x".to_string(),
            region.x.to_string(),
            "-offset_y".to_string(),
            region.y.to_string(),
            "-video_size".to_string(),
            format!("{}x{}", region.width, region.height),
            "-i".to_string(),
            "desktop".to_string(),
        ]);
    }

    #[cfg(target_os = "macos")]
    {
        let _ = (region, draw_mouse);
        args.extend([
            "-f".to_string(),
            "avfoundation".to_string(),
            "-framerate".to_string(),
            fps.to_string(),
            "-i".to_string(),
            "1:none".to_string(),
        ]);
    }

    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        let display = std::env::var("DISPLAY").unwrap_or_else(|_| ":0.0".to_string());
        args.extend([
            "-f".to_string(),
            "x11grab".to_string(),
            "-framerate".to_string(),
            fps.to_string(),
            "-draw_mouse".to_string(),
            draw_mouse.to_string(),
            "-video_size".to_string(),
            format!("{}x{}", region.width, region.height),
            "-i".to_string(),
            format!("{display}+{},{}", region.x, region.y),
        ]);
    }

    args.extend([
        "-c:v".to_string(),
        "libx264".to_string(),
        "-preset".to_string(),
        "ultrafast".to_string(),
        "-crf".to_string(),
        quality_to_crf(&config.recording.quality).to_string(),
        "-pix_fmt".to_string(),
        "yuv420p".to_string(),
        "-movflags".to_string(),
        "+faststart".to_string(),
        output_path.to_string_lossy().to_string(),
    ]);

    args
}

pub fn spawn_recording(
    region: RecordingRegion,
    config: &KliprConfig,
    save_dir: &Path,
) -> Result<ActiveRecording, String> {
    fs::create_dir_all(save_dir)
        .map_err(|e| format!("Failed to create captures directory: {e}"))?;

    let prefix = if config.storage.filename_prefix.trim().is_empty() {
        "klipr"
    } else {
        config.storage.filename_prefix.trim()
    };

    let timestamp = Local::now().format("%Y%m%d-%H%M%S");
    let mut output_path = save_dir.join(format!("{prefix}-{timestamp}.mp4"));
    let mut counter = 1u32;
    while output_path.exists() {
        output_path = save_dir.join(format!("{prefix}-{timestamp}-{counter}.mp4"));
        counter += 1;
    }

    let ffmpeg_bin = if config.recording.ffmpeg_path.trim().is_empty() {
        "ffmpeg".to_string()
    } else {
        config.recording.ffmpeg_path.trim().to_string()
    };

    let args = build_ffmpeg_args(region, config, &output_path);

    let mut cmd = Command::new(&ffmpeg_bin);
    cmd.args(&args)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let child = cmd.spawn().map_err(|e| {
        format!(
            "Failed to start FFmpeg ({ffmpeg_bin}): {e}. Check your FFmpeg path in Storage settings."
        )
    })?;

    Ok(ActiveRecording {
        child,
        output_path,
        save_dir: save_dir.to_path_buf(),
        ffmpeg_bin,
        started_at: Instant::now(),
    })
}

pub fn generate_video_thumbnail(
    ffmpeg_bin: &str,
    save_dir: &Path,
    video_path: &Path,
) -> Option<PathBuf> {
    let thumbs_dir = save_dir.join(THUMBS_DIR_NAME);
    fs::create_dir_all(&thumbs_dir).ok()?;
    let thumb_path = thumbnail_path_for(save_dir, video_path)?;

    let mut cmd = Command::new(ffmpeg_bin);
    cmd.args([
        "-y",
        "-i",
        &video_path.to_string_lossy(),
        "-frames:v",
        "1",
        "-q:v",
        "3",
        &thumb_path.to_string_lossy(),
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::null())
    .stderr(Stdio::null());

    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let status = cmd.status().ok()?;
    if status.success() && thumb_path.is_file() {
        Some(thumb_path)
    } else {
        None
    }
}

pub fn finalize_recording(mut active: ActiveRecording) -> Result<CaptureItem, String> {
    if let Some(mut stdin) = active.child.stdin.take() {
        let _ = stdin.write_all(b"q\n");
        let _ = stdin.flush();
    }

    let deadline = Instant::now() + Duration::from_secs(6);
    loop {
        match active.child.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = active.child.kill();
                    let _ = active.child.wait();
                    break;
                }
                thread::sleep(Duration::from_millis(60));
            }
            Err(_) => break,
        }
    }

    if !active.output_path.is_file() {
        return Err("Recording stopped before FFmpeg produced a video file".to_string());
    }

    let thumbnail_path =
        generate_video_thumbnail(&active.ffmpeg_bin, &active.save_dir, &active.output_path)
            .map(|p| p.to_string_lossy().to_string());

    let metadata = fs::metadata(&active.output_path)
        .map_err(|e| format!("Failed to read saved video metadata: {e}"))?;
    let created_at_ms = metadata
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    let name = active
        .output_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("recording.mp4")
        .to_string();

    Ok(CaptureItem {
        id: name.clone(),
        name,
        path: active.output_path.to_string_lossy().to_string(),
        kind: CaptureKind::Recording,
        extension: "mp4".to_string(),
        size_bytes: metadata.len(),
        created_at_ms,
        width: None,
        height: None,
        thumbnail_path,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolve_recording_region_enforces_even_h264_dimensions() {
        let norm = NormalizedRegion {
            x: 0.1,
            y: 0.2,
            width: 0.3333,
            height: 0.4444,
        };
        let region = resolve_recording_region(0, 0, 1920, 1080, Some(&norm));
        assert_eq!(region.width % 2, 0);
        assert_eq!(region.height % 2, 0);
        assert!(region.width >= 16);
        assert!(region.height >= 16);
    }

    #[test]
    fn build_ffmpeg_args_includes_faststart_and_h264_flags() {
        let mut cfg = KliprConfig::default();
        cfg.recording.fps = 60;
        cfg.recording.quality = VideoQuality::Lossless;

        let region = RecordingRegion {
            x: 100,
            y: 50,
            width: 1280,
            height: 720,
        };
        let args = build_ffmpeg_args(region, &cfg, Path::new("out.mp4"));
        assert!(args.contains(&"libx264".to_string()));
        assert!(args.contains(&"yuv420p".to_string()));
        assert!(args.contains(&"+faststart".to_string()));
        assert!(args.contains(&"14".to_string()));
        assert_eq!(args.last().map(String::as_str), Some("out.mp4"));
    }
}
