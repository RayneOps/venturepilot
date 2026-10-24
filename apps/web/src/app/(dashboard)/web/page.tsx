import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { Globe } from "lucide-react";

export const metadata = { title: "Web & Applications" };

export default function WebPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Web & Applications" subtitle="Browser automation and web research" actions={<Badge variant="warning">BETA</Badge>} />
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Browser automation coming soon</p>
          <p className="text-sm text-slate-400 mt-1">Supervised web research and form preparation. All submissions require explicit approval. Automated bypassing of security checks is not supported.</p>
        </div>
      </div>
    </div>
  );
}
