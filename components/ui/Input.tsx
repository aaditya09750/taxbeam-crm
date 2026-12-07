import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, hasError = false, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full h-11 sm:h-12 rounded-[13px] border bg-surface px-4 text-sm text-ink placeholder:text-subtle transition-all",
      "focus-visible:outline-none focus-visible:border-lime-ring focus-visible:shadow-[var(--shadow-lime)]",
      hasError ? "border-danger" : "border-line-strong hover:border-forest/40",
      className,
    )}
    {...props}
  />
));

Input.displayName = "Input";
