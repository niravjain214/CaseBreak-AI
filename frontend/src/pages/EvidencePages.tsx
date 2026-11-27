import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Trash2,
  UploadCloud,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { EvidenceItem, EvidenceType, ProcessingStatus } from "@/types/casebreak";

const SUPPORTED_FORMATS = ["PDF", "DOCX", "CSV", "XLSX", "TXT", "PNG / JPG", "MP4"];

function inferEvidenceType(filename: string): EvidenceType {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".mp4") || lower.endsWith(".mov") || lower.endsWith(".avi") || lower.endsWith(".mkv")) {
    return "video";
  }
  if (lower.endsWith(".csv") || lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    return "tabular";
  }
  if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp")) {
    return "image";
  }
  return "document";
}

function getTypeLabel(type: EvidenceType) {
  switch (type) {
    case "document":
      return "Document";
    case "tabular":
      return "Spreadsheet / Log";
    case "image":
      return "Image";
    case "video":
      return "Video";
  }
}

function getTypeIcon(type: EvidenceType) {
  switch (type) {
    case "tabular":
      return FileSpreadsheet;
    case "image":
      return ImageIcon;
    case "video":
      return Film;
    default:
      return FileText;
  }
}

function getStatusDisplay(status: ProcessingStatus) {
  switch (status) {
    case "queued":
      return { label: "Uploaded", variant: "neutral" as const, icon: Clock };
    case "processing":
      return { label: "Processing", variant: "plum" as const, icon: Clock };
    case "completed":
      return { label: "Completed", variant: "sage" as const, icon: CheckCircle2 };
    case "failed":
      return { label: "Failed", variant: "terracotta" as const, icon: AlertCircle };
  }
}

