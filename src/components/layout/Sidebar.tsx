import { Icon, type IconName } from "@/components/icons/Icon";

export type NavSectionId =
  | "all-captures"
  | "screenshots"
  | "recordings"
  | "shortcuts"
  | "capture"
  | "storage"
  | "preferences"
  | "about";

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: IconName;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Library",
    items: [
      { id: "all-captures", label: "All captures", icon: "grid" },
      { id: "screenshots", label: "Screenshots", icon: "image" },
      { id: "recordings", label: "Recordings", icon: "video" },
    ],
  },
  {
    label: "Capture",
    items: [
      { id: "shortcuts", label: "Shortcuts", icon: "keyboard" },
      { id: "capture", label: "Capture & video", icon: "camera" },
    ],
  },
  {
    label: "App",
    items: [
      { id: "storage", label: "Storage", icon: "folder" },
      { id: "preferences", label: "Preferences", icon: "sliders" },
      { id: "about", label: "About", icon: "info" },
    ],
  },
];

interface SidebarProps {
  active: NavSectionId;
  onSelect: (id: NavSectionId) => void;
  captureShortcut: string;
  resolvedTheme: "light" | "dark";
  onToggleTheme: () => void;
  counts?: {
    all: number;
    screenshots: number;
    recordings: number;
  };
}

export function Sidebar({
  active,
  onSelect,
  captureShortcut,
  resolvedTheme,
  onToggleTheme,
  counts,
}: SidebarProps) {
  const getBadgeCount = (id: NavSectionId): number | null => {
    if (!counts) return null;
    if (id === "all-captures") return counts.all;
    if (id === "screenshots") return counts.screenshots;
    if (id === "recordings") return counts.recordings;
    return null;
  };

  return (
    <aside className="flex h-full w-[232px] shrink-0 flex-col border-r border-border bg-sidebar px-3.5 py-5 select-none">
      <div className="mb-4 flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <img
            src="/icon.png"
            alt=""
            className="h-5 w-5 rounded-[5px]"
          />
          <span className="text-[16px] font-bold tracking-[-0.02em] text-ink">
            Klipr
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          title={
            resolvedTheme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          aria-label={
            resolvedTheme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          className="flex h-7 w-7 items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-nav-hover hover:text-ink"
        >
          <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} size={15} />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-2.5 text-[11.5px] font-medium text-ink-subtle">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = active === item.id;
                const badgeCount = getBadgeCount(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-[7px] text-left text-[13px] transition-colors ${
                        isActive
                          ? "bg-nav-active font-semibold text-ink"
                          : "font-medium text-ink-secondary hover:bg-nav-hover hover:text-ink"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          name={item.icon}
                          size={16}
                          className={
                            isActive ? "text-ink" : "text-ink-muted"
                          }
                        />
                        <span>{item.label}</span>
                      </span>
                      {badgeCount !== null && badgeCount > 0 ? (
                        <span className="text-[11px] font-medium text-ink-subtle tabular-nums">
                          {badgeCount}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-4 px-2 pt-3 text-[11.5px] leading-[1.45] text-ink-subtle">
        Changes save as you make them. Press{" "}
        <span className="font-semibold text-ink-muted">{captureShortcut}</span>{" "}
        anytime to capture.
      </div>
    </aside>
  );
}
