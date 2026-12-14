import type { ReactNode } from "react";

interface SettingsCardProps {
  title: string;
  children: ReactNode;
}

export function SettingsCard({ title, children }: SettingsCardProps) {
  return (
    <section className="overflow-hidden rounded-[14px] border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <header className="border-b border-divider bg-card-header px-4 py-2.5">
        <h2 className="text-[12.5px] font-semibold tracking-[-0.005em] text-ink-secondary">
          {title}
        </h2>
      </header>
      <div className="divide-y divide-divider">{children}</div>
    </section>
  );
}
