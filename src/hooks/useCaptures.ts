import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  copyCaptureToClipboard,
  deleteCapture,
  listCaptures,
  revealCapture,
} from "@/lib/tauri";
import type { CaptureItem } from "@/types/capture";

export function useCaptures(saveDirectory: string) {
  const [captures, setCaptures] = useState<CaptureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const items = await listCaptures();
      setCaptures(items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, saveDirectory]);

  useEffect(() => {
    if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) {
      return;
    }

    let disposed = false;
    let unlisten: (() => void) | null = null;

    listen("captures-updated", () => {
      if (!disposed) void refresh();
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
  }, [refresh]);

  const remove = useCallback(async (path: string) => {
    setError(null);
    await deleteCapture(path);
    setCaptures((prev) => prev.filter((item) => item.path !== path));
  }, []);

  const copy = useCallback(async (path: string) => {
    setError(null);
    await copyCaptureToClipboard(path);
  }, []);

  const reveal = useCallback(async (path: string) => {
    setError(null);
    await revealCapture(path);
  }, []);

  const counts = useMemo(() => {
    let screenshots = 0;
    let recordings = 0;
    for (const item of captures) {
      if (item.kind === "screenshot") screenshots += 1;
      else recordings += 1;
    }
    return {
      all: captures.length,
      screenshots,
      recordings,
    };
  }, [captures]);

  return {
    captures,
    counts,
    loading,
    error,
    refresh,
    remove,
    copy,
    reveal,
  };
}
