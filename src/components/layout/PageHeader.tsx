import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";

interface PageHeaderProps {
  icon: IconName;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({
  icon,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[#E6E7EC]/80 bg-[#EFEFF3] text-ink">
          <Icon name={icon} size={20} />
        </div>
        <div>
          <h1 className="text-[19px] font-bold tracking-[-0.018em] text-ink">
            {title}
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
        </div>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
