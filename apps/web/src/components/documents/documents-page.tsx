"use client";

import React, { useState, useCallback } from "react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import type { DocumentStatus } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/hooks/use-org";
import { useDocuments, useUploadDocument } from "@/hooks/use-documents";
import {
  FileText,
  File,
  FileSpreadsheet,
  Image,
  Folder,
  Search,
  Upload,
  CheckCircle,
  Loader,
  XCircle,
  Clock,
  AlertTriangle,
  Download,
  Eye,
  MoreHorizontal,
} from "lucide-react";

const FOLDERS = ["All", "Plans", "Strategy", "Research", "Deliverables", "Design", "Finance"];

const STATUS_CONFIG: Record<DocumentStatus, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  uploaded: { icon: Clock, color: "text-slate-400", label: "Uploaded" },
  processing: { icon: Loader, color: "text-blue-500", label: "Processing" },
  indexed: { icon: CheckCircle, color: "text-emerald-600", label: "Indexed" },
  failed: { icon: XCircle, color: "text-red-500", label: "Failed" },
};

function getFileIcon(type: string) {
  switch (type.toLowerCase()) {
    case "pdf": return <FileText className="w-5 h-5 text-red-500" />;
    case "xlsx": case "csv": return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
    case "png": case "jpg": case "jpeg": return <Image className="w-5 h-5 text-purple-500" />;
    case "docx": case "txt": return <FileText className="w-5 h-5 text-blue-500" />;
    default: return <File className="w-5 h-5 text-slate-400" />;
  }
}

function formatSize(bytes: number): string {
  if (bytes > 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${(bytes / 1_000).toFixed(0)} KB`;
}

export function DocumentsPage() {
  const { orgId } = useOrg();
  const [selectedFolder, setSelectedFolder] = useState("All");
  const [search, setSearch] = useState("");
  const [dragging, setDragging] = useState(false);

  const { data: documents, isLoading, isError } = useDocuments(orgId ?? undefined);
  const uploadDocument = useUploadDocument(orgId ?? "");

  const allDocuments = documents ?? [];
  const filtered = allDocuments.filter((doc) => {
    const matchFolder = selectedFolder === "All" || doc.folder === selectedFolder;
    const matchSearch = !search || doc.name.toLowerCase().includes(search.toLowerCase());
    return matchFolder && matchSearch;
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);
  const handleDragLeave = useCallback(() => setDragging(false), []);
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (!orgId) return;
      const files = Array.from(e.dataTransfer.files);
      files.forEach((file) => {
        const formData = new FormData();
        formData.append("file", file);
        if (selectedFolder !== "All") formData.append("folder", selectedFolder);
        uploadDocument.mutate(formData);
      });
    },
    [orgId, selectedFolder, uploadDocument]
  );

  return (
    <div className="flex gap-6">
      {/* Sidebar */}
      <div className="w-48 flex-shrink-0">
        <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Folders</h3>
        <div className="space-y-0.5">
          {FOLDERS.map((folder) => {
            const count = folder === "All"
              ? allDocuments.length
              : allDocuments.filter((d) => d.folder === folder).length;
            return (
              <button
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                className={cn(
                  "flex items-center justify-between w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                  selectedFolder === folder
                    ? "bg-emerald-50 text-emerald-700 font-medium"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                <div className="flex items-center gap-2">
                  <Folder className="w-3.5 h-3.5" />
                  {folder}
                </div>
                <span className="text-xs text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 space-y-4">
        {/* Search and upload */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
            dragging
              ? "border-emerald-400 bg-emerald-50"
              : "border-slate-200 bg-slate-50 hover:border-emerald-300"
          )}
        >
          <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">
            Drop files here to upload
          </p>
          <p className="text-xs text-slate-400 mt-1">
            PDF, DOCX, XLSX, CSV, PNG, JPEG up to 50 MB
          </p>
        </div>

        {/* Documents list */}
        <div className="space-y-2">
          {isLoading && (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader className="w-5 h-5 animate-spin mr-2" />
              Loading documents...
            </div>
          )}
          {isError && (
            <div className="text-center py-12 text-slate-400">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Couldn&apos;t load documents. Try refreshing the page.</p>
            </div>
          )}
          {!isLoading && !isError && filtered.map((doc) => {
            const statusCfg = STATUS_CONFIG[doc.status];
            const StatusIcon = statusCfg.icon;
            return (
              <div
                key={doc.id}
                className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-sm transition-all flex items-center gap-4"
              >
                <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  {getFileIcon(doc.file_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-slate-900 truncate">{doc.name}</p>
                    {doc.folder && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 flex-shrink-0">
                        {doc.folder}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-slate-400">{formatSize(doc.file_size)}</span>
                    <span className="text-xs text-slate-400">{formatRelativeTime(doc.created_at)}</span>
                    <div className={cn("flex items-center gap-1 text-xs", statusCfg.color)}>
                      <StatusIcon className={cn("w-3 h-3", doc.status === "processing" && "animate-spin")} />
                      {statusCfg.label}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7">
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7">
                    <MoreHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  </Button>
                </div>
              </div>
            );
          })}
          {!isLoading && !isError && filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No documents found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
