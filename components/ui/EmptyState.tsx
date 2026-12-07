import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: IconName;
}

export function EmptyState({ title, description, action, icon = "inbox" }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-line-strong bg-surface p-8 text-center">
      <span className="grid size-12 place-items-center rounded-full border border-line-strong/80 bg-surface-muted/90 text-forest shadow-2xs">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="mt-3.5 text-base font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-xs sm:text-sm text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
