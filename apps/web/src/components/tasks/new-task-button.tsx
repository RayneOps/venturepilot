"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, X } from "lucide-react";
import { useOrg } from "@/hooks/use-org";
import { useCreateTask } from "@/hooks/use-tasks";
import { useOrgAgents } from "@/hooks/use-agents";

const PRIORITIES = ["critical", "high", "medium", "low"] as const;

export function NewTaskButton() {
  const { orgId } = useOrg();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<string>("medium");
  const [assignedAgentId, setAssignedAgentId] = useState("");

  const { data: orgAgents } = useOrgAgents(orgId ?? undefined);
  const createTask = useCreateTask(orgId ?? "");

  const reset = () => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setAssignedAgentId("");
  };

  const handleClose = () => {
    setOpen(false);
    reset();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !title.trim()) return;
    await createTask.mutateAsync({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      assigned_agent_id: assignedAgentId || undefined,
    });
    handleClose();
  };

  const enabledAgents = (orgAgents ?? []).filter((a) => a.is_enabled);

  return (
    <>
      <Button variant="emerald" size="sm" onClick={() => setOpen(true)} disabled={!orgId}>
        <Plus className="w-4 h-4 mr-1.5" />
        New Task
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">New Task</h2>
              <button
                onClick={handleClose}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="E.g. Research competitor pricing"
                  autoFocus
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What should the agent accomplish?"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Assign to</Label>
                  <select
                    value={assignedAgentId}
                    onChange={(e) => setAssignedAgentId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {enabledAgents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {createTask.isError && (
                <p className="text-xs text-red-600">
                  Couldn&apos;t create the task. Please try again.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="emerald"
                  loading={createTask.isPending}
                  disabled={!title.trim() || createTask.isPending}
                >
                  Create Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
