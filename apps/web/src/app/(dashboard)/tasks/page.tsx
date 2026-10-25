import React from "react";
import { Header } from "@/components/layout/header";
import { TasksPage } from "@/components/tasks/tasks-page";
import { NewTaskButton } from "@/components/tasks/new-task-button";

export const metadata = { title: "Tasks & Projects" };

export default function Tasks() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Tasks & Projects"
        subtitle="Manage delegated work and monitor agent execution"
        actions={<NewTaskButton />}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <TasksPage />
      </div>
    </div>
  );
}
