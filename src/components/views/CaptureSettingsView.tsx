import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import type {
  FfmpegStatus,
  ImageFormat,
  KliprConfig,
  VideoQuality,
} from "@/types/settings";

const IMAGE_FORMAT_OPTIONS: readonly SegmentedOption<ImageFormat>[] = [
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "webp", label: "WebP" },
];

const FPS_OPTIONS: readonly SegmentedOption<30 | 60>[] = [
  { value: 30, label: "30 fps" },
  { value: 60, label: "60 fps" },
];

const QUALITY_OPTIONS: readonly SegmentedOption<VideoQuality>[] = [
  { value: "standard", label: "Standard" },
  { value: "high", label: "High" },
  { value: "lossless", label: "Lossless" },
];

interface CaptureSettingsViewProps {
  settings: KliprConfig;
  ffmpegStatus: FfmpegStatus | null;
  onPatch: (updater: (current: KliprConfig) => KliprConfig) => void;
}

export function CaptureSettingsView({
  settings,
  ffmpegStatus,
  onPatch,
}: CaptureSettingsViewProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        icon="camera"
        title="Capture & video"
        description="Configure screenshot formats, cursor visibility, and screen recording output."
      />

      <SettingsCard title="Screenshots">
        <SettingsRow
          title="Image format"
          description="PNG is lossless and best for sharp UI captures; WebP saves disk space."
        >
          <SegmentedControl
            ariaLabel="Screenshot image format"
            options={IMAGE_FORMAT_OPTIONS}
            value={settings.capture.imageFormat}
            onChange={(imageFormat) =>
              onPatch((prev) => ({
                ...prev,
                capture: { ...prev.capture, imageFormat },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Include mouse cursor"
          description="Keep the pointer visible inside captured screenshots."
        >
          <ToggleSwitch
            ariaLabel="Include mouse cursor"
            checked={settings.capture.includeCursor}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                capture: { ...prev.capture, includeCursor: checked },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Show capture confirmation"
          description="Display a subtle confirmation when a capture is saved."
        >
          <ToggleSwitch
            ariaLabel="Show capture confirmation"
            checked={settings.capture.showNotification}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                capture: { ...prev.capture, showNotification: checked },
              }))
            }
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="Screen recording">
        <SettingsRow
          title="FFmpeg encoder"
          description={
            ffmpegStatus?.available
              ? `Detected at ${ffmpegStatus.resolvedPath}${ffmpegStatus.version ? ` (${ffmpegStatus.version})` : ""}.`
              : "Install FFmpeg on PATH or set a custom path in Storage."
          }
        >
          {ffmpegStatus?.available ? (
            <span className="text-[13px] font-semibold text-success">
              Connected
            </span>
          ) : (
            <span className="text-[13px] font-semibold text-amber-600">
              Not found
            </span>
          )}
        </SettingsRow>

        <SettingsRow
          title="Frame rate"
          description="60 fps produces smoother motion recordings with larger MP4 files."
        >
          <SegmentedControl
            ariaLabel="Recording frame rate"
            options={FPS_OPTIONS}
            value={settings.recording.fps}
            onChange={(fps) =>
              onPatch((prev) => ({
                ...prev,
                recording: { ...prev.recording, fps },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Encoding quality"
          description="Controls H.264 compression preset when writing MP4 recordings."
        >
          <SegmentedControl
            ariaLabel="Recording encoding quality"
            options={QUALITY_OPTIONS}
            value={settings.recording.quality}
            onChange={(quality) =>
              onPatch((prev) => ({
                ...prev,
                recording: { ...prev.recording, quality },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Record microphone"
          description="Capture voice narration from your default input device."
        >
          <ToggleSwitch
            ariaLabel="Record microphone"
            checked={settings.recording.recordMicrophone}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                recording: { ...prev.recording, recordMicrophone: checked },
              }))
            }
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
