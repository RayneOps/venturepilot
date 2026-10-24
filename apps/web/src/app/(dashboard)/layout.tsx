import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const displayName =
    user.user_metadata?.display_name || user.email?.split("@")[0] || "Founder";
  const orgName = user.user_metadata?.company_name || "My Company";

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        orgName={orgName}
        userDisplayName={displayName}
        userEmail={user.email || ""}
        pendingApprovals={0}
      />
      <main className="flex-1 overflow-y-auto flex flex-col">
        {children}
      </main>
    </div>
  );
}
