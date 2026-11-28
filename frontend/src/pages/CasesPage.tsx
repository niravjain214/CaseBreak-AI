import React, { useState } from "react";
import { ArrowRight, Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";
import type { CaseTab } from "@/components/AppShell";

function formatCaseStatus(status: string) {
  if (status === "active") return { label: "Active", variant: "sage" as const };
  if (status === "review") return { label: "In Review", variant: "plum" as const };
  return { label: "Closed", variant: "neutral" as const };
}

export function CasesPage({
  onOpenCase,
}: {
  onOpenCase: (caseId: string, tab?: CaseTab) => void;
}) {
  const { cases, evidence, findings, createCase, deleteCase } = useAppStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  const [title, setTitle] = useState("");
  const [lead, setLead] = useState("");
  const [description, setDescription] = useState("");

  const filtered = cases.filter((c) => {
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await createCase({ title, description, leadInvestigator: lead });
    setTitle("");
    setLead("");
    setDescription("");
    setCreateOpen(false);
    onOpenCase(created.id, "overview");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            My Cases
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Create a new case or open an existing workspace to manage evidence, timelines, and findings.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Case
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-[#E5DED5] bg-[#FFFEFC] p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#817C83]" />
          <Input
            placeholder="Search by case name, ID, or summary..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-44"
          aria-label="Filter by case status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="review">In Review</option>
          <option value="closed">Closed</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching cases found"
          description="Try clearing your search filter or create a new investigation case to get started."
          actionLabel="Create New Case"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--cb-border)] bg-[var(--cb-surface-tint)] text-xs font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                <tr>
                  <th className="px-4 py-3">Case ID</th>
                  <th className="px-4 py-3">Title &amp; Lead</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Evidence</th>
                  <th className="px-4 py-3">Pending Reviews</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-border)]">
                {filtered.map((c) => {
                  const evCount = evidence.filter((e) => e.caseId === c.id).length;
                  const eclCount = findings.filter(
                    (f) => f.caseId === c.id && f.status === "open"
                  ).length;
                  const st = formatCaseStatus(c.status);

                  return (
                    <tr
                      key={c.id}
                      className="transition-colors hover:bg-[var(--cb-surface-tint)]/70"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-md bg-[#E9E1EF] px-2 py-0.5 text-xs font-semibold text-[#4B315E]">
                          {c.code}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--cb-text)]">{c.title}</div>
                        <div className="text-xs text-[var(--cb-text-muted)]">
                          Lead: {c.leadInvestigator}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--cb-text-muted)]">
                        {evCount} item{evCount === 1 ? "" : "s"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--cb-text-muted)]">
                        {eclCount} open
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--cb-text-muted)]">
                        {c.createdAt}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" onClick={() => onOpenCase(c.id, "overview")}>
                            Open
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: c.id, title: c.title })}
                            aria-label={`Delete ${c.title}`}
                            className="rounded-lg p-1.5 text-[#817C83] transition-colors hover:bg-[#F8ECE8] hover:text-[#8C4F3B]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Investigation Case"
        description="Set up an isolated workspace for your case evidence and analysis."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
              Case Name
            </label>
            <Input
              required
              placeholder="e.g., Harbor Warehouse Inventory Audit"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
              Lead Reviewer
            </label>
            <Input
              placeholder="e.g., R. Sharma"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B315E]">
              Case Summary
            </label>
            <Textarea
              placeholder="Briefly describe the scope and records you plan to review..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Create Case
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCase(deleteTarget.id);
        }}
        title="Delete Investigation Case"
        description={`Delete "${deleteTarget?.title}" and all linked evidence, timeline events, and ECL findings?`}
        confirmLabel="Delete Case"
      />
    </div>
  );
}
