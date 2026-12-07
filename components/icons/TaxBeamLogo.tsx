import { cn } from "@/lib";

interface TaxBeamLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
  className?: string;
}

export function TaxBeamLogo({ compact = false, darkSurface = false, className }: TaxBeamLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-2xl border transition-transform duration-300",
          darkSurface ? "border-lime/40 bg-lime text-ink" : "border-forest/15 bg-forest text-lime",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
          <path
            d="M5 7h14M12 7v11M7.5 13.5 12 18l4.5-4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span
            className={cn(
              "block text-base font-medium tracking-tight sm:text-lg",
              darkSurface ? "text-white" : "text-ink",
            )}
          >
            Tax Beam
          </span>
          <span
            className={cn(
              "block text-[10px] font-medium uppercase tracking-wider",
              darkSurface ? "text-lime" : "text-muted",
            )}
          >
            CRM Workspace
          </span>
        </div>
      )}
    </div>
  );
}
