import React from "react";
import { Header } from "@/components/layout/header";
import { MeetingsPage } from "@/components/meetings/meetings-page";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Meetings" };

export default function Meetings() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Meetings"
        subtitle="Schedule, conduct, and review AI-facilitated meetings"
        actions={
          <Button variant="emerald" size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Schedule Meeting
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6">
        <MeetingsPage />
      </div>
    </div>
  );
}
