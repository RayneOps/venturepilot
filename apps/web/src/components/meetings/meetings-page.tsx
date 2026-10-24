"use client";

import React, { useState } from "react";
import type { Meeting } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatDateTime, formatRelativeTime } from "@/lib/utils";
import {
  Video,
  Calendar,
  Clock,
  Users,
  FileText,
  CheckSquare,
  PlayCircle,
  Eye,
  Plus,
  Mic,
  MicOff,
} from "lucide-react";

const MOCK_MEETINGS: Meeting[] = [
  {
    id: "1",
    organization_id: "org-1",
    title: "Strategy Review — Q3 Planning",
    description: "Review the Q3 strategy prepared by the Strategy Advisor and discuss next steps.",
    status: "completed",
    scheduled_at: new Date(Date.now() - 86400000).toISOString(),
    duration_minutes: 45,
    facilitator_agent_id: "agent-cos",
    participants: [
      { id: "p1", meeting_id: "1", user_id: "user-1", name: "You (Founder)", type: "human", joined_at: new Date(Date.now() - 86400000).toISOString() },
      { id: "p2", meeting_id: "1", agent_id: "agent-cos", name: "Chief of Staff", type: "ai", joined_at: new Date(Date.now() - 86400000).toISOString() },
    ],
    agenda_items: [
      "Review Q3 OKR draft",
      "Discuss market positioning",
      "Agree on top 3 priorities",
      "Assign follow-up tasks",
    ],
    summary: "The team reviewed the Q3 OKRs and aligned on three key priorities: market expansion, product v2 launch, and enterprise sales. The Chief of Staff will coordinate follow-up tasks.",
    decisions: [
      "Focus on enterprise segment for Q3",
      "Launch product v2 by end of Q3",
      "Hire 2 sales reps in Q3",
    ],
    action_items: [
      { id: "a1", description: "Research enterprise pricing models", assigned_agent_id: "agent-finance", status: "pending" },
      { id: "a2", description: "Create detailed product v2 roadmap", assigned_agent_id: "agent-pm", status: "accepted" },
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "2",
    organization_id: "org-1",
    title: "Competitive Analysis Debrief",
    description: "Review findings from the market research agent's competitive analysis.",
    status: "scheduled",
    scheduled_at: new Date(Date.now() + 86400000).toISOString(),
    duration_minutes: 30,
    facilitator_agent_id: "agent-market-research",
    participants: [
      { id: "p3", meeting_id: "2", user_id: "user-1", name: "You (Founder)", type: "human" },
      { id: "p4", meeting_id: "2", agent_id: "agent-market-research", name: "Market Researcher", type: "ai" },
    ],
    agenda_items: [
      "Present competitor analysis findings",
      "Discuss pricing opportunities",
      "Identify strategic gaps",
    ],
    decisions: [],
    action_items: [],
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
];

function MeetingStatusBadge({ status }: { status: Meeting["status"] }) {
  const config = {
    scheduled: { variant: "info" as const, label: "Scheduled" },
    in_progress: { variant: "warning" as const, label: "In Progress" },
    completed: { variant: "success" as const, label: "Completed" },
    cancelled: { variant: "secondary" as const, label: "Cancelled" },
  };
  const cfg = config[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function MeetingsPage() {
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");

  const upcoming = MOCK_MEETINGS.filter((m) => m.status === "scheduled" || m.status === "in_progress");
  const past = MOCK_MEETINGS.filter((m) => m.status === "completed" || m.status === "cancelled");
  const displayed = activeTab === "upcoming" ? upcoming : past;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {(["upcoming", "past"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px capitalize ${
              activeTab === tab
                ? "border-emerald-600 text-emerald-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab} ({tab === "upcoming" ? upcoming.length : past.length})
          </button>
        ))}
      </div>

      {/* Meeting list */}
      <div className="space-y-4">
        {displayed.map((meeting) => (
          <Card key={meeting.id} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-900">{meeting.title}</h3>
                    <MeetingStatusBadge status={meeting.status} />
                  </div>
                  {meeting.description && (
                    <p className="text-sm text-slate-500">{meeting.description}</p>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {meeting.status === "scheduled" && (
                    <Button variant="emerald" size="sm">
                      <Video className="w-3.5 h-3.5 mr-1.5" />
                      Join Meeting
                    </Button>
                  )}
                  {meeting.status === "completed" && (
                    <Button variant="outline" size="sm">
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      View Summary
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateTime(meeting.scheduled_at)}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {meeting.duration_minutes} min
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {meeting.participants.length} participant{meeting.participants.length > 1 ? "s" : ""}
                </div>
              </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t">
              {/* Agenda */}
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Agenda</h4>
                <ul className="space-y-1">
                  {meeting.agenda_items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="text-slate-300 flex-shrink-0">{i + 1}.</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Summary / Decisions */}
              {meeting.status === "completed" && (
                <>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Decisions</h4>
                    <ul className="space-y-1">
                      {meeting.decisions.map((d, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <CheckSquare className="w-3 h-3 text-emerald-500 flex-shrink-0 mt-0.5" />
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Action Items</h4>
                    <ul className="space-y-1">
                      {meeting.action_items.map((item) => (
                        <li key={item.id} className="flex items-start gap-2 text-xs">
                          <span
                            className={`flex-shrink-0 mt-0.5 w-2 h-2 rounded-full ${
                              item.status === "accepted" ? "bg-emerald-500" : "bg-amber-400"
                            }`}
                          />
                          <span className="text-slate-600">{item.description}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {meeting.status === "scheduled" && (
                <div className="col-span-2">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Participants</h4>
                  <div className="flex flex-wrap gap-2">
                    {meeting.participants.map((p) => (
                      <div key={p.id} className="flex items-center gap-1.5 bg-slate-50 rounded-full px-2.5 py-1">
                        <div className={`w-2 h-2 rounded-full ${p.type === "ai" ? "bg-emerald-400" : "bg-blue-400"}`} />
                        <span className="text-xs text-slate-700">{p.name}</span>
                        {p.type === "ai" && <span className="text-[10px] text-slate-400">AI</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {displayed.length === 0 && (
          <div className="text-center py-12">
            <Video className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No {activeTab} meetings</p>
            {activeTab === "upcoming" && (
              <Button variant="emerald" size="sm" className="mt-3">
                <Plus className="w-4 h-4 mr-1.5" />
                Schedule your first meeting
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
