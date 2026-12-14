export type ImageFormat = "png" | "jpg" | "webp";
export type VideoQuality = "standard" | "high" | "lossless";
export type ThemeMode = "system" | "light" | "dark";

export interface ShortcutSettings {
  captureOverlay: string;
  captureFullscreen: string;
  toggleRecording: string;
}

export interface CaptureSettings {
  imageFormat: ImageFormat;
  copyToClipboard: boolean;
  includeCursor: boolean;
  showNotification: boolean;
  showPreviewAfterCapture: boolean;
}

export interface RecordingSettings {
  fps: 30 | 60;
  quality: VideoQuality;
  recordSystemAudio: boolean;
  recordMicrophone: boolean;
  ffmpegPath: string;
}

export interface StorageSettings {
  saveDirectory: string;
  filenamePrefix: string;
}

export interface AppPreferences {
  theme: ThemeMode;
  showQuickDock: boolean;
  minimizeToTray: boolean;
  launchAtStartup: boolean;
  openLibraryAfterCapture: boolean;
}

export interface KliprConfig {
  shortcuts: ShortcutSettings;
  capture: CaptureSettings;
  recording: RecordingSettings;
  storage: StorageSettings;
  app: AppPreferences;
}

export interface FfmpegStatus {
  available: boolean;
  version: string | null;
  resolvedPath: string;
}

export const DEFAULT_SETTINGS: KliprConfig = {
  shortcuts: {
    captureOverlay: "Alt+S",
    captureFullscreen: "Alt+Shift+S",
    toggleRecording: "Alt+R",
  },
  capture: {
    imageFormat: "png",
    copyToClipboard: true,
    includeCursor: false,
    showNotification: true,
    showPreviewAfterCapture: true,
  },
  recording: {
    fps: 30,
    quality: "high",
    recordSystemAudio: false,
    recordMicrophone: false,
    ffmpegPath: "",
  },
  storage: {
    saveDirectory: "",
    filenamePrefix: "klipr",
  },
  app: {
    theme: "system",
    showQuickDock: true,
    minimizeToTray: true,
    launchAtStartup: false,
    openLibraryAfterCapture: false,
  },
};
