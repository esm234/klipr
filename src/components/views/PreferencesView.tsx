import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import type { KliprConfig } from "@/types/settings";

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
        description="Control background tray behavior and general application settings."
      />

      <SettingsCard title="Desktop integration">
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
            className="inline-flex h-8 items-center rounded-[8px] border border-border bg-surface px-3 text-[12.5px] font-semibold text-[#B42318] transition hover:border-[#FECDCA] hover:bg-[#FEF3F2]"
          >
            Reset defaults
          </button>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
