"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Message } from "@/types";
import { Button } from "@/components/ui/button";
import { Hash, Lock, Send, Paperclip, Plus, Bot, User, Loader, AlertTriangle } from "lucide-react";
import { useOrg } from "@/hooks/use-org";
import { useChannels, useMessages, useSendMessage } from "@/hooks/use-chat";
import { useOrgAgents } from "@/hooks/use-agents";

export function TeamChatPage() {
  const { orgId, userId } = useOrg();
  const [activeChannelId, setActiveChannelId] = useState<string | undefined>(undefined);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: channels, isLoading: channelsLoading, isError: channelsError } = useChannels(orgId ?? undefined);
  const { data: orgAgents } = useOrgAgents(orgId ?? undefined);

  const allChannels = channels ?? [];

  // Default to the first channel once channels load.
  useEffect(() => {
    if (!activeChannelId && allChannels.length > 0) {
      setActiveChannelId(allChannels[0].id);
    }
  }, [activeChannelId, allChannels]);

  const activeChannel = allChannels.find((c) => c.id === activeChannelId);

  const { data: messages, isLoading: messagesLoading } = useMessages(orgId ?? undefined, activeChannelId);
  const sendMessage = useSendMessage(orgId ?? "", activeChannelId ?? "");

  const agentNames = useMemo(() => {
    const map: Record<string, string> = {};
    (orgAgents ?? []).forEach((a) => {
      map[a.id] = a.name;
    });
    return map;
  }, [orgAgents]);

  const senderName = (msg: Message) => {
    if (msg.sender_type === "agent") return agentNames[msg.sender_id] || "Agent";
    return msg.sender_id === userId ? "You" : "Teammate";
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !activeChannelId || sendMessage.isPending) return;
    const text = input.trim();
    setInput("");
    sendMessage.mutate(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const generalChannels = allChannels.filter((c) => c.channel_type !== "direct");
  const directChannels = allChannels.filter((c) => c.channel_type === "direct");

  return (
    <div className="flex h-full">
      {/* Channel list */}
      <div className="w-64 bg-[#0f1623] flex-shrink-0 flex flex-col border-r border-[#1e2d42]">
        <div className="p-4 border-b border-[#1e2d42]">
          <h3 className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-3">Channels</h3>
          <button className="flex items-center gap-2 text-[#94a3b8] hover:text-white text-sm w-full">
            <Plus className="w-3.5 h-3.5" />
            Add channel
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {channelsLoading && (
            <div className="flex items-center justify-center py-6 text-[#64748b] text-xs">
              <Loader className="w-4 h-4 animate-spin mr-2" />
              Loading...
            </div>
          )}
          {channelsError && (
            <div className="text-center py-6 text-[#64748b] text-xs px-2">
              Couldn&apos;t load channels.
            </div>
          )}
          {!channelsLoading && !channelsError && allChannels.length === 0 && (
            <div className="text-center py-6 text-[#64748b] text-xs px-2">
              No channels yet.
            </div>
          )}
          {generalChannels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => setActiveChannelId(channel.id)}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                activeChannelId === channel.id
                  ? "bg-[#1e2d42] text-white"
                  : "text-[#94a3b8] hover:text-white hover:bg-[#1a2333]"
              )}
            >
              <Hash className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}

          {directChannels.length > 0 && (
            <>
              <div className="mt-4 mb-2">
                <h3 className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider px-3 mb-1">Direct</h3>
              </div>
              {directChannels.map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => setActiveChannelId(channel.id)}
                  className={cn(
                    "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                    activeChannelId === channel.id
                      ? "bg-[#1e2d42] text-white"
                      : "text-[#94a3b8] hover:text-white hover:bg-[#1a2333]"
                  )}
                >
                  <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{channel.name}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-white">
        {!activeChannel ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
            {channelsLoading ? "Loading channels..." : "Select a channel to start chatting"}
          </div>
        ) : (
          <>
            {/* Channel header */}
            <div className="px-6 py-3 border-b bg-white flex items-center gap-3">
              <Hash className="w-4 h-4 text-slate-400" />
              <div>
                <span className="font-semibold text-slate-900">{activeChannel.name}</span>
                {activeChannel.description && (
                  <span className="text-slate-400 text-sm ml-2">— {activeChannel.description}</span>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {messagesLoading && (
                <div className="flex items-center justify-center py-10 text-slate-400">
                  <Loader className="w-5 h-5 animate-spin mr-2" />
                  Loading messages...
                </div>
              )}

              {!messagesLoading && (messages ?? []).length === 0 && (
                <div className="text-center py-10 text-slate-400">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No messages yet. Say hello to your team.</p>
                </div>
              )}

              {(messages ?? []).map((msg) => (
                <div key={msg.id} className="flex items-start gap-3">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0",
                      msg.sender_type === "agent" ? "bg-emerald-600" : "bg-blue-600"
                    )}
                  >
                    {msg.sender_type === "agent" ? (
                      <Bot className="w-4 h-4" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-sm font-semibold text-slate-900">{senderName(msg)}</span>
                      {msg.sender_type === "agent" && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">AI</span>
                      )}
                      <span className="text-xs text-slate-400">{formatRelativeTime(msg.created_at)}</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}

              <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <div className="px-6 py-4 border-t bg-white">
              <div className="flex items-end gap-3 bg-slate-50 rounded-xl border border-slate-200 px-4 py-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Message #${activeChannel.name} — press Enter to send`}
                  className="flex-1 bg-transparent resize-none text-sm text-slate-800 placeholder-slate-400 focus:outline-none min-h-[24px] max-h-32"
                  rows={1}
                />
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button className="text-slate-400 hover:text-slate-600">
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <Button
                    variant="emerald"
                    size="icon"
                    className="h-8 w-8"
                    onClick={handleSend}
                    disabled={!input.trim() || sendMessage.isPending}
                  >
                    {sendMessage.isPending ? (
                      <Loader className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
