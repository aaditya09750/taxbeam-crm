"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useDebounce, useOperationsSuiteMutations, useTasksQuery, useUsersQuery } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import type { TaskItem, TaskStatus } from "@/types";
import { CreateTaskModal } from "@/components/shared";
import {
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  KpiCard,
  ModuleSkeleton,
  SegmentTabs,
  Select,
  StatusBadge,
  Tooltip,
  type DataColumn,
} from "@/components/ui";

const BOARD_STATUSES: Array<{ status: TaskStatus; label: string; dot: string }> = [
  { status: "PENDING", label: "Pending", dot: "bg-warning" },
  { status: "IN_PROGRESS", label: "In Progress", dot: "bg-lime" },
  { status: "OVERDUE", label: "Overdue", dot: "bg-danger" },
  { status: "COMPLETED", label: "Completed", dot: "bg-positive" },
];

export function TasksContent() {
  const { data: tasks = [], isLoading, isError, error, refetch } = useTasksQuery();
  const { data: users = [] } = useUsersQuery();
  const { updateTaskStatus, deleteTask } = useOperationsSuiteMutations();

  const resetFilters = () => {
    setSearch("");
    setStatusTab("all");
    setPriorityFilter("all");
    setOwnerFilter("all");
  };

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "board">("table");
  const [createOpen, setCreateOpen] = useState(false);
  const [boardLimits, setBoardLimits] = useState<Record<string, number>>({});

  const INITIAL_BOARD_CARDS = 6;
  const expandBoardCol = (key: string) =>
    setBoardLimits((prev) => ({ ...prev, [key]: (prev[key] ?? INITIAL_BOARD_CARDS) + INITIAL_BOARD_CARDS }));
  const collapseBoardCol = (key: string) => setBoardLimits((prev) => ({ ...prev, [key]: INITIAL_BOARD_CARDS }));

  const debounced = useDebounce(search, 250);

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return tasks.filter((t) => {
      if (statusTab !== "all" && t.status !== statusTab) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (ownerFilter !== "all" && t.assignedToId !== ownerFilter) return false;
      if (!q) return true;
      return `${t.title} ${t.description} ${t.entityName ?? ""} ${t.assignedToName}`.toLowerCase().includes(q);
    });
  }, [tasks, debounced, statusTab, priorityFilter, ownerFilter]);

  const statusTone = (status: TaskStatus) => {
    if (status === "COMPLETED") return "positive" as const;
    if (status === "OVERDUE") return "danger" as const;
    if (status === "IN_PROGRESS") return "lime" as const;
    return "warning" as const;
  };

  const columns: DataColumn<TaskItem>[] = [
    {
      key: "title",
      header: "Task & Related Record",
      render: (row) => (
        <div className="min-w-0">
          <p className={cn("font-medium text-ink", row.status === "COMPLETED" && "line-through text-muted")}>
            {row.title}
          </p>
          <p className="text-xs text-muted truncate max-w-xs">
            {row.entityType === "LEAD" && row.entityId ? (
              <Link href={`${APP_ROUTES.LEADS}/${row.entityId}`} className="text-forest hover:underline">
                {row.entityName ?? "View Lead"}
              </Link>
            ) : (
              (row.entityName ?? "Internal Compliance Task")
            )}
          </p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => (
        <StatusBadge
          label={row.priority}
          tone={row.priority === "HIGH" ? "danger" : row.priority === "MEDIUM" ? "warning" : "neutral"}
        />
      ),
    },
    {
      key: "status",
      header: "Workflow Status",
      render: (row) => (
        <div className="w-36" onClick={(e) => e.stopPropagation()}>
          <Select
            value={row.status}
            onChange={(val) => updateTaskStatus.mutate({ taskId: row.id, status: val as TaskStatus })}
            options={BOARD_STATUSES.map((s) => ({ value: s.status, label: s.label }))}
          />
        </div>
      ),
    },
    {
      key: "owner",
      header: "Assignee",
      render: (row) => <span className="text-xs text-ink-soft">{row.assignedToName}</span>,
    },
    {
      key: "due",
      header: "Deadline",
      render: (row) => <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.dueDate)}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.status !== "COMPLETED" && (
            <Tooltip content="Mark Completed">
              <Button
                variant="lime"
                size="sm"
                onClick={() => updateTaskStatus.mutate({ taskId: row.id, status: "COMPLETED" })}
              >
                <Icon name="check" size={14} />
              </Button>
            </Tooltip>
          )}
          <Tooltip content="Delete task">
            <Button variant="danger" size="sm" onClick={() => deleteTask.mutate(row.id)}>
              <Icon name="trash" size={14} />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  if (isLoading && tasks.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && tasks.length === 0) {
    return (
      <EmptyState
        title="Unable to load tasks"
        description={error instanceof Error ? error.message : "Verify your session and retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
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
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Tasks &amp; Action Queue</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Switch between Table and Kanban Board views, update progress cleanly &amp; track SLA deadlines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                viewMode === "table" ? "bg-lime text-ink" : "text-muted hover:text-ink",
              )}
            >
              <Icon name="list" size={14} />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                viewMode === "board" ? "bg-lime text-ink" : "text-muted hover:text-ink",
              )}
            >
              <Icon name="layout-grid" size={14} />
              <span>Board</span>
            </button>
          </div>
          <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={15} />
            <span>Create Task</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KpiCard label="Total Tasks" value={tasks.length} icon="check-circle" active accent="lime" />
        <KpiCard
          label="Open Queue"
          value={tasks.filter((t) => t.status === "PENDING" || t.status === "IN_PROGRESS").length}
          icon="file-text"
          accent="neutral"
        />
        <KpiCard
          label="Overdue SLA"
          value={tasks.filter((t) => t.status === "OVERDUE").length}
          icon="flame"
          accent={tasks.some((t) => t.status === "OVERDUE") ? "danger" : "neutral"}
        />
        <KpiCard
          label="Completed"
          value={tasks.filter((t) => t.status === "COMPLETED").length}
          icon="check"
          accent="positive"
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={resetFilters}
        quickTabs={
          <SegmentTabs
            value={statusTab}
            onChange={setStatusTab}
            options={[
              { value: "all", label: "All Tasks" },
              { value: "PENDING", label: "Pending" },
              { value: "IN_PROGRESS", label: "In Progress" },
              { value: "OVERDUE", label: "Overdue" },
              { value: "COMPLETED", label: "Completed" },
            ]}
          />
        }
        filters={
          <>
            <Select
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { value: "all", label: "All Priorities" },
                { value: "HIGH", label: "High Priority" },
                { value: "MEDIUM", label: "Medium" },
                { value: "LOW", label: "Low" },
              ]}
            />
            <Select
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[
                { value: "all", label: "All Assignees" },
                ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </>
        }
      />

      {viewMode === "board" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {BOARD_STATUSES.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.status);
            const colLimit = boardLimits[col.status] ?? INITIAL_BOARD_CARDS;
            const visibleTasks = colTasks.slice(0, colLimit);
            const remainingCount = Math.max(0, colTasks.length - visibleTasks.length);
            const isExpanded = colLimit > INITIAL_BOARD_CARDS && colTasks.length > INITIAL_BOARD_CARDS;

            return (
              <div
                key={col.status}
                className="flex flex-col rounded-[24px] border border-line bg-surface-muted/55 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full border border-forest/20", col.dot)} />
                    <span className="text-sm font-medium text-ink">{col.label}</span>
                  </div>
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium tabular-metrics">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">
                      No tasks in {col.label}
                    </p>
                  ) : (
                    visibleTasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-2xl border border-line bg-surface p-3.5 shadow-[var(--shadow-card)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-ink">{task.title}</p>
                          <StatusBadge
                            label={task.priority}
                            tone={task.priority === "HIGH" ? "danger" : "neutral"}
                            dot={false}
                          />
                        </div>
                        <p className="text-xs text-muted line-clamp-2">{task.description}</p>
                        <div className="flex items-center justify-between text-[11px] text-muted tabular-metrics">
                          <span>{task.assignedToName}</span>
                          <span>{formatIstDateTime(task.dueDate)}</span>
                        </div>
                        <Select
                          size="sm"
                          value={task.status}
                          onChange={(val) => updateTaskStatus.mutate({ taskId: task.id, status: val as TaskStatus })}
                          options={BOARD_STATUSES.map((s) => ({ value: s.status, label: s.label }))}
                        />
                      </div>
                    ))
                  )}
                </div>

                {(remainingCount > 0 || isExpanded) && (
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                    {remainingCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => expandBoardCol(col.status)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-forest transition-colors hover:border-lime-ring hover:bg-lime-tint"
                      >
                        <Icon name="plus" size={12} />
                        <span>View More ({remainingCount} more)</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-muted px-1">All {colTasks.length} shown</span>
                    )}
                    {isExpanded && (
                      <button
                        type="button"
                        onClick={() => collapseBoardCol(col.status)}
                        className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-muted hover:bg-surface hover:text-ink"
                      >
                        Show Less
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          getRowKey={(row) => row.id}
          emptyIcon={tasks.length > 0 ? "search-x" : "check-circle"}
          emptyTitle={tasks.length > 0 ? "No tasks match active filters" : "No tasks assigned yet"}
          emptyDescription={
            tasks.length > 0
              ? `${tasks.length} task(s) exist, but none match the selected filters.`
              : "Assign your first compliance task or action item."
          }
          emptyAction={
            tasks.length > 0 ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear Active Filters
              </Button>
            ) : (
              <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)}>
                Create Task
              </Button>
            )
          }
          renderMobileCard={(row) => (
            <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink">{row.title}</p>
                  <p className="text-xs text-muted">{row.entityName ?? "Internal Task"}</p>
                </div>
                <StatusBadge label={row.status} tone={statusTone(row.status)} />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60">
                <span className="text-[11px] text-muted tabular-metrics">{formatIstDateTime(row.dueDate)}</span>
                <div className="flex items-center gap-1.5">
                  {row.status !== "COMPLETED" && (
                    <Button
                      variant="lime"
                      size="sm"
                      onClick={() => updateTaskStatus.mutate({ taskId: row.id, status: "COMPLETED" })}
                    >
                      Done
                    </Button>
                  )}
                  <Button variant="danger" size="sm" onClick={() => deleteTask.mutate(row.id)}>
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              </div>
            </div>
          )}
        />
      )}

      <CreateTaskModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
