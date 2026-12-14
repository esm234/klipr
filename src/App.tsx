import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { Sidebar, type NavSectionId } from "@/components/layout/Sidebar";
import { LibraryView } from "@/components/library/LibraryView";
import { AboutView } from "@/components/views/AboutView";
import { CaptureSettingsView } from "@/components/views/CaptureSettingsView";
import { PreferencesView } from "@/components/views/PreferencesView";
import { ShortcutsView } from "@/components/views/ShortcutsView";
import { StorageView } from "@/components/views/StorageView";
import { useCaptures } from "@/hooks/useCaptures";
import { useSettings } from "@/hooks/useSettings";
import { useTheme } from "@/hooks/useTheme";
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
  const { resolvedTheme } = useTheme(settings.app.theme);
  const {
    captures,
    counts,
    loading: capturesLoading,
    error: capturesError,
    refresh: refreshCaptures,
    remove: removeCapture,
    copy: copyCapture,
    reveal: revealCapture,
  } = useCaptures(settings.storage.saveDirectory);

  useEffect(() => {
    getAppInfo()
      .then(setAppInfo)
      .catch(() => setAppInfo(DEFAULT_APP_INFO));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) {
      return;
    }

    let disposed = false;
    let unlisten: (() => void) | null = null;
    listen<NavSectionId>("navigate-section", (event) => {
      if (!disposed) {
        setActiveSection(event.payload);
      }
    })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      if (unlisten) unlisten();
    };
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    void patchSettings((prev) => ({
      ...prev,
      app: { ...prev.app, theme: nextTheme },
    }));
  };

  const isLibraryView =
    activeSection === "all-captures" ||
    activeSection === "screenshots" ||
    activeSection === "recordings";

  return (
    <div className="flex h-full w-full overflow-hidden bg-canvas text-ink">
      <Sidebar
        active={activeSection}
        onSelect={setActiveSection}
        captureShortcut={settings.shortcuts.captureOverlay}
        resolvedTheme={resolvedTheme}
        onToggleTheme={handleToggleTheme}
        counts={counts}
      />

      <main className="flex-1 overflow-y-auto px-9 py-7">
        <div
          className={`mx-auto ${isLibraryView ? "max-w-[980px]" : "max-w-[780px]"}`}
        >
          {error ? (
            <div className="mb-4 rounded-[10px] border border-danger-border bg-danger-bg px-4 py-2.5 text-[12.5px] font-medium text-danger">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-12 w-56 rounded-xl bg-surface-subtle" />
              <div className="h-52 rounded-[14px] bg-surface-subtle" />
            </div>
          ) : (
            <>
              {activeSection === "all-captures" && (
                <LibraryView
                  filter="all"
                  captures={captures}
                  loading={capturesLoading}
                  error={capturesError}
                  captureShortcut={settings.shortcuts.captureOverlay}
                  onRefresh={refreshCaptures}
                  onCopy={copyCapture}
                  onReveal={revealCapture}
                  onDelete={removeCapture}
                />
              )}
              {activeSection === "screenshots" && (
                <LibraryView
                  filter="screenshots"
                  captures={captures}
                  loading={capturesLoading}
                  error={capturesError}
                  captureShortcut={settings.shortcuts.captureOverlay}
                  onRefresh={refreshCaptures}
                  onCopy={copyCapture}
                  onReveal={revealCapture}
                  onDelete={removeCapture}
                />
              )}
              {activeSection === "recordings" && (
                <LibraryView
                  filter="recordings"
                  captures={captures}
                  loading={capturesLoading}
                  error={capturesError}
                  captureShortcut={settings.shortcuts.captureOverlay}
                  onRefresh={refreshCaptures}
                  onCopy={copyCapture}
                  onReveal={revealCapture}
                  onDelete={removeCapture}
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
