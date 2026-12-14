interface KbdBadgeProps {
  shortcut: string;
  size?: "sm" | "md";
}

export function KbdBadge({ shortcut, size = "md" }: KbdBadgeProps) {
  const parts = shortcut
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return <span className="text-xs text-ink-subtle">Not set</span>;
  }

  return (
    <span className="inline-flex items-center gap-1">
      {parts.map((part, idx) => (
        <kbd
          key={`${part}-${idx}`}
          className={
            size === "sm"
              ? "inline-flex h-5 min-w-[22px] items-center justify-center rounded-[5px] border border-kbd-border bg-kbd-bg px-1.5 font-sans text-[11px] font-semibold text-ink-secondary shadow-[0_1px_0_var(--klipr-kbd-border)]"
              : "inline-flex h-7 min-w-[30px] items-center justify-center rounded-[7px] border border-kbd-border bg-kbd-bg px-2 font-sans text-[12px] font-semibold text-ink-secondary shadow-[0_1px_0_var(--klipr-kbd-border)]"
          }
        >
          {part}
        </kbd>
      ))}
    </span>
  );
}
