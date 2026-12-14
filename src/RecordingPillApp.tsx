import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { getRecordingStatus, stopVideoRecording } from "@/lib/tauri";
import type { RecordingStatus } from "@/types/capture";

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function RecordingPillApp() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    let baseElapsed = 0;
    let startedAt = Date.now();
    let disposed = false;

    const syncFromBackend = () => {
      getRecordingStatus()
        .then((status) => {
          if (disposed) return;
          baseElapsed = status.elapsedMs;
          startedAt = Date.now();
          setElapsedMs(baseElapsed);
          if (status.isRecording) setStopping(false);
        })
        .catch(() => {});
    };

    syncFromBackend();

    let unlisten: (() => void) | null = null;
    if ("__TAURI_INTERNALS__" in window) {
      listen<RecordingStatus>("recording-state-changed", (event) => {
        if (disposed) return;
        if (event.payload.isRecording) {
          baseElapsed = event.payload.elapsedMs;
          startedAt = Date.now();
          setElapsedMs(baseElapsed);
          setStopping(false);
        }
      })
        .then((fn) => {
          if (disposed) fn();
          else unlisten = fn;
        })
        .catch(() => {});
    }

    const timer = window.setInterval(() => {
      setElapsedMs(baseElapsed + (Date.now() - startedAt));
    }, 250);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      if (unlisten) unlisten();
    };
  }, []);

  const handleDragStart = (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    if ("__TAURI_INTERNALS__" in window) {
      void getCurrentWindow().startDragging();
    }
  };

  const handleStop = async () => {
    if (stopping) return;
    setStopping(true);
    try {
      await stopVideoRecording();
    } catch {
      setStopping(false);
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-transparent">
      <div
        onMouseDown={handleDragStart}
        title="Drag to move"
        className="flex h-[42px] w-full cursor-grab items-center justify-between gap-2.5 rounded-full border border-white/15 bg-[#15171E] pr-1.5 pl-3 text-white active:cursor-grabbing"
      >
        <div className="pointer-events-none flex items-center gap-2">
          <svg
            width="10"
            height="14"
            viewBox="0 0 10 14"
            fill="currentColor"
            className="text-white/35"
            aria-hidden="true"
          >
            <circle cx="2.5" cy="2.5" r="1.2" />
            <circle cx="7.5" cy="2.5" r="1.2" />
            <circle cx="2.5" cy="7" r="1.2" />
            <circle cx="7.5" cy="7" r="1.2" />
            <circle cx="2.5" cy="11.5" r="1.2" />
            <circle cx="7.5" cy="11.5" r="1.2" />
          </svg>

          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
          </span>
          <span className="font-mono text-[13px] font-semibold tracking-tight tabular-nums">
            {formatDuration(elapsedMs)}
          </span>
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-white/50">
            REC
          </span>
        </div>

        <button
          type="button"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={() => void handleStop()}
          disabled={stopping}
          className="inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-full bg-[#E11D48] px-3 text-[12px] font-semibold text-white transition hover:bg-[#BE123C] disabled:opacity-60"
        >
          <Icon name="stop" size={12} />
          {stopping ? "Saving…" : "Stop"}
        </button>
      </div>
    </div>
  );
}
