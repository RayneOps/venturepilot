"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  CheckSquare,
  Clock,
  FileText,
  AlertTriangle,
  Video,
  Plus,
  MessageSquare,
  Upload,
  UserPlus,
  FolderPlus,
  Zap,
  TrendingUp,
  Activity,
  CheckCircle,
  XCircle,
  Loader,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";

interface CommandCenterProps {
  displayName: string;
}

// Representative data — in production connected to real API
const MOCK_METRICS = {
  active_agents: 3,
  tasks_in_progress: 5,
  tasks_awaiting_review: 2,
  upcoming_meetings: 1,
  recent_deliverables: 4,
  pending_approvals: 1,
};

const MOCK_AGENTS = [
  { id: "1", name: "Chief of Staff", emoji: "🎯", status: "busy", task: "Coordinating market research" },
  { id: "2", name: "Market Researcher", emoji: "🔬", status: "active", task: "Competitor analysis" },
  { id: "3", name: "Finance Analyst", emoji: "💰", status: "idle", task: null },
];

const MOCK_TASKS = [
  { id: "1", title: "Research 5 competitors and compare pricing", status: "running", priority: "high", agent: "Market Researcher", updated: new Date(Date.now() - 600000).toISOString() },
  { id: "2", title: "Draft Q3 business strategy", status: "completed", priority: "critical", agent: "Strategy Advisor", updated: new Date(Date.now() - 3600000).toISOString() },
  { id: "3", title: "Analyze unit economics model", status: "waiting_approval", priority: "high", agent: "Finance Analyst", updated: new Date(Date.now() - 1800000).toISOString() },
  { id: "4", title: "Create product requirements doc", status: "queued", priority: "medium", agent: "Product Manager", updated: new Date(Date.now() - 7200000).toISOString() },
];

const MOCK_DELIVERABLES = [
  { id: "1", title: "Market Analysis Report — SaaS Tools", type: "report", created: new Date(Date.now() - 1800000).toISOString() },
  { id: "2", title: "Competitive Pricing Matrix", type: "analysis", created: new Date(Date.now() - 7200000).toISOString() },
  { id: "3", title: "Q3 OKR Framework Draft", type: "plan", created: new Date(Date.now() - 86400000).toISOString() },
];

const MOCK_ACTIVITY = [
  { id: "1", actor: "Market Researcher", action: "completed", subject: "competitor analysis", time: new Date(Date.now() - 900000).toISOString() },
  { id: "2", actor: "Chief of Staff", action: "delegated", subject: "pricing strategy task to Finance Analyst", time: new Date(Date.now() - 1800000).toISOString() },
  { id: "3", actor: "System", action: "created", subject: "new deliverable: Market Analysis Report", time: new Date(Date.now() - 2700000).toISOString() },
  { id: "4", actor: "Finance Analyst", action: "requested approval for", subject: "financial model assumptions", time: new Date(Date.now() - 3600000).toISOString() },
];

const QUICK_ACTIONS = [
  { label: "New Task", icon: Plus, href: "/tasks?new=1", color: "bg-emerald-600 hover:bg-emerald-700" },
  { label: "Ask AI Team", icon: MessageSquare, href: "/chat", color: "bg-blue-600 hover:bg-blue-700" },
  { label: "Schedule Meeting", icon: Video, href: "/meetings?new=1", color: "bg-purple-600 hover:bg-purple-700" },
  { label: "Upload Document", icon: Upload, href: "/documents?upload=1", color: "bg-amber-600 hover:bg-amber-700" },
  { label: "Add Agent", icon: UserPlus, href: "/team", color: "bg-slate-700 hover:bg-slate-800" },
  { label: "New Project", icon: FolderPlus, href: "/tasks?project=1", color: "bg-rose-600 hover:bg-rose-700" },
];

const STATUS_COLORS: Record<string, string> = {
  running: "text-blue-600 bg-blue-50",
  completed: "text-emerald-600 bg-emerald-50",
  waiting_approval: "text-amber-600 bg-amber-50",
  queued: "text-slate-600 bg-slate-50",
  failed: "text-red-600 bg-red-50",
};

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  running: Loader,
  completed: CheckCircle,
  waiting_approval: AlertTriangle,
  queued: Clock,
  failed: XCircle,
};

