import { useCallback, useEffect, useState } from "react";
import {
  checkFfmpegStatus,
  getSettings,
  resetSettings,
  updateSettings,
} from "@/lib/tauri";
import {
  DEFAULT_SETTINGS,
  type FfmpegStatus,
  type KliprConfig,
} from "@/types/settings";

export function useSettings() {
  const [settings, setSettings] = useState<KliprConfig>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ffmpegStatus, setFfmpegStatus] = useState<FfmpegStatus | null>(null);

  const refreshFfmpegStatus = useCallback(async () => {
    try {
      const status = await checkFfmpegStatus();
      setFfmpegStatus(status);
    } catch {
      setFfmpegStatus({
        available: false,
        version: null,
        resolvedPath: "ffmpeg",
      });
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([getSettings(), checkFfmpegStatus().catch(() => null)])
      .then(([loaded, ff]) => {
        if (!active) return;
        setSettings(loaded);
        if (ff) setFfmpegStatus(ff);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const patchSettings = useCallback(
    async (updater: (current: KliprConfig) => KliprConfig) => {
      let nextConfig: KliprConfig | null = null;
      setSettings((prev) => {
        nextConfig = updater(prev);
        return nextConfig;
      });

      if (!nextConfig) return;
      setError(null);

      try {
        const persisted = await updateSettings(nextConfig);
        setSettings(persisted);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    []
  );

  const reset = useCallback(async () => {
    setError(null);
    try {
      const defaults = await resetSettings();
      setSettings(defaults);
      await refreshFfmpegStatus();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [refreshFfmpegStatus]);

  return {
    settings,
    loading,
    error,
    ffmpegStatus,
    patchSettings,
    refreshFfmpegStatus,
    reset,
  };
}
