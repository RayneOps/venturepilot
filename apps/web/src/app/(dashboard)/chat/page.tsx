import React from "react";
import { Header } from "@/components/layout/header";
import { TeamChatPage } from "@/components/chat/team-chat-page";

export const metadata = { title: "Team Chat" };

export default function ChatPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Team Chat" subtitle="Communicate with your AI team and colleagues" />
      <div className="flex-1 overflow-hidden">
        <TeamChatPage />
      </div>
    </div>
  );
}
