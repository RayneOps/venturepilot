import React from "react";
import { Header } from "@/components/layout/header";
import { DocumentsPage } from "@/components/documents/documents-page";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

export const metadata = { title: "Documents" };

export default function Documents() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Documents"
        subtitle="Manage files, knowledge, and AI-generated deliverables"
        actions={
          <Button variant="emerald" size="sm">
            <Upload className="w-4 h-4 mr-1.5" />
            Upload
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6">
        <DocumentsPage />
      </div>
    </div>
  );
}
