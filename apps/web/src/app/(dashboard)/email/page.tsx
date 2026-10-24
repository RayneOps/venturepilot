import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { Mail } from "lucide-react";

export const metadata = { title: "Email Assistant" };

export default function EmailPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Email Assistant" subtitle="AI-assisted email drafting and summarization" actions={<Badge variant="warning">BETA</Badge>} />
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <Mail className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Email integration coming soon</p>
          <p className="text-sm text-slate-400 mt-1">Connect your email provider in Settings to enable AI-assisted email management. All external emails require your approval before sending.</p>
        </div>
      </div>
    </div>
  );
}
