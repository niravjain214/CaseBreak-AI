import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  HelpCircle,
  Pencil,
  Scale,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { tryApiPost } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import type { ChallengeFinding } from "@/types/casebreak";

interface LocalEclRun {
  version: number;
  hypothesis: string;
  supporting: { summary: string; refs: string[] }[];
  conflicts: { summary: string; refs: string[] }[];
  unknowns: string[];
  alternatives: string[];
  nextChecks: string[];
}

function getKindMeta(kind: ChallengeFinding["kind"]) {
  if (kind === "contradiction") {
    return { label: "Contradiction", variant: "terracotta" as const };
  }
  if (kind === "corroboration") {
    return { label: "Corroboration", variant: "sage" as const };
  }
  return { label: "Evidence Gap", variant: "lavender" as const };
}

function getReviewBadge(status: ChallengeFinding["status"]) {
  if (status === "open") return { label: "Needs Review", variant: "terracotta" as const };
  if (status === "Accept") return { label: "Accepted", variant: "sage" as const };
  if (status === "Edit") return { label: "Edited by Reviewer", variant: "plum" as const };
  if (status === "Reject") return { label: "Rejected", variant: "danger" as const };
  return { label: "Marked Unknown", variant: "neutral" as const };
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
  const [running, setRunning] = useState(false);

  const visible = findings.filter((f) => {
    const matchCase = scopedCaseId ? f.caseId === scopedCaseId : true;
    const matchKind = kindFilter === "all" || f.kind === kindFilter;
    return matchCase && matchKind;
  });

  const toggleExpand = (id: string) =>
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleRunEcl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = hypothesis.trim();
    if (!trimmed || !targetCaseId || running) return;
    setRunning(true);

    const apiRes = await tryApiPost<{
      version: number;
      hypothesis: string;
      supporting_evidence: { summary: string; source_references?: string[] }[];
      potential_conflicts: { summary: string; source_references?: string[] }[];
      unknown_information: { title: string; description: string }[];
      alternative_explanations: string[];
      recommended_next_checks: string[];
    }>(`/cases/${targetCaseId}/ecl/run`, { hypothesis: trimmed });

    if (apiRes) {
      setRuns((prev) => [
        {
          version: apiRes.version,
          hypothesis: apiRes.hypothesis,
          supporting: apiRes.supporting_evidence.map((s) => ({
            summary: s.summary,
            refs: s.source_references ?? [],
          })),
          conflicts: apiRes.potential_conflicts.map((c) => ({
            summary: c.summary,
            refs: c.source_references ?? [],
          })),
          unknowns: apiRes.unknown_information.map((g) => `${g.title}: ${g.description}`),
          alternatives: apiRes.alternative_explanations,
          nextChecks: apiRes.recommended_next_checks,
        },
        ...prev,
      ]);
      setHypothesis("");
      setRunning(false);
      return;
    }

    const caseEv = evidence.filter((ev) => ev.caseId === targetCaseId);
    const caseAnns = annotations.filter((a) => caseEv.some((ev) => ev.id === a.evidenceId));
    const unverifiedAnns = caseAnns.filter((a) => a.verificationStatus !== "Verified");

    const nextRun: LocalEclRun = {
      version: runs.length + 1,
      hypothesis: trimmed,
      supporting: caseEv.slice(0, 2).map((ev) => ({
        summary: `${ev.filename}: ${ev.extractedSummary}`,
        refs: [ev.filename],
      })),
      conflicts: findings
        .filter((f) => f.caseId === targetCaseId && f.kind === "contradiction")
        .map((f) => ({ summary: f.description, refs: f.evidenceRefs })),
      unknowns: [
        ...(unverifiedAnns.length > 0
          ? [`${unverifiedAnns.length} unverified reviewer note(s) require corroboration.`]
          : []),
        "Camera clock synchronization should be verified against authoritative time logs.",
      ],
      alternatives: [
        "Observed activity may reflect an authorized operational transfer not yet recorded in the manifest.",
        "Timestamp differences alone may stem from uncalibrated device clocks.",
      ],
      nextChecks: [
        "Cross-check badge access logs with calibrated video timestamps.",
        "Confirm any Unverified or Disputed notes with independent records.",
      ],
    };
    setRuns((prev) => [nextRun, ...prev]);
    setHypothesis("");
    setRunning(false);
  };

  const latestRun = runs[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            {scopedCaseId ? "Case Evidence Challenge Loop" : "Evidence Challenge Loop"}
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Compare hypotheses against your uploaded records to spot corroborations, contradictions, and missing evidence.
          </p>
        </div>
        <Select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="w-full sm:w-52"
          aria-label="Filter ECL findings"
        >
          <option value="all">All Findings</option>
          <option value="corroboration">Corroboration</option>
          <option value="contradiction">Contradiction</option>
          <option value="gap">Evidence Gap</option>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-[#4B315E]" />
            Test an Investigator Hypothesis
          </CardTitle>
          <p className="text-xs text-[#817C83]">
            Enter a working statement to check what supports it, what contradicts it, and what information is still missing.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleRunEcl} className="flex flex-wrap gap-3">
            <Input
              required
              placeholder="e.g., Pallet transfer occurred in Bay 3 after 02:14 UTC"
              value={hypothesis}
              onChange={(e) => setHypothesis(e.target.value)}
              className="min-w-[240px] flex-1"
            />
            <Button type="submit" disabled={!targetCaseId || running}>
              {running ? "Running Challenge..." : "Run Evidence Challenge"}
            </Button>
          </form>

          {latestRun && (
            <div className="space-y-4 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/60 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DED5] pb-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#817C83]">
                    Investigator Hypothesis
                  </span>
                  <p className="text-sm font-semibold text-[#4B315E]">{latestRun.hypothesis}</p>
                </div>
                <Badge variant="plum">Run v{latestRun.version}</Badge>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#899B83]/35 bg-[#E5EBE1]/55 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3F513A]">
                    <CheckCircle2 className="h-4 w-4" />
                    Supporting Evidence
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#34313A]">
                    {latestRun.supporting.map((s, idx) => (
                      <li key={idx}>• {s.summary}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#B97862]/35 bg-[#F8ECE8]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C4F3B]">
                    <AlertTriangle className="h-4 w-4" />
                    Contradicting Evidence
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#34313A]">
                    {latestRun.conflicts.length === 0 ? (
                      <li>• No contradictions detected in current records.</li>
                    ) : (
                      latestRun.conflicts.map((c, idx) => <li key={idx}>• {c.summary}</li>)
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E5DED5] bg-[#FFFEFC] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4B315E]">
                    <HelpCircle className="h-4 w-4" />
                    Evidence Gaps &amp; Unknowns
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#817C83]">
                    {latestRun.unknowns.map((u, idx) => (
                      <li key={idx}>• {u}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E5DED5] bg-[#FFFEFC] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4B315E]">
                    <Scale className="h-4 w-4" />
                    Alternative Explanations &amp; Next Checks
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#817C83]">
                    {latestRun.alternatives.map((a, idx) => (
                      <li key={`a-${idx}`}>• {a}</li>
                    ))}
                    {latestRun.nextChecks.map((n, idx) => (
                      <li key={`n-${idx}`} className="font-medium text-[#4B315E]">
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
          title="No findings match this filter"
          description="Select All Findings or upload additional case records to compare."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((f) => {
            const expanded = Boolean(expandedIds[f.id]);
            const kindMeta = getKindMeta(f.kind);
            const reviewMeta = getReviewBadge(f.status);

            return (
              <Card key={f.id}>
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={kindMeta.variant}>{kindMeta.label}</Badge>
                        <Badge variant={reviewMeta.variant}>{reviewMeta.label}</Badge>
                        <Badge variant={f.severity === "high" ? "danger" : "neutral"}>
                          {f.severity === "high"
                            ? "High priority"
                            : f.severity === "medium"
                              ? "Medium priority"
                              : "Low priority"}
                        </Badge>
                      </div>
                      <h2 className="text-base font-semibold text-[#34313A]">{f.title}</h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(f.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#4B315E] transition-colors hover:bg-[#F0EAF3]"
                    >
                      {expanded ? (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          Hide Sources
                        </>
                      ) : (
                        <>
                          <ChevronRight className="h-3.5 w-3.5" />
                          View Supporting Evidence ({f.evidenceRefs.length})
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-[#34313A]/85">{f.description}</p>

                  {expanded && (
                    <div className="space-y-2 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/55 p-3.5">
                      <p className="text-xs font-semibold text-[#4B315E]">
                        Referenced Evidence Files
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {f.evidenceRefs.map((ref) => (
                          <Badge key={ref} variant="plum">
                            {ref}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {f.editedSummary && (
                    <div className="rounded-xl border border-[#E9E1EF] bg-[#F0EAF3]/65 p-3 text-xs text-[#34313A]">
                      <span className="font-semibold text-[#4B315E]">Reviewer Summary:</span>{" "}
                      {f.editedSummary}
                    </div>
                  )}

                  {f.challengeNote && (
                    <div className="rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/50 p-3 text-xs text-[#34313A]">
                      <span className="font-semibold text-[#4B315E]">Reviewer Note:</span>{" "}
                      {f.challengeNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DED5] pt-3">
                    <Button
                      size="sm"
                      variant="sage"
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
                      <Pencil className="h-3.5 w-3.5" />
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
                      variant="terracotta"
                      onClick={() =>
                        updateFindingStatus(f.id, "Unknown", "Marked Unknown pending evidence")
                      }
                      disabled={f.status === "Unknown"}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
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
        title="Edit Finding Summary"
        description="The original AI-generated finding remains preserved; your wording is saved separately as a human review."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (editId) {
              updateFindingStatus(editId, "Edit", note, editSummary);
            }
            setEditId(null);
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
              Revised Summary
            </label>
            <Textarea
              required
              placeholder="Write your verified summary..."
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
              Reviewer Note
            </label>
            <Textarea
              placeholder="Optional explanation for this change..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditId(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Review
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
