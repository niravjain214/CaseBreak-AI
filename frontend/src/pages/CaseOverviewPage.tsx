import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  FolderLock,
  Scale,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import type { CaseTab } from "@/components/AppShell";
import type { CaseItem, CaseStatus } from "@/types/casebreak";

function formatCaseStatus(status: CaseStatus) {
  if (status === "active") return { label: "Active", variant: "sage" as const };
  if (status === "review") return { label: "In Review", variant: "plum" as const };
  return { label: "Closed", variant: "neutral" as const };
}

function formatFindingBadge(kind: "contradiction" | "corroboration" | "gap") {
  if (kind === "contradiction") return { label: "Conflicting Information", variant: "terracotta" as const };
  if (kind === "corroboration") return { label: "Supporting Evidence", variant: "sage" as const };
  return { label: "Missing Information", variant: "lavender" as const };
}

export function CaseOverviewPage({
  caseItem,
  onSelectTab,
}: {
  caseItem: CaseItem;
  onSelectTab: (tab: CaseTab) => void;
}) {
  const { evidence, timeline, findings, updateCaseStatus } = useAppStore();
  const caseEv = evidence.filter((e) => e.caseId === caseItem.id);
  const caseVideos = caseEv.filter((e) => e.type === "video");
  const caseTl = timeline.filter((t) => t.caseId === caseItem.id);
  const caseEcl = findings.filter((f) => f.caseId === caseItem.id);
  const openEcl = caseEcl.filter((f) => f.status === "open");
  const statusInfo = formatCaseStatus(caseItem.status);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-[var(--cb-shadow)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--cb-accent-strong)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-accent-fg)]">
                {caseItem.code}
              </span>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--cb-text-muted)]">
                <Calendar className="h-3.5 w-3.5" />
                Created {caseItem.createdAt}
              </span>
              <span className="text-xs text-[var(--cb-text-muted)]">
                · Lead: {caseItem.leadInvestigator}
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-2xl">
              {caseItem.title}
            </h1>
            <p className="max-w-3xl text-sm text-[var(--cb-text-muted)]">
              {caseItem.description || "No summary provided for this investigation case."}
            </p>
          </div>

          <div className="w-full sm:w-44">
            <label className="mb-1.5 block text-xs font-semibold text-[var(--cb-text-muted)]">
              Case Status
            </label>
            <Select
              value={caseItem.status}
              onChange={(e) => updateCaseStatus(caseItem.id, e.target.value as CaseStatus)}
              aria-label="Case status"
            >
              <option value="active">Active</option>
              <option value="review">In Review</option>
              <option value="closed">Closed</option>
            </Select>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--cb-text-muted)]">
              Total Evidence Items
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
              <FolderLock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="flex items-end justify-between gap-2">
            <div>
              <div className="text-3xl font-bold text-[var(--cb-primary)]">{caseEv.length}</div>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                Documents, logs, and videos
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("evidence")}>
              Open
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--cb-text-muted)]">
              Timeline Events
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cb-sage-bg)] text-[var(--cb-sage-fg)]">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="flex items-end justify-between gap-2">
            <div>
              <div className="text-3xl font-bold text-[var(--cb-primary)]">{caseTl.length}</div>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                Chronological case entries
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("timeline")}>
              Open
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--cb-text-muted)]">
              Open ECL Alerts
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cb-terra-bg)] text-[var(--cb-terra-fg)]">
              <Scale className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="flex items-end justify-between gap-2">
            <div>
              <div className="text-3xl font-bold text-[var(--cb-primary)]">{openEcl.length}</div>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                {caseEcl.length} total finding{caseEcl.length === 1 ? "" : "s"}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("ecl")}>
              Review
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Case Evidence Overview</CardTitle>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                Files uploaded and extracted for this case
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab("evidence")}
              className="text-xs font-semibold text-[var(--cb-primary)] hover:underline"
            >
              Manage evidence
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {caseEv.length === 0 ? (
              <EmptyState
                title="No evidence uploaded yet"
                description="Upload documents, spreadsheets, images, or videos in Case Evidence."
                actionLabel="Upload Evidence"
                onAction={() => onSelectTab("evidence")}
              />
            ) : (
              caseEv.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cb-primary)]" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--cb-text)]">
                        {item.filename}
                      </p>
                      <p className="line-clamp-1 text-xs text-[var(--cb-text-muted)]">
                        {item.extractedSummary}
                      </p>
                    </div>
                  </div>
                  <Badge variant={item.status === "completed" ? "sage" : "plum"}>
                    {item.status === "completed" ? "Completed" : item.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <VideoStatusCard
          videos={caseVideos}
          onOpenEvidence={() => onSelectTab("evidence")}
        />
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Evidence Challenge Loop Findings</CardTitle>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
              Contradictions, corroborations, and missing evidence identified in this case
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab("ecl")}
            className="text-xs font-semibold text-[var(--cb-primary)] hover:underline"
          >
            Open ECL Workspace
          </button>
        </CardHeader>
        <CardContent className="space-y-3">
          {caseEcl.length === 0 ? (
            <EmptyState
              title="No findings for this case yet"
              description="Open the Evidence Challenge Loop tab to test a hypothesis against your uploaded records."
              actionLabel="Open Challenge Loop"
              onAction={() => onSelectTab("ecl")}
            />
          ) : (
            caseEcl.map((f) => {
              const badge = formatFindingBadge(f.kind);
              const needsReview = f.status === "open";
              return (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-4 py-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {needsReview ? (
                        <Badge variant="terracotta">Needs Review</Badge>
                      ) : (
                        <Badge variant="sage">
                          <CheckCircle2 className="h-3 w-3" />
                          Reviewed ({f.status})
                        </Badge>
                      )}
                      <span className="text-sm font-semibold text-[var(--cb-text)]">
                        {f.title}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--cb-text-muted)]">{f.description}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectTab("ecl")}
                    className="shrink-0"
                  >
                    Review
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
