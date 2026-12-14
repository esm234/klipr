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
}

export function Sidebar({ active, onSelect, captureShortcut }: SidebarProps) {
  return (
    <aside className="flex h-full w-[228px] shrink-0 flex-col border-r border-[#ECECEF] bg-sidebar px-3.5 py-5 select-none">
      <div className="mb-4 px-2">
        <div className="text-[16px] font-bold tracking-[-0.02em] text-ink">
          Klipr
        </div>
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
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-[7px] text-left text-[13px] transition-colors ${
                        isActive
                          ? "bg-[#ECECEF] font-semibold text-ink"
                          : "font-medium text-[#4A4E58] hover:bg-[#F2F2F5] hover:text-ink"
                      }`}
                    >
                      <Icon
                        name={item.icon}
                        size={16}
                        className={
                          isActive ? "text-ink" : "text-[#6D727F]"
                        }
                      />
                      <span>{item.label}</span>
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
