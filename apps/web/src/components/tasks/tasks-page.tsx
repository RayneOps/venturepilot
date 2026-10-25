"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types";
import { useOrg } from "@/hooks/use-org";
import { useTasks } from "@/hooks/use-tasks";
import { useOrgAgents } from "@/hooks/use-agents";
import {
  Loader,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  ChevronRight,
  LayoutGrid,
  List,
  RefreshCw,
  X,
} from "lucide-react";

const STATUS_CONFIG: Record<TaskStatus, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; badgeVariant: "default" | "secondary" | "success" | "warning" | "destructive" | "info" }> = {
  draft: { label: "Draft", icon: Clock, color: "text-slate-400", badgeVariant: "secondary" },
  queued: { label: "Queued", icon: Clock, color: "text-slate-500", badgeVariant: "secondary" },
  assigned: { label: "Assigned", icon: Clock, color: "text-blue-500", badgeVariant: "info" },
  running: { label: "Running", icon: Loader, color: "text-blue-600", badgeVariant: "info" },
  waiting_dependency: { label: "Waiting", icon: Clock, color: "text-amber-500", badgeVariant: "warning" },
  waiting_approval: { label: "Needs Approval", icon: AlertTriangle, color: "text-amber-600", badgeVariant: "warning" },
  waiting_input: { label: "Needs Input", icon: AlertTriangle, color: "text-amber-500", badgeVariant: "warning" },
  completed: { label: "Completed", icon: CheckCircle, color: "text-emerald-600", badgeVariant: "success" },
  failed: { label: "Failed", icon: XCircle, color: "text-red-500", badgeVariant: "destructive" },
  cancelled: { label: "Cancelled", icon: X, color: "text-slate-400", badgeVariant: "secondary" },
};

const PRIORITY_CONFIG = {
  critical: "priority-critical",
  high: "priority-high",
  medium: "priority-medium",
  low: "priority-low",
};

const KANBAN_COLUMNS: TaskStatus[] = ["queued", "assigned", "running", "waiting_approval", "completed"];

function TaskCard({
  task,
  agentNames,
  compact = false,
}: {
  task: Task;
  agentNames: Record<string, string>;
  compact?: boolean;
}) {
  const statusCfg = STATUS_CONFIG[task.status];
  const StatusIcon = statusCfg.icon;

  return (
    <Link href={`/tasks/${task.id}`}>
      <div className="bg-white rounded-lg border border-slate-200 p-3 hover:shadow-sm transition-all cursor-pointer hover:border-emerald-200">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-sm font-medium text-slate-900 leading-snug line-clamp-2">
            {task.title}
          </p>
          <span
            className={cn(
              "text-[10px] px-1.5 py-0.5 rounded font-semibold flex-shrink-0",
              PRIORITY_CONFIG[task.priority]
            )}
          >
            {task.priority}
          </span>
        </div>
        {!compact && (
          <p className="text-xs text-slate-500 mb-2 line-clamp-2">{task.description}</p>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <StatusIcon
              className={cn("w-3 h-3", statusCfg.color, task.status === "running" && "animate-spin")}
            />
            <span className="text-[10px] text-slate-500">{statusCfg.label}</span>
          </div>
          {task.assigned_agent_id && (
            <span className="text-[10px] text-slate-400">
              {agentNames[task.assigned_agent_id] || "Agent"}
            </span>
          )}
        </div>
        {task.deliverables.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1">
            <span className="text-[10px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded">
              {task.deliverables.length} deliverable{task.deliverables.length > 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function TasksPage() {
  const { orgId } = useOrg();
  const [view, setView] = useState<"list" | "kanban">("list");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");

  const { data: tasks, isLoading, isError } = useTasks(orgId ?? undefined);
  const { data: orgAgents } = useOrgAgents(orgId ?? undefined);

  const agentNames = useMemo(() => {
    const map: Record<string, string> = {};
    (orgAgents ?? []).forEach((a) => {
      map[a.id] = a.name;
    });
    return map;
  }, [orgAgents]);

  const allTasks = tasks ?? [];
  const filtered = statusFilter === "all"
    ? allTasks
    : allTasks.filter((t) => t.status === statusFilter);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400">
        <Loader className="w-5 h-5 animate-spin mr-2" />
        Loading tasks...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-16 text-slate-400">
        <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">Couldn&apos;t load tasks. Try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant={view === "list" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("list")}
            className="h-8"
          >
            <List className="w-3.5 h-3.5 mr-1" />
            List
          </Button>
          <Button
            variant={view === "kanban" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("kanban")}
            className="h-8"
          >
            <LayoutGrid className="w-3.5 h-3.5 mr-1" />
            Board
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "all")}
            className="text-sm border rounded-md px-2 h-8 bg-white text-slate-700"
          >
            <option value="all">All Status</option>
            {Object.entries(STATUS_CONFIG).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "list" ? (
        <div className="space-y-2">
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No tasks yet. Create one to get your AI team started.</p>
            </div>
          )}
          {filtered.map((task) => {
            const statusCfg = STATUS_CONFIG[task.status];
            const StatusIcon = statusCfg.icon;
            return (
              <Link key={task.id} href={`/tasks/${task.id}`}>
                <div className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-sm transition-all cursor-pointer hover:border-emerald-200 flex items-center gap-4">
                  <StatusIcon
                    className={cn(
                      "w-4 h-4 flex-shrink-0",
                      statusCfg.color,
                      task.status === "running" && "animate-spin"
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded font-semibold flex-shrink-0", PRIORITY_CONFIG[task.priority])}>
                        {task.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-slate-500">
                        {task.assigned_agent_id ? agentNames[task.assigned_agent_id] || "Agent" : "Unassigned"}
                      </span>
                      <span className="text-xs text-slate-400">{formatRelativeTime(task.updated_at)}</span>
                      {task.deliverables.length > 0 && (
                        <span className="text-xs bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded">
                          {task.deliverables.length} deliverable{task.deliverables.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusCfg.badgeVariant} className="text-xs">
                      {statusCfg.label}
                    </Badge>
                    {(task.status === "running" || task.status === "queued") && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs px-2 text-slate-400">
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                    {task.status === "failed" && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs px-2 text-blue-600">
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Retry
                      </Button>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = allTasks.filter((t) => t.status === col);
            const cfg = STATUS_CONFIG[col];
            return (
              <div key={col} className="flex-shrink-0 w-72">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">{cfg.label}</span>
                    <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
                      {colTasks.length}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {colTasks.map((task) => (
                    <TaskCard key={task.id} task={task} agentNames={agentNames} compact />
                  ))}
                  {colTasks.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-400 bg-white rounded-lg border border-dashed">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
