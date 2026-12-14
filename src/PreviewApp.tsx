import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { formatBytes, formatDimensions } from "@/lib/format";
import {
  closePreviewWindow,
  copyEditedImage,
  deleteCapture,
  getPreviewCapture,
  openMainWindow,
  revealCapture,
  saveEditedImage,
  toAssetUrl,
} from "@/lib/tauri";
import type { CaptureItem } from "@/types/capture";

type QuickTool = "rect" | "arrow" | "pen" | "text" | "blur" | "crop";

interface Point {
  x: number;
  y: number;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const TOOLS: readonly { id: QuickTool; label: string; icon: IconName }[] = [
  { id: "rect", label: "Rectangle", icon: "frame" },
  { id: "arrow", label: "Arrow", icon: "arrow-up-right" },
  { id: "pen", label: "Pen", icon: "pencil" },
  { id: "text", label: "Text", icon: "type" },
  { id: "blur", label: "Blur", icon: "blur" },
  { id: "crop", label: "Crop", icon: "crop" },
];

const COLORS = ["#EF4444", "#5865F2", "#10B981", "#F59E0B", "#FFFFFF"] as const;
const MAX_HISTORY = 20;

function drawArrow(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  color: string,
  width: number
) {
  const headLen = Math.max(14, width * 4.2);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(
    to.x - headLen * 0.72 * Math.cos(angle),
    to.y - headLen * 0.72 * Math.sin(angle)
  );
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - headLen * Math.cos(angle - Math.PI / 6),
    to.y - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    to.x - headLen * Math.cos(angle + Math.PI / 6),
    to.y - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRect(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  color: string,
  width: number
) {
  const x = Math.min(from.x, to.x);
  const y = Math.min(from.y, to.y);
  const w = Math.abs(to.x - from.x);
  const h = Math.abs(to.y - from.y);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawCropOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(0, 0, ctx.canvas.width, y);
  ctx.fillRect(0, y + h, ctx.canvas.width, ctx.canvas.height - (y + h));
  ctx.fillRect(0, y, x, h);
  ctx.fillRect(x + w, y, ctx.canvas.width - (x + w), h);
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function applyPixelate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  blockSize = 14
) {
  const sx = Math.max(0, Math.floor(x));
  const sy = Math.max(0, Math.floor(y));
  const sw = Math.min(ctx.canvas.width - sx, Math.floor(w));
  const sh = Math.min(ctx.canvas.height - sy, Math.floor(h));
  if (sw < 2 || sh < 2) return;

  const imgData = ctx.getImageData(sx, sy, sw, sh);
  const data = imgData.data;

  for (let by = 0; by < sh; by += blockSize) {
    for (let bx = 0; bx < sw; bx += blockSize) {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      const maxY = Math.min(by + blockSize, sh);
      const maxX = Math.min(bx + blockSize, sw);
      for (let py = by; py < maxY; py++) {
        for (let px = bx; px < maxX; px++) {
          const idx = (py * sw + px) * 4;
          r += data[idx];
          g += data[idx + 1];
          b += data[idx + 2];
          count += 1;
        }
      }
      const avgR = Math.round(r / count);
      const avgG = Math.round(g / count);
      const avgB = Math.round(b / count);
      for (let py = by; py < maxY; py++) {
        for (let px = bx; px < maxX; px++) {
          const idx = (py * sw + px) * 4;
          data[idx] = avgR;
          data[idx + 1] = avgG;
          data[idx + 2] = avgB;
        }
      }
    }
  }
  ctx.putImageData(imgData, sx, sy);
}

export default function PreviewApp() {
  const [item, setItem] = useState<CaptureItem | null>(null);
  const [tool, setTool] = useState<QuickTool>("arrow");
  const [color, setColor] = useState<string>("#EF4444");
  const [historyMeta, setHistoryMeta] = useState({ idx: 0, len: 0 });
  const [dirty, setDirty] = useState(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [textDraft, setTextDraft] = useState<{
    canvasPoint: Point;
    cssPoint: Point;
    value: string;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const startPointRef = useRef<Point | null>(null);
  const latestPointRef = useRef<Point | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const strokeWidth = 4;

  const flashStatus = useCallback((message: string) => {
    setStatusMsg(message);
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr === message ? null : curr));
    }, 1800);
  }, []);

