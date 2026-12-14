import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { PageHeader } from "@/components/layout/PageHeader";
import { CaptureCard } from "@/components/library/CaptureCard";
import { KbdBadge } from "@/components/ui/KbdBadge";
import { openCaptureOverlay, openSaveDirectory } from "@/lib/tauri";
import type { CaptureItem, LibraryFilter } from "@/types/capture";

const MediaPreviewModal = lazy(() =>
  import("@/components/library/MediaPreviewModal").then((m) => ({
    default: m.MediaPreviewModal,
  }))
);

const ImageEditorModal = lazy(() =>
  import("@/components/editor/ImageEditorModal").then((m) => ({
    default: m.ImageEditorModal,
  }))
);

interface LibraryViewProps {
  filter: LibraryFilter;
  captures: CaptureItem[];
  loading: boolean;
  error: string | null;
  captureShortcut: string;
  onRefresh: () => Promise<void>;
  onCopy: (path: string) => Promise<void>;
  onReveal: (path: string) => Promise<void>;
  onDelete: (path: string) => Promise<void>;
}

const HEADER_COPY = {
  all: {
    icon: "grid" as const,
    title: "All captures",
    description:
      "Browse, preview, copy, or delete your saved screenshots and recordings.",
  },
  screenshots: {
    icon: "image" as const,
    title: "Screenshots",
    description:
      "Still captures ready to preview, annotate, or copy to your clipboard.",
  },
  recordings: {
    icon: "video" as const,
    title: "Recordings",
    description: "Region and fullscreen video recordings saved locally.",
  },
};

export function LibraryView({
  filter,
  captures,
  loading,
  error,
  captureShortcut,
  onRefresh,
  onCopy,
  onReveal,
  onDelete,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<CaptureItem | null>(null);

  const copy = HEADER_COPY[filter];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return captures.filter((item) => {
      if (filter === "screenshots" && item.kind !== "screenshot") return false;
      if (filter === "recordings" && item.kind !== "recording") return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [captures, filter, query]);

  const previewIndex = previewId
    ? filtered.findIndex((item) => item.id === previewId)
    : -1;
  const activePreview = previewIndex >= 0 ? filtered[previewIndex] : null;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const handlePreview = useCallback((selected: CaptureItem) => {
    setPreviewId(selected.id);
  }, []);

  const handleEdit = useCallback((selected: CaptureItem) => {
    setPreviewId(null);
    setEditingItem(selected);
  }, []);

  const handleCopyItem = useCallback(
    (selected: CaptureItem) => onCopy(selected.path),
    [onCopy]
  );

  const handleRevealItem = useCallback(
    (selected: CaptureItem) => onReveal(selected.path),
    [onReveal]
  );

  const handleDeleteItem = useCallback(
    (selected: CaptureItem) => onDelete(selected.path),
    [onDelete]
  );

  return (
    <div>
      <PageHeader
        icon={copy.icon}
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              title="Refresh library"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-border bg-surface text-ink-muted transition hover:bg-surface-subtle hover:text-ink disabled:opacity-50"
            >
              <Icon
                name="refresh"
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
            <button
              type="button"
              onClick={() => void openSaveDirectory()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-3 text-[12.5px] font-medium text-ink transition hover:bg-surface-subtle"
            >
              <Icon name="folder-open" size={14} />
              Open folder
            </button>
            <button
              type="button"
              onClick={() => void openCaptureOverlay(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-accent px-3 text-[12.5px] font-semibold text-white transition hover:bg-accent-hover"
            >
              <Icon name="camera" size={14} />
              New capture
            </button>
          </div>
        }
      />

      {error ? (
        <div className="mb-4 rounded-[10px] border border-danger-border bg-danger-bg px-4 py-2.5 text-[12.5px] font-medium text-danger">
          {error}
        </div>
      ) : null}

      {captures.length > 0 ? (
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="relative max-w-xs flex-1">
            <Icon
              name="search"
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search captures…"
              className="h-9 w-full rounded-[9px] border border-border bg-surface pr-3 pl-9 text-[13px] text-ink outline-none transition placeholder:text-ink-subtle focus:border-accent"
            />
          </div>
          <span className="text-[12px] font-medium text-ink-subtle tabular-nums">
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
          </span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <div
              key={key}
              className="h-48 animate-pulse rounded-[13px] border border-border bg-surface-subtle"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-surface-subtle text-ink-muted">
            <Icon name={copy.icon} size={22} />
          </div>
          <h2 className="mt-4 text-[15px] font-semibold text-ink">
            {query.trim() ? "No matching captures" : "No captures yet"}
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
            {query.trim()
              ? `Nothing matched "${query.trim()}". Try clearing your search filter.`
              : "Screenshots and recordings saved in your Klipr folder will appear here automatically."}
          </p>
          {!query.trim() ? (
            <div className="mt-4 inline-flex items-center gap-2 rounded-[10px] border border-border bg-canvas px-3.5 py-2 text-[12.5px] text-ink-muted">
              <span>Capture shortcut</span>
              <KbdBadge shortcut={captureShortcut} size="sm" />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <CaptureCard
              key={item.id}
              item={item}
              onPreview={handlePreview}
              onEdit={handleEdit}
              onCopy={handleCopyItem}
              onReveal={handleRevealItem}
              onDelete={handleDeleteItem}
            />
          ))}
        </div>
      )}

      <Suspense fallback={null}>
        {activePreview ? (
          <MediaPreviewModal
            item={activePreview}
            hasPrev={previewIndex > 0}
            hasNext={previewIndex < filtered.length - 1}
            onClose={() => setPreviewId(null)}
            onPrev={() => setPreviewId(filtered[previewIndex - 1].id)}
            onNext={() => setPreviewId(filtered[previewIndex + 1].id)}
            onEdit={handleEdit}
            onCopy={handleCopyItem}
            onReveal={handleRevealItem}
            onDelete={handleDeleteItem}
          />
        ) : null}

        {editingItem ? (
          <ImageEditorModal
            item={editingItem}
            onClose={() => setEditingItem(null)}
            onSaved={onRefresh}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
