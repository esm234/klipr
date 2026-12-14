import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import {
  formatBytes,
  formatDimensions,
  formatRelativeTime,
} from "@/lib/format";
import { toAssetUrl } from "@/lib/tauri";
import type { CaptureItem } from "@/types/capture";

interface MediaPreviewModalProps {
  item: CaptureItem;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (item: CaptureItem) => void;
  onCopy: (item: CaptureItem) => Promise<void>;
  onReveal: (item: CaptureItem) => Promise<void>;
  onDelete: (item: CaptureItem) => Promise<void>;
}

export function MediaPreviewModal({
  item,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onEdit,
  onCopy,
  onReveal,
  onDelete,
}: MediaPreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft" && hasPrev) onPrev();
      else if (event.key === "ArrowRight" && hasNext) onNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasNext, hasPrev, onClose, onNext, onPrev]);

  const mediaUrl = `${toAssetUrl(item.path)}?v=${item.createdAtMs}`;
  const dims = formatDimensions(item.width, item.height);

  const handleCopy = async () => {
    await onCopy(item);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleDelete = async () => {
    await onDelete(item);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <header
        className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#14161C]/90 px-5 py-3 text-white"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-semibold">
            {item.name}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-white/60">
            <span className="uppercase">{item.extension}</span>
            {dims ? (
              <>
                <span>·</span>
                <span>{dims}</span>
              </>
            ) : null}
            <span>·</span>
            <span>{formatBytes(item.sizeBytes)}</span>
            <span>·</span>
            <span>{formatRelativeTime(item.createdAtMs)}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {item.kind === "screenshot" ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#5865F2] px-3 text-[12.5px] font-semibold text-white transition hover:bg-[#4752C4]"
              >
                <Icon name="edit" size={14} />
                Edit
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-white/10 px-3 text-[12.5px] font-medium text-white transition hover:bg-white/18"
              >
                <Icon name={copied ? "check" : "copy"} size={14} />
                {copied ? "Copied" : "Copy image"}
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => void onReveal(item)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-white/10 px-3 text-[12.5px] font-medium text-white transition hover:bg-white/18"
          >
            <Icon name="folder-open" size={14} />
            Show in folder
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-red-500/20 px-3 text-[12.5px] font-medium text-red-300 transition hover:bg-red-500/35"
          >
            <Icon name="trash" size={14} />
            Delete
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-white/10 text-white transition hover:bg-white/20"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      </header>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-8"
        onClick={(event) => event.stopPropagation()}
      >
        {item.kind === "screenshot" ? (
          <img
            src={mediaUrl}
            alt={item.name}
            className="max-h-full max-w-full rounded-[10px] object-contain shadow-2xl"
          />
        ) : (
          <video
            key={item.path}
            src={mediaUrl}
            controls
            autoPlay
            className="max-h-full max-w-full rounded-[10px] bg-black shadow-2xl"
          />
        )}
      </div>
    </div>
  );
}
