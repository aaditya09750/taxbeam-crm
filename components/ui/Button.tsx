import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib";

type ButtonVariant = "lime" | "forest" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  lime: "bg-lime text-ink border border-lime-ring/40 hover:bg-lime-hover shadow-xs",
  forest: "bg-forest text-white border border-forest hover:bg-forest-soft shadow-xs",
  outline: "bg-surface text-ink border border-line-strong hover:border-lime-ring hover:bg-surface-hover",
  ghost: "bg-transparent text-ink-soft border border-transparent hover:bg-surface-muted hover:text-ink",
  danger: "bg-danger-soft text-danger border border-danger/20 hover:bg-danger hover:text-white",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 text-xs sm:min-h-9",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-sm",
};

export function Button({ variant = "lime", size = "md", className, type = "button", children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-200 disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