  const clearPreviewLayer = useCallback(() => {
    const preview = previewCanvasRef.current;
    if (!preview) return;
    const ctx = preview.getContext("2d");
    ctx?.clearRect(0, 0, preview.width, preview.height);
  }, []);

  const syncCanvasSize = useCallback((width: number, height: number) => {
    if (baseCanvasRef.current) {
      baseCanvasRef.current.width = width;
      baseCanvasRef.current.height = height;
    }
    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = width;
      previewCanvasRef.current.height = height;
    }
  }, []);

  const pushSnapshot = useCallback(
    (ctx: CanvasRenderingContext2D, markDirty = true) => {
      const snap = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
      const next = historyRef.current.slice(0, historyIdxRef.current + 1);
      next.push(snap);
      if (next.length > MAX_HISTORY) next.shift();
      historyRef.current = next;
      historyIdxRef.current = next.length - 1;
      setHistoryMeta({ idx: historyIdxRef.current, len: next.length });
      if (markDirty) setDirty(true);
    },
    []
  );

  const restoreAt = useCallback(
    (targetIdx: number) => {
      const base = baseCanvasRef.current;
      const snap = historyRef.current[targetIdx];
      if (!base || !snap) return;
      syncCanvasSize(snap.width, snap.height);
      const ctx = base.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.putImageData(snap, 0, 0);
      clearPreviewLayer();
      historyIdxRef.current = targetIdx;
      setHistoryMeta({ idx: targetIdx, len: historyRef.current.length });
      setDirty(targetIdx > 0);
      setCropRect(null);
      setTextDraft(null);
    },
    [clearPreviewLayer, syncCanvasSize]
  );

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current > 0) restoreAt(historyIdxRef.current - 1);
  }, [restoreAt]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current < historyRef.current.length - 1) {
      restoreAt(historyIdxRef.current + 1);
    }
  }, [restoreAt]);

  useEffect(() => {
    let disposed = false;

    getPreviewCapture()
      .then((loaded) => {
        if (!disposed && loaded) setItem(loaded);
      })
      .catch(() => {});

    if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) {
      return;
    }

    let unlisten: (() => void) | null = null;
    listen<CaptureItem>("preview-capture-ready", (event) => {
      if (!disposed) {
        setItem(event.payload);
        setDirty(false);
        setCropRect(null);
        setTextDraft(null);
        setStatusMsg(null);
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

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    const url = `${toAssetUrl(item.path)}?v=${item.createdAtMs}`;

    fetch(url)
      .then((res) => res.blob())
      .then((blob) => createImageBitmap(blob))
      .then((bitmap) => {
        if (cancelled) {
          bitmap.close();
          return;
        }
        const base = baseCanvasRef.current;
        if (!base) {
          bitmap.close();
          return;
        }
        syncCanvasSize(bitmap.width, bitmap.height);
        const ctx = base.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          bitmap.close();
          return;
        }
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        clearPreviewLayer();
        historyRef.current = [];
        historyIdxRef.current = -1;
        pushSnapshot(ctx, false);
        setDirty(false);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [clearPreviewLayer, item, pushSnapshot, syncCanvasSize]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (textDraft) return;
      if (event.key === "Escape") {
        if (cropRect) {
          clearPreviewLayer();
          setCropRect(null);
        } else {
          void closePreviewWindow();
        }
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "z"
      ) {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "y"
      ) {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearPreviewLayer, cropRect, handleRedo, handleUndo, textDraft]);

  const getCanvasPoint = (event: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = baseCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    const base = baseCanvasRef.current;
    const baseCtx = base?.getContext("2d", { willReadFrequently: true });
    if (!base || !baseCtx) return;

    const pt = getCanvasPoint(event);
    if (tool === "text") {
      const rect = base.getBoundingClientRect();
      setTextDraft({
        canvasPoint: pt,
        cssPoint: { x: event.clientX - rect.left, y: event.clientY - rect.top },
        value: "",
      });
      return;
    }

    startPointRef.current = pt;
    latestPointRef.current = pt;
    clearPreviewLayer();

    if (tool === "pen") {
      baseCtx.save();
      baseCtx.strokeStyle = color;
      baseCtx.lineWidth = strokeWidth;
      baseCtx.lineCap = "round";
      baseCtx.lineJoin = "round";
      baseCtx.beginPath();
      baseCtx.moveTo(pt.x, pt.y);
      baseCtx.restore();
    } else if (tool === "crop") {
      setCropRect(null);
    }
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!startPointRef.current) return;
    const pt = getCanvasPoint(event);

    if (tool === "pen") {
      const baseCtx = baseCanvasRef.current?.getContext("2d", {
        willReadFrequently: true,
      });
      if (!baseCtx) return;
      const prev = startPointRef.current;
      baseCtx.save();
      baseCtx.strokeStyle = color;
      baseCtx.lineWidth = strokeWidth;
      baseCtx.lineCap = "round";
      baseCtx.lineJoin = "round";
      baseCtx.beginPath();
      baseCtx.moveTo(prev.x, prev.y);
      baseCtx.lineTo(pt.x, pt.y);
      baseCtx.stroke();
      baseCtx.restore();
      startPointRef.current = pt;
      return;
    }

    latestPointRef.current = pt;
    if (rafIdRef.current !== null) return;

    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const origin = startPointRef.current;
      const current = latestPointRef.current;
      const preview = previewCanvasRef.current;
      const ctx = preview?.getContext("2d");
      if (!origin || !current || !preview || !ctx) return;

      ctx.clearRect(0, 0, preview.width, preview.height);

      if (tool === "arrow") {
        drawArrow(ctx, origin, current, color, strokeWidth);
      } else if (tool === "rect") {
        drawRect(ctx, origin, current, color, strokeWidth);
      } else if (tool === "blur") {
        const x = Math.min(origin.x, current.x);
        const y = Math.min(origin.y, current.y);
        const w = Math.abs(current.x - origin.x);
        const h = Math.abs(current.y - origin.y);
        ctx.save();
        ctx.fillStyle = "rgba(88, 101, 242, 0.16)";
        ctx.fillRect(x, y, w, h);
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
      } else if (tool === "crop") {
        drawCropOverlay(
          ctx,
          Math.min(origin.x, current.x),
          Math.min(origin.y, current.y),
          Math.abs(current.x - origin.x),
          Math.abs(current.y - origin.y)
        );
      }
    });
  };

  const handleMouseUp = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!startPointRef.current) return;
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const base = baseCanvasRef.current;
    const baseCtx = base?.getContext("2d", { willReadFrequently: true });
    const origin = startPointRef.current;
    const pt = getCanvasPoint(event);
    startPointRef.current = null;
    latestPointRef.current = null;

    if (!base || !baseCtx) return;

    if (tool === "crop") {
      const x = Math.min(origin.x, pt.x);
      const y = Math.min(origin.y, pt.y);
      const w = Math.abs(pt.x - origin.x);
      const h = Math.abs(pt.y - origin.y);
      if (w >= 12 && h >= 12) {
        const previewCtx = previewCanvasRef.current?.getContext("2d");
        if (previewCtx) {
          previewCtx.clearRect(0, 0, base.width, base.height);
          drawCropOverlay(previewCtx, x, y, w, h);
        }
        setCropRect({ x, y, w, h });
      } else {
        clearPreviewLayer();
        setCropRect(null);
      }
      return;
    }

    clearPreviewLayer();

    if (tool === "arrow") {
      drawArrow(baseCtx, origin, pt, color, strokeWidth);
    } else if (tool === "rect") {
      drawRect(baseCtx, origin, pt, color, strokeWidth);
    } else if (tool === "blur") {
      const x = Math.min(origin.x, pt.x);
      const y = Math.min(origin.y, pt.y);
      const w = Math.abs(pt.x - origin.x);
      const h = Math.abs(pt.y - origin.y);
      if (w >= 4 && h >= 4) applyPixelate(baseCtx, x, y, w, h, 14);
      else return;
    }

    pushSnapshot(baseCtx);
  };

  const applyCrop = () => {
    const base = baseCanvasRef.current;
    const ctx = base?.getContext("2d", { willReadFrequently: true });
    if (!base || !ctx || !cropRect) return;
    const sx = Math.max(0, Math.floor(cropRect.x));
    const sy = Math.max(0, Math.floor(cropRect.y));
    const sw = Math.min(base.width - sx, Math.floor(cropRect.w));
    const sh = Math.min(base.height - sy, Math.floor(cropRect.h));
    if (sw < 8 || sh < 8) return;
    const data = ctx.getImageData(sx, sy, sw, sh);
    syncCanvasSize(sw, sh);
    ctx.putImageData(data, 0, 0);
    clearPreviewLayer();
    setCropRect(null);
    pushSnapshot(ctx);
  };

  const commitText = () => {
    if (!textDraft) return;
    const value = textDraft.value.trim();
    if (!value) {
      setTextDraft(null);
      return;
    }
    const base = baseCanvasRef.current;
    const ctx = base?.getContext("2d", { willReadFrequently: true });
    if (!base || !ctx) return;

    ctx.save();
    ctx.font = `600 22px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textBaseline = "top";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.strokeText(value, textDraft.canvasPoint.x, textDraft.canvasPoint.y);
    ctx.fillStyle = color;
    ctx.fillText(value, textDraft.canvasPoint.x, textDraft.canvasPoint.y);
    ctx.restore();
    setTextDraft(null);
    pushSnapshot(ctx);
  };

  const exportBytes = async (): Promise<Uint8Array> => {
    const base = baseCanvasRef.current;
    if (!base) throw new Error("Canvas not ready");
    const blob = await new Promise<Blob>((resolve, reject) => {
      base.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Encode failed"))),
        "image/png"
      );
    });
    return new Uint8Array(await blob.arrayBuffer());
  };

  const handleCopy = async () => {
    try {
      const bytes = await exportBytes();
      await copyEditedImage(bytes);
      flashStatus("Copied to clipboard");
    } catch {
      flashStatus("Copy failed");
    }
  };

  const handleSave = async () => {
    if (!item) return;
    setSaving(true);
    try {
      const bytes = await exportBytes();
      const updated = await saveEditedImage(item.path, bytes, false);
      if (updated) setItem(updated);
      setDirty(false);
      flashStatus("Saved");
    } catch {
      flashStatus("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    await deleteCapture(item.path);
    await closePreviewWindow();
  };

  const handleDragStart = (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    if ("__TAURI_INTERNALS__" in window) {
      void getCurrentWindow().startDragging();
    }
  };

  const dims = item ? formatDimensions(item.width, item.height) : null;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden rounded-[14px] border border-white/14 bg-[#14161D] text-white">
      <header
        onMouseDown={handleDragStart}
        className="flex h-11 shrink-0 cursor-grab items-center justify-between border-b border-white/10 bg-[#1B1E27] px-3.5 active:cursor-grabbing"
      >
        <div className="pointer-events-none flex items-center gap-2">
          <img src="/icon.png" alt="" className="h-5 w-5 rounded-[5px]" />
          <span className="text-[13px] font-semibold tracking-tight text-white">
            Klipr Preview
          </span>
          {statusMsg ? (
            <span className="ml-2 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              {statusMsg}
            </span>
          ) : dirty ? (
            <span className="ml-2 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
              Edited
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {cropRect && cropRect.w >= 12 && cropRect.h >= 12 ? (
            <>
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={applyCrop}
                className="h-7 cursor-pointer rounded-[7px] bg-[#5865F2] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#4752C4]"
              >
                Apply crop
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => {
                  clearPreviewLayer();
                  setCropRect(null);
                }}
                className="h-7 cursor-pointer rounded-[7px] bg-white/10 px-2.5 text-[11.5px] text-white/80 hover:bg-white/16"
              >
                Cancel
              </button>
            </>
          ) : null}

          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => void closePreviewWindow()}
            title="Close (Esc)"
            aria-label="Close preview"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] text-white/70 transition hover:bg-white/12 hover:text-white"
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <aside className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-white/8 bg-[#181B23] py-2.5">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (cropRect) {
                  clearPreviewLayer();
                  setCropRect(null);
                }
                setTextDraft(null);
                setTool(t.id);
              }}
              title={t.label}
              className={`flex h-8 w-8 items-center justify-center rounded-[8px] transition ${
                tool === t.id
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon name={t.icon} size={15} />
            </button>
          ))}

          <div className="my-1 h-px w-6 bg-white/10" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyMeta.idx <= 0}
            title="Undo (Ctrl+Z)"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <Icon name="undo" size={15} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyMeta.idx >= historyMeta.len - 1}
            title="Redo (Ctrl+Shift+Z)"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <Icon name="redo" size={15} />
          </button>

          <div className="my-1 h-px w-6 bg-white/10" />

          <div className="flex flex-col items-center gap-1.5 pt-0.5">
            {COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Color ${swatch}`}
                className={`h-4 w-4 rounded-full border transition ${
                  color === swatch
                    ? "scale-115 border-white ring-2 ring-white/35"
                    : "border-white/25 hover:scale-105"
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>
        </aside>

        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#111319] p-5">
          <div className="relative inline-block">
            <canvas
              ref={baseCanvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className="block max-h-[calc(100vh-140px)] max-w-[calc(100vw-110px)] cursor-crosshair rounded-[6px] shadow-2xl"
            />
            <canvas
              ref={previewCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full rounded-[6px]"
            />

            {textDraft ? (
              <input
                type="text"
                autoFocus
                value={textDraft.value}
                onChange={(e) =>
                  setTextDraft((prev) =>
                    prev ? { ...prev, value: e.target.value } : null
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitText();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setTextDraft(null);
                  }
                }}
                onBlur={commitText}
                placeholder="Type label…"
                style={{
                  left: textDraft.cssPoint.x,
                  top: textDraft.cssPoint.y,
                  color,
                }}
                className="absolute min-w-[130px] rounded-[6px] border border-white/50 bg-black/65 px-2 py-1 text-[13px] font-semibold outline-none"
              />
            ) : null}
          </div>
        </div>
      </div>

      <footer className="flex h-12 shrink-0 items-center justify-between border-t border-white/10 bg-[#1B1E27] px-3.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#5865F2] px-3 text-[12px] font-semibold text-white transition hover:bg-[#4752C4]"
          >
            <Icon name="copy" size={14} />
            Copy
          </button>

          <button
            type="button"
            disabled={saving || !dirty}
            onClick={() => void handleSave()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-white/10 px-3 text-[12px] font-medium text-white transition hover:bg-white/18 disabled:opacity-40"
          >
            <Icon name="download" size={14} />
            {saving ? "Saving…" : "Save edits"}
          </button>

          <button
            type="button"
            onClick={() => item && void revealCapture(item.path)}
            title="Show in folder"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-white/8 text-white/80 transition hover:bg-white/16 hover:text-white"
          >
            <Icon name="folder-open" size={14} />
          </button>

          <button
            type="button"
            onClick={() => {
              void openMainWindow("all-captures");
              void closePreviewWindow();
            }}
            title="Open in Library"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-white/8 text-white/80 transition hover:bg-white/16 hover:text-white"
          >
            <Icon name="grid" size={14} />
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            title="Delete capture"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-red-500/15 text-red-300 transition hover:bg-red-500/30"
          >
            <Icon name="trash" size={14} />
          </button>
        </div>

        {item ? (
          <div className="flex items-center gap-2 text-[11.5px] text-white/60">
            <span className="max-w-[220px] truncate font-medium text-white/85">
              {item.name}
            </span>
            {dims ? (
              <>
                <span>·</span>
                <span>{dims}</span>
              </>
            ) : null}
            <span>·</span>
            <span>{formatBytes(item.sizeBytes)}</span>
          </div>
        ) : null}
      </footer>
    </div>
  );
}
