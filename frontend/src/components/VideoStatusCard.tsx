import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  EyeOff,
  Film,
  Info,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useAppStore } from "@/lib/store";
import type { EvidenceItem, ProcessingStatus, VerificationStatus } from "@/types/casebreak";

function formatVideoStatus(status: ProcessingStatus) {
  switch (status) {
    case "completed":
      return { label: "Completed", variant: "sage" as const };
    case "processing":
      return { label: "Processing in background", variant: "plum" as const };
    case "failed":
      return { label: "Attention needed", variant: "terracotta" as const };
    default:
      return { label: "Uploaded", variant: "neutral" as const };
  }
}

export function VideoStatusCard({
  videos,
  onOpenEvidence,
}: {
  videos: EvidenceItem[];
  onOpenEvidence?: (caseId: string) => void;
}) {
  const {
    redactions,
    annotations,
    startFaceRedaction,
    reviewRedaction,
    addIdentityAnnotation,
    updateAnnotationStatus,
  } = useAppStore();

  const [showTechnical, setShowTechnical] = useState(false);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [blurStrength, setBlurStrength] = useState<number>(25);

  const [identityLabel, setIdentityLabel] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [timestampSec, setTimestampSec] = useState("0");
  const [note, setNote] = useState("");
  const [verStatus, setVerStatus] = useState<VerificationStatus>("Unverified");

  const handleAddAnnotation = (e: React.FormEvent, evidenceId: string) => {
    e.preventDefault();
    if (!identityLabel.trim() || !sourceRef.trim() || !note.trim()) return;
    addIdentityAnnotation({
      evidenceId,
      identityLabel,
      sourceReference: sourceRef,
      timestampSec: Number(timestampSec) || 0,
      note,
      verificationStatus: verStatus,
    });
    setIdentityLabel("");
    setSourceRef("");
    setTimestampSec("0");
    setNote("");
    setVerStatus("Unverified");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
            <Film className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-base">Video Evidence Summary</CardTitle>
            <p className="text-xs text-[var(--cb-text-muted)]">
              Videos process automatically in the background
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowTechnical((v) => !v)}
            className="text-xs font-medium text-[var(--cb-text-muted)] underline transition-colors hover:text-[var(--cb-primary)]"
          >
            {showTechnical ? "Hide technical details" : "Technical details"}
          </button>
          <Badge variant="plum">
            {videos.length} video{videos.length === 1 ? "" : "s"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {videos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-4 py-6 text-center text-sm text-[var(--cb-text-muted)]">
            No video evidence has been uploaded yet.
          </div>
        ) : (
          videos.map((v) => {
            const vidRedactions = redactions.filter((r) => r.evidenceId === v.id);
            const vidAnnotations = annotations.filter((a) => a.evidenceId === v.id);
            const reviewOpen = activeReviewId === v.id;
            const statusInfo = formatVideoStatus(v.status);

            return (
              <div
                key={v.id}
                className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-4 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--cb-text)]">{v.filename}</p>
                    <p className="text-xs text-[var(--cb-text-muted)]">Uploaded {v.uploadedAt}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusInfo.variant}>
                      {v.status === "completed" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {statusInfo.label}
                    </Badge>
                    <Button
                      type="button"
                      variant={reviewOpen ? "soft" : "outline"}
                      size="sm"
                      onClick={() => setActiveReviewId(reviewOpen ? null : v.id)}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      {reviewOpen ? "Close Review" : "Privacy & Review"}
                    </Button>
                  </div>
                </div>

                {v.status === "completed" &&
                v.videoObservations &&
                v.videoObservations.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-medium text-[var(--cb-primary)]">
                      Key observations &amp; timestamps
                    </p>
                    <ul className="space-y-1.5">
                      {v.videoObservations.map((obs) => (
                        <li
                          key={obs.id}
                          className="flex flex-wrap items-baseline gap-2 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)]"
                        >
                          <span className="rounded-md bg-[var(--cb-accent-strong)] px-2 py-0.5 font-medium text-[var(--cb-accent-fg)]">
                            {obs.timeRange}
                          </span>
                          <span className="flex-1">{obs.summary}</span>
                          {showTechnical && (
                            <span className="text-[var(--cb-text-muted)]">
                              [{obs.trackLabel} · {Math.round(obs.confidence * 100)}% confidence]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs text-[var(--cb-text-muted)]">
                    {v.status === "processing"
                      ? "Your video is being analyzed in the background. Key events and timestamps will appear here once ready."
                      : v.extractedSummary}
                  </p>
                )}

                {showTechnical && (
                  <p className="mt-3 border-t border-[var(--cb-border)] pt-2 text-[11px] text-[var(--cb-text-muted)]">
                    File size: {v.sizeLabel} · Upload timestamp: {v.uploadedAt}
                  </p>
                )}

                {reviewOpen && (
                  <div className="mt-4 space-y-4 border-t border-[var(--cb-border)] pt-4">
                    <div className="space-y-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[var(--cb-primary)]">
                            Privacy Face Redaction
                          </p>
                          <p className="text-[11px] text-[var(--cb-text-muted)]">
                            Creates a blurred review copy while keeping your original file intact.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            value={String(blurStrength)}
                            onChange={(e) => setBlurStrength(Number(e.target.value))}
                            className="h-9 w-40 text-xs"
                            aria-label="Blur strength"
                          >
                            <option value="15">Light Blur (15)</option>
                            <option value="25">Standard Blur (25)</option>
                            <option value="45">Strong Blur (45)</option>
                          </Select>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => startFaceRedaction(v.id, blurStrength)}
                          >
                            Blur Faces
                          </Button>
                        </div>
                      </div>

                      {vidRedactions.map((rj) => (
                        <div
                          key={rj.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[var(--cb-text)]">
                              Redacted copy (blur {rj.blurStrength})
                            </span>
                            <Badge
                              variant={rj.reviewStatus === "approved" ? "sage" : "terracotta"}
                            >
                              {rj.reviewStatus === "approved"
                                ? "Approved"
                                : rj.reviewStatus === "rejected"
                                  ? "Flagged"
                                  : "Pending review"}
                            </Badge>
                          </div>
                          <div className="flex gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => reviewRedaction(rj.id, "approved")}
                            >
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="terracotta"
                              onClick={() => reviewRedaction(rj.id, "rejected")}
                            >
                              Flag
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-primary)]">
                        <UserCheck className="h-3.5 w-3.5" />
                        Reviewer Identity Notes (Manually Verified Only)
                      </div>

                      {vidAnnotations.map((ann) => (
                        <div
                          key={ann.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[var(--cb-text)]">
                                {ann.identityLabel}
                              </span>
                              <span className="rounded bg-[var(--cb-accent-strong)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--cb-accent-fg)]">
                                {ann.timestampSec}s
                              </span>
                              <Badge
                                variant={
                                  ann.verificationStatus === "Verified"
                                    ? "sage"
                                    : ann.verificationStatus === "Disputed"
                                      ? "danger"
                                      : "terracotta"
                                }
                              >
                                {ann.verificationStatus}
                              </Badge>
                            </div>
                            <p className="mt-1 text-[var(--cb-text-muted)]">
                              {ann.note} · Source: {ann.sourceReference} · Reviewer:{" "}
                              {ann.reviewerName}
                            </p>
                          </div>
                          <Select
                            value={ann.verificationStatus}
                            onChange={(e) =>
                              updateAnnotationStatus(ann.id, e.target.value as VerificationStatus)
                            }
                            className="h-8 w-32 text-xs"
                            aria-label="Update verification status"
                          >
                            <option value="Unverified">Unverified</option>
                            <option value="Verified">Verified</option>
                            <option value="Disputed">Disputed</option>
                          </Select>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddAnnotation(e, v.id)}
                        className="grid gap-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-3 sm:grid-cols-2"
                      >
                        <Input
                          required
                          placeholder="Name or label (e.g., Contractor D. Verma)"
                          value={identityLabel}
                          onChange={(e) => setIdentityLabel(e.target.value)}
                          className="h-9 text-xs"
                        />
                        <Input
                          required
                          placeholder="Supporting source (e.g., gate_access_ledger.csv)"
                          value={sourceRef}
                          onChange={(e) => setSourceRef(e.target.value)}
                          className="h-9 text-xs"
                        />
                        <Input
                          required
                          type="number"
                          min="0"
                          placeholder="Timestamp (seconds)"
                          value={timestampSec}
                          onChange={(e) => setTimestampSec(e.target.value)}
                          className="h-9 text-xs"
                        />
                        <Select
                          value={verStatus}
                          onChange={(e) => setVerStatus(e.target.value as VerificationStatus)}
                          className="h-9 text-xs"
                          aria-label="Initial verification status"
                        >
                          <option value="Unverified">Unverified</option>
                          <option value="Verified">Verified</option>
                          <option value="Disputed">Disputed</option>
                        </Select>
                        <Input
                          required
                          placeholder="Reviewer note"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          className="h-9 text-xs sm:col-span-2"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                          <span className="flex items-center gap-1.5 text-[11px] text-[var(--cb-text-muted)]">
                            <Info className="h-3.5 w-3.5 text-[var(--cb-primary)]" />
                            Notes are manually entered by reviewers and never matched automatically.
                          </span>
                          <Button type="submit" size="sm">
                            Save Note
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {onOpenEvidence && (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenEvidence(v.caseId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cb-primary)] hover:underline"
                    >
                      View associated evidence
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
