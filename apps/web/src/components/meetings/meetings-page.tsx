"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatDateTime, formatRelativeTime } from "@/lib/utils";
import { useOrg } from "@/hooks/use-org";
import { useMeetings } from "@/hooks/use-meetings";
import {
  Video,
  Calendar,
  Clock,
  FileText,
  CheckSquare,
  PlayCircle,
  Eye,
  Plus,
  Loader,
  AlertTriangle,
  Mic,
  MicOff,
} from "lucide-react";

const MEETING_STATUS_CONFIG: Record<string, { variant: "info" | "warning" | "success" | "secondary"; label: string }> = {
  scheduled: { variant: "info", label: "Scheduled" },
  in_progress: { variant: "warning", label: "In Progress" },
  completed: { variant: "success", label: "Completed" },
  cancelled: { variant: "secondary", label: "Cancelled" },
};

function MeetingStatusBadge({ status }: { status: string }) {
  const cfg = MEETING_STATUS_CONFIG[status] ?? { variant: "secondary" as const, label: status };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function MeetingsPage() {
  const { orgId } = useOrg();
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");

  const { data: meetings, isLoading, isError } = useMeetings(orgId ?? undefined);

  const allMeetings = meetings ?? [];
  const upcoming = allMeetings.filter((m) => m.status === "scheduled" || m.status === "in_progress");
  const past = allMeetings.filter((m) => m.status === "completed" || m.status === "cancelled");
  const displayed = activeTab === "upcoming" ? upcoming : past;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400">
        <Loader className="w-5 h-5 animate-spin mr-2" />
        Loading meetings...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-16 text-slate-400">
        <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">Couldn&apos;t load meetings. Try refreshing the page.</p>
      </div>
    );
  }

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
                <div className="flex items-center gap-1 capitalize">
                  <Clock className="w-3.5 h-3.5" />
                  {meeting.meeting_type}
                </div>
              </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t">
              {/* Agenda */}
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Agenda</h4>
                {meeting.agenda && meeting.agenda.length > 0 ? (
                  <ul className="space-y-1">
                    {meeting.agenda.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                        <span className="text-slate-300 flex-shrink-0">{i + 1}.</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">No agenda set</p>
                )}
              </div>

              {/* Summary / Decisions */}
              {meeting.status === "completed" && (
                <div className="space-y-3">
                  {meeting.summary && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Summary</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{meeting.summary}</p>
                    </div>
                  )}
                  {meeting.decisions && meeting.decisions.length > 0 && (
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
                  )}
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
