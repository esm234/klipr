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
