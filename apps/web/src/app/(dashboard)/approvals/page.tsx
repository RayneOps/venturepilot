import React from "react";
import { Header } from "@/components/layout/header";
import { ApprovalsPage } from "@/components/approvals/approvals-page";

export const metadata = { title: "Activity & Approvals" };

export default function Approvals() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Activity & Approvals"
        subtitle="Review pending agent actions and monitor workspace activity"
      />
      <div className="flex-1 overflow-y-auto p-6">
        <ApprovalsPage />
      </div>
    </div>
  );
}
