import { ArrowRight, Briefcase, Clock, FolderLock, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/lib/store";
import type { CaseTab, MainRoute } from "@/components/AppShell";

export function DashboardPage({
  onOpenCase,
  onNavigate,
}: {
  onOpenCase: (caseId: string, tab?: CaseTab) => void;
  onNavigate: (route: MainRoute) => void;
}) {
  const { authUser, cases, evidence, timeline, findings } = useAppStore();

  const activeCasesCount = cases.filter((c) => c.status === "active").length;
  const openReviewsCount = findings.filter((f) => f.status === "open").length;

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-5 py-4 shadow-[var(--cb-shadow)]">
        <div className="space-y-0.5">
          <h1 className="text-lg font-bold tracking-tight text-[var(--cb-primary)] sm:text-xl">
            {authUser ? `Welcome, ${authUser.full_name}` : "CaseBreak AI Workspace"}
          </h1>
          <p className="text-xs text-[var(--cb-text-muted)] sm:text-sm">
            Select an investigation case to review evidence, timelines, ECL challenges, AI Q&amp;A, and reports.
          </p>
        </div>
        <Button size="sm" onClick={() => onNavigate("cases")}>
          <Briefcase className="h-4 w-4" />
          My Cases
        </Button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-[var(--cb-text-muted)]">Total Cases</p>
              <p className="mt-1 text-2xl font-bold text-[var(--cb-primary)]">{cases.length}</p>
            </div>
            <Briefcase className="h-5 w-5 text-[var(--cb-primary)]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-[var(--cb-text-muted)]">Active Cases</p>
              <p className="mt-1 text-2xl font-bold text-[var(--cb-primary)]">{activeCasesCount}</p>
            </div>
            <Clock className="h-5 w-5 text-[var(--cb-sage-fg)]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-[var(--cb-text-muted)]">Evidence Items</p>
              <p className="mt-1 text-2xl font-bold text-[var(--cb-primary)]">{evidence.length}</p>
            </div>
            <FolderLock className="h-5 w-5 text-[var(--cb-primary)]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-[var(--cb-text-muted)]">Pending ECL Reviews</p>
              <p className="mt-1 text-2xl font-bold text-[var(--cb-primary)]">{openReviewsCount}</p>
            </div>
            <Scale className="h-5 w-5 text-[var(--cb-terra-fg)]" />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">Active Investigation Cases</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("cases")}
              className="text-xs font-semibold text-[var(--cb-primary)] hover:underline"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {cases.slice(0, 5).map((c) => {
              const evCount = evidence.filter((e) => e.caseId === c.id).length;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--cb-accent-strong)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cb-primary)]">
                        {c.code}
                      </span>
                      <span className="truncate text-sm font-semibold text-[var(--cb-text)]">
                        {c.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                      Lead: {c.leadInvestigator} · {evCount} evidence
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => onOpenCase(c.id, "overview")}>
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Case Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {timeline.length === 0 ? (
              <p className="text-sm text-[var(--cb-text-muted)]">No timeline activity recorded yet.</p>
            ) : (
              timeline.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--cb-text)]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[var(--cb-text-muted)]">
                      {item.timestamp} · {item.sourceRef}
                    </p>
                  </div>
                  <Badge variant={item.verified ? "sage" : "terracotta"}>
                    {item.verified ? "Verified" : "Unverified"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
