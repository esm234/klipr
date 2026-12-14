import type { ReactNode } from "react";

interface SettingsCardProps {
  title: string;
  children: ReactNode;
}

export function SettingsCard({ title, children }: SettingsCardProps) {
  return (
    <section className="overflow-hidden rounded-[14px] border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.02)]">
      <header className="border-b border-[#ECECEF] bg-[#F3F3F6]/90 px-4 py-2.5">
        <h2 className="text-[12.5px] font-semibold tracking-[-0.005em] text-[#2B2E36]">
          {title}
        </h2>
      </header>
      <div className="divide-y divide-[#EFEFF2]">{children}</div>
    </section>
  );
}
