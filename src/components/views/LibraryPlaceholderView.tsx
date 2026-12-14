import { Icon } from "@/components/icons/Icon";
import { PageHeader } from "@/components/layout/PageHeader";
import { KbdBadge } from "@/components/ui/KbdBadge";

interface LibraryPlaceholderViewProps {
  filter: "all" | "screenshots" | "recordings";
  captureShortcut: string;
}

const HEADER_COPY = {
  all: {
    icon: "grid" as const,
    title: "All captures",
    description:
      "Browse, preview, edit, copy, or delete your saved screenshots and recordings.",
  },
  screenshots: {
    icon: "image" as const,
    title: "Screenshots",
    description:
      "Still captures ready to annotate, copy to clipboard, or share.",
  },
  recordings: {
    icon: "video" as const,
    title: "Recordings",
    description: "Region and fullscreen MP4 screen recordings saved locally.",
  },
};

export function LibraryPlaceholderView({
  filter,
  captureShortcut,
}: LibraryPlaceholderViewProps) {
  const copy = HEADER_COPY[filter];

  return (
    <div>
      <PageHeader
        icon={copy.icon}
        title={copy.title}
        description={copy.description}
      />

      <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#EFEFF3] text-ink-muted">
          <Icon name={copy.icon} size={22} />
        </div>
        <h2 className="mt-4 text-[15px] font-semibold text-ink">
          No captures yet
        </h2>
        <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
          Your saved screenshots and screen recordings will appear here as soon
          as you take your first capture.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-[10px] border border-border bg-canvas px-3.5 py-2 text-[12.5px] text-ink-muted">
          <span>Shortcut</span>
          <KbdBadge shortcut={captureShortcut} size="sm" />
        </div>
      </div>
    </div>
  );
}
