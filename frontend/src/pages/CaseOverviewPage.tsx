import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import type { CaseTab } from "@/components/AppShell";
import type { CaseItem, CaseStatus } from "@/types/casebreak";

export function CaseOverviewPage({
  caseItem,
  onSelectTab,
}: {
  caseItem: CaseItem;
  onSelectTab: (tab: CaseTab) => void;
}) {
  const { evidence, timeline, findings, updateCaseStatus } = useAppStore();
  const caseEv = evidence.filter((e) => e.caseId === caseItem.id);
  const caseVideos = caseEv.filter((e) => e.type === "video");
  const caseTl = timeline.filter((t) => t.caseId === caseItem.id);
  const caseEcl = findings.filter((f) => f.caseId === caseItem.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#147D76]">{caseItem.code}</span>
            <Badge variant={caseItem.status === "active" ? "teal" : "amber"}>
              {caseItem.status}
            </Badge>
          </div>
          <h1 className="mt-1 text-xl font-bold text-[#0B1F33]">{caseItem.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{caseItem.description}</p>
        </div>
        <div className="w-44">
          <label className="mb-1 block text-xs font-medium text-slate-500">Case Status</label>
          <Select
            value={caseItem.status}
            onChange={(e) => updateCaseStatus(caseItem.id, e.target.value as CaseStatus)}
          >
            <option value="active">Active</option>
            <option value="review">In Review</option>
            <option value="closed">Closed</option>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">Evidence Files</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-2xl font-bold text-[#0B1F33]">{caseEv.length}</span>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("evidence")}>
              Open
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">Timeline Events</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-2xl font-bold text-[#0B1F33]">{caseTl.length}</span>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("timeline")}>
              Open
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">ECL Findings</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-2xl font-bold text-[#0B1F33]">{caseEcl.length}</span>
            <Button variant="outline" size="sm" onClick={() => onSelectTab("ecl")}>
              Open
            </Button>
          </CardContent>
        </Card>
      </div>

      <VideoStatusCard videos={caseVideos} />
    </div>
  );
}
