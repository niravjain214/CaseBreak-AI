import {
  ArrowRight,
  Bot,
  Briefcase,
  FileBarChart2,
  FolderLock,
  Scale,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/lib/store";
import type { CaseTab, MainRoute } from "@/components/AppShell";

const WORKSPACE_SHORTCUTS: {
  route: MainRoute;
  title: string;
  description: string;
  cta: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    route: "cases",
    title: "Investigation Cases",
    description:
      "Create new cases, browse existing case files, and open an investigation workspace.",
    cta: "Open Cases",
    icon: Briefcase,
  },
  {
    route: "vault",
    title: "Evidence Vault",
    description:
      "Upload PDFs, documents, spreadsheets, images, and videos for automated extraction.",
    cta: "Open Vault",
    icon: FolderLock,
  },
  {
    route: "intelligence",
    title: "Evidence Intelligence",
    description:
      "View extracted people, locations, dates, and cross-document connections.",
    cta: "View Intelligence",
    icon: Sparkles,
  },
  {
    route: "ecl",
    title: "Evidence Challenge Loop",
    description:
      "Compare hypotheses against uploaded records and review findings.",
    cta: "Open Challenge Loop",
    icon: Scale,
  },
  {
    route: "assistant",
    title: "AI Assistant",
    description:
      "Ask questions about your case records with cited document and timestamp references.",
    cta: "Ask Assistant",
    icon: Bot,
  },
  {
    route: "reports",
    title: "Reports",
    description:
      "Preview and export structured investigation briefs in PDF or Markdown format.",
    cta: "Open Reports",
    icon: FileBarChart2,
  },
];

export function DashboardPage({
  onNavigate,
}: {
  onOpenCase?: (caseId: string, tab?: CaseTab) => void;
  onNavigate: (route: MainRoute) => void;
}) {
  const { authUser } = useAppStore();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-[var(--cb-shadow)] sm:p-8">
        <div className="flex items-center gap-4">
          <img
            src="/casebreak-icon.png"
            alt="CaseBreak AI"
            className="hidden h-14 w-14 rounded-full border border-[#E5DED5] bg-[#F4F0E8] object-cover sm:block"
          />
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-2xl">
              {authUser ? `Welcome, ${authUser.full_name}` : "Welcome to CaseBreak AI"}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--cb-text-muted)]">
              Your workspace for organizing uploaded evidence, checking timelines, questioning records, and preparing investigation briefs. Choose a section below to begin.
            </p>
          </div>
        </div>
        <Button onClick={() => onNavigate("cases")}>
          <Briefcase className="h-4 w-4" />
          Go to Investigation Cases
        </Button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORKSPACE_SHORTCUTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.route}
              className="flex flex-col justify-between hover:border-[var(--cb-border-strong)]"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-[var(--cb-text-muted)]">{item.description}</p>
                <div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigate(item.route)}
                  >
                    {item.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
