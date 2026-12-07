import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, rows = 3, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        "scrollbar-thin min-h-[88px] max-h-48 w-full resize-y rounded-[13px] border bg-surface px-4 py-3 text-sm text-ink placeholder:text-subtle transition-all",
        "focus-visible:outline-none focus-visible:border-lime-ring focus-visible:shadow-[var(--shadow-lime)]",
        hasError ? "border-danger" : "border-line-strong hover:border-forest/40",
        className,
      )}
      {...props}
    />
  ),
);

Textarea.displayName = "Textarea";
