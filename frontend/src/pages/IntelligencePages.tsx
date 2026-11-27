import { useState } from "react";
import { Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";

function IntelligenceWorkspace({ scopedCaseId }: { scopedCaseId?: string }) {
  const { entities, evidence } = useAppStore();
  const [category, setCategory] = useState<string>("all");

  const scopedEntities = entities.filter((e) => {
    const matchCase = scopedCaseId ? e.caseId === scopedCaseId : true;
    const matchCat = category === "all" || e.category === category;
    return matchCase && matchCat;
  });

  const scopedVideos = evidence.filter(
    (e) => e.type === "video" && (scopedCaseId ? e.caseId === scopedCaseId : true)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">
            {scopedCaseId ? "Case Intelligence" : "Evidence Intelligence"}
          </h1>
          <p className="text-sm text-slate-600">
            Extracted entities, cross-source mentions, and video observation summaries.
          </p>
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-44"
          aria-label="Filter entity category"
        >
          <option value="all">All Categories</option>
          <option value="person">Persons</option>
          <option value="organization">Organizations</option>
          <option value="location">Locations</option>
          <option value="asset">Assets</option>
        </Select>
      </div>

      <VideoStatusCard videos={scopedVideos} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-[#147D76]" />
            Extracted Entities
          </CardTitle>
        </CardHeader>
        <CardContent>
          {scopedEntities.length === 0 ? (
            <EmptyState
              title="No entities extracted"
              description="Upload documents or change the category filter to view entities."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {scopedEntities.map((ent) => (
                <div
                  key={ent.id}
                  className="rounded-md border border-slate-200 bg-[#F7F9FC] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0B1F33]">{ent.name}</span>
                    <Badge variant="teal">{ent.category}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Source: {ent.sourceRef}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#0B1F33]">
                      <Sparkles className="h-3 w-3 text-[#147D76]" />
                      {ent.mentions} mentions
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function EvidenceIntelligencePage() {
  return <IntelligenceWorkspace />;
}

export function CaseIntelligencePage({ caseId }: { caseId: string }) {
  return <IntelligenceWorkspace scopedCaseId={caseId} />;
}
