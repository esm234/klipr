import { getCurrentWindow } from "@tauri-apps/api/window";
import { Icon } from "@/components/icons/Icon";
import {
  captureFullscreenNow,
  openCaptureOverlay,
  openMainWindow,
} from "@/lib/tauri";

export default function DockApp() {
  const handleDragStart = (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    if ("__TAURI_INTERNALS__" in window) {
      void getCurrentWindow().startDragging();
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-transparent">
      <div
        onMouseDown={handleDragStart}
        className="flex h-[42px] w-full cursor-grab items-center justify-between gap-1 rounded-[12px] border border-white/14 bg-[#15171E]/95 px-2 text-white active:cursor-grabbing"
      >
        <div
          title="Drag to move dock"
          className="pointer-events-none flex h-7 w-4 items-center justify-center text-white/35"
        >
          <svg
            width="8"
            height="14"
            viewBox="0 0 8 14"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="2" cy="2.5" r="1.15" />
            <circle cx="6" cy="2.5" r="1.15" />
            <circle cx="2" cy="7" r="1.15" />
            <circle cx="6" cy="7" r="1.15" />
            <circle cx="2" cy="11.5" r="1.15" />
            <circle cx="6" cy="11.5" r="1.15" />
          </svg>
        </div>

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void openCaptureOverlay(false, "screenshot")}
          title="Screenshot (Alt+S)"
          aria-label="Capture screenshot"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-white/85 transition hover:bg-white/12 hover:text-white"
        >
          <Icon name="camera" size={16} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void openCaptureOverlay(false, "video")}
          title="Record video"
          aria-label="Record video"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-white/85 transition hover:bg-rose-500/20 hover:text-rose-300"
        >
          <Icon name="video" size={16} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void captureFullscreenNow()}
          title="Fullscreen screenshot (Alt+Shift+S)"
          aria-label="Fullscreen screenshot"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-white/85 transition hover:bg-white/12 hover:text-white"
        >
          <Icon name="fullscreen" size={15} />
        </button>

        <div className="mx-0.5 h-4 w-px bg-white/12" />

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void openMainWindow("all-captures")}
          title="Open Klipr Library"
          aria-label="Open library"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-white/80 transition hover:bg-white/12 hover:text-white"
        >
          <Icon name="grid" size={15} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void openMainWindow("shortcuts")}
          title="Klipr Settings"
          aria-label="Open settings"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-white/80 transition hover:bg-white/12 hover:text-white"
        >
          <Icon name="settings" size={15} />
        </button>
      </div>
    </div>
  );
}
