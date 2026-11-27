import React, { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";
import type { CaseTab } from "@/components/AppShell";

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
    const q = query.toLowerCase();
    const matchesQuery =
      !q || c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">Investigation Cases</h1>
          <p className="text-sm text-slate-600">
            Create, filter, and open isolated case workspaces.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Case
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by case code or title..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-40"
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
          title="No matching cases"
          description="Adjust your search filter or create a new fictional investigation case."
          actionLabel="Create Case"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c) => {
            const evCount = evidence.filter((e) => e.caseId === c.id).length;
            const eclCount = findings.filter((f) => f.caseId === c.id && f.status === "open").length;
            return (
              <Card key={c.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#147D76]">
                          {c.code}
                        </span>
                        <Badge variant={c.status === "active" ? "teal" : "amber"}>{c.status}</Badge>
                      </div>
                      <h2 className="mt-1 text-base font-semibold text-[#0B1F33]">{c.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: c.id, title: c.title })}
                      aria-label={`Delete ${c.title}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-600">{c.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>
                      {evCount} evidence · {eclCount} open ECL · {c.leadInvestigator}
                    </span>
                    <Button size="sm" onClick={() => onOpenCase(c.id, "overview")}>
                      Open Workspace
                    </Button>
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
        description="Use fictional case details only."
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1F33]">Case Title</label>
            <Input
              required
              placeholder="e.g., Harbor Warehouse Inventory Audit"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1F33]">
              Lead Investigator
            </label>
            <Input
              placeholder="e.g., Inspector K. Patel"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1F33]">Description</label>
            <Textarea
              placeholder="Scope and fictional evidence summary..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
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
