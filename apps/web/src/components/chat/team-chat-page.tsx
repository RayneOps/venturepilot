"use client";

import React, { useState, useRef, useEffect } from "react";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Channel, Message } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Hash, Lock, Send, Paperclip, Plus, Bot, User, Loader } from "lucide-react";
import { api } from "@/lib/api";

const MOCK_CHANNELS: Channel[] = [
  { id: "1", organization_id: "org-1", name: "general", type: "general", is_private: false, member_count: 5, description: "Company-wide announcements and discussion" },
  { id: "2", organization_id: "org-1", name: "strategy", type: "department", is_private: false, member_count: 3, description: "Strategic planning and executive decisions" },
  { id: "3", organization_id: "org-1", name: "research", type: "department", is_private: false, member_count: 2, description: "Market research and competitive analysis" },
  { id: "4", organization_id: "org-1", name: "product", type: "department", is_private: false, member_count: 2, description: "Product development and roadmap" },
  { id: "5", organization_id: "org-1", name: "chief-of-staff", type: "direct", is_private: true, member_count: 2, description: "Direct channel with Chief of Staff" },
];

const MOCK_MESSAGES: Record<string, Message[]> = {
  "1": [
    { id: "m1", channel_id: "1", sender_id: "agent-cos", sender_type: "agent", sender_name: "Chief of Staff", content: "Good morning! I've reviewed your company profile and I'm ready to coordinate your AI team. What's our top priority today?", created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: "m2", channel_id: "1", sender_id: "user-1", sender_type: "user", sender_name: "You", content: "Let's focus on the market research. I need a competitive analysis done.", created_at: new Date(Date.now() - 3500000).toISOString() },
    { id: "m3", channel_id: "1", sender_id: "agent-cos", sender_type: "agent", sender_name: "Chief of Staff", content: "Understood. I've delegated a market research task to our Market Researcher. They'll analyze the top 5 competitors, compare pricing and features, and deliver a comprehensive report. Expected completion: 2-3 hours. I'll notify you when it's ready for review.", created_at: new Date(Date.now() - 3400000).toISOString() },
    { id: "m4", channel_id: "1", sender_id: "agent-market-research", sender_type: "agent", sender_name: "Market Researcher", content: "Task received. I'm beginning the competitive analysis now. I'll research each competitor's pricing, features, target customers, and positioning. I'll cite all sources in the final report.", created_at: new Date(Date.now() - 3300000).toISOString() },
  ],
  "5": [
    { id: "m10", channel_id: "5", sender_id: "agent-cos", sender_type: "agent", sender_name: "Chief of Staff", content: "Ready to help. What would you like to accomplish today?", created_at: new Date(Date.now() - 7200000).toISOString() },
  ],
};

export function TeamChatPage() {
  const [activeChannel, setActiveChannel] = useState<Channel>(MOCK_CHANNELS[0]);
  const [messages, setMessages] = useState<Message[]>(MOCK_MESSAGES["1"] || []);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleChannelChange = (channel: Channel) => {
    setActiveChannel(channel);
    setMessages(MOCK_MESSAGES[channel.id] || []);
  };

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");

    const userMsg: Message = {
      id: `m-${Date.now()}`,
      channel_id: activeChannel.id,
      sender_id: "user-1",
      sender_type: "user",
      sender_name: "You",
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    setAgentTyping(true);

    // Simulate agent response
    setTimeout(() => {
      const agentMsg: Message = {
        id: `m-${Date.now() + 1}`,
        channel_id: activeChannel.id,
        sender_id: "agent-cos",
        sender_type: "agent",
        sender_name: "Chief of Staff",
        content: `I've received your message: "${text}". Let me coordinate with the appropriate agents to address this. I'll get back to you shortly with a plan.`,
        created_at: new Date().toISOString(),
      };
      setAgentTyping(false);
      setMessages((prev) => [...prev, agentMsg]);
      setSending(false);
    }, 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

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
          {MOCK_CHANNELS.filter((c) => c.type !== "direct").map((channel) => (
            <button
              key={channel.id}
              onClick={() => handleChannelChange(channel)}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                activeChannel.id === channel.id
                  ? "bg-[#1e2d42] text-white"
                  : "text-[#94a3b8] hover:text-white hover:bg-[#1a2333]"
              )}
            >
              <Hash className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}

          <div className="mt-4 mb-2">
            <h3 className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider px-3 mb-1">Direct</h3>
          </div>
          {MOCK_CHANNELS.filter((c) => c.type === "direct").map((channel) => (
            <button
              key={channel.id}
              onClick={() => handleChannelChange(channel)}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                activeChannel.id === channel.id
                  ? "bg-[#1e2d42] text-white"
                  : "text-[#94a3b8] hover:text-white hover:bg-[#1a2333]"
              )}
            >
              <Lock className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-white">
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
          {messages.map((msg) => (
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
                  <span className="text-sm font-semibold text-slate-900">{msg.sender_name}</span>
                  {msg.sender_type === "agent" && (
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">AI</span>
                  )}
                  <span className="text-xs text-slate-400">{formatRelativeTime(msg.created_at)}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}

          {agentTyping && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="flex items-center gap-1 py-2">
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          )}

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
                onClick={sendMessage}
                disabled={!input.trim() || sending}
              >
                {sending ? (
                  <Loader className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
