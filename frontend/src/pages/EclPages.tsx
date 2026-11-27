import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Flag, Scale, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

interface LocalEclRun {
  version: number;
  hypothesis: string;
  supporting: { summary: string; refs: string[] }[];
  conflicts: { summary: string; refs: string[] }[];
  unknowns: string[];
  alternatives: string[];
  nextChecks: string[];
}

function EclWorkspace({ scopedCaseId }: { scopedCaseId?: string }) {
  const { cases, evidence, annotations, findings, updateFindingStatus } = useAppStore();
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [editSummary, setEditSummary] = useState("");
  const [note, setNote] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const targetCaseId = scopedCaseId ?? cases[0]?.id ?? "";
  const [hypothesis, setHypothesis] = useState("");
  const [runs, setRuns] = useState<LocalEclRun[]>([]);

  const visible = findings.filter((f) => {
    const matchCase = scopedCaseId ? f.caseId === scopedCaseId : true;
    const matchKind = kindFilter === "all" || f.kind === kindFilter;
    return matchCase && matchKind;
  });

  const toggleExpand = (id: string) =>
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleRunEcl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hypothesis.trim() || !targetCaseId) return;
    const caseEv = evidence.filter((ev) => ev.caseId === targetCaseId);
    const caseAnns = annotations.filter((a) => caseEv.some((ev) => ev.id === a.evidenceId));
    const unverifiedAnns = caseAnns.filter((a) => a.verificationStatus !== "Verified");

    const nextRun: LocalEclRun = {
      version: runs.length + 1,
      hypothesis: hypothesis.trim(),
      supporting: caseEv.slice(0, 2).map((ev) => ({
        summary: `${ev.filename}: ${ev.extractedSummary}`,
        refs: [ev.filename],
      })),
      conflicts: findings
        .filter((f) => f.caseId === targetCaseId && f.kind === "contradiction")
        .map((f) => ({ summary: f.description, refs: f.evidenceRefs })),
      unknowns: [
        ...(unverifiedAnns.length > 0
          ? [`${unverifiedAnns.length} unverified human annotation(s) require corroboration.`]
          : []),
        "Camera clock offset calibration should be verified against authoritative time logs.",
      ],
      alternatives: [
        "Observed activity may reflect an authorized operational transfer not yet recorded in the manifest.",
        "Timestamp differences alone may stem from uncalibrated device clocks.",
      ],
      nextChecks: [
        "Cross-check badge access logs with calibrated video timestamps.",
        "Confirm any Unverified or Disputed annotations with independent records.",
      ],
    };
    setRuns((prev) => [nextRun, ...prev]);
    setHypothesis("");
  };

  const latestRun = runs[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">
            {scopedCaseId ? "Case Evidence Challenge Loop (ECL)" : "Evidence Challenge Loop"}
          </h1>
          <p className="text-sm text-slate-600">
            Test hypotheses against grounded records, review conflicts, and track evidence gaps.
          </p>
        </div>
        <Select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="w-44"
          aria-label="Filter ECL kind"
        >
          <option value="all">All Findings</option>
          <option value="contradiction">Potential Conflicts</option>
          <option value="corroboration">Supporting</option>
          <option value="gap">Evidence Gaps</option>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-[#147D76]" />
            Evaluate Investigator Hypothesis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleRunEcl} className="flex flex-wrap gap-2">
            <Input
              required
              placeholder="Enter neutral hypothesis (e.g., Pallet transfer occurred after 02:14 UTC)..."
              value={hypothesis}
              onChange={(e) => setHypothesis(e.target.value)}
              className="flex-1 min-w-[260px]"
            />
            <Button type="submit" disabled={!targetCaseId}>
              Run Evidence Challenge
            </Button>
          </form>

          {latestRun && (
            <div className="rounded-md border border-slate-200 bg-[#F7F9FC] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#0B1F33]">
                  Hypothesis: {latestRun.hypothesis}
                </span>
                <Badge variant="teal">Version v{latestRun.version}</Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <div className="font-semibold text-[#147D76]">Supporting Evidence</div>
                  <ul className="mt-1 space-y-1 text-slate-700">
                    {latestRun.supporting.map((s, idx) => (
                      <li key={idx}>• {s.summary}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#D49A32]">Potential Conflicts</div>
                  <ul className="mt-1 space-y-1 text-slate-700">
                    {latestRun.conflicts.length === 0 ? (
                      <li>• None detected</li>
                    ) : (
                      latestRun.conflicts.map((c, idx) => <li key={idx}>• {c.summary}</li>)
                    )}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#0B1F33]">Unknown Information & Gaps</div>
                  <ul className="mt-1 space-y-1 text-slate-600">
                    {latestRun.unknowns.map((u, idx) => (
                      <li key={idx}>• {u}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#0B1F33]">
                    Alternative Explanations & Next Checks
                  </div>
                  <ul className="mt-1 space-y-1 text-slate-600">
                    {latestRun.alternatives.map((a, idx) => (
                      <li key={`a-${idx}`}>• {a}</li>
                    ))}
                    {latestRun.nextChecks.map((n, idx) => (
                      <li key={`n-${idx}`} className="font-medium text-[#147D76]">
                        → {n}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {visible.length === 0 ? (
        <EmptyState
          title="No ECL findings"
          description="No contradictions or gaps match the current filter."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((f) => {
            const expanded = Boolean(expandedIds[f.id]);
            return (
              <Card key={f.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Scale className="h-4 w-4 text-[#D49A32]" />
                        <Badge variant={f.kind === "contradiction" ? "amber" : "teal"}>
                          {f.kind}
                        </Badge>
                        <Badge variant={f.severity === "high" ? "danger" : "neutral"}>
                          {f.severity} severity
                        </Badge>
                        <Badge variant={f.status === "Accept" ? "teal" : "amber"}>
                          {f.status}
                        </Badge>
                      </div>
                      <h2 className="text-base font-semibold text-[#0B1F33]">{f.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleExpand(f.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#147D76] hover:underline"
                    >
                      {expanded ? (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          Hide Sources
                        </>
                      ) : (
                        <>
                          <ChevronRight className="h-3.5 w-3.5" />
                          Inspect Sources ({f.evidenceRefs.length})
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-slate-600">{f.description}</p>

                  {expanded && (
                    <div className="rounded-md border border-slate-200 bg-[#F7F9FC] p-3 space-y-1.5">
                      <div className="text-xs font-semibold text-[#0B1F33]">
                        Validated Source References
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {f.evidenceRefs.map((ref) => (
                          <Badge key={ref} variant="neutral">
                            {ref}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {f.editedSummary && (
                    <p className="rounded border border-[#147D76]/30 bg-[#DCEFEB]/40 p-2.5 text-xs text-[#0B1F33]">
                      <span className="font-semibold">Human Edited Summary:</span> {f.editedSummary}
                    </p>
                  )}

                  {f.challengeNote && (
                    <p className="rounded bg-[#F7F9FC] p-2.5 text-xs text-[#0B1F33]">
                      <span className="font-semibold">Reviewer Note:</span> {f.challengeNote}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => updateFindingStatus(f.id, "Accept")}
                      disabled={f.status === "Accept"}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditId(f.id);
                        setEditSummary(f.editedSummary ?? f.description);
                        setNote(f.challengeNote ?? "");
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateFindingStatus(f.id, "Reject", "Rejected by reviewer")}
                      disabled={f.status === "Reject"}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="amber"
                      onClick={() => updateFindingStatus(f.id, "Unknown", "Marked Unknown pending evidence")}
                      disabled={f.status === "Unknown"}
                    >
                      Unknown
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(editId)}
        onClose={() => setEditId(null)}
        title="Edit Finding Summary (Preserves Original AI Finding)"
        description="The original AI finding remains immutable; your edit is stored as a separate human review."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (editId) {
              updateFindingStatus(editId, "Edit", note, editSummary);
            }
            setEditId(null);
          }}
          className="space-y-3"
        >
          <Textarea
            required
            placeholder="Human-edited summary..."
            value={editSummary}
            onChange={(e) => setEditSummary(e.target.value)}
          />
          <Textarea
            placeholder="Reviewer rationale..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditId(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Human Edit
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export function EclPage() {
  return <EclWorkspace />;
}

export function CaseEclPage({ caseId }: { caseId: string }) {
  return <EclWorkspace scopedCaseId={caseId} />;
}
