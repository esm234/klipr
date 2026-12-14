import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CaptureToolbar,
  type AreaMode,
  type CaptureActionType,
} from "@/components/overlay/CaptureToolbar";
import {
  cancelCaptureOverlay,
  confirmScreenshotCapture,
  getOverlaySession,
  showOverlayWindow,
  startVideoRecording,
  toAssetUrl,
} from "@/lib/tauri";
import type { NormalizedRegion, OverlaySessionInfo } from "@/types/capture";

interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function OverlayApp() {
  const [session, setSession] = useState<OverlaySessionInfo | null>(null);
  const [areaMode, setAreaMode] = useState<AreaMode>("region");
  const [captureType, setCaptureType] =
    useState<CaptureActionType>("screenshot");
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      void showOverlayWindow();
    }, 350);

    getOverlaySession()
      .then((loaded) => {
        setSession(loaded);
        if (!loaded) {
          void showOverlayWindow();
        }
      })
      .catch(() => {
        setSession(null);
        void showOverlayWindow();
      });

    return () => window.clearTimeout(fallbackTimer);
  }, []);

  const hasValidRegion =
    selection !== null && selection.width >= 8 && selection.height >= 8;
  const canCapture = areaMode === "fullscreen" || hasValidRegion;

  const pixelDimensions = useMemo(() => {
    const viewW = window.innerWidth || 1;
    const viewH = window.innerHeight || 1;
    const screenW = session?.screenWidth ?? viewW;
    const screenH = session?.screenHeight ?? viewH;

    if (areaMode === "fullscreen") {
      return { width: screenW, height: screenH };
    }
    if (!selection) return null;
    return {
      width: Math.max(1, Math.round((selection.width / viewW) * screenW)),
      height: Math.max(1, Math.round((selection.height / viewH) * screenH)),
    };
  }, [areaMode, selection, session]);

  const handleConfirm = useCallback(async () => {
    if (!canCapture || busy) return;

    setBusy(true);
    setNotice(null);
    try {
      let region: NormalizedRegion | null = null;
      if (areaMode === "region" && selection) {
        const viewW = window.innerWidth || 1;
        const viewH = window.innerHeight || 1;
        region = {
          x: selection.x / viewW,
          y: selection.y / viewH,
          width: selection.width / viewW,
          height: selection.height / viewH,
        };
      }

      if (captureType === "video") {
        await startVideoRecording(region);
      } else {
        await confirmScreenshotCapture(region);
      }
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }, [areaMode, busy, canCapture, captureType, selection]);

  const handleCancel = useCallback(() => {
    void cancelCaptureOverlay();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleCancel();
      } else if (event.key === "Enter" && canCapture) {
        event.preventDefault();
        void handleConfirm();
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        setAreaMode((prev) => (prev === "region" ? "fullscreen" : "region"));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canCapture, handleCancel, handleConfirm]);

  const handleMouseDown = (event: React.MouseEvent) => {
    if (event.button !== 0 || busy) return;
    if (areaMode !== "region") {
      setAreaMode("region");
    }
    setNotice(null);
    setDragOrigin({ x: event.clientX, y: event.clientY });
    setSelection({ x: event.clientX, y: event.clientY, width: 0, height: 0 });
  };

  const handleMouseMove = (event: React.MouseEvent) => {
    if (!dragOrigin) return;
    const x = Math.min(dragOrigin.x, event.clientX);
    const y = Math.min(dragOrigin.y, event.clientY);
    const width = Math.abs(event.clientX - dragOrigin.x);
    const height = Math.abs(event.clientY - dragOrigin.y);
    setSelection({ x, y, width, height });
  };

  const handleMouseUp = () => {
    if (!dragOrigin) return;
    setDragOrigin(null);
    if (selection && (selection.width < 8 || selection.height < 8)) {
      setSelection(null);
    }
  };

  const toolbarPosition = useMemo(() => {
    const viewW = window.innerWidth || 1280;
    const viewH = window.innerHeight || 720;

    if (areaMode === "fullscreen" || !hasValidRegion || !selection) {
      return {
        left: viewW / 2,
        top: viewH - 72,
        transform: "translateX(-50%)",
      };
    }

    const centerX = Math.min(
      Math.max(selection.x + selection.width / 2, 260),
      viewW - 260
    );
    const belowY = selection.y + selection.height + 14;
    const aboveY = selection.y - 58;
    const top =
      belowY + 54 <= viewH
        ? belowY
        : aboveY >= 16
          ? aboveY
          : Math.min(selection.y + selection.height - 58, viewH - 64);

    return {
      left: centerX,
      top,
      transform: "translateX(-50%)",
    };
  }, [areaMode, hasValidRegion, selection]);

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className="fixed inset-0 h-screen w-screen cursor-crosshair overflow-hidden select-none"
    >
      {session ? (
        <img
          src={toAssetUrl(session.previewPath)}
          alt=""
          draggable={false}
          onLoad={() => void showOverlayWindow()}
          onError={() => void showOverlayWindow()}
          className="pointer-events-none fixed inset-0 h-full w-full object-fill"
        />
      ) : null}

      {areaMode === "fullscreen" ? (
        <div className="pointer-events-none fixed inset-0 border-[3px] border-[#5865F2] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.65)]" />
      ) : hasValidRegion && selection ? (
        <div
          onDoubleClick={() => void handleConfirm()}
          style={{
            left: selection.x,
            top: selection.y,
            width: selection.width,
            height: selection.height,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.46)",
          }}
          className="fixed border-[1.5px] border-white ring-1 ring-[#5865F2]/80"
        >
          <span className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full border border-[#5865F2] bg-white" />
          <span className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#5865F2] bg-white" />
          <span className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-full border border-[#5865F2] bg-white" />
          <span className="pointer-events-none absolute -right-1 -bottom-1 h-2.5 w-2.5 rounded-full border border-[#5865F2] bg-white" />

          {pixelDimensions ? (
            <div
              className="pointer-events-none absolute left-0 rounded-[6px] bg-[#16181F]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-white shadow-md backdrop-blur-xs"
              style={{
                top: selection.y > 32 ? -28 : 8,
              }}
            >
              {pixelDimensions.width} × {pixelDimensions.height}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-0 bg-black/42" />
      )}

      {!dragOrigin && !hasValidRegion && areaMode === "region" ? (
        <div className="pointer-events-none fixed top-7 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-[#16181F]/88 px-4 py-1.5 text-[12.5px] font-medium text-white shadow-lg backdrop-blur-md">
          Drag to select a region · Press{" "}
          <span className="font-semibold text-white">F</span> for fullscreen ·{" "}
          <span className="font-semibold text-white">Esc</span> to cancel
        </div>
      ) : null}

      {notice ? (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 rounded-[8px] border border-amber-400/30 bg-[#16181F]/92 px-3.5 py-1.5 text-[12px] font-medium text-amber-200 shadow-lg backdrop-blur-md">
          {notice}
        </div>
      ) : null}

      {!dragOrigin ? (
        <div
          className="fixed z-20"
          style={{
            left: toolbarPosition.left,
            top: toolbarPosition.top,
            transform: toolbarPosition.transform,
          }}
        >
          <CaptureToolbar
            areaMode={areaMode}
            captureType={captureType}
            canCapture={canCapture}
            busy={busy}
            onAreaModeChange={(mode) => {
              setAreaMode(mode);
              setNotice(null);
            }}
            onCaptureTypeChange={(type) => {
              setCaptureType(type);
              setNotice(null);
            }}
            onConfirm={() => void handleConfirm()}
            onCancel={handleCancel}
          />
        </div>
      ) : null}
    </div>
  );
}
