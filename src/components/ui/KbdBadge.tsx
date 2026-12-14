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
    return (
      <span className="text-xs text-ink-subtle">Not set</span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      {parts.map((part, idx) => (
        <kbd
          key={`${part}-${idx}`}
          className={
            size === "sm"
              ? "inline-flex h-5 min-w-[22px] items-center justify-center rounded-[5px] border border-[#D8DAE2] bg-[#F4F5F8] px-1.5 font-sans text-[11px] font-semibold text-[#2B2E36] shadow-[0_1px_0_#D8DAE2]"
              : "inline-flex h-7 min-w-[30px] items-center justify-center rounded-[7px] border border-[#D8DAE2] bg-[#F4F5F8] px-2 font-sans text-[12px] font-semibold text-[#2B2E36] shadow-[0_1px_0_#D8DAE2]"
          }
        >
          {part}
        </kbd>
      ))}
    </span>
  );
}
