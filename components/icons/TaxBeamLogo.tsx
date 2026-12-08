import { cn } from "@/lib";

interface TaxBeamLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
  brandName?: string;
  brandSubtitle?: string;
  className?: string;
}

export function TaxBeamLogo({
  compact = false,
  darkSurface = false,
  brandName = "Tax Beam",
  brandSubtitle = "CRM Workspace",
  className,
}: TaxBeamLogoProps) {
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
            d="M12 3.25 19.5 7.5v9L12 20.75 4.5 16.5v-9L12 3.25Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
            opacity="0.48"
          />
          <path
            d="M7.5 9.25h9M12 9.25v8.25M8.5 15.25h7"
            stroke="currentColor"
            strokeWidth="2.05"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span
            className={cn(
              "block text-base font-medium tracking-tight sm:text-lg truncate max-w-[148px]",
              darkSurface ? "text-white" : "text-ink",
            )}
          >
            {brandName}
          </span>
          <span
            className={cn(
              "block text-[10px] font-medium uppercase tracking-wider truncate max-w-[148px]",
              darkSurface ? "text-lime" : "text-muted",
            )}
          >
            {brandSubtitle}
          </span>
        </div>
      )}
    </div>
  );
}
