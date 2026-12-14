import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import type { KliprConfig, ThemeMode } from "@/types/settings";

const THEME_OPTIONS: readonly SegmentedOption<ThemeMode>[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

interface PreferencesViewProps {
  settings: KliprConfig;
  onPatch: (updater: (current: KliprConfig) => KliprConfig) => void;
  onReset: () => Promise<void>;
}

export function PreferencesView({
  settings,
  onPatch,
  onReset,
}: PreferencesViewProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        icon="sliders"
        title="Preferences"
        description="Customize appearance, background tray behavior, and general settings."
      />

      <SettingsCard title="Appearance">
        <SettingsRow
          title="Theme"
          description="Follow your operating system theme or force light or dark mode."
        >
          <SegmentedControl
            ariaLabel="Application theme"
            options={THEME_OPTIONS}
            value={settings.app.theme}
            onChange={(theme) =>
              onPatch((prev) => ({
                ...prev,
                app: { ...prev.app, theme },
              }))
            }
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="Desktop integration">
        <SettingsRow
          title="Show floating quick dock"
          description="Keep a compact draggable bar on screen for one-click screenshots, video recording, and library access."
        >
          <ToggleSwitch
            ariaLabel="Show floating quick dock"
            checked={settings.app.showQuickDock}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                app: { ...prev.app, showQuickDock: checked },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Keep running in system tray"
          description="Closing the window minimizes Klipr to the tray so shortcuts stay active."
        >
          <ToggleSwitch
            ariaLabel="Keep running in system tray"
            checked={settings.app.minimizeToTray}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                app: { ...prev.app, minimizeToTray: checked },
              }))
            }
          />
        </SettingsRow>

        <SettingsRow
          title="Launch at system startup"
          description="Start Klipr quietly in the background when you sign in."
        >
          <ToggleSwitch
            ariaLabel="Launch at system startup"
            checked={settings.app.launchAtStartup}
            onChange={(checked) =>
              onPatch((prev) => ({
                ...prev,
                app: { ...prev.app, launchAtStartup: checked },
              }))
            }
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="Maintenance">
        <SettingsRow
          title="Reset settings"
          description="Restore shortcuts, capture preferences, and recording options to defaults."
        >
          <button
            type="button"
            onClick={() => void onReset()}
            className="inline-flex h-8 items-center rounded-[8px] border border-border bg-surface px-3 text-[12.5px] font-semibold text-danger transition hover:border-danger-border hover:bg-danger-bg"
          >
            Reset defaults
          </button>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
