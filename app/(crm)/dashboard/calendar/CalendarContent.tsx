"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useFollowUpsQuery, useOperationsSuiteMutations, useTasksQuery } from "@/hooks";
import { cn, formatIstDateTime, getCalendarMonthGrid, isSameCalendarDay } from "@/lib";
import type { CalendarEventItem } from "@/types";
import { ClickToCallButton, CreateTaskModal, ScheduleFollowUpModal } from "@/components/shared";
import { Button, EmptyState, Icon, KpiCard, ModuleSkeleton, SegmentTabs, StatusBadge } from "@/components/ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CalendarDisplayEvent extends CalendarEventItem {
  phoneNumber?: string;
}

export function CalendarContent() {
  const {
    data: followUps = [],
    isLoading: fupsLoading,
    isError: fupsError,
    error: fupsErrObj,
    refetch: refetchFups,
  } = useFollowUpsQuery();
  const {
    data: tasks = [],
    isLoading: tasksLoading,
    isError: tasksError,
    error: tasksErrObj,
    refetch: refetchTasks,
  } = useTasksQuery();
  const { updateTaskStatus } = useOperationsSuiteMutations();

  const today = useMemo(() => new Date(), []);
  const [cursorMonth, setCursorMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);
  const [filterKind, setFilterKind] = useState<"ALL" | "FOLLOW_UP" | "TASK">("ALL");
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createFollowUpOpen, setCreateFollowUpOpen] = useState(false);

  const monthCells = useMemo(
    () => getCalendarMonthGrid(cursorMonth.getFullYear(), cursorMonth.getMonth()),
    [cursorMonth],
  );

  const events: CalendarDisplayEvent[] = useMemo(() => {
    const fEvents: CalendarDisplayEvent[] = followUps.map((f) => ({
      id: f.id,
      kind: "FOLLOW_UP",
      title: `Follow-up: ${f.entityName}`,
      dateIso: f.scheduledAt,
      status: f.status,
      metaLabel: f.channelHint,
      entityId: f.entityId,
      entityType: f.entityType,
      entityName: f.entityName,
      assigneeName: f.assignedToName,
      href: f.entityType === "LEAD" ? `${APP_ROUTES.LEADS}/${f.entityId}` : APP_ROUTES.CUSTOMERS,
      phoneNumber: f.phoneNumber,
    }));

    const tEvents: CalendarDisplayEvent[] = tasks.map((t) => ({
      id: t.id,
      kind: "TASK",
      title: t.title,
      dateIso: t.dueDate,
      status: t.status,
      metaLabel: t.priority,
      entityId: t.entityId ?? null,
      entityType: t.entityType ?? null,
      entityName: t.entityName ?? null,
      assigneeName: t.assignedToName,
      href: t.entityType === "LEAD" && t.entityId ? `${APP_ROUTES.LEADS}/${t.entityId}` : APP_ROUTES.TASKS,
    }));

    return [...fEvents, ...tEvents]
      .filter((ev) => filterKind === "ALL" || ev.kind === filterKind)
      .sort((a, b) => Date.parse(a.dateIso) - Date.parse(b.dateIso));
  }, [followUps, tasks, filterKind]);

  const selectedDayEvents = useMemo(
    () => events.filter((ev) => isSameCalendarDay(new Date(ev.dateIso), selectedDate)),
    [events, selectedDate],
  );

  const overdueCount = events.filter((ev) => ev.status === "OVERDUE").length;
  const todayCount = events.filter((ev) => isSameCalendarDay(new Date(ev.dateIso), today)).length;

  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(cursorMonth);
  const selectedDayLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(selectedDate);

  if ((fupsLoading || tasksLoading) && followUps.length === 0 && tasks.length === 0) {
    return <ModuleSkeleton />;
  }

  if ((fupsError || tasksError) && followUps.length === 0 && tasks.length === 0) {
    const err = fupsErrObj ?? tasksErrObj;
    return (
      <EmptyState
        title="Unable to load schedule calendar"
        description={err instanceof Error ? err.message : "Verify your session and retry."}
        icon="info"
        action={
          <Button
            variant="lime"
            onClick={() => {
              void refetchFups();
              void refetchTasks();
            }}
          >
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">CRM Schedule Calendar</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Unified Tax Beam compliance schedule combining executive follow-ups &amp; team tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentTabs
            value={filterKind}
            onChange={(val) => setFilterKind(val as "ALL" | "FOLLOW_UP" | "TASK")}
            options={[
              { value: "ALL", label: "All Events" },
              { value: "FOLLOW_UP", label: "Follow-Ups" },
              { value: "TASK", label: "Tasks" },
            ]}
          />
          <Button variant="outline" size="sm" onClick={() => setCreateFollowUpOpen(true)}>
            <Icon name="calendar-clock" size={15} />
            <span>Add Follow-Up</span>
          </Button>
          <Button variant="lime" size="sm" onClick={() => setCreateTaskOpen(true)}>
            <Icon name="plus" size={15} />
            <span>Add Task</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          label="Scheduled Today"
          value={todayCount}
          hint={selectedDayLabel}
          icon="calendar-clock"
          active
          accent="lime"
        />
        <KpiCard
          label="Overdue Alerts"
          value={overdueCount}
          hint="Follow-ups & tasks past SLA"
          icon="flame"
          accent={overdueCount > 0 ? "danger" : "neutral"}
        />
        <KpiCard
          label="Total Agenda Items"
          value={events.length}
          hint="Active schedule"
          icon="check-circle"
          accent="positive"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="xl:col-span-8 rounded-[26px] border border-line bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium text-ink">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1))}
              >
                <Icon name="chevron-left" size={15} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const now = new Date();
                  setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(now);
                }}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1))}
              >
                <Icon name="chevron-right" size={15} />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-muted">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const dayItems = events.filter((ev) => isSameCalendarDay(new Date(ev.dateIso), cell.date));
              const isSelected = isSameCalendarDay(cell.date, selectedDate);
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.date)}
                  className={cn(
                    "min-h-[76px] sm:min-h-[92px] rounded-2xl border p-2 text-left transition-all flex flex-col justify-between",
                    isSelected
                      ? "border-forest bg-lime-tint/70 shadow-xs"
                      : cell.inMonth
                        ? "border-line bg-surface hover:border-lime-ring"
                        : "border-line/40 bg-surface-muted/35 opacity-55",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-metrics",
                      cell.isToday ? "bg-forest text-white" : "text-ink",
                    )}
                  >
                    {cell.dayNumber}
                  </span>

                  <div className="space-y-1 w-full">
                    {dayItems.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={cn(
                          "truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                          ev.status === "OVERDUE"
                            ? "bg-danger-soft text-danger"
                            : ev.kind === "FOLLOW_UP"
                              ? "bg-lime text-ink"
                              : "bg-forest/10 text-forest",
                        )}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayItems.length > 2 && (
                      <span className="block px-1 text-[10px] text-muted">+{dayItems.length - 2} more</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="xl:col-span-4 rounded-[26px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="border-b border-line pb-3">
            <p className="text-[11px] uppercase tracking-wider text-muted">Day Agenda</p>
            <h3 className="text-base font-medium text-ink">{selectedDayLabel}</h3>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar-thin pr-1">
            {selectedDayEvents.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">
                No follow-ups or tasks scheduled for this day.
              </p>
            ) : (
              selectedDayEvents.map((ev) => (
                <div key={ev.id} className="rounded-2xl border border-line bg-surface-muted/45 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <StatusBadge
                        label={ev.kind === "FOLLOW_UP" ? "Follow-Up" : "Task"}
                        tone={ev.kind === "FOLLOW_UP" ? "lime" : "forest"}
                        dot={false}
                      />
                      <p className="mt-1.5 text-sm font-medium text-ink">{ev.title}</p>
                    </div>
                    <StatusBadge
                      label={ev.status}
                      tone={ev.status === "OVERDUE" ? "danger" : ev.status === "COMPLETED" ? "positive" : "neutral"}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted tabular-metrics">
                    <span>{ev.assigneeName}</span>
                    <span>{formatIstDateTime(ev.dateIso)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {ev.entityType === "LEAD" && ev.entityId ? (
                      <Link
                        href={`${APP_ROUTES.LEADS}/${ev.entityId}`}
                        className="text-xs font-medium text-forest hover:underline"
                      >
                        Open Lead Profile
                      </Link>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-1.5">
                      {ev.kind === "TASK" && ev.status !== "COMPLETED" && (
                        <Button
                          variant="lime"
                          size="sm"
                          onClick={() => updateTaskStatus.mutate({ taskId: ev.id, status: "COMPLETED" })}
                        >
                          Done
                        </Button>
                      )}
                      {ev.phoneNumber && ev.entityType && ev.entityId && (
                        <ClickToCallButton
                          entityType={ev.entityType}
                          entityId={ev.entityId}
                          entityName={ev.title}
                          phoneNumber={ev.phoneNumber}
                          compact
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      <CreateTaskModal open={createTaskOpen} onClose={() => setCreateTaskOpen(false)} />
      <ScheduleFollowUpModal open={createFollowUpOpen} onClose={() => setCreateFollowUpOpen(false)} />
    </div>
  );
}
