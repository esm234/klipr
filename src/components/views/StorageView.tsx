import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import { openSaveDirectory, pickDirectory } from "@/lib/tauri";
import type { FfmpegStatus, KliprConfig } from "@/types/settings";

interface StorageViewProps {
  settings: KliprConfig;
  ffmpegStatus: FfmpegStatus | null;
  onPatch: (updater: (current: KliprConfig) => KliprConfig) => void;
  onRefreshFfmpeg: () => Promise<void>;
}

export function StorageView({
  settings,
  ffmpegStatus,
  onPatch,
  onRefreshFfmpeg,
}: StorageViewProps) {
  const [checking, setChecking] = useState(false);

  const handleBrowse = async () => {
    const selected = await pickDirectory(settings.storage.saveDirectory);
    if (!selected) return;
    onPatch((prev) => ({
      ...prev,
      storage: { ...prev.storage, saveDirectory: selected },
    }));
  };

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await onRefreshFfmpeg();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon="folder"
        title="Storage"
        description="Choose where screenshots and recordings are saved and how files are named."
      />

      <SettingsCard title="Capture folder">
        <SettingsRow
          title="Save location"
          description={
            settings.storage.saveDirectory || "Default Pictures/Klipr directory"
          }
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void openSaveDirectory()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-3 text-[12.5px] font-medium text-ink transition hover:bg-surface-subtle"
            >
              <Icon name="folder-open" size={14} />
              Open
            </button>
            <button
              type="button"
              onClick={() => void handleBrowse()}
              className="inline-flex h-8 items-center rounded-[8px] border border-border bg-surface-subtle px-3 text-[12.5px] font-semibold text-ink transition hover:bg-nav-active"
            >
              Change…
            </button>
          </div>
        </SettingsRow>

        <SettingsRow
          title="Filename prefix"
          description="Files are saved as <prefix>-YYYYMMDD-HHMMSS.<ext>."
        >
          <input
            type="text"
            value={settings.storage.filenamePrefix}
            onChange={(event) => {
              const sanitized = event.target.value.replace(
                /[^a-zA-Z0-9_-]/g,
                ""
              );
              onPatch((prev) => ({
                ...prev,
                storage: {
                  ...prev.storage,
                  filenamePrefix: sanitized || "klipr",
                },
              }));
            }}
            className="h-8 w-36 rounded-[8px] border border-border bg-canvas px-2.5 text-[12.5px] font-medium text-ink outline-none transition focus:border-accent focus:bg-surface"
            aria-label="Filename prefix"
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="External binaries">
        <SettingsRow
          title="Custom FFmpeg path"
          description="Leave empty to detect ffmpeg automatically from your system PATH."
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Auto-detect (ffmpeg)"
              value={settings.recording.ffmpegPath}
              onChange={(event) =>
                onPatch((prev) => ({
                  ...prev,
                  recording: {
                    ...prev.recording,
                    ffmpegPath: event.target.value,
                  },
                }))
              }
              className="h-8 w-48 rounded-[8px] border border-border bg-canvas px-2.5 text-[12.5px] text-ink outline-none transition focus:border-accent focus:bg-surface"
              aria-label="Custom FFmpeg path"
            />
            <button
              type="button"
              onClick={() => void handleRecheck()}
              disabled={checking}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-subtle disabled:opacity-50"
            >
              <Icon
                name="refresh"
                size={14}
                className={checking ? "animate-spin" : ""}
              />
              Verify
            </button>
          </div>
        </SettingsRow>

        <SettingsRow
          title="Detection status"
          description={
            ffmpegStatus?.available
              ? `Using ${ffmpegStatus.resolvedPath}`
              : "FFmpeg was not found at the configured path."
          }
        >
          <span
            className={`text-[13px] font-semibold ${
              ffmpegStatus?.available ? "text-success" : "text-amber-600"
            }`}
          >
            {ffmpegStatus?.available ? "Ready" : "Unavailable"}
          </span>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