function EvidenceWorkspace({ scopedCaseId }: { scopedCaseId?: string }) {
  const { cases, evidence, uploadEvidence, deleteEvidence } = useAppStore();
  const [selectedCaseId, setSelectedCaseId] = useState(scopedCaseId ?? cases[0]?.id ?? "");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [uploadType, setUploadType] = useState<EvidenceType>("document");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<EvidenceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; filename: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const validSelectedCaseId = cases.some((c) => c.id === selectedCaseId)
    ? selectedCaseId
    : (cases[0]?.id ?? "");
  const effectiveCaseId = scopedCaseId ?? validSelectedCaseId;

  const visible = evidence.filter((e) => {
    const matchCase = scopedCaseId ? e.caseId === scopedCaseId : true;
    const matchType = typeFilter === "all" || e.type === typeFilter;
    return matchCase && matchType;
  });
  const videos = visible.filter((e) => e.type === "video");

  const handleFileChosen = (file: File | null) => {
    setSelectedFile(file);
    if (file) {
      setUploadType(inferEvidenceType(file.name));
    }
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const file = selectedFile ?? fileRef.current?.files?.[0] ?? null;
    if (!file || !effectiveCaseId) return;
    uploadEvidence({ caseId: effectiveCaseId, file, type: uploadType });
    setUploadNotice(`"${file.name}" was uploaded and queued for extraction.`);
    setSelectedFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    if (file) {
      handleFileChosen(file);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
          {scopedCaseId ? "Case Evidence" : "Evidence Vault"}
        </h1>
        <p className="mt-1 text-sm text-[#817C83]">
          Upload files, track processing status, and inspect what information CaseBreak AI extracted.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Evidence Files</CardTitle>
          <p className="text-xs text-[#817C83]">
            Original files remain preserved separately while AI extracts searchable text and summaries.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                dragActive
                  ? "border-[#4B315E] bg-[#F0EAF3]"
                  : "border-[#E5DED5] bg-[#F4F0E8]/45 hover:border-[#4B315E]/50"
              )}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E9E1EF] text-[#4B315E]">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#34313A]">
                {selectedFile ? selectedFile.name : "Drag and drop a file here"}
              </p>
              <p className="mt-1 text-xs text-[#817C83]">
                {selectedFile
                  ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB selected · Ready to upload`
                  : "Or browse from your device"}
              </p>

              <input
                ref={fileRef}
                type="file"
                className="sr-only"
                onChange={(e) => handleFileChosen(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => fileRef.current?.click()}
              >
                Browse Files
              </Button>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                <span className="text-[11px] text-[#817C83]">Supported:</span>
                {SUPPORTED_FORMATS.map((fmt) => (
                  <span
                    key={fmt}
                    className="rounded-md border border-[#E5DED5] bg-[#FFFEFC] px-2 py-0.5 text-[11px] font-medium text-[#34313A]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {!scopedCaseId && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
                    Assign to Case
                  </label>
                  <Select
                    value={effectiveCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    aria-label="Target case"
                  >
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.title}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
                  Evidence Category
                </label>
                <Select
                  value={uploadType}
                  onChange={(e) => setUploadType(e.target.value as EvidenceType)}
                  aria-label="Evidence type"
                >
                  <option value="document">Document (PDF / DOCX / TXT)</option>
                  <option value="tabular">Spreadsheet / Log (CSV / XLSX)</option>
                  <option value="image">Image (PNG / JPG)</option>
                  <option value="video">Video (MP4)</option>
                </Select>
              </div>

              <div className={cn("flex items-end", scopedCaseId && "sm:col-span-2 sm:justify-end")}>
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={!effectiveCaseId || !selectedFile}
                >
                  <UploadCloud className="h-4 w-4" />
                  Upload &amp; Process
                </Button>
              </div>
            </div>

            {uploadNotice && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#899B83]/35 bg-[#E5EBE1] px-3.5 py-2.5 text-xs text-[#3F513A]">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  {uploadNotice}
                </span>
                <button
                  type="button"
                  onClick={() => setUploadNotice(null)}
                  className="font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {videos.length > 0 && <VideoStatusCard videos={videos} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#4B315E]">
            Uploaded Evidence ({visible.length})
          </h2>
          <p className="text-xs text-[#817C83]">
            Select any item to preview extracted details and status
          </p>
        </div>
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-44"
          aria-label="Filter evidence type"
        >
          <option value="all">All File Types</option>
          <option value="document">Documents</option>
          <option value="tabular">Spreadsheets / Logs</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
        </Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No evidence items yet"
          description="Drag and drop a document, spreadsheet, image, or video clip above to begin."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const Icon = getTypeIcon(item.type);
            const statusInfo = getStatusDisplay(item.status);
            const StatusIcon = statusInfo.icon;
            const linkedCase = cases.find((c) => c.id === item.caseId);

            return (
              <Card key={item.id} className="hover:border-[#D6CDC2]">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0EAF3] text-[#4B315E]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#34313A]">
                          {item.filename}
                        </span>
                        <Badge variant="neutral">{getTypeLabel(item.type)}</Badge>
                        <Badge variant={statusInfo.variant}>
                          <StatusIcon className="h-3 w-3" />
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-[#817C83]">
                        {item.extractedSummary}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#817C83]">
                        <span>Uploaded {item.uploadedAt}</span>
                        <span>Size: {item.sizeLabel}</span>
                        {!scopedCaseId && linkedCase && (
                          <span className="font-medium text-[#4B315E]">
                            Case {linkedCase.code}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewItem(item)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: item.id, filename: item.filename })}
                      aria-label={`Delete ${item.filename}`}
                      className="rounded-lg p-2 text-[#817C83] transition-colors hover:bg-[#F8ECE8] hover:text-[#8C4F3B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.filename ?? "Evidence Preview"}
        description={
          previewItem
            ? `${getTypeLabel(previewItem.type)} · Uploaded ${previewItem.uploadedAt} · ${previewItem.sizeLabel}`
            : undefined
        }
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#817C83]">Processing status:</span>
              <Badge variant={getStatusDisplay(previewItem.status).variant}>
                {getStatusDisplay(previewItem.status).label}
              </Badge>
            </div>

            <div className="rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/55 p-4">
              <p className="text-xs font-semibold text-[#4B315E]">Extracted Information</p>
              <p className="mt-1.5 text-sm text-[#34313A]">{previewItem.extractedSummary}</p>
            </div>

            {previewItem.videoObservations && previewItem.videoObservations.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4B315E]">Observed Video Events</p>
                {previewItem.videoObservations.map((obs) => (
                  <div
                    key={obs.id}
                    className="rounded-xl border border-[#E5DED5] bg-[#FFFEFC] p-3 text-xs"
                  >
                    <span className="font-semibold text-[#4B315E]">{obs.timeRange}</span>
                    <p className="mt-1 text-[#34313A]">{obs.summary}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setPreviewItem(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteEvidence(deleteTarget.id);
        }}
        title="Remove Evidence Item"
        description={`Remove "${deleteTarget?.filename}" from this investigation?`}
        confirmLabel="Remove"
      />
    </div>
  );
}

export function EvidenceVaultPage() {
  return <EvidenceWorkspace />;
}

export function CaseEvidencePage({ caseId }: { caseId: string }) {
  return <EvidenceWorkspace scopedCaseId={caseId} />;
}
