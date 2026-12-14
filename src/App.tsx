import { useEffect, useState } from "react";
import { Sidebar, type NavSectionId } from "@/components/layout/Sidebar";
import { AboutView } from "@/components/views/AboutView";
import { CaptureSettingsView } from "@/components/views/CaptureSettingsView";
import { LibraryPlaceholderView } from "@/components/views/LibraryPlaceholderView";
import { PreferencesView } from "@/components/views/PreferencesView";
import { ShortcutsView } from "@/components/views/ShortcutsView";
import { StorageView } from "@/components/views/StorageView";
import { useSettings } from "@/hooks/useSettings";
import { getAppInfo } from "@/lib/tauri";
import type { AppInfo } from "@/types/app";

const DEFAULT_APP_INFO: AppInfo = {
  name: "Klipr",
  version: "0.1.0",
  platform: "desktop",
};

export default function App() {
  const [activeSection, setActiveSection] =
    useState<NavSectionId>("all-captures");
  const [appInfo, setAppInfo] = useState<AppInfo>(DEFAULT_APP_INFO);
  const {
    settings,
    loading,
    error,
    ffmpegStatus,
    patchSettings,
    refreshFfmpegStatus,
    reset,
  } = useSettings();

  useEffect(() => {
    getAppInfo()
      .then(setAppInfo)
      .catch(() => setAppInfo(DEFAULT_APP_INFO));
  }, []);

  return (
    <div className="flex h-full w-full overflow-hidden bg-canvas text-ink">
      <Sidebar
        active={activeSection}
        onSelect={setActiveSection}
        captureShortcut={settings.shortcuts.captureOverlay}
      />

      <main className="flex-1 overflow-y-auto px-9 py-7">
        <div className="mx-auto max-w-[780px]">
          {error ? (
            <div className="mb-4 rounded-[10px] border border-[#FECDCA] bg-[#FEF3F2] px-4 py-2.5 text-[12.5px] font-medium text-[#B42318]">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-12 w-56 rounded-xl bg-[#ECECEF]" />
              <div className="h-52 rounded-[14px] bg-[#ECECEF]" />
            </div>
          ) : (
            <>
              {activeSection === "all-captures" && (
                <LibraryPlaceholderView
                  filter="all"
                  captureShortcut={settings.shortcuts.captureOverlay}
                />
              )}
              {activeSection === "screenshots" && (
                <LibraryPlaceholderView
                  filter="screenshots"
                  captureShortcut={settings.shortcuts.captureOverlay}
                />
              )}
              {activeSection === "recordings" && (
                <LibraryPlaceholderView
                  filter="recordings"
                  captureShortcut={settings.shortcuts.captureOverlay}
                />
              )}
              {activeSection === "shortcuts" && (
                <ShortcutsView settings={settings} onPatch={patchSettings} />
              )}
              {activeSection === "capture" && (
                <CaptureSettingsView
                  settings={settings}
                  ffmpegStatus={ffmpegStatus}
                  onPatch={patchSettings}
                />
              )}
              {activeSection === "storage" && (
                <StorageView
                  settings={settings}
                  ffmpegStatus={ffmpegStatus}
                  onPatch={patchSettings}
                  onRefreshFfmpeg={refreshFfmpegStatus}
                />
              )}
              {activeSection === "preferences" && (
                <PreferencesView
                  settings={settings}
                  onPatch={patchSettings}
                  onReset={reset}
                />
              )}
              {activeSection === "about" && <AboutView appInfo={appInfo} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
