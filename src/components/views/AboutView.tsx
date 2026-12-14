import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsCard } from "@/components/layout/SettingsCard";
import { SettingsRow } from "@/components/layout/SettingsRow";
import type { AppInfo } from "@/types/app";

interface AboutViewProps {
  appInfo: AppInfo;
}

export function AboutView({ appInfo }: AboutViewProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        icon="info"
        title="About"
        description="Open-source screenshot and screen recording utility built with Rust and Tauri."
      />

      <SettingsCard title="Application">
        <SettingsRow
          title="Klipr"
          description="Lightweight desktop capture library, overlay selector, and quick editor."
        >
          <img
            src="/icon.png"
            alt="Klipr icon"
            className="h-10 w-10 rounded-[10px]"
          />
        </SettingsRow>

        <SettingsRow title="Version">
          <span className="font-mono text-[13px] font-medium text-ink-muted">
            v{appInfo.version}
          </span>
        </SettingsRow>

        <SettingsRow title="Platform">
          <span className="text-[13px] font-medium capitalize text-ink-muted">
            {appInfo.platform}
          </span>
        </SettingsRow>

        <SettingsRow
          title="License"
          description="Free and open-source software."
        >
          <span className="text-[13px] font-semibold text-ink">MIT</span>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
