"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  MessageSquare,
  FolderOpen,
  Brain,
  Video,
  Calendar,
  Mail,
  Globe,
  Activity,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  Building2,
  Bell,
  LogOut,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  experimental?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Command Center", href: "/command-center", icon: LayoutDashboard },
  { label: "My AI Team", href: "/team", icon: Users },
  { label: "Tasks & Projects", href: "/tasks", icon: CheckSquare },
  { label: "Team Chat", href: "/chat", icon: MessageSquare },
  { label: "Documents", href: "/documents", icon: FolderOpen },
  { label: "Company Knowledge", href: "/knowledge", icon: Brain },
  { label: "Meetings", href: "/meetings", icon: Video },
  { label: "Calendar", href: "/calendar", icon: Calendar, experimental: true },
  { label: "Email Assistant", href: "/email", icon: Mail, experimental: true },
  { label: "Web & Apps", href: "/web", icon: Globe, experimental: true },
  { label: "Activity & Approvals", href: "/approvals", icon: Activity },
  { label: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  orgName?: string;
  userDisplayName?: string;
  userEmail?: string;
  pendingApprovals?: number;
}

export function Sidebar({
  orgName = "My Company",
  userDisplayName = "Founder",
  userEmail = "",
  pendingApprovals = 0,
}: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-[#0f1623] border-r border-[#1e2d42] transition-all duration-300 flex-shrink-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo + workspace */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#1e2d42]">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">VenturePilot</p>
              <p className="text-[#94a3b8] text-xs truncate">{orgName}</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center mx-auto">
            <Zap className="w-4 h-4 text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-[#94a3b8] hover:text-white transition-colors ml-auto"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "sidebar-item",
                  isActive && "active",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 flex-shrink-0",
                    isActive ? "text-emerald-400" : "text-[#94a3b8]"
                  )}
                />
                {!collapsed && (
                  <>
                    <span className="flex-1">{item.label}</span>
                    {item.experimental && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-medium">
                        BETA
                      </span>
                    )}
                    {item.label === "Activity & Approvals" && pendingApprovals > 0 && (
                      <span className="w-5 h-5 bg-emerald-600 rounded-full text-white text-xs flex items-center justify-center">
                        {pendingApprovals}
                      </span>
                    )}
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-[#1e2d42] p-3">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <button className="text-[#94a3b8] hover:text-white p-1">
              <Bell className="w-4 h-4" />
            </button>
            <button className="text-[#94a3b8] hover:text-white p-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {userDisplayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{userDisplayName}</p>
              <p className="text-[#94a3b8] text-xs truncate">{userEmail}</p>
            </div>
            <div className="flex items-center gap-1">
              <button className="text-[#94a3b8] hover:text-white p-1 rounded">
                <Bell className="w-3.5 h-3.5" />
              </button>
              <Link href="/api/auth/signout">
                <button className="text-[#94a3b8] hover:text-white p-1 rounded">
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
