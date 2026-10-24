import { Header } from "@/components/layout/header";
import { Brain, Lock } from "lucide-react";

export const metadata = { title: "Company Knowledge" };

export default function KnowledgePage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Company Knowledge" subtitle="Organizational memory and approved facts" />
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Brain className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="font-semibold text-slate-900 mb-2">Company Knowledge Base</h2>
          <p className="text-slate-500 text-sm mb-4">
            Approved facts about your company, prior decisions, strategic goals, and verified findings from your AI team. Upload documents to expand the knowledge base.
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
            Knowledge extraction runs automatically when documents are indexed and after AI-generated deliverables are approved.
          </div>
        </div>
      </div>
    </div>
  );
}
