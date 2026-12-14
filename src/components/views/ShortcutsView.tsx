import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import { KbdBadge } from "@/components/ui/KbdBadge";
import { ShortcutRecorder } from "@/components/ui/ShortcutRecorder";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import type { KliprConfig } from "@/types/settings";

interface ShortcutsViewProps {
  settings: KliprConfig;
  onPatch: (updater: (current: KliprConfig) => KliprConfig) => void;
}

export function ShortcutsView({ settings, onPatch }: ShortcutsViewProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        icon="keyboard"
        title="Shortcuts"
        description="Global hotkeys work from any app while Klipr is running. Click any keycap to rebind it."
      />

      <SettingsCard title="Capture keys">
        <SettingsRow
          title="Open capture selector"
          description="Select a screen region or fullscreen to take a screenshot or record video."
        >
          <ShortcutRecorder
            value={settings.shortcuts.captureOverlay}
            onChange={(shortcut) =>
              onPatch((prev) => ({
                ...prev,
                shortcuts: { ...prev.shortcuts, captureOverlay: shortcut },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Instant fullscreen screenshot"
          description="Capture the active display immediately without opening the selector."
        >
          <ShortcutRecorder
            value={settings.shortcuts.captureFullscreen}
            onChange={(shortcut) =>
              onPatch((prev) => ({
                ...prev,
                shortcuts: { ...prev.shortcuts, captureFullscreen: shortcut },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Start or stop recording"
          description="Toggle screen video recording directly from the keyboard."
        >
          <ShortcutRecorder
            value={settings.shortcuts.toggleRecording}
            onChange={(shortcut) =>
              onPatch((prev) => ({
                ...prev,
                shortcuts: { ...prev.shortcuts, toggleRecording: shortcut },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Dismiss capture overlay"
          description="Closes the selection overlay without saving a capture."
        >
          <KbdBadge shortcut="Esc" />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="After capture">
        <SettingsRow
          title="Show quick preview & annotate window"
          description="Pop up an instant preview with annotation, copy, save, and delete tools right after capturing."
        >
          <ToggleSwitch
            ariaLabel="Show quick preview after capture"
            checked={settings.capture.showPreviewAfterCapture}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                capture: { ...prev.capture, showPreviewAfterCapture: checked },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Copy screenshot to clipboard"
          description="Automatically place every captured screenshot on the system clipboard."
        >
          <ToggleSwitch
            ariaLabel="Copy screenshot to clipboard"
            checked={settings.capture.copyToClipboard}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                capture: { ...prev.capture, copyToClipboard: checked },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Open library after capture"
          description="Bring the Klipr window forward to preview or edit right away."
        >
          <ToggleSwitch
            ariaLabel="Open library after capture"
            checked={settings.app.openLibraryAfterCapture}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                app: { ...prev.app, openLibraryAfterCapture: checked },
              }))
            }
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
