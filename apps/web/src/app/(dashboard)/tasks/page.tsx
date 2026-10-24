import React from "react";
import { Header } from "@/components/layout/header";
import { TasksPage } from "@/components/tasks/tasks-page";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Tasks & Projects" };

export default function Tasks() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Tasks & Projects"
        subtitle="Manage delegated work and monitor agent execution"
        actions={
          <Button variant="emerald" size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            New Task
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6">
        <TasksPage />
      </div>
    </div>
  );
}
