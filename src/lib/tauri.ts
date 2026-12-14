import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import type { AppInfo } from "@/types/app";
import type {
  CaptureItem,
  NormalizedRegion,
  OverlaySessionInfo,
  RecordingStatus,
} from "@/types/capture";
import {
  DEFAULT_SETTINGS,
  type FfmpegStatus,
  type KliprConfig,
} from "@/types/settings";

const STORAGE_FALLBACK_KEY = "klipr_settings_fallback";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function toAssetUrl(filePath: string): string {
  if (!isTauriRuntime()) return filePath;
  return convertFileSrc(filePath);
}

export async function getAppInfo(): Promise<AppInfo> {
  if (!isTauriRuntime()) {
    return { name: "Klipr", version: "0.1.0", platform: "web" };
  }
  return invoke<AppInfo>("get_app_info");
}

export async function getSettings(): Promise<KliprConfig> {
  if (!isTauriRuntime()) {
    const saved = localStorage.getItem(STORAGE_FALLBACK_KEY);
    if (!saved) return DEFAULT_SETTINGS;
    try {
      const parsed = JSON.parse(saved) as Partial<KliprConfig>;
      return {
        shortcuts: { ...DEFAULT_SETTINGS.shortcuts, ...parsed.shortcuts },
        capture: { ...DEFAULT_SETTINGS.capture, ...parsed.capture },
        recording: { ...DEFAULT_SETTINGS.recording, ...parsed.recording },
        storage: { ...DEFAULT_SETTINGS.storage, ...parsed.storage },
        app: { ...DEFAULT_SETTINGS.app, ...parsed.app },
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }
  return invoke<KliprConfig>("get_settings");
}

export async function updateSettings(
  settings: KliprConfig
): Promise<KliprConfig> {
  if (!isTauriRuntime()) {
    localStorage.setItem(STORAGE_FALLBACK_KEY, JSON.stringify(settings));
    return settings;
  }
  return invoke<KliprConfig>("update_settings", { settings });
}

export async function resetSettings(): Promise<KliprConfig> {
  if (!isTauriRuntime()) {
    localStorage.removeItem(STORAGE_FALLBACK_KEY);
    return DEFAULT_SETTINGS;
  }
  return invoke<KliprConfig>("reset_settings");
}

export async function checkFfmpegStatus(): Promise<FfmpegStatus> {
  if (!isTauriRuntime()) {
    return { available: true, version: "preview", resolvedPath: "ffmpeg" };
  }
  return invoke<FfmpegStatus>("check_ffmpeg_status");
}

export async function openSaveDirectory(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_save_directory");
}

export async function pickDirectory(
  defaultPath?: string
): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  const result = await openDialog({
    directory: true,
    multiple: false,
    defaultPath: defaultPath || undefined,
    title: "Select Klipr Captures Folder",
  });
  return typeof result === "string" ? result : null;
}

export async function listCaptures(): Promise<CaptureItem[]> {
  if (!isTauriRuntime()) return [];
  return invoke<CaptureItem[]>("list_captures");
}

export async function deleteCapture(path: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("delete_capture", { path });
}

export async function copyCaptureToClipboard(path: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("copy_capture_to_clipboard", { path });
}

export async function revealCapture(path: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("reveal_capture", { path });
}

export async function saveEditedImage(
  originalPath: string,
  pngBytes: Uint8Array,
  saveAsCopy: boolean
): Promise<CaptureItem | null> {
  if (!isTauriRuntime()) return null;
  return invoke<CaptureItem>("save_edited_image", {
    originalPath,
    pngBytes: Array.from(pngBytes),
    saveAsCopy,
  });
}

export async function copyEditedImage(pngBytes: Uint8Array): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("copy_edited_image", {
    pngBytes: Array.from(pngBytes),
  });
}

export async function openCaptureOverlay(
  hideMain = true,
  initialMode: "screenshot" | "video" = "screenshot"
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_capture_overlay", { hideMain, initialMode });
}

export async function showOverlayWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("show_overlay_window");
}

export async function getOverlaySession(): Promise<OverlaySessionInfo | null> {
  if (!isTauriRuntime()) return null;
  return invoke<OverlaySessionInfo | null>("get_overlay_session");
}

export async function confirmScreenshotCapture(
  region: NormalizedRegion | null
): Promise<CaptureItem | null> {
  if (!isTauriRuntime()) return null;
  return invoke<CaptureItem>("confirm_screenshot_capture", { region });
}

export async function cancelCaptureOverlay(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("cancel_capture_overlay");
}

export async function captureFullscreenNow(): Promise<CaptureItem | null> {
  if (!isTauriRuntime()) return null;
  return invoke<CaptureItem>("capture_fullscreen_now");
}

export async function startVideoRecording(
  region: NormalizedRegion | null
): Promise<RecordingStatus | null> {
  if (!isTauriRuntime()) return null;
  return invoke<RecordingStatus>("start_video_recording", { region });
}

export async function stopVideoRecording(): Promise<CaptureItem | null> {
  if (!isTauriRuntime()) return null;
  return invoke<CaptureItem>("stop_video_recording");
}

export async function getRecordingStatus(): Promise<RecordingStatus> {
  if (!isTauriRuntime()) {
    return { isRecording: false, elapsedMs: 0, outputPath: null };
  }
  return invoke<RecordingStatus>("get_recording_status");
}

export async function getPreviewCapture(): Promise<CaptureItem | null> {
  if (!isTauriRuntime()) return null;
  return invoke<CaptureItem | null>("get_preview_capture");
}

export async function closePreviewWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("close_preview_window");
}

export async function openMainWindow(section?: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_main_window", { section: section ?? null });
}
