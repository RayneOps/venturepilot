import React from "react";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/header";
import { CommandCenter } from "@/components/command-center/command-center";

export const metadata = { title: "Command Center" };

export default async function CommandCenterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const displayName =
    user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Founder";

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Command Center"
        subtitle={`Good day, ${displayName}. Here's your workspace overview.`}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <CommandCenter displayName={displayName} />
      </div>
    </div>
  );
}
