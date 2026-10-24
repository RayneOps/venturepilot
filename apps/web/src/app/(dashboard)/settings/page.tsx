import React from "react";
import { Header } from "@/components/layout/header";
import { SettingsPage } from "@/components/settings/settings-page";

export const metadata = { title: "Settings" };

export default function Settings() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Settings" subtitle="Configure your workspace, agents, and integrations" />
      <div className="flex-1 overflow-y-auto p-6">
        <SettingsPage />
      </div>
    </div>
  );
}
