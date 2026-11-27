import React, { useRef, useState } from "react";
import { FileText, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import type { EvidenceType } from "@/types/casebreak";

function EvidenceWorkspace({ scopedCaseId }: { scopedCaseId?: string }) {
  const { cases, evidence, uploadEvidence, deleteEvidence } = useAppStore();
  const [selectedCaseId, setSelectedCaseId] = useState(scopedCaseId ?? cases[0]?.id ?? "");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [uploadType, setUploadType] = useState<EvidenceType>("document");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; filename: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const effectiveCaseId = scopedCaseId ?? selectedCaseId;
  const visible = evidence.filter((e) => {
    const matchCase = scopedCaseId ? e.caseId === scopedCaseId : true;
    const matchType = typeFilter === "all" || e.type === typeFilter;
    return matchCase && matchType;
  });
  const videos = visible.filter((e) => e.type === "video");

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file || !effectiveCaseId) return;
    uploadEvidence({ caseId: effectiveCaseId, file, type: uploadType });
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F33]">
          {scopedCaseId ? "Case Evidence" : "Evidence Vault"}
        </h1>
        <p className="text-sm text-slate-600">
          Upload fictional PDFs, DOCX, CSVs, images, or video clips for automated extraction.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Upload Fictional Evidence</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="grid gap-3 sm:grid-cols-4">
            {!scopedCaseId && (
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
            )}
            <Select
              value={uploadType}
              onChange={(e) => setUploadType(e.target.value as EvidenceType)}
              aria-label="Evidence type"
            >
              <option value="document">Document (PDF / DOCX)</option>
              <option value="tabular">Tabular (CSV / XLSX)</option>
              <option value="image">Image (OCR)</option>
              <option value="video">Video (MP4 / RTSP)</option>
            </Select>
            <input
              ref={fileRef}
              type="file"
              required
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-[#F7F9FC] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#0B1F33]"
            />
            <Button type="submit" size="sm" disabled={!effectiveCaseId}>
              <Upload className="h-4 w-4" />
              Upload & Process
            </Button>
          </form>
        </CardContent>
      </Card>

      {videos.length > 0 && <VideoStatusCard videos={videos} />}

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#0B1F33]">
          {visible.length} Evidence Item(s)
        </span>
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-40"
          aria-label="Filter evidence type"
        >
          <option value="all">All Types</option>
          <option value="document">Documents</option>
          <option value="tabular">Tabular</option>
          <option value="image">Images</option>
          <option value="video">Video</option>
        </Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No evidence items found"
          description="Upload a fictional document, spreadsheet, or video clip above."
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-[#147D76]" />
                    <span className="text-sm font-semibold text-[#0B1F33]">{item.filename}</span>
                    <Badge variant="neutral">{item.type}</Badge>
                    <Badge variant={item.status === "completed" ? "teal" : "amber"}>
                      {item.status}
                    </Badge>
                    <span className="text-xs text-slate-400">{item.sizeLabel}</span>
                  </div>
                  <p className="text-xs text-slate-600">{item.extractedSummary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ id: item.id, filename: item.filename })}
                  aria-label={`Delete ${item.filename}`}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
