import React, { useState } from "react";
import {
  ArrowLeft,
  Bell,
  Bot,
  Briefcase,
  Clock,
  FileBarChart2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Scale,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dock } from "@/components/ui/dock-two";
import { ErrorBanner } from "@/components/StatusStates";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { CaseItem } from "@/types/casebreak";

export type MainRoute = "dashboard" | "cases";

export type CaseTab =
  | "overview"
  | "evidence"
  | "timeline"
  | "intelligence"
  | "ecl"
  | "assistant"
  | "reports";

const NAV_ITEMS: {
  id: MainRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "cases", label: "My Cases", icon: Briefcase },
];

const CASE_TABS: {
  id: CaseTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Case Summary", icon: LayoutDashboard },
  { id: "evidence", label: "Evidence", icon: FileText },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "intelligence", label: "Findings", icon: Sparkles },
  { id: "ecl", label: "Test a Theory", icon: Scale },
  { id: "assistant", label: "Ask CaseBreak", icon: Bot },
  { id: "reports", label: "Case Reports", icon: FileBarChart2 },
];

export function AppShell({
  route,
  activeCase,
  caseTab,
  onNavigate,
  onSelectCaseTab,
  children,
}: {
  route: MainRoute;
  activeCase: CaseItem | null;
  caseTab: CaseTab;
  onNavigate: (r: MainRoute) => void;
  onSelectCaseTab: (t: CaseTab) => void;
  children: React.ReactNode;
}) {
  const {
    backendOnline,
    authUser,
    findings,
    evidence,
    logout,
    refreshHealth,
    error,
    clearError,
  } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const openFindings = findings.filter((f) => f.status === "open");
  const activeUploads = evidence.filter(
    (e) => e.status === "processing" || e.status === "queued"
  );
  const openAlertsCount = openFindings.length + activeUploads.length;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cb-bg)] text-[var(--cb-text)] transition-colors duration-150">
      <header className="sticky top-0 z-30 border-b border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <span className="inline-flex rounded-lg bg-[var(--cb-logo-bg)] p-1">
                <img
                  src="/casebreak-icon.png"
                  alt="CaseBreak AI"
                  className="h-7 w-7 rounded-md object-cover"
                />
              </span>
              <div className="hidden sm:block">
                <div className="text-sm font-bold tracking-tight text-[var(--cb-primary)]">
                  CaseBreak AI
                </div>
                <div className="text-[11px] leading-none text-[var(--cb-text-muted)]">
                  Investigation Platform
                </div>
              </div>
            </button>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Global navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeCase ? item.id === "cases" : route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#4B315E] text-white shadow-sm"
                        : "text-[var(--cb-text-muted)] hover:bg-[#4B315E]/10 hover:text-[#4B315E]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                title={`${openAlertsCount} open review or processing item(s)`}
                className="relative rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1.5 text-[var(--cb-text-muted)] transition-colors hover:bg-[var(--cb-accent-bg)] hover:text-[var(--cb-primary)]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {openAlertsCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cb-primary)] px-1 text-[10px] font-bold text-[var(--cb-primary-fg)]">
                    {openAlertsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between border-b border-[var(--cb-border)] pb-2">
                    <span className="text-xs font-semibold text-[var(--cb-primary)]">
                      Notifications ({openAlertsCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]"
                    >
                      Close
                    </button>
                  </div>
                  {openAlertsCount === 0 ? (
                    <p className="py-3 text-center text-xs text-[var(--cb-text-muted)]">
                      No pending reviews or active uploads.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {openFindings.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            window.location.hash = `#/cases/${f.caseId}/ecl`;
                            setNotifOpen(false);
                          }}
                          className="w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3 py-2 text-left transition-colors hover:bg-[var(--cb-accent-bg)]"
                        >
                          <div className="text-xs font-semibold text-[var(--cb-primary)]">
                            Pending Review · {f.kind}
                          </div>
                          <div className="truncate text-xs text-[var(--cb-text)]">{f.title}</div>
                        </button>
                      ))}
                      {activeUploads.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            window.location.hash = `#/cases/${ev.caseId}/evidence`;
                            setNotifOpen(false);
                          }}
                          className="w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3 py-2 text-left transition-colors hover:bg-[var(--cb-accent-bg)]"
                        >
                          <div className="text-xs font-semibold text-[var(--cb-primary)]">
                            Evidence {ev.status}
                          </div>
                          <div className="truncate text-xs text-[var(--cb-text)]">{ev.filename}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <ThemeSwitcher />

            {authUser && (
              <div className="hidden items-center gap-2 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-subtle)] px-2.5 py-1 text-xs sm:flex">
                <span className="font-medium text-[var(--cb-text)]">{authUser.full_name}</span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 text-[var(--cb-text-muted)] hover:text-[var(--cb-primary)]"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="hidden items-center gap-1.5 rounded-full focus:outline-none lg:inline-flex"
              title="Refresh backend connection status"
            >
              <Badge variant={backendOnline ? "sage" : "terracotta"}>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    backendOnline ? "bg-[var(--cb-sage-dot)]" : "bg-[var(--cb-terra-solid)]"
                  )}
                />
                {backendOnline ? "FastAPI Connected" : "Local Demo Mode"}
              </Badge>
              <RefreshCw className="h-3.5 w-3.5 text-[var(--cb-text-muted)] hover:text-[var(--cb-primary)]" />
            </button>

            <button
              type="button"
              className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1.5 text-[var(--cb-primary)] md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--cb-border)] bg-[var(--cb-surface)] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeCase ? item.id === "cases" : route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]"
                        : "text-[var(--cb-text-muted)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {authUser && (
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--cb-text-muted)]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out ({authUser.full_name})</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {activeCase && (
        <div className="border-b border-[var(--cb-border)] bg-[var(--cb-surface-tint)]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate("cases")}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-[var(--cb-primary)] hover:bg-[#4B315E] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                My Cases
              </button>
              <span className="text-[var(--cb-border)]">/</span>
              <span className="rounded bg-[var(--cb-accent-strong)] px-2 py-0.5 font-semibold text-[var(--cb-primary)]">
                {activeCase.code}
              </span>
              <span className="truncate font-semibold text-[var(--cb-text)]">
                {activeCase.title}
              </span>
            </div>

            <div
              className="flex gap-1 overflow-x-auto pb-0.5"
              role="tablist"
              aria-label="Case workspace"
            >
              {CASE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={caseTab === tab.id}
                  onClick={() => onSelectCaseTab(tab.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:text-sm",
                    caseTab === tab.id
                      ? "bg-[#4B315E] text-white shadow-sm"
                      : "text-[var(--cb-text-muted)] hover:bg-[#4B315E]/10 hover:text-[#4B315E]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24">
        {error && (
          <div className="mb-4">
            <ErrorBanner message={error} onDismiss={clearError} />
          </div>
        )}
        {children}
      </main>
      <div className="sticky bottom-3 z-30 mt-auto px-4">
        <Dock
          items={
            activeCase
              ? [
                  {
                    icon: ArrowLeft,
                    label: "My Cases",
                    onClick: () => onNavigate("cases"),
                  },
                  ...CASE_TABS.map((tab) => ({
                    icon: tab.icon,
                    label: tab.label,
                    active: caseTab === tab.id,
                    onClick: () => onSelectCaseTab(tab.id),
                  })),
                ]
              : NAV_ITEMS.map((item) => ({
                  icon: item.icon,
                  label: item.label,
                  active: route === item.id,
                  onClick: () => onNavigate(item.id),
                }))
          }
        />
      </div>
    </div>
  );
}
