"use client";

import React, { useState } from "react";
import type { Approval } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  Activity,
  Zap,
  ExternalLink,
} from "lucide-react";

const MOCK_APPROVALS: Approval[] = [
  {
    id: "1",
    organization_id: "org-1",
    requesting_agent_id: "agent-finance",
    requesting_agent_name: "Finance Analyst",
    operation_type: "generate_financial_model",
    operation_description: "Create a comprehensive financial model with 3-year revenue projections",
    operation_parameters: { model_type: "saas", years: 3, scenarios: ["base", "optimistic", "pessimistic"] },
    target: "Financial Model — Pricing Strategy v1",
    reason: "Required to complete the pricing strategy analysis requested in task #3",
    risk_level: "low",
    estimated_cost_usd: 0.85,
    status: "pending",
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "2",
    organization_id: "org-1",
    requesting_agent_id: "agent-market-research",
    requesting_agent_name: "Market Researcher",
    operation_type: "web_research",
    operation_description: "Access 5 competitor websites to collect pricing and feature data",
    operation_parameters: { urls: ["competitor1.com", "competitor2.com", "competitor3.com", "competitor4.com", "competitor5.com"], depth: "surface" },
    target: "Competitor Analysis Task",
    reason: "Public competitor information needed for market analysis report",
    risk_level: "low",
    estimated_cost_usd: 0.12,
    status: "approved",
    expires_at: new Date(Date.now() + 3600000).toISOString(),
    reviewed_by: "user-1",
    reviewed_at: new Date(Date.now() - 3600000).toISOString(),
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
];

const MOCK_ACTIVITY = [
  { id: "a1", actor: "Market Researcher", event: "completed task", detail: "Competitor analysis with 5 sources verified", time: new Date(Date.now() - 900000).toISOString(), type: "success" },
  { id: "a2", actor: "Chief of Staff", event: "delegated task", detail: "Pricing strategy to Finance Analyst", time: new Date(Date.now() - 1800000).toISOString(), type: "info" },
  { id: "a3", actor: "Finance Analyst", event: "requested approval", detail: "For financial model generation", time: new Date(Date.now() - 1800000).toISOString(), type: "warning" },
  { id: "a4", actor: "Market Researcher", event: "started task", detail: "Competitive analysis — accessing approved sources", time: new Date(Date.now() - 3600000).toISOString(), type: "info" },
  { id: "a5", actor: "Chief of Staff", event: "created briefing", detail: "Morning status report delivered", time: new Date(Date.now() - 7200000).toISOString(), type: "success" },
  { id: "a6", actor: "System", event: "task queued", detail: "Q3 OKR framework task", time: new Date(Date.now() - 86400000).toISOString(), type: "info" },
];

const RISK_CONFIG = {
  low: { color: "text-emerald-600 bg-emerald-50", label: "Low Risk" },
  medium: { color: "text-amber-600 bg-amber-50", label: "Medium Risk" },
  high: { color: "text-red-600 bg-red-50", label: "High Risk" },
  critical: { color: "text-red-800 bg-red-100", label: "Critical Risk" },
};

export function ApprovalsPage() {
  const [approvals, setApprovals] = useState(MOCK_APPROVALS);
  const pending = approvals.filter((a) => a.status === "pending");

  const handleApprove = (id: string) => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: "approved" as const, reviewed_at: new Date().toISOString() }
          : a
      )
    );
  };

  const handleReject = (id: string) => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: "rejected" as const, reviewed_at: new Date().toISOString(), rejection_reason: "Declined by founder" }
          : a
      )
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Pending approvals */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-500" />
          <h2 className="font-semibold text-slate-900">Pending Approvals</h2>
          {pending.length > 0 && (
            <span className="bg-amber-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pending.length}</span>
          )}
        </div>

        {approvals.map((approval) => {
          const riskCfg = RISK_CONFIG[approval.risk_level];
          return (
            <Card key={approval.id} className={approval.status === "pending" ? "border-amber-200" : ""}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-slate-900">
                        {approval.requesting_agent_name}
                      </span>
                      <span className="text-slate-400 text-xs">→</span>
                      <span className="text-sm text-slate-700">{approval.operation_description}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${riskCfg.color}`}>
                        {riskCfg.label}
                      </span>
                      {approval.estimated_cost_usd !== undefined && (
                        <span className="text-xs text-slate-400">
                          Est. cost: ${approval.estimated_cost_usd.toFixed(2)}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        {formatRelativeTime(approval.created_at)}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {approval.status === "approved" && (
                      <Badge variant="success">Approved</Badge>
                    )}
                    {approval.status === "rejected" && (
                      <Badge variant="destructive">Rejected</Badge>
                    )}
                    {approval.status === "pending" && (
                      <Badge variant="warning">Pending</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600">
                  <p className="font-medium text-slate-700 mb-1">Reason:</p>
                  <p>{approval.reason}</p>
                </div>

                <div className="text-xs text-slate-500">
                  <span className="font-medium">Target:</span> {approval.target}
                  {" · "}
                  <span className="font-medium">Expires:</span> {formatDateTime(approval.expires_at)}
                </div>

                {approval.status === "pending" && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="emerald"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleApprove(approval.id)}
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => handleReject(approval.id)}
                    >
                      <XCircle className="w-3.5 h-3.5 mr-1.5" />
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {pending.length === 0 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-6 text-center">
            <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-emerald-700">All caught up!</p>
            <p className="text-xs text-emerald-600">No pending approvals</p>
          </div>
        )}
      </div>

      {/* Activity timeline */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-slate-500" />
          <h2 className="font-semibold text-slate-900">Activity Log</h2>
        </div>
        <div className="relative">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-200" />
          <div className="space-y-4 ml-8">
            {MOCK_ACTIVITY.map((event) => {
              const iconColor =
                event.type === "success"
                  ? "bg-emerald-500"
                  : event.type === "warning"
                  ? "bg-amber-500"
                  : "bg-blue-500";
              return (
                <div key={event.id} className="relative">
                  <div className={`absolute -left-[30px] top-1 w-3 h-3 rounded-full ${iconColor} border-2 border-white`} />
                  <div>
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">{event.actor}</span>{" "}
                      {event.event}
                    </p>
                    <p className="text-xs text-slate-500">{event.detail}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatRelativeTime(event.time)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
