export function formatIstDateTime(isoString?: string | null): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatIstDate(isoString?: string | null): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function isIsoOverdue(isoString?: string | null): boolean {
  if (!isoString) return false;
  const ts = Date.parse(isoString);
  return Number.isFinite(ts) && ts < Date.now();
}

export interface CalendarDayCell {
  date: Date;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  key: string;
}

export interface TimeSlotOption {
  value: string;
  label: string;
  hour: number;
  minute: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isDayBeforeToday(date: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const candidate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return candidate.getTime() < today.getTime();
}

export function getCalendarMonthGrid(year: number, monthIndex: number): CalendarDayCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startOffset);
  const today = new Date();
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: cellDate,
      dayNumber: cellDate.getDate(),
      inMonth: cellDate.getMonth() === monthIndex,
      isToday: isSameCalendarDay(cellDate, today),
      key: `${cellDate.getFullYear()}-${pad2(cellDate.getMonth() + 1)}-${pad2(cellDate.getDate())}`,
    });
  }
  return cells;
}

export function formatLocalDateTimeValue(date: Date, mode: "datetime" | "date" = "datetime"): string {
  const datePart = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  if (mode === "date") return datePart;
  return `${datePart}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseDateTimeValue(value?: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatPickerTriggerLabel(value?: string | null, mode: "datetime" | "date" = "datetime"): string {
  const parsed = parseDateTimeValue(value);
  if (!parsed) return "";
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
  if (mode === "date") return dateLabel;
  const timeLabel = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(parsed);
  return `${dateLabel} • ${timeLabel}`;
}

export function generateTimeSlots(stepMinutes = 30): TimeSlotOption[] {
  const slots: TimeSlotOption[] = [];
  for (let mins = 0; mins < 24 * 60; mins += stepMinutes) {
    const hour = Math.floor(mins / 60);
    const minute = mins % 60;
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const meridiem = hour >= 12 ? "PM" : "AM";
    slots.push({
      value: `${pad2(hour)}:${pad2(minute)}`,
      label: `${pad2(h12)}:${pad2(minute)} ${meridiem}`,
      hour,
      minute,
    });
  }
  return slots;
}
