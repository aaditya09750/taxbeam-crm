"use client";

import { useMemo, useState } from "react";
import { useDebounce, useTasksQuery } from "@/hooks";
import { formatIstDateTime } from "@/lib";
import type { TaskItem } from "@/types";
import { CreateTaskModal } from "@/components/shared";
import {
  Button,
  DataTable,
  FilterBar,
  Icon,
  KpiCard,
  SegmentTabs,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";

export function TasksContent() {
  const { data: tasks = [] } = useTasksQuery();
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const debounced = useDebounce(search, 300);

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return tasks.filter((t) => {
      if (statusTab !== "all" && t.status !== statusTab) return false;
      if (!q) return true;
      return `${t.title} ${t.description} ${t.entityName ?? ""} ${t.assignedToName}`.toLowerCase().includes(q);
    });
  }, [tasks, debounced, statusTab]);

  const columns: DataColumn<TaskItem>[] = [
    {
      key: "title",
      header: "Task",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.title}</p>
          <p className="text-xs text-muted truncate max-w-xs">{row.entityName ?? "General Task"}</p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => <StatusBadge label={row.priority} tone={row.priority === "HIGH" ? "danger" : "neutral"} />,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={row.status === "COMPLETED" ? "positive" : row.status === "OVERDUE" ? "danger" : "warning"}
        />
      ),
    },
    { key: "owner", header: "Assignee", render: (row) => <span className="text-xs">{row.assignedToName}</span> },
    {
      key: "due",
      header: "Deadline",
      render: (row) => <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.dueDate)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Tasks</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Assign sales tasks with priorities, deadlines &amp; automated overdue visibility.
          </p>
        </div>
        <Button variant="lime" onClick={() => setCreateOpen(true)} className="w-full sm:w-auto">
          <Icon name="plus" size={16} />
          <span>Create Task</span>
        </Button>
      </header>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setStatusTab("all");
        }}
        quickTabs={
          <SegmentTabs
            value={statusTab}
            onChange={setStatusTab}
            options={[
              { value: "all", label: "All Tasks" },
              { value: "PENDING", label: "Pending" },
              { value: "OVERDUE", label: "Overdue" },
              { value: "COMPLETED", label: "Completed" },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Pending Tasks" value={tasks.filter((t) => t.status === "PENDING").length} accent="lime" />
        <KpiCard label="Overdue" value={tasks.filter((t) => t.status === "OVERDUE").length} accent="danger" />
        <KpiCard label="Completed" value={tasks.filter((t) => t.status === "COMPLETED").length} accent="positive" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={tasks.length > 0 ? "search-x" : "check-square"}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-ink">{row.title}</p>
              <StatusBadge
                label={row.status}
                tone={row.status === "COMPLETED" ? "positive" : row.status === "OVERDUE" ? "danger" : "warning"}
              />
            </div>
            <p className="text-xs text-muted">
              {row.entityName ?? "Internal"} • {row.assignedToName}
            </p>
            <p className="text-xs text-subtle tabular-metrics">Due: {formatIstDateTime(row.dueDate)}</p>
          </div>
        )}
      />

      <CreateTaskModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
