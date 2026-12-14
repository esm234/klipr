import { memo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import {
  formatBytes,
  formatDimensions,
  formatRelativeTime,
} from "@/lib/format";
import { toAssetUrl } from "@/lib/tauri";
import type { CaptureItem } from "@/types/capture";

interface CaptureCardProps {
  item: CaptureItem;
  onPreview: (item: CaptureItem) => void;
  onEdit: (item: CaptureItem) => void;
  onCopy: (item: CaptureItem) => Promise<void>;
  onReveal: (item: CaptureItem) => Promise<void>;
  onDelete: (item: CaptureItem) => Promise<void>;
}

export const CaptureCard = memo(function CaptureCard({
  item,
  onPreview,
  onEdit,
  onCopy,
  onReveal,
  onDelete,
}: CaptureCardProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dims = formatDimensions(item.width, item.height);
  const previewSrc =
    item.kind === "screenshot"
      ? `${toAssetUrl(item.path)}?v=${item.createdAtMs}`
      : item.thumbnailPath
        ? `${toAssetUrl(item.thumbnailPath)}?v=${item.createdAtMs}`
        : null;

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    await onCopy(item);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleReveal = async (event: React.MouseEvent) => {
    event.stopPropagation();
    await onReveal(item);
  };

  const handleDelete = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    await onDelete(item);
  };

  return (
    <article
      onClick={() => onPreview(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPreview(item);
        }
      }}
      className="group overflow-hidden rounded-[13px] border border-border bg-surface transition-all [content-visibility:auto] [contain-intrinsic-size:auto_220px] hover:border-border-strong hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-subtle to-canvas text-ink-muted">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface/90 shadow-xs">
              <Icon name="play" size={18} />
            </div>
          </div>
        )}

        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-[6px] bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-white backdrop-blur-xs">
          {item.kind === "recording" ? (
            <Icon name="video" size={11} />
          ) : null}
          {item.extension}
        </span>

        <div className="absolute right-2 bottom-2 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          {item.kind === "screenshot" ? (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onEdit(item);
                }}
                title="Edit screenshot"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-black/70 text-white backdrop-blur-xs transition hover:bg-black/85"
              >
                <Icon name="edit" size={13} />
              </button>
              <button
                type="button"
                onClick={(event) => void handleCopy(event)}
                title="Copy image to clipboard"
                className="inline-flex h-7 items-center gap-1 rounded-[7px] bg-black/70 px-2 text-[11.5px] font-medium text-white backdrop-blur-xs transition hover:bg-black/85"
              >
                <Icon name={copied ? "check" : "copy"} size={13} />
                {copied ? "Copied" : null}
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={(event) => void handleReveal(event)}
            title="Show in folder"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-black/70 text-white backdrop-blur-xs transition hover:bg-black/85"
          >
            <Icon name="folder-open" size={13} />
          </button>

          <button
            type="button"
            onClick={(event) => void handleDelete(event)}
            title={confirmDelete ? "Click again to delete" : "Delete capture"}
            className={`inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-white backdrop-blur-xs transition ${
              confirmDelete
                ? "bg-red-600 hover:bg-red-700"
                : "bg-black/70 hover:bg-red-600/90"
            }`}
          >
            <Icon name="trash" size={13} />
            {confirmDelete ? "Confirm" : null}
          </button>
        </div>
      </div>

      <div className="px-3.5 py-2.5">
        <div
          className="truncate text-[13px] font-semibold text-ink"
          title={item.name}
        >
          {item.name}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-muted">
          {dims ? (
            <>
              <span>{dims}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{formatBytes(item.sizeBytes)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeTime(item.createdAtMs)}</span>
        </div>
      </div>
    </article>
  );
});
