"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, User, Bot, Zap, Bell, Shield, Database, CheckCircle, XCircle, AlertTriangle } from "lucide-react";

const TABS = [
  { id: "workspace", label: "Workspace", icon: Building2 },
  { id: "profile", label: "Profile", icon: User },
  { id: "agents", label: "AI Agents", icon: Bot },
  { id: "integrations", label: "Integrations", icon: Zap },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

const INTEGRATIONS = [
  { id: "anthropic", name: "Anthropic (Claude)", description: "Primary AI for deep reasoning and analysis", status: "unconfigured", type: "ai" },
  { id: "openai", name: "OpenAI (GPT-4o)", description: "Fast general-purpose AI tasks", status: "unconfigured", type: "ai" },
  { id: "google", name: "Google AI (Gemini)", description: "Research and multimodal tasks", status: "unconfigured", type: "ai" },
  { id: "livekit", name: "LiveKit", description: "Real-time voice meetings", status: "unconfigured", type: "voice" },
  { id: "supabase", name: "Supabase", description: "Database, auth, and storage", status: "configured", type: "infra" },
  { id: "langfuse", name: "Langfuse", description: "AI observability and tracing", status: "unconfigured", type: "observability" },
  { id: "mem0", name: "Mem0", description: "Persistent agent memory", status: "unconfigured", type: "memory" },
];

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState("workspace");

  return (
    <div className="flex gap-6 max-w-5xl">
      {/* Tabs */}
      <div className="w-48 flex-shrink-0">
        <nav className="space-y-0.5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm transition-colors ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white font-medium"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 space-y-6">
        {activeTab === "workspace" && (
          <>
            <Card>
              <CardHeader><CardTitle>Company Profile</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Company Name</Label>
                    <Input defaultValue="My Company" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Industry</Label>
                    <Input defaultValue="Technology" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business Stage</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                      <option>Pre-seed</option>
                      <option>Seed</option>
                      <option>Series A</option>
                      <option>Growth</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Website</Label>
                    <Input placeholder="https://company.com" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Company Description</Label>
                  <textarea
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                    placeholder="Describe what your company does..."
                  />
                </div>
                <Button variant="emerald" size="sm">Save Changes</Button>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "integrations" && (
          <Card>
            <CardHeader>
              <CardTitle>Service Integrations</CardTitle>
              <p className="text-sm text-slate-500">Configure external services used by your AI team</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {INTEGRATIONS.map((integration) => (
                <div key={integration.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      integration.status === "configured" ? "bg-emerald-100" : "bg-slate-100"
                    }`}>
                      {integration.status === "configured" ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{integration.name}</p>
                      <p className="text-xs text-slate-500">{integration.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={integration.status === "configured" ? "success" : "secondary"}
                      className="text-xs"
                    >
                      {integration.status}
                    </Badge>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      {integration.status === "configured" ? "Configure" : "Connect"}
                    </Button>
                  </div>
                </div>
              ))}
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs text-amber-700">
                  <strong>Note:</strong> AI model providers require valid API keys to enable agent execution.
                  Add your API keys in Settings → Integrations to activate the AI team.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "agents" && (
          <Card>
            <CardHeader><CardTitle>Agent Configuration</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-slate-500 mb-4">Global agent settings. Per-agent configuration is available on the AI Team page.</p>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Default Model</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                      <option>claude-opus-5-5</option>
                      <option>claude-sonnet-5-5</option>
                      <option>gpt-4o</option>
                      <option>gemini-2.0-flash</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Monthly Budget (USD)</Label>
                    <Input type="number" defaultValue="50" placeholder="50" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Tool Calls / Task</Label>
                    <Input type="number" defaultValue="25" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Delegation Depth</Label>
                    <Input type="number" defaultValue="3" />
                  </div>
                </div>
                <Button variant="emerald" size="sm">Save Agent Settings</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {(activeTab === "profile" || activeTab === "notifications" || activeTab === "security") && (
          <Card>
            <CardContent className="py-12 text-center text-slate-400">
              <Database className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">Coming soon</p>
              <p className="text-xs mt-1">{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} settings will be available in the next update</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
