import React from "react";
import { Header } from "@/components/layout/header";
import { AITeamPage } from "@/components/agents/ai-team-page";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "My AI Team" };

export default function TeamPage() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="My AI Team"
        subtitle="Manage and configure your specialized AI agents"
        actions={
          <Button variant="emerald" size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Configure Agent
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6">
        <AITeamPage />
      </div>
    </div>
  );
}
