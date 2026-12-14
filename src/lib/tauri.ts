import { invoke } from "@tauri-apps/api/core";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import type { AppInfo } from "@/types/app";
import {
  DEFAULT_SETTINGS,
  type FfmpegStatus,
  type KliprConfig,
} from "@/types/settings";

const STORAGE_FALLBACK_KEY = "klipr_settings_fallback";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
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
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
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
