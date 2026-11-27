import React, { useState } from "react";
import {
  Bot,
  Briefcase,
  FileBarChart2,
  FolderLock,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ErrorBanner } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { CaseItem } from "@/types/casebreak";

export type MainRoute =
  | "dashboard"
  | "cases"
  | "vault"
  | "intelligence"
  | "ecl"
  | "assistant"
  | "reports";

export type CaseTab = "overview" | "evidence" | "timeline" | "intelligence" | "ecl";

const NAV_ITEMS: { id: MainRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "cases", label: "Investigation Cases", icon: Briefcase },
    { id: "vault", label: "Evidence Vault", icon: FolderLock },
    { id: "intelligence", label: "Evidence Intelligence", icon: Sparkles },
    { id: "ecl", label: "Evidence Challenge Loop", icon: Scale },
    { id: "assistant", label: "AI Assistant", icon: Bot },
    { id: "reports", label: "Reports", icon: FileBarChart2 },
  ];

const CASE_TABS: { id: CaseTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "evidence", label: "Evidence" },
  { id: "timeline", label: "Timeline" },
  { id: "intelligence", label: "Intelligence" },
  { id: "ecl", label: "ECL" },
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
  const { backendOnline, authUser, loginDemo, logout, refreshHealth, error, clearError } =
    useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1F33] text-white">
      <div className="flex items-center justify-between border-b border-[#12304A] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#147D76]" />
          <div>
            <div className="text-sm font-bold tracking-wide">CASEBREAK AI</div>
            <div className="text-[11px] text-slate-300">Investigation Challenger</div>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden text-slate-300 hover:text-white"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = !activeCase && route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
                active
                  ? "bg-[#12304A] text-white border-l-2 border-[#147D76]"
                  : "text-slate-300 hover:bg-[#12304A]/70 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="border-t border-[#12304A] p-4 text-xs text-slate-400">
        HIMOVATION 2026 · Fictional Evidence Only
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9FC]">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded p-1.5 text-[#0B1F33] hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            {activeCase ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("cases")}
                  className="text-xs font-medium text-[#147D76] hover:underline"
                >
                  Cases
                </button>
                <span className="text-slate-400">/</span>
                <span className="text-sm font-semibold text-[#0B1F33]">
                  {activeCase.code}: {activeCase.title}
                </span>
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#0B1F33]">
                {NAV_ITEMS.find((n) => n.id === route)?.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {backendOnline && !authUser && (
              <button
                type="button"
                onClick={() => void loginDemo()}
                className="rounded bg-[#147D76] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#106660]"
              >
                Sign in (Demo)
              </button>
            )}
            {authUser && (
              <button
                type="button"
                onClick={logout}
                className="text-xs text-slate-600 hover:text-[#0B1F33] underline"
              >
                {authUser.full_name} (Sign out)
              </button>
            )}
            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="flex items-center gap-1.5 text-xs"
              title="Check FastAPI backend connection"
            >
              <Badge variant={backendOnline ? "teal" : "amber"}>
                {backendOnline ? "FastAPI Connected" : "Local Demo Mode"}
              </Badge>
              <RefreshCw className="h-3.5 w-3.5 text-slate-400 hover:text-[#0B1F33]" />
            </button>
          </div>
        </header>

        {activeCase && (
          <div className="border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Case workspace">
              {CASE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={caseTab === tab.id}
                  onClick={() => onSelectCaseTab(tab.id)}
                  className={cn(
                    "border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                    caseTab === tab.id
                      ? "border-[#147D76] text-[#147D76]"
                      : "border-transparent text-slate-600 hover:text-[#0B1F33]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} onDismiss={clearError} />
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
