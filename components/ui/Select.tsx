"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib";
import type { SelectOption } from "@/types";
import { Icon } from "./Icon";

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  pill?: boolean;
  size?: "sm" | "md";
  menuPlacement?: "auto" | "top" | "bottom";
  hasError?: boolean;
  ariaLabel?: string;
}

const subscribeNoop = () => () => {};

interface MenuCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = "Select...",
  className,
  pill = false,
  size = "md",
  menuPlacement = "auto",
  hasError = false,
  ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords>({ left: 0, width: 160, top: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openAbove =
      menuPlacement === "top" ||
      (menuPlacement === "auto" && spaceBelow < 236 && spaceAbove > spaceBelow);

    const width = Math.max(rect.width, 132);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setCoords(
      openAbove
        ? { left, width, bottom: window.innerHeight - rect.top + 6 }
        : { left, width, top: rect.bottom + 6 },
    );
  }, [menuPlacement]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const selected = options.find((opt) => opt.value === value);

  const handleToggle = () => {
    if (!open) updatePosition();
    setOpen((prev) => !prev);
  };

  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex w-full items-center justify-between gap-2 border bg-surface text-left text-ink transition-all hover:border-lime-ring",
          size === "sm" ? "h-9 px-3 text-xs" : "h-11 sm:h-12 px-4 text-sm",
          pill ? "rounded-full" : size === "sm" ? "rounded-[12px]" : "rounded-[13px]",
          hasError ? "border-danger" : "border-line-strong",
          open && "border-lime-ring shadow-[var(--shadow-lime)]",
        )}
      >
        <span className={cn("truncate", !selected && "text-subtle")}>{selected?.label ?? placeholder}</span>
        <Icon
          name="chevron-down"
          size={size === "sm" ? 14 : 16}
          className={cn("text-muted transition-transform duration-200", open && "rotate-180 text-forest")}
        />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
            }}
            className="z-[90] overflow-hidden rounded-[16px] border border-line-strong bg-surface p-1.5 shadow-[var(--shadow-float)]"
          >
            <div role="listbox" className="scrollbar-thin overscroll-contain max-h-56 overflow-y-auto pr-0.5">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left transition-colors",
                      size === "sm" ? "py-2 text-xs" : "py-2.5 text-sm",
                      active ? "bg-lime-tint font-medium text-forest" : "text-ink-soft hover:bg-surface-muted",
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && <Icon name="check" size={size === "sm" ? 13 : 15} className="text-forest" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
