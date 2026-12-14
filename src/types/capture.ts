export type CaptureKind = "screenshot" | "recording";
export type LibraryFilter = "all" | "screenshots" | "recordings";

export interface CaptureItem {
  id: string;
  name: string;
  path: string;
  kind: CaptureKind;
  extension: string;
  sizeBytes: number;
  createdAtMs: number;
  width: number | null;
  height: number | null;
  thumbnailPath: string | null;
}

export interface NormalizedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OverlaySessionInfo {
  sessionId: number;
  previewUrl: string;
  initialMode: "screenshot" | "video";
  screenWidth: number;
  screenHeight: number;
  monitorX: number;
  monitorY: number;
}

export interface RecordingStatus {
  isRecording: boolean;
  elapsedMs: number;
  outputPath: string | null;
}
