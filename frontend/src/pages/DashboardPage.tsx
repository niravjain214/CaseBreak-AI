import { ArrowRight, Briefcase, FolderLock, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import type { CaseTab, MainRoute } from "@/components/AppShell";

export function DashboardPage({
  onOpenCase,
  onNavigate,
}: {
  onOpenCase: (caseId: string, tab?: CaseTab) => void;
  onNavigate: (route: MainRoute) => void;
}) {
  const { cases, evidence, findings } = useAppStore();
  const videos = evidence.filter((e) => e.type === "video");
  const openFindings = findings.filter((f) => f.status === "open");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">Investigation Overview</h1>
          <p className="text-sm text-slate-600">
            Active casework, evidence ingestion, and Evidence Challenge Loop alerts.
          </p>
        </div>
        <Button onClick={() => onNavigate("cases")} size="sm">
          Manage Cases
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-slate-600">Active Cases</CardTitle>
            <Briefcase className="h-4 w-4 text-[#147D76]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#0B1F33]">{cases.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-slate-600">Evidence Items</CardTitle>
            <FolderLock className="h-4 w-4 text-[#147D76]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#0B1F33]">{evidence.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-slate-600">Open ECL Alerts</CardTitle>
            <Scale className="h-4 w-4 text-[#D49A32]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#0B1F33]">{openFindings.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Investigation Cases</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("cases")}
              className="text-xs font-medium text-[#147D76] hover:underline"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {cases.length === 0 ? (
              <EmptyState
                title="No cases yet"
                description="Create an investigation case to start uploading evidence."
                actionLabel="Go to Cases"
                onAction={() => onNavigate("cases")}
              />
            ) : (
              cases.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#147D76]">
                        {c.code}
                      </span>
                      <Badge variant={c.status === "active" ? "teal" : "amber"}>{c.status}</Badge>
                    </div>
                    <p className="truncate text-sm font-medium text-[#0B1F33]">{c.title}</p>
                    <p className="text-xs text-slate-500">Lead: {c.leadInvestigator}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenCase(c.id, "overview")}
                    className="shrink-0"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <VideoStatusCard
          videos={videos}
          onOpenEvidence={(caseId) => onOpenCase(caseId, "evidence")}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Evidence Challenge Loop (ECL) Findings</CardTitle>
          <button
            type="button"
            onClick={() => onNavigate("ecl")}
            className="text-xs font-medium text-[#147D76] hover:underline"
          >
            Open ECL
          </button>
        </CardHeader>
        <CardContent className="space-y-2">
          {findings.slice(0, 3).map((f) => (
            <div
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-[#F7F9FC] px-3 py-2.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={f.kind === "contradiction" ? "amber" : "teal"}>{f.kind}</Badge>
                  <span className="text-sm font-medium text-[#0B1F33]">{f.title}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{f.description}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenCase(f.caseId, "ecl")}
              >
                Review
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
