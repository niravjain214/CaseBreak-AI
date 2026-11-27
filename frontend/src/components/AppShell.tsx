import React, { useState } from "react";
import {
  ArrowLeft,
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
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "cases", label: "Investigation Cases", icon: Briefcase },
];

const CASE_TABS: {
  id: CaseTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Case Overview", icon: LayoutDashboard },
  { id: "evidence", label: "Case Evidence", icon: FileText },
  { id: "timeline", label: "Case Timeline", icon: Clock },
  { id: "intelligence", label: "Intelligence", icon: Sparkles },
  { id: "ecl", label: "Evidence Challenge Loop", icon: Scale },
  { id: "assistant", label: "AI Assistant", icon: Bot },
  { id: "reports", label: "Reports", icon: FileBarChart2 },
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
  const { backendOnline, authUser, logout, refreshHealth, error, clearError } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)]">
      <div className="flex items-center justify-between border-b border-[var(--cb-border)] bg-[var(--cb-logo-bg)] px-4 py-3.5">
        <button
          type="button"
          onClick={() => {
            onNavigate("dashboard");
            setMobileOpen(false);
          }}
          className="flex items-center text-left focus:outline-none"
          aria-label="CaseBreak AI Home"
        >
          <img
            src="/casebreak-lockup.png"
            alt="CaseBreak AI"
            className="h-10 w-auto object-contain"
          />
        </button>
        <button
          type="button"
          className="rounded-lg p-1.5 text-[#817C83] hover:bg-[#E9E1EF] hover:text-[#4B315E] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
          Workspace
        </p>
        <nav className="space-y-1" aria-label="Main navigation">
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
                  "group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-150",
                  active
                    ? "bg-[var(--cb-accent-strong)] text-[var(--cb-accent-fg)] shadow-[inset_3px_0_0_0_var(--cb-primary)]"
                    : "text-[var(--cb-text)] hover:bg-[var(--cb-accent-bg)] hover:text-[var(--cb-accent-fg)]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active
                      ? "text-[var(--cb-primary)]"
                      : "text-[var(--cb-text-muted)] group-hover:text-[var(--cb-primary)]"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/casebreak-icon.png"
            alt=""
            className="h-7 w-7 rounded-full border border-[#E5DED5] bg-[#F4F0E8] object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--cb-primary)]">CaseBreak AI</p>
            <p className="truncate text-[11px] text-[var(--cb-text-muted)]">
              Evidence Intelligence
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)] transition-colors duration-150">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-72 max-w-[85vw]">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cb-border)] bg-[var(--cb-surface)]/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2 text-[var(--cb-primary)] hover:bg-[var(--cb-accent-bg)] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="inline-flex rounded-lg bg-[var(--cb-logo-bg)] px-2 py-0.5 lg:hidden">
              <img
                src="/casebreak-lockup.png"
                alt="CaseBreak AI"
                className="h-6 w-auto object-contain"
              />
            </span>
            {activeCase ? (
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("cases")}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--cb-primary)] hover:bg-[var(--cb-accent-bg)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All Cases
                </button>
                <span className="text-[var(--cb-border)]">/</span>
                <span className="truncate text-sm font-semibold text-[var(--cb-primary)]">
                  {activeCase.code} · {activeCase.title}
                </span>
              </div>
            ) : (
              <span className="hidden text-sm font-semibold text-[var(--cb-primary)] lg:inline">
                {NAV_ITEMS.find((n) => n.id === route)?.label}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeSwitcher />

            {authUser && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-subtle)] px-3 py-1.5 text-xs">
                <span className="font-medium text-[var(--cb-text)]">{authUser.full_name}</span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 text-[var(--cb-text-muted)] hover:text-[var(--cb-primary)]"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="inline-flex items-center gap-1.5 rounded-full focus:outline-none"
              title="Refresh backend connection status"
            >
              <Badge variant={backendOnline ? "sage" : "terracotta"}>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    backendOnline
                      ? "bg-[var(--cb-sage-dot)]"
                      : "bg-[var(--cb-terra-solid)]"
                  )}
                />
                {backendOnline ? "FastAPI Connected" : "Local Demo Mode"}
              </Badge>
              <RefreshCw className="h-3.5 w-3.5 text-[var(--cb-text-muted)] transition-colors hover:text-[var(--cb-primary)]" />
            </button>
          </div>
        </header>

        {activeCase && (
          <div className="border-b border-[var(--cb-border)] bg-[var(--cb-surface)] px-4 py-2 sm:px-6">
            <div
              className="flex gap-1.5 overflow-x-auto py-0.5"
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
                    "rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all sm:text-sm",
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
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-28">
          {error && (
            <div className="mb-5">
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
                      label: "All Cases",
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
    </div>
  );
}
