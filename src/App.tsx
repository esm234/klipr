import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { getAppInfo } from "@/lib/tauri";
import type { AppInfo } from "@/types/app";

export default function App() {
  const [info, setInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    getAppInfo()
      .then(setInfo)
      .catch(() => {
        // Fallback when previewing outside Tauri runtime
        setInfo({ name: "Klipr", version: "0.1.0", platform: "web" });
      });
  }, []);

  return (
    <div className="flex h-full items-center justify-center bg-canvas p-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-subtle text-ink">
            <Icon name="camera" size={22} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-ink">
              {info?.name ?? "Klipr"}
            </h1>
            <p className="text-sm text-ink-muted">
              Fast, open-source screenshot &amp; screen recorder
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-2.5 text-xs text-ink-muted">
          <span>Workspace ready</span>
          <span className="font-mono text-ink">
            v{info?.version ?? "0.1.0"}
          </span>
        </div>
      </div>
    </div>
  );
}
