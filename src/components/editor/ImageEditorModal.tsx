import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { copyEditedImage, saveEditedImage, toAssetUrl } from "@/lib/tauri";
import type { CaptureItem } from "@/types/capture";

type EditorTool = "arrow" | "rect" | "pen" | "text" | "blur" | "crop";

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

const TOOLS: readonly { id: EditorTool; label: string; icon: IconName }[] = [
  { id: "arrow", label: "Arrow", icon: "arrow-up-right" },
  { id: "rect", label: "Rectangle", icon: "frame" },
  { id: "pen", label: "Pen", icon: "pencil" },
  { id: "text", label: "Text", icon: "type" },
  { id: "blur", label: "Blur", icon: "blur" },
  { id: "crop", label: "Crop", icon: "crop" },
];

const COLORS = [
  "#EF4444",
  "#5865F2",
  "#10B981",
  "#F59E0B",
  "#FFFFFF",
  "#111318",
] as const;

const STROKE_SIZES = [2, 4, 7] as const;
const MAX_HISTORY = 25;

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

interface ImageEditorModalProps {
  item: CaptureItem;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ImageEditorModal({
  item,
  onClose,
  onSaved,
}: ImageEditorModalProps) {
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const startPointRef = useRef<Point | null>(null);
  const latestPointRef = useRef<Point | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const [tool, setTool] = useState<EditorTool>("arrow");
  const [color, setColor] = useState<string>("#EF4444");
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [historyMeta, setHistoryMeta] = useState({ idx: 0, len: 0 });
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [textDraft, setTextDraft] = useState<{
    canvasPoint: Point;
    cssPoint: Point;
    value: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearPreviewLayer = useCallback(() => {
    const preview = previewCanvasRef.current;
    if (!preview) return;
    const ctx = preview.getContext("2d");
    ctx?.clearRect(0, 0, preview.width, preview.height);
  }, []);

  const syncCanvasDimensions = useCallback((width: number, height: number) => {
    const base = baseCanvasRef.current;
    const preview = previewCanvasRef.current;
    if (base) {
      base.width = width;
      base.height = height;
    }
    if (preview) {
      preview.width = width;
      preview.height = height;
    }
  }, []);

  const pushSnapshot = useCallback((ctx: CanvasRenderingContext2D) => {
    const snap = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    const next = historyRef.current.slice(0, historyIdxRef.current + 1);
    next.push(snap);
    if (next.length > MAX_HISTORY) {
      next.shift();
    }
    historyRef.current = next;
    historyIdxRef.current = next.length - 1;
    setHistoryMeta({ idx: historyIdxRef.current, len: next.length });
  }, []);

  const restoreHistoryAt = useCallback(
    (targetIdx: number) => {
      const base = baseCanvasRef.current;
      const snap = historyRef.current[targetIdx];
      if (!base || !snap) return;
      syncCanvasDimensions(snap.width, snap.height);
      const ctx = base.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.putImageData(snap, 0, 0);
      clearPreviewLayer();
      historyIdxRef.current = targetIdx;
      setHistoryMeta({ idx: targetIdx, len: historyRef.current.length });
      setCropRect(null);
      setTextDraft(null);
    },
    [clearPreviewLayer, syncCanvasDimensions]
  );

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current > 0) {
      restoreHistoryAt(historyIdxRef.current - 1);
    }
  }, [restoreHistoryAt]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current < historyRef.current.length - 1) {
      restoreHistoryAt(historyIdxRef.current + 1);
    }
  }, [restoreHistoryAt]);

  useEffect(() => {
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
        syncCanvasDimensions(bitmap.width, bitmap.height);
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
        pushSnapshot(ctx);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [
    clearPreviewLayer,
    item.createdAtMs,
    item.path,
    pushSnapshot,
    syncCanvasDimensions,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (textDraft) return;
      if (event.key === "Escape") {
        if (cropRect) {
          clearPreviewLayer();
          setCropRect(null);
        } else {
          onClose();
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
  }, [
    clearPreviewLayer,
    cropRect,
    handleRedo,
    handleUndo,
    onClose,
    textDraft,
  ]);

  const getCanvasPoint = (event: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = baseCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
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
        cssPoint: {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        },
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
      const previewCtx = preview?.getContext("2d");
      if (!origin || !current || !preview || !previewCtx) return;

      previewCtx.clearRect(0, 0, preview.width, preview.height);

      if (tool === "arrow") {
        drawArrow(previewCtx, origin, current, color, strokeWidth);
      } else if (tool === "rect") {
        drawRect(previewCtx, origin, current, color, strokeWidth);
      } else if (tool === "blur") {
        const x = Math.min(origin.x, current.x);
        const y = Math.min(origin.y, current.y);
        const w = Math.abs(current.x - origin.x);
        const h = Math.abs(current.y - origin.y);
        previewCtx.save();
        previewCtx.fillStyle = "rgba(88, 101, 242, 0.16)";
        previewCtx.fillRect(x, y, w, h);
        previewCtx.setLineDash([6, 4]);
        previewCtx.strokeStyle = "rgba(255,255,255,0.9)";
        previewCtx.lineWidth = 1.5;
        previewCtx.strokeRect(x, y, w, h);
        previewCtx.restore();
      } else if (tool === "crop") {
        const x = Math.min(origin.x, current.x);
        const y = Math.min(origin.y, current.y);
        const w = Math.abs(current.x - origin.x);
        const h = Math.abs(current.y - origin.y);
        drawCropOverlay(previewCtx, x, y, w, h);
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
      if (w >= 4 && h >= 4) {
        applyPixelate(baseCtx, x, y, w, h, 14);
      } else {
        return;
      }
    }

    pushSnapshot(baseCtx);
  };

  const applyCrop = () => {
    const base = baseCanvasRef.current;
    const baseCtx = base?.getContext("2d", { willReadFrequently: true });
    if (!base || !baseCtx || !cropRect) return;

    const sx = Math.max(0, Math.floor(cropRect.x));
    const sy = Math.max(0, Math.floor(cropRect.y));
    const sw = Math.min(base.width - sx, Math.floor(cropRect.w));
    const sh = Math.min(base.height - sy, Math.floor(cropRect.h));
    if (sw < 8 || sh < 8) return;

    const croppedData = baseCtx.getImageData(sx, sy, sw, sh);
    syncCanvasDimensions(sw, sh);
    baseCtx.putImageData(croppedData, 0, 0);
    clearPreviewLayer();
    setCropRect(null);
    pushSnapshot(baseCtx);
  };

  const cancelCrop = () => {
    clearPreviewLayer();
    setCropRect(null);
  };

  const commitText = () => {
    if (!textDraft) return;
    const text = textDraft.value.trim();
    if (!text) {
      setTextDraft(null);
      return;
    }
    const base = baseCanvasRef.current;
    const ctx = base?.getContext("2d", { willReadFrequently: true });
    if (!base || !ctx) return;

    const fontSize = Math.max(18, strokeWidth * 6);
    ctx.save();
    ctx.font = `600 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textBaseline = "top";
    ctx.lineWidth = Math.max(3, fontSize * 0.12);
    ctx.strokeStyle =
      color === "#111318" ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.45)";
    ctx.strokeText(text, textDraft.canvasPoint.x, textDraft.canvasPoint.y);
    ctx.fillStyle = color;
    ctx.fillText(text, textDraft.canvasPoint.x, textDraft.canvasPoint.y);
    ctx.restore();

    setTextDraft(null);
    pushSnapshot(ctx);
  };

  const exportPngBytes = async (): Promise<Uint8Array> => {
    const base = baseCanvasRef.current;
    if (!base) throw new Error("Canvas is not ready");

    const blob = await new Promise<Blob>((resolve, reject) => {
      base.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode image"))),
        "image/png"
      );
    });
    const buffer = await blob.arrayBuffer();
    return new Uint8Array(buffer);
  };

  const handleSave = async (saveAsCopy: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const bytes = await exportPngBytes();
      await saveEditedImage(item.path, bytes, saveAsCopy);
      await onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    setError(null);
    try {
      const bytes = await exportPngBytes();
      await copyEditedImage(bytes);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#111216]/96 text-white backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${item.name}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#171920] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-[9px] bg-white/6 p-0.5">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (cropRect) cancelCrop();
                  setTextDraft(null);
                  setTool(t.id);
                }}
                title={t.label}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium transition ${
                  tool === t.id
                    ? "bg-white text-[#111318] shadow-xs"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <Icon name={t.icon} size={14} />
                <span className="hidden md:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="mx-1 h-5 w-px bg-white/12" />

          <div className="flex items-center gap-1.5">
            {COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Color ${swatch}`}
                className={`h-5 w-5 rounded-full border transition ${
                  color === swatch
                    ? "scale-110 border-white ring-2 ring-white/40"
                    : "border-white/25 hover:scale-105"
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>

          <div className="mx-1 h-5 w-px bg-white/12" />

          <div className="flex items-center gap-1">
            {STROKE_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setStrokeWidth(size)}
                title={`Stroke ${size}px`}
                className={`flex h-7 w-7 items-center justify-center rounded-[7px] transition ${
                  strokeWidth === size
                    ? "bg-white/18 text-white"
                    : "text-white/60 hover:bg-white/10"
                }`}
              >
                <span
                  className="rounded-full bg-current"
                  style={{ width: size + 3, height: size + 3 }}
                />
              </button>
            ))}
          </div>

          <div className="mx-1 h-5 w-px bg-white/12" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyMeta.idx <= 0}
            title="Undo (Ctrl+Z)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-white/80 transition hover:bg-white/10 disabled:opacity-35"
          >
            <Icon name="undo" size={15} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyMeta.idx >= historyMeta.len - 1}
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-white/80 transition hover:bg-white/10 disabled:opacity-35"
          >
            <Icon name="redo" size={15} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-white/10 px-3 text-[12.5px] font-medium text-white transition hover:bg-white/18"
          >
            <Icon name={copied ? "check" : "copy"} size={14} />
            {copied ? "Copied" : "Copy"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(true)}
            className="inline-flex h-8 items-center rounded-[8px] bg-white/10 px-3 text-[12.5px] font-medium text-white transition hover:bg-white/18 disabled:opacity-50"
          >
            Save copy
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#5865F2] px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-[#4752C4] disabled:opacity-50"
          >
            <Icon name="check" size={14} />
            {saving ? "Saving…" : "Save"}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-white/8 text-white/80 transition hover:bg-white/16 hover:text-white"
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      </header>

      {error ? (
        <div className="bg-red-500/20 px-4 py-2 text-center text-[12.5px] font-medium text-red-200">
          {error}
        </div>
      ) : null}

      {cropRect && cropRect.w >= 12 && cropRect.h >= 12 ? (
        <div className="flex items-center justify-center gap-2 border-b border-white/10 bg-[#1B1E27] px-4 py-2 text-[12.5px]">
          <span className="text-white/75">
            Crop {Math.round(cropRect.w)} × {Math.round(cropRect.h)}
          </span>
          <button
            type="button"
            onClick={applyCrop}
            className="rounded-[7px] bg-[#5865F2] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#4752C4]"
          >
            Apply crop
          </button>
          <button
            type="button"
            onClick={cancelCrop}
            className="rounded-[7px] bg-white/10 px-3 py-1 text-[12px] font-medium text-white hover:bg-white/18"
          >
            Cancel
          </button>
        </div>
      ) : null}

      <div className="relative flex flex-1 items-center justify-center overflow-auto p-6">
        <div className="relative inline-block">
          <canvas
            ref={baseCanvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className="block max-h-[calc(100vh-140px)] max-w-[calc(100vw-64px)] cursor-crosshair rounded-[8px] shadow-2xl"
          />
          <canvas
            ref={previewCanvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full rounded-[8px]"
          />

          {textDraft ? (
            <input
              type="text"
              autoFocus
              value={textDraft.value}
              onChange={(event) =>
                setTextDraft((prev) =>
                  prev ? { ...prev, value: event.target.value } : null
                )
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitText();
                } else if (event.key === "Escape") {
                  event.preventDefault();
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
              className="absolute min-w-[140px] rounded-[6px] border border-white/50 bg-black/60 px-2 py-1 text-[14px] font-semibold outline-none backdrop-blur-xs"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
