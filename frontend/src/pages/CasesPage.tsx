import React, { useState } from "react";
import { ArrowRight, Calendar, FolderLock, Plus, Scale, Search, Trash2 } from "lucide-react";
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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = createCase({ title, description, leadInvestigator: lead });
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
            Investigation Cases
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
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c) => {
            const evCount = evidence.filter((e) => e.caseId === c.id).length;
            const eclCount = findings.filter(
              (f) => f.caseId === c.id && f.status === "open"
            ).length;
            const st = formatCaseStatus(c.status);

            return (
              <Card key={c.id} className="flex flex-col justify-between hover:border-[#D6CDC2]">
                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#E9E1EF] px-2.5 py-0.5 text-xs font-semibold text-[#4B315E]">
                          {c.code}
                        </span>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ id: c.id, title: c.title })}
                        aria-label={`Delete ${c.title}`}
                        className="rounded-lg p-1.5 text-[#817C83] transition-colors hover:bg-[#F8ECE8] hover:text-[#8C4F3B]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <h2 className="text-base font-semibold text-[#34313A]">{c.title}</h2>
                    <p className="line-clamp-2 text-sm text-[#817C83]">
                      {c.description || "No summary provided yet."}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-[#E5DED5] pt-3.5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#817C83]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {c.createdAt}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FolderLock className="h-3.5 w-3.5" />
                        {evCount} evidence
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Scale className="h-3.5 w-3.5" />
                        {eclCount} needs review
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-[#817C83]">
                        Lead: <strong className="font-medium text-[#34313A]">{c.leadInvestigator}</strong>
                      </span>
                      <Button size="sm" onClick={() => onOpenCase(c.id, "overview")}>
                        Open Case
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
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
