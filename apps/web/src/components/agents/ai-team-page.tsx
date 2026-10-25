"use client";

import React, { useMemo, useState } from "react";
import { AGENT_DEFINITIONS } from "@/lib/agent-definitions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useOrg } from "@/hooks/use-org";
import { useOrgAgents, useEnableAgent } from "@/hooks/use-agents";
import {
  Wrench,
  Brain,
  BarChart2,
  MessageSquare,
  Settings,
  Loader,
  ChevronRight,
} from "lucide-react";

const DEPARTMENTS = ["All", "Executive", "Research", "Product", "Engineering", "Design", "Marketing", "Growth", "Finance", "Sales", "Legal"];

export function AITeamPage() {
  const { orgId } = useOrg();
  const [selectedDept, setSelectedDept] = useState("All");

  const { data: orgAgents, isLoading } = useOrgAgents(orgId ?? undefined);
  const enableAgent = useEnableAgent(orgId ?? "");

  // Map role -> live org-agent record (only roles the org has explicitly
  // toggled on/off will have a record; chief_of_staff is always treated as
  // enabled since it's the core, non-toggleable agent).
  const orgAgentsByRole = useMemo(() => {
    const map: Record<string, { id: string; is_enabled: boolean }> = {};
    (orgAgents ?? []).forEach((a) => {
      map[a.role] = { id: a.id, is_enabled: a.is_enabled };
    });
    return map;
  }, [orgAgents]);

  const isAgentEnabled = (role: string) => {
    if (role === "chief_of_staff") return true;
    return orgAgentsByRole[role]?.is_enabled ?? false;
  };

  const filtered = AGENT_DEFINITIONS.filter(
    (a) => selectedDept === "All" || a.department === selectedDept
  );

  const toggleAgent = (role: string) => {
    if (role === "chief_of_staff" || !orgId) return;
    const currentlyEnabled = isAgentEnabled(role);
    enableAgent.mutate({ role, enabled: !currentlyEnabled });
  };

  const enabledDefinitions = AGENT_DEFINITIONS.filter((a) => isAgentEnabled(a.role));
  const departmentsCovered = new Set(enabledDefinitions.map((a) => a.department)).size;

  return (
    <div className="space-y-6">
      {/* Department filter */}
      <div className="flex flex-wrap gap-2">
        {DEPARTMENTS.map((dept) => (
          <button
            key={dept}
            onClick={() => setSelectedDept(dept)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
              selectedDept === dept
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300"
            )}
          >
            {dept}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-slate-900">{enabledDefinitions.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Agents enabled</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-slate-900">{AGENT_DEFINITIONS.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Available agents</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-slate-900">{enabledDefinitions.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Currently active</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-slate-900">{departmentsCovered}</p>
          <p className="text-xs text-slate-500 mt-0.5">Departments covered</p>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-6 text-slate-400">
          <Loader className="w-5 h-5 animate-spin mr-2" />
          Loading your AI team...
        </div>
      )}

      {/* Agent cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((agent) => {
          const isEnabled = isAgentEnabled(agent.role);
          const isCore = agent.is_core;
          const isToggling =
            enableAgent.isPending && enableAgent.variables?.role === agent.role;

          return (
            <Card
              key={agent.role}
              className={cn(
                "relative overflow-hidden transition-all duration-200",
                isEnabled
                  ? "border-slate-200 shadow-sm"
                  : "border-slate-100 opacity-70",
                "hover:shadow-md"
              )}
            >
              {isCore && (
                <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-md">
                  CORE
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                    style={{ backgroundColor: `${agent.avatar_color}20` }}
                  >
                    {agent.avatar_emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">{agent.name}</h3>
                      {!isCore && (
                        <button
                          onClick={() => toggleAgent(agent.role)}
                          disabled={isToggling || !orgId}
                          className={cn(
                            "w-10 h-5 rounded-full transition-colors relative flex-shrink-0 disabled:opacity-50",
                            isEnabled ? "bg-emerald-500" : "bg-slate-200"
                          )}
                          aria-label={isEnabled ? "Disable agent" : "Enable agent"}
                        >
                          <span
                            className={cn(
                              "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform",
                              isEnabled ? "left-5" : "left-0.5"
                            )}
                          />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {agent.department}
                      </Badge>
                      {isEnabled && (
                        <Badge variant="success" className="text-[10px] px-1.5 py-0">
                          Active
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">{agent.description}</p>

                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase mb-1.5">Capabilities</p>
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities.slice(0, 3).map((cap) => (
                      <span
                        key={cap}
                        className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                      >
                        {cap}
                      </span>
                    ))}
                    {agent.capabilities.length > 3 && (
                      <span className="text-[10px] text-slate-400">
                        +{agent.capabilities.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Brain className="w-3 h-3" />
                      <span className="capitalize">{agent.model_workload}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Wrench className="w-3 h-3" />
                      <span>{agent.tools.length} tools</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-xs px-2">
                    Details
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
