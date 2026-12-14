import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { getRecordingStatus, stopVideoRecording } from "@/lib/tauri";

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

    getRecordingStatus()
      .then((status) => {
        baseElapsed = status.elapsedMs;
        startedAt = Date.now();
        setElapsedMs(baseElapsed);
      })
      .catch(() => {});

    const timer = window.setInterval(() => {
      setElapsedMs(baseElapsed + (Date.now() - startedAt));
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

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
    <div className="flex h-screen w-screen items-center justify-center bg-transparent p-1">
      <div
        data-tauri-drag-region
        className="flex h-10 w-full items-center justify-between gap-3 rounded-full border border-white/15 bg-[#15171E]/94 pr-1.5 pl-3.5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-md"
      >
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5"
        >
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
          onClick={() => void handleStop()}
          disabled={stopping}
          className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#E11D48] px-3 text-[12px] font-semibold text-white transition hover:bg-[#BE123C] disabled:opacity-60"
        >
          <Icon name="stop" size={12} />
          {stopping ? "Saving…" : "Stop"}
        </button>
      </div>
    </div>
  );
}
