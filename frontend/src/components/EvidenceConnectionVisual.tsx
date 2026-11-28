import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Link2,
  UserCheck,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type FocusKey = "all" | "supporting" | "conflicting" | "unknown";

const NODES: {
  id: Exclude<FocusKey, "all">;
  source: string;
  sourceType: string;
  time: string;
  badge: string;
  badgeVariant: "sage" | "terracotta" | "plum";
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "supporting",
    source: "gate_access_log.csv",
    sourceType: "Tabular Record",
    time: "21:14",
    badge: "Supporting",
    badgeVariant: "sage",
    summary: "Badge entry recorded at Gate B aligns with the 21:20 arrival window.",
    icon: Clock,
  },
  {
    id: "conflicting",
    source: "shift_summary.pdf",
    sourceType: "Written Document",
    time: "21:00",
    badge: "Potentially Conflicting",
    badgeVariant: "terracotta",
    summary: "Written shift log states the loading bay remained closed after 21:00.",
    icon: FileText,
  },
  {
    id: "unknown",
    source: "west_corridor.mp4",
    sourceType: "Missing Video",
    time: "21:15–21:30",
    badge: "Unknown / Gap",
    badgeVariant: "plum",
    summary: "Corridor camera footage for this window has not yet been uploaded.",
    icon: Video,
  },
];

export function EvidenceConnectionVisual() {
  const [focus, setFocus] = useState<FocusKey>("all");

  return (
    <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-sm sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
            <Link2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--cb-primary)]">
              How Evidence Connects
            </p>
            <p className="text-xs text-[var(--cb-text-muted)]">
              Illustrative hypothesis: &ldquo;Activity occurred around 21:20&rdquo;
            </p>
          </div>
        </div>
        <Badge variant="neutral">Interactive</Badge>
      </div>

      {/* Filter Pills */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {(
          [
            { key: "all", label: "All Signals" },
            { key: "supporting", label: "Supporting" },
            { key: "conflicting", label: "Conflicting" },
            { key: "unknown", label: "Unknowns" },
          ] as { key: FocusKey; label: string }[]
        ).map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={() => setFocus(pill.key)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              focus === pill.key
                ? "bg-[#4B315E] text-white"
                : "border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] text-[var(--cb-text-muted)] hover:border-[#4B315E] hover:text-[#4B315E]"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Connected Evidence Cards */}
      <div className="mt-4 space-y-3">
        {NODES.map((node) => {
          const Icon = node.icon;
          const highlighted = focus === "all" || focus === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setFocus(focus === node.id ? "all" : node.id)}
              className={cn(
                "w-full rounded-xl border p-3.5 text-left transition-all",
                highlighted
                  ? "border-[var(--cb-border-strong)] bg-[var(--cb-surface-tint)] opacity-100"
                  : "border-[var(--cb-border)] bg-[var(--cb-surface)] opacity-45 hover:opacity-80"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[var(--cb-primary)]" />
                  <span className="text-xs font-semibold text-[var(--cb-text)]">
                    {node.source}
                  </span>
                  <span className="text-[11px] text-[var(--cb-text-muted)]">
                    · {node.time}
                  </span>
                </div>
                <Badge variant={node.badgeVariant}>
                  {node.id === "supporting" && <CheckCircle2 className="h-3 w-3" />}
                  {node.id === "conflicting" && <AlertTriangle className="h-3 w-3" />}
                  {node.id === "unknown" && <HelpCircle className="h-3 w-3" />}
                  {node.badge}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                {node.summary}
              </p>
            </button>
          );
        })}
      </div>

      {/* Human Review Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-accent-bg)] px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cb-primary)]">
          <UserCheck className="h-3.5 w-3.5" />
          Human Review Required
        </span>
        <span className="text-[var(--cb-text-muted)]">
          Leads for verification — not automated conclusions
        </span>
      </div>
    </div>
  );
}
