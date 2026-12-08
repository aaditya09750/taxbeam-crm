"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  cn,
  formatLocalDateTimeValue,
  formatPickerTriggerLabel,
  generateTimeSlots,
  getCalendarMonthGrid,
  isDayBeforeToday,
  isSameCalendarDay,
  parseDateTimeValue,
} from "@/lib";
import { Icon } from "./Icon";

interface DateTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  mode?: "datetime" | "date";
  minToday?: boolean;
  hasError?: boolean;
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const TIME_SLOTS = generateTimeSlots(30);

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Select date & time...",
  mode = "datetime",
  minToday = false,
  hasError = false,
  className,
}: DateTimePickerProps) {
  const parsedValue = useMemo(() => parseDateTimeValue(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => (parsedValue ?? new Date()).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (parsedValue ?? new Date()).getMonth());
  const [coords, setCoords] = useState<{ top: number; left: number; isDesktop: boolean }>({
    top: 0,
    left: 0,
    isDesktop: true,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedDate = parsedValue ?? new Date();
  const activeTimeKey = `${String(selectedDate.getHours()).padStart(2, "0")}:${String(
    Math.floor(selectedDate.getMinutes() / 30) * 30,
  ).padStart(2, "0")}`;

  const updatePopoverPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const isDesktop = window.innerWidth >= 640;
    const rect = el.getBoundingClientRect();
    const popoverWidth = mode === "datetime" ? 416 : 300;
    const popoverHeight = 365;
    const margin = 12;
    const maxLeft = Math.max(margin, window.innerWidth - popoverWidth - margin);
    const left = Math.min(Math.max(margin, rect.left), maxLeft);
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceBelow < popoverHeight && rect.top > spaceBelow;
    const top = placeAbove ? Math.max(margin, rect.top - popoverHeight - 8) : rect.bottom + 8;
    setCoords({ top, left, isDesktop });
  }, [mode]);

  useEffect(() => {
    if (!open) return;
    updatePopoverPosition();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updatePopoverPosition]);

  const calendarCells = useMemo(() => getCalendarMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthLabel = useMemo(
    () => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(viewYear, viewMonth, 1)),
    [viewYear, viewMonth],
  );

  const commitDate = (next: Date) => {
    onChange(formatLocalDateTimeValue(next, mode));
  };

  const handleSelectDay = (dayDate: Date) => {
    const base = parsedValue ? new Date(parsedValue) : new Date();
    if (!parsedValue) {
      base.setHours(10, 0, 0, 0);
    }
    base.setFullYear(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
    commitDate(base);
    if (mode === "date") {
      setOpen(false);
    }
  };

  const handleSelectTime = (hour: number, minute: number) => {
    const base = parsedValue ? new Date(parsedValue) : new Date();
    base.setHours(hour, minute, 0, 0);
    commitDate(base);
  };

  const applyPreset = (offsetHours: number, targetHour?: number) => {
    const next = new Date();
    if (typeof targetHour === "number") {
      next.setDate(next.getDate() + Math.round(offsetHours / 24));
      next.setHours(targetHour, 0, 0, 0);
    } else {
      next.setTime(next.getTime() + offsetHours * 60 * 60 * 1000);
      next.setMinutes(next.getMinutes() >= 30 ? 30 : 0, 0, 0);
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    commitDate(next);
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const displayLabel = formatPickerTriggerLabel(value, mode);

  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            if (!open) {
              const base = parsedValue ?? new Date();
              setViewYear(base.getFullYear());
              setViewMonth(base.getMonth());
            }
            setOpen((prev) => !prev);
          }}
          aria-expanded={open}
          className={cn(
            "flex w-full h-11 sm:h-12 items-center justify-between gap-2 rounded-[13px] border bg-surface px-3.5 text-left text-sm transition-all",
            displayLabel && "pr-10",
            hasError
              ? "border-danger"
              : open
                ? "border-lime-ring shadow-[var(--shadow-lime)]"
                : "border-line-strong hover:border-forest/40",
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Icon name="calendar" size={16} className="text-forest shrink-0" />
            <span className={cn("truncate tabular-metrics", displayLabel ? "text-ink font-medium" : "text-subtle")}>
              {displayLabel || placeholder}
            </span>
          </span>
          {!displayLabel && (
            <Icon
              name="chevron-down"
              size={15}
              className={cn("text-muted shrink-0 transition-transform", open && "rotate-180")}
            />
          )}
        </button>

        {displayLabel && (
          <button
            type="button"
            aria-label="Clear selected date"
            onClick={() => onChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full bg-surface-muted text-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Icon name="close" size={12} />
          </button>
        )}
      </div>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[70] sm:pointer-events-none">
            {/* Mobile backdrop (<sm) */}
            <div
              className="fixed inset-0 bg-ink/30 backdrop-blur-[1px] sm:hidden"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={popoverRef}
              style={coords.isDesktop ? { top: coords.top, left: coords.left } : undefined}
              className={cn(
                "pointer-events-auto fixed inset-x-3 bottom-3 flex max-h-[82svh] flex-col overflow-hidden rounded-[24px] border border-line-strong bg-surface p-3.5 shadow-[var(--shadow-float)]",
                "sm:inset-auto sm:bottom-auto sm:p-4",
                mode === "datetime" ? "sm:w-[416px]" : "sm:w-[300px]",
              )}
            >
              <div className="scrollbar-thin overscroll-contain flex-1 min-h-0 overflow-y-auto pr-0.5 sm:overflow-visible sm:pr-0">
                <div
                  className={cn("grid grid-cols-1 gap-3", mode === "datetime" && "sm:grid-cols-[1fr_132px] sm:gap-3.5")}
                >
                  {/* Calendar Month Grid */}
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 pb-2.5">
                      <span className="text-sm font-medium text-ink tracking-tight">{monthLabel}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => shiftMonth(-1)}
                          aria-label="Previous month"
                          className="grid size-8 place-items-center rounded-full bg-surface-muted text-ink-soft transition-colors hover:bg-lime hover:text-ink"
                        >
                          <Icon name="chevron-left" size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => shiftMonth(1)}
                          aria-label="Next month"
                          className="grid size-8 place-items-center rounded-full bg-surface-muted text-ink-soft transition-colors hover:bg-lime hover:text-ink"
                        >
                          <Icon name="chevron-right" size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {WEEKDAYS.map((day) => (
                        <span key={day} className="py-1 text-[11px] font-medium text-muted">
                          {day}
                        </span>
                      ))}

                      {calendarCells.map((cell) => {
                        const selected = parsedValue ? isSameCalendarDay(cell.date, parsedValue) : false;
                        const disabled = minToday && isDayBeforeToday(cell.date);

                        return (
                          <button
                            key={cell.key}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleSelectDay(cell.date)}
                            className={cn(
                              "grid h-9 w-full place-items-center rounded-full text-xs tabular-metrics transition-all",
                              disabled && "opacity-30 cursor-not-allowed",
                              !cell.inMonth && !selected && "text-subtle",
                              cell.inMonth && !selected && "text-ink hover:bg-surface-muted",
                              cell.isToday && !selected && "border border-forest/40 font-semibold text-forest",
                              selected && "bg-lime font-semibold text-ink ring-1 ring-lime-ring shadow-xs",
                            )}
                          >
                            {cell.dayNumber}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrollable Time Rail (custom thin sage scrollbar) */}
                  {mode === "datetime" && (
                    <div className="border-t border-line pt-2.5 sm:border-t-0 sm:border-l sm:pl-3 sm:pt-0">
                      <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">Time Slot</p>
                      <div className="scrollbar-thin max-h-40 sm:max-h-[238px] space-y-1 overflow-y-auto pr-0.5">
                        {TIME_SLOTS.map((slot) => {
                          const active = parsedValue !== null && slot.value === activeTimeKey;
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              onClick={() => handleSelectTime(slot.hour, slot.minute)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-[11px] px-2.5 py-2 text-xs tabular-metrics transition-colors",
                                active
                                  ? "bg-lime-tint border border-lime-ring/70 font-semibold text-forest"
                                  : "text-ink-soft hover:bg-surface-muted",
                              )}
                            >
                              <span>{slot.label}</span>
                              {active && <Icon name="check" size={13} className="text-forest" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick CRM Presets + Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset(2)}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-forest hover:bg-lime"
                    >
                      +2 Hours
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(24, 10)}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-forest hover:bg-lime"
                    >
                      Tomorrow 10 AM
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(72, 10)}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-forest hover:bg-lime"
                    >
                      In 3 Days
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    {value && (
                      <button
                        type="button"
                        onClick={() => onChange("")}
                        className="rounded-full px-2.5 py-1 text-[11px] font-medium text-muted hover:text-danger"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="rounded-full bg-lime px-3 py-1 text-[11px] font-semibold text-ink hover:bg-lime-hover"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
