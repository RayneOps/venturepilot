"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Zap, ArrowRight, ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AGENT_DEFINITIONS } from "@/lib/agent-definitions";
import { cn } from "@/lib/utils";
import { useOrg } from "@/hooks/use-org";
import { useEnableAgent } from "@/hooks/use-agents";
import { useCreateTask } from "@/hooks/use-tasks";

const INDUSTRIES = ["Technology", "E-commerce", "Healthcare", "Finance", "Education", "Media", "Real Estate", "Food & Beverage", "Professional Services", "Other"];
const STAGES = ["Idea", "Pre-seed", "Seed", "Series A", "Series B", "Growth", "Established"];

const STEPS = ["Profile", "Company", "Goals", "Team", "First Mission"];

export default function OnboardingPage() {
  const router = useRouter();
  const { orgId } = useOrg();
  const enableAgent = useEnableAgent(orgId ?? "");
  const createTask = useCreateTask(orgId ?? "");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Form state
  const [profile, setProfile] = useState({ display_name: "", role: "Founder", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  const [company, setCompany] = useState({ name: "", industry: "", stage: "", description: "", website: "" });
  const [goals, setGoals] = useState({ short_term: "", long_term: "", challenges: "", priorities: "" });
  const [selectedAgents, setSelectedAgents] = useState<Set<string>>(new Set(["chief_of_staff"]));
  const [firstMission, setFirstMission] = useState("");

  const toggleAgent = (role: string) => {
    if (role === "chief_of_staff") return;
    setSelectedAgents((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      if (orgId) {
        // Persist the agents the founder selected. `useOrg()` derives `orgId`
        // from user_metadata.organization_id set at signup — there is no
        // organization-creation endpoint to call here, so this just enables
        // the agents and creates the first task against the org that
        // already exists.
        await Promise.all(
          Array.from(selectedAgents).map((role) =>
            enableAgent.mutateAsync({ role, enabled: true })
          )
        );

        if (firstMission.trim()) {
          await createTask.mutateAsync({
            title: firstMission.trim().slice(0, 120),
            description: firstMission.trim(),
            priority: "high",
          });
        }
      }
    } catch (err) {
      // Non-fatal: the founder can still reach the workspace and retry
      // enabling agents / creating tasks from there.
      console.error("Failed to persist onboarding selections", err);
    } finally {
      setLoading(false);
      router.push("/command-center");
    }
  };

  const canContinue = () => {
    if (step === 0) return profile.display_name.trim().length > 0;
    if (step === 1) return company.name.trim().length > 0 && company.industry && company.stage;
    if (step === 2) return goals.short_term.trim().length > 0;
    if (step === 3) return selectedAgents.size >= 1;
    if (step === 4) return firstMission.trim().length > 10;
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <p className="font-bold text-white text-xl">VenturePilot AI — Setup</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between mb-6 px-2">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                  i < step
                    ? "bg-emerald-500 text-white"
                    : i === step
                    ? "bg-white text-slate-900 ring-2 ring-emerald-500"
                    : "bg-slate-700 text-slate-400"
                )}
              >
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span
                className={cn(
                  "hidden md:block text-xs ml-1.5",
                  i === step ? "text-white font-medium" : "text-slate-500"
                )}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <div className={cn("w-8 md:w-12 h-px mx-2", i < step ? "bg-emerald-500" : "bg-slate-700")} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Tell us about yourself</h2>
                <p className="text-slate-500 text-sm mt-1">Help your AI team understand who they're working with</p>
              </div>
              <div className="space-y-1.5">
                <Label>Your name</Label>
                <Input value={profile.display_name} onChange={(e) => setProfile((p) => ({ ...p, display_name: e.target.value }))} placeholder="Alex Johnson" />
              </div>
              <div className="space-y-1.5">
                <Label>Your role</Label>
                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={profile.role} onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}>
                  <option>Founder</option>
                  <option>CEO</option>
                  <option>CTO</option>
                  <option>Product Lead</option>
                  <option>Solo Operator</option>
                </select>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Your company</h2>
                <p className="text-slate-500 text-sm mt-1">This context helps your agents make better decisions</p>
              </div>
              <div className="space-y-1.5">
                <Label>Company name *</Label>
                <Input value={company.name} onChange={(e) => setCompany((c) => ({ ...c, name: e.target.value }))} placeholder="Acme Inc." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Industry *</Label>
                  <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={company.industry} onChange={(e) => setCompany((c) => ({ ...c, industry: e.target.value }))}>
                    <option value="">Select...</option>
                    {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Stage *</Label>
                  <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={company.stage} onChange={(e) => setCompany((c) => ({ ...c, stage: e.target.value }))}>
                    <option value="">Select...</option>
                    {STAGES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <textarea
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                  value={company.description}
                  onChange={(e) => setCompany((c) => ({ ...c, description: e.target.value }))}
                  placeholder="What does your company do? Who do you serve?"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Your goals</h2>
                <p className="text-slate-500 text-sm mt-1">Your AI team will align their work with these objectives</p>
              </div>
              <div className="space-y-1.5">
                <Label>Short-term goals (next 90 days) *</Label>
                <textarea className="flex min-h-[72px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" value={goals.short_term} onChange={(e) => setGoals((g) => ({ ...g, short_term: e.target.value }))} placeholder="E.g. Validate product-market fit, acquire first 10 paying customers..." />
              </div>
              <div className="space-y-1.5">
                <Label>Long-term vision</Label>
                <textarea className="flex min-h-[72px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" value={goals.long_term} onChange={(e) => setGoals((g) => ({ ...g, long_term: e.target.value }))} placeholder="Where do you want to be in 2-3 years?" />
              </div>
              <div className="space-y-1.5">
                <Label>Current challenges</Label>
                <Input value={goals.challenges} onChange={(e) => setGoals((g) => ({ ...g, challenges: e.target.value }))} placeholder="E.g. Finding product-market fit, pricing strategy..." />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Select your AI team</h2>
                <p className="text-slate-500 text-sm mt-1">Choose the specialists you want available. You can always change this later.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {AGENT_DEFINITIONS.map((agent) => {
                  const isSelected = selectedAgents.has(agent.role);
                  const isCore = agent.is_core;
                  return (
                    <button
                      key={agent.role}
                      onClick={() => toggleAgent(agent.role)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border text-left transition-all",
                        isSelected ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-300",
                        isCore && "cursor-default"
                      )}
                    >
                      <span className="text-xl">{agent.avatar_emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900">{agent.name}</p>
                        <p className="text-xs text-slate-500">{agent.department}</p>
                      </div>
                      {isCore ? (
                        <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded flex-shrink-0">CORE</span>
                      ) : (
                        <div className={cn("w-4 h-4 rounded border flex items-center justify-center flex-shrink-0", isSelected ? "bg-emerald-600 border-emerald-600" : "border-slate-300")}>
                          {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400">{selectedAgents.size} agent{selectedAgents.size > 1 ? "s" : ""} selected</p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Your first mission</h2>
                <p className="text-slate-500 text-sm mt-1">What do you want your AI team to accomplish first? Your Chief of Staff will coordinate the work.</p>
              </div>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                value={firstMission}
                onChange={(e) => setFirstMission(e.target.value)}
                placeholder="E.g. Research the market for our product, identify 5 competitors, and prepare a strategic positioning report..."
              />
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-700">
                Your Chief of Staff will break this down into tasks, assign them to the right agents, and begin execution. You'll see progress in real time.
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <Button
              variant="ghost"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                variant="emerald"
                onClick={() => setStep((s) => s + 1)}
                disabled={!canContinue()}
              >
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                variant="emerald"
                onClick={handleFinish}
                loading={loading}
                disabled={!canContinue() || loading}
              >
                Launch my workspace
                <Zap className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
