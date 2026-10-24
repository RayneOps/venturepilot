import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";

export const metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Calendar" subtitle="Scheduled meetings and task deadlines" actions={<Badge variant="warning">BETA</Badge>} />
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Calendar view coming soon</p>
          <p className="text-sm text-slate-400 mt-1">Schedule meetings from the Meetings page</p>
        </div>
      </div>
    </div>
  );
}
