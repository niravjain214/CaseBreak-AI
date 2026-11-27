import React, { useState } from "react";
import { CheckCircle2, Clock, EyeOff, Film, ShieldAlert, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useAppStore } from "@/lib/store";
import type { EvidenceItem, VerificationStatus } from "@/types/casebreak";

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
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Film className="h-4 w-4 text-[#147D76]" />
          Video Evidence Summary
        </CardTitle>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTechnical((v) => !v)}
            className="text-xs font-medium text-slate-500 hover:text-[#0B1F33] underline"
          >
            {showTechnical ? "Hide technical details" : "Technical details"}
          </button>
          <Badge variant="neutral">{videos.length} file(s)</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {videos.length === 0 ? (
          <p className="text-sm text-slate-500">No video evidence uploaded yet.</p>
        ) : (
          videos.map((v) => {
            const vidRedactions = redactions.filter((r) => r.evidenceId === v.id);
            const vidAnnotations = annotations.filter((a) => a.evidenceId === v.id);
            const reviewOpen = activeReviewId === v.id;

            return (
              <div key={v.id} className="rounded-md border border-slate-200 bg-[#F7F9FC] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#0B1F33]">{v.filename}</span>
                  <div className="flex items-center gap-2">
                    {v.status === "completed" ? (
                      <Badge variant="teal" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Ready
                      </Badge>
                    ) : (
                      <Badge variant="amber" className="gap-1">
                        <Clock className="h-3 w-3" />
                        {v.status}
                      </Badge>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveReviewId(reviewOpen ? null : v.id)}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      {reviewOpen ? "Close Review" : "Privacy & Review"}
                    </Button>
                  </div>
                </div>

                {v.status === "completed" && v.videoObservations && v.videoObservations.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {v.videoObservations.map((obs) => (
                      <li key={obs.id} className="text-xs text-[#0B1F33]">
                        <span className="font-semibold text-[#147D76]">{obs.timeRange}</span>{" "}
                        <span>— {obs.summary}</span>
                        {showTechnical && (
                          <span className="ml-1.5 text-slate-500">
                            [{obs.trackLabel}, conf {Math.round(obs.confidence * 100)}%]
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-600">{v.extractedSummary}</p>
                )}

                {showTechnical && (
                  <p className="mt-2 border-t border-slate-200 pt-1.5 font-mono text-[11px] text-slate-500">
                    Size: {v.sizeLabel} · Uploaded: {v.uploadedAt}
                  </p>
                )}

                {reviewOpen && (
                  <div className="mt-3 space-y-4 border-t border-slate-200 pt-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0B1F33]">
                          Privacy Face Redaction (Original Preserved)
                        </span>
                        <div className="flex items-center gap-2">
                          <Select
                            value={String(blurStrength)}
                            onChange={(e) => setBlurStrength(Number(e.target.value))}
                            className="h-8 w-36 text-xs"
                            aria-label="Blur strength"
                          >
                            <option value="15">Low Blur (15)</option>
                            <option value="25">Standard Blur (25)</option>
                            <option value="45">High Blur (45)</option>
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
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span>
                            Redacted derivative (blur {rj.blurStrength}) ·{" "}
                            <Badge variant={rj.reviewStatus === "approved" ? "teal" : "amber"}>
                              {rj.reviewStatus}
                            </Badge>
                          </span>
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
                              variant="amber"
                              onClick={() => reviewRedaction(rj.id, "rejected")}
                            >
                              Flag
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F33]">
                        <UserCheck className="h-3.5 w-3.5 text-[#147D76]" />
                        Human Identity Annotations (Authorized & Independently Verified Only)
                      </div>

                      {vidAnnotations.map((ann) => (
                        <div
                          key={ann.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#0B1F33]">
                                {ann.identityLabel}
                              </span>
                              <span className="font-mono text-slate-500">@{ann.timestampSec}s</span>
                              <Badge
                                variant={
                                  ann.verificationStatus === "Verified"
                                    ? "teal"
                                    : ann.verificationStatus === "Disputed"
                                      ? "danger"
                                      : "amber"
                                }
                              >
                                {ann.verificationStatus}
                              </Badge>
                            </div>
                            <p className="text-slate-600">
                              {ann.note} · Source: {ann.sourceReference} · Reviewer: {ann.reviewerName}
                            </p>
                          </div>
                          <Select
                            value={ann.verificationStatus}
                            onChange={(e) =>
                              updateAnnotationStatus(ann.id, e.target.value as VerificationStatus)
                            }
                            className="h-7 w-28 text-xs"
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
                        className="grid gap-2 rounded border border-slate-200 bg-white p-2.5 sm:grid-cols-2"
                      >
                        <Input
                          required
                          placeholder="Authorized identity label"
                          value={identityLabel}
                          onChange={(e) => setIdentityLabel(e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Input
                          required
                          placeholder="Independent source reference"
                          value={sourceRef}
                          onChange={(e) => setSourceRef(e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Input
                          required
                          type="number"
                          min="0"
                          placeholder="Timestamp (sec)"
                          value={timestampSec}
                          onChange={(e) => setTimestampSec(e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Select
                          value={verStatus}
                          onChange={(e) => setVerStatus(e.target.value as VerificationStatus)}
                          className="h-8 text-xs"
                          aria-label="Initial verification status"
                        >
                          <option value="Unverified">Unverified</option>
                          <option value="Verified">Verified</option>
                          <option value="Disputed">Disputed</option>
                        </Select>
                        <Input
                          required
                          placeholder="Reviewer notes"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          className="h-8 text-xs sm:col-span-2"
                        />
                        <div className="flex items-center justify-between sm:col-span-2">
                          <span className="flex items-center gap-1 text-[11px] text-slate-500">
                            <ShieldAlert className="h-3 w-3 text-[#D49A32]" />
                            No biometric/watchlist matching; human-entered only.
                          </span>
                          <Button type="submit" size="sm">
                            Save Annotation
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {onOpenEvidence && (
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(v.caseId)}
                    className="mt-2 text-xs font-medium text-[#147D76] hover:underline"
                  >
                    Open in Case Evidence →
                  </button>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