function MetricCard({
  label,
  value,
  icon: Icon,
  color,
  href,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  href: string;
}) {
  return (
    <Link href={href}>
      <Card className="card-hover cursor-pointer">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
              <Icon className="w-4 h-4 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900">{value}</span>
          </div>
          <p className="text-sm text-slate-500">{label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

export function CommandCenter({ displayName }: CommandCenterProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting banner */}
      <div className="bg-gradient-to-r from-[#0f1623] to-[#1a2f4a] rounded-xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">{greeting}</p>
            <h2 className="text-xl font-bold mb-2">{displayName} 👋</h2>
            <p className="text-slate-300 text-sm max-w-md">
              Your Chief of Staff has 3 active tasks running. Market Research is in progress and 1 deliverable awaits your review.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-lg px-4 py-2">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-white font-medium">AI Team Active</span>
          </div>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard label="Active Agents" value={MOCK_METRICS.active_agents} icon={Users} color="bg-emerald-600" href="/team" />
        <MetricCard label="In Progress" value={MOCK_METRICS.tasks_in_progress} icon={Activity} color="bg-blue-600" href="/tasks" />
        <MetricCard label="Awaiting Review" value={MOCK_METRICS.tasks_awaiting_review} icon={Clock} color="bg-amber-600" href="/tasks?status=review" />
        <MetricCard label="Upcoming Meetings" value={MOCK_METRICS.upcoming_meetings} icon={Video} color="bg-purple-600" href="/meetings" />
        <MetricCard label="Deliverables" value={MOCK_METRICS.recent_deliverables} icon={FileText} color="bg-teal-600" href="/documents" />
        <MetricCard label="Pending Approvals" value={MOCK_METRICS.pending_approvals} icon={AlertTriangle} color="bg-rose-600" href="/approvals" />
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Quick Actions</h3>
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <Link key={action.label} href={action.href}>
              <button
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors ${action.color}`}
              >
                <action.icon className="w-4 h-4" />
                {action.label}
              </button>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active AI team */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Active AI Team</CardTitle>
              <Link href="/team" className="text-xs text-emerald-600 hover:text-emerald-700">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_AGENTS.map((agent) => (
              <div key={agent.id} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-lg flex-shrink-0">
                  {agent.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{agent.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {agent.task || "Available"}
                  </p>
                </div>
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    agent.status === "busy"
                      ? "bg-amber-400"
                      : agent.status === "active"
                      ? "bg-emerald-400"
                      : "bg-slate-300"
                  }`}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Tasks in progress */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Tasks Overview</CardTitle>
              <Link href="/tasks" className="text-xs text-emerald-600 hover:text-emerald-700">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {MOCK_TASKS.map((task) => {
              const StatusIcon = STATUS_ICONS[task.status] || Clock;
              return (
                <Link key={task.id} href={`/tasks/${task.id}`}>
                  <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                    <StatusIcon
                      className={`w-4 h-4 flex-shrink-0 ${
                        STATUS_COLORS[task.status]?.split(" ")[0] || "text-slate-400"
                      } ${task.status === "running" ? "animate-spin" : ""}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500">{task.agent} · {formatRelativeTime(task.updated)}</p>
                    </div>
                    <Badge
                      variant={
                        task.priority === "critical"
                          ? "destructive"
                          : task.priority === "high"
                          ? "warning"
                          : "secondary"
                      }
                      className="text-xs flex-shrink-0"
                    >
                      {task.priority}
                    </Badge>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent deliverables */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Recent Deliverables</CardTitle>
              <Link href="/documents" className="text-xs text-emerald-600 hover:text-emerald-700">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_DELIVERABLES.map((d) => (
              <div key={d.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{d.title}</p>
                  <p className="text-xs text-slate-500">{d.type} · {formatRelativeTime(d.created)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Activity timeline */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Link href="/approvals" className="text-xs text-emerald-600 hover:text-emerald-700">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div className="absolute left-2 top-0 bottom-0 w-px bg-slate-200" />
              <div className="space-y-4 ml-6">
                {MOCK_ACTIVITY.map((event) => (
                  <div key={event.id} className="relative">
                    <div className="absolute -left-[26px] top-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">{event.actor}</span>{" "}
                      {event.action}{" "}
                      <span className="text-slate-900">{event.subject}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatRelativeTime(event.time)}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
