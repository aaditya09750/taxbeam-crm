"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib";

export type TooltipSide = "top" | "bottom" | "left" | "right";

interface TooltipProps {
  content?: string | null;
  side?: TooltipSide;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}

const subscribeNoop = () => () => {};

interface TooltipPos {
  top: number;
  left: number;
  resolvedSide: TooltipSide;
}

export function Tooltip({
  content,
  side = "top",
  disabled = false,
  className,
  style,
  children,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<TooltipPos>({ top: 0, left: 0, resolvedSide: side });
  const anchorRef = useRef<HTMLSpanElement>(null);
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const isDisabled = disabled || !content?.trim();

  const updateCoords = useCallback(() => {
    const el = anchorRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    let resolvedSide = side;
    if (side === "top" && rect.top < 44) resolvedSide = "bottom";
    if (side === "bottom" && window.innerHeight - rect.bottom < 44) resolvedSide = "top";
    if (side === "left" && rect.left < 140) resolvedSide = "right";
    if (side === "right" && window.innerWidth - rect.right < 140) resolvedSide = "left";

    const gap = 8;
    if (resolvedSide === "bottom") {
      setPos({ top: rect.bottom + gap, left: rect.left + rect.width / 2, resolvedSide });
    } else if (resolvedSide === "left") {
      setPos({ top: rect.top + rect.height / 2, left: rect.left - gap, resolvedSide });
    } else if (resolvedSide === "right") {
      setPos({ top: rect.top + rect.height / 2, left: rect.right + gap, resolvedSide });
    } else {
      setPos({ top: rect.top - gap, left: rect.left + rect.width / 2, resolvedSide: "top" });
    }
  }, [side]);

  useEffect(() => {
    if (!open || isDisabled) return;
    updateCoords();
    window.addEventListener("scroll", updateCoords, true);
    window.addEventListener("resize", updateCoords);
    return () => {
      window.removeEventListener("scroll", updateCoords, true);
      window.removeEventListener("resize", updateCoords);
    };
  }, [open, isDisabled, updateCoords]);

  const handleOpen = () => {
    if (isDisabled) return;
    updateCoords();
    setOpen(true);
  };

  if (isDisabled) {
    return <>{children}</>;
  }

  const transformClass =
    pos.resolvedSide === "bottom"
      ? "-translate-x-1/2"
      : pos.resolvedSide === "left"
        ? "-translate-x-full -translate-y-1/2"
        : pos.resolvedSide === "right"
          ? "-translate-y-1/2"
          : "-translate-x-1/2 -translate-y-full";

  return (
    <span
      ref={anchorRef}
      style={style}
      onMouseEnter={handleOpen}
      onMouseLeave={() => setOpen(false)}
      onFocus={handleOpen}
      onBlur={() => setOpen(false)}
      className={cn("inline-flex items-center", className)}
    >
      {children}
      {open &&
        mounted &&
        createPortal(
          <span
            role="tooltip"
            style={{ position: "fixed", top: pos.top, left: pos.left }}
            className={cn(
              "pointer-events-none z-[95] max-w-[240px] whitespace-nowrap rounded-xl border border-lime-ring/40 bg-ink/95 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-[var(--shadow-float)]",
              transformClass,
            )}
          >
            {content}
          </span>,
          document.body,
        )}
    </span>
  );
}
