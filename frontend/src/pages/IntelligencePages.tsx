import { useState } from "react";
import { Building2, CalendarClock, Link2, MapPin, Package, Sparkles, User, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { VideoStatusCard } from "@/components/VideoStatusCard";
import { useAppStore } from "@/lib/store";
import type { EntityItem } from "@/types/casebreak";

function getCategoryMeta(cat: EntityItem["category"]) {
  switch (cat) {
    case "person":
      return { label: "Person", icon: User, variant: "plum" as const };
    case "organization":
      return { label: "Organization", icon: Building2, variant: "lavender" as const };
    case "location":
      return { label: "Location", icon: MapPin, variant: "sage" as const };
    case "asset":
      return { label: "Reference / Asset", icon: Package, variant: "neutral" as const };
  }
}

function IntelligenceWorkspace({ scopedCaseId }: { scopedCaseId?: string }) {
  const { entities, evidence, timeline, findings, annotations } = useAppStore();
  const [category, setCategory] = useState<string>("all");

  const scopedEntities = entities.filter((e) => {
    const matchCase = scopedCaseId ? e.caseId === scopedCaseId : true;
    const matchCat = category === "all" || e.category === category;
    return matchCase && matchCat;
  });

  const scopedVideos = evidence.filter(
    (e) => e.type === "video" && (scopedCaseId ? e.caseId === scopedCaseId : true)
  );
  const scopedVideoIds = new Set(scopedVideos.map((v) => v.id));
  const verifiedAnnotations = annotations.filter(
    (a) =>
      a.verificationStatus === "Verified" &&
      (scopedCaseId ? scopedVideoIds.has(a.evidenceId) : true)
  );
  const verifiedEvents = timeline.filter(
    (t) => t.verified && (scopedCaseId ? t.caseId === scopedCaseId : true)
  );

  const scopedDates = timeline.filter((t) => (scopedCaseId ? t.caseId === scopedCaseId : true));
  const scopedConnections = findings.filter((f) =>
    (scopedCaseId ? f.caseId === scopedCaseId : true) && f.evidenceRefs.length > 1
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            Findings
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Key people, locations, dates, cross-document connections, and video summaries extracted from your records.
          </p>
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full sm:w-48"
          aria-label="Filter entity category"
        >
          <option value="all">All Entity Types</option>
          <option value="person">People</option>
          <option value="organization">Organizations</option>
          <option value="location">Locations</option>
          <option value="asset">References &amp; Assets</option>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-[#4B315E]" />
            Human-Verified Information vs. AI-Extracted Records
          </CardTitle>
          <p className="text-xs text-[#817C83]">
            Verified investigator annotations and manual timeline entries are kept distinct from AI-extracted intelligence.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E5DED5] bg-[#E5EBE1]/50 p-4">
            <p className="text-xs font-semibold text-[#3F513A]">
              Human-Verified ({verifiedAnnotations.length + verifiedEvents.length})
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#34313A]">
              {verifiedAnnotations.length === 0 && verifiedEvents.length === 0 ? (
                <li className="text-[#817C83]">No human-verified entries yet.</li>
              ) : (
                <>
                  {verifiedAnnotations.map((a) => (
                    <li key={a.id}>• {a.identityLabel} ({a.sourceReference})</li>
                  ))}
                  {verifiedEvents.map((t) => (
                    <li key={t.id}>• {t.timestamp} — {t.title} ({t.sourceRef})</li>
                  ))}
                </>
              )}
            </ul>
          </div>
          <div className="rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/60 p-4">
            <p className="text-xs font-semibold text-[#4B315E]">
              AI-Extracted ({scopedEntities.length} entities · {scopedDates.length} dates)
            </p>
            <p className="mt-2 text-xs text-[#817C83]">
              Extracted automatically from uploaded documents, logs, and video frames; verify before treating as confirmed fact.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-[#4B315E]" />
            AI-Extracted Entities &amp; Important References
          </CardTitle>
          <p className="text-xs text-[#817C83]">
            Names, places, and tracked references identified across uploaded case files
          </p>
        </CardHeader>
        <CardContent>
          {scopedEntities.length === 0 ? (
            <EmptyState
              title="No matching entities"
              description="Upload documents or choose another category filter to view extracted entities."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {scopedEntities.map((ent) => {
                const meta = getCategoryMeta(ent.category);
                const Icon = meta.icon;
                return (
                  <div
                    key={ent.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E9E1EF] text-[#4B315E]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-semibold text-[#34313A]">{ent.name}</span>
                      </div>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#E5DED5] pt-2.5 text-xs text-[#817C83]">
                      <span className="truncate">Source: {ent.sourceRef}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#4B315E]">
                        <Sparkles className="h-3 w-3" />
                        {ent.mentions} mention{ent.mentions === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-[#4B315E]" />
              Dates &amp; Times Mentioned
            </CardTitle>
            <p className="text-xs text-[#817C83]">
              Key timestamps identified across documents, logs, and recordings
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {scopedDates.length === 0 ? (
              <p className="text-sm text-[#817C83]">No timestamps recorded yet.</p>
            ) : (
              scopedDates.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/45 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-[#4B315E]">{d.timestamp}</span>
                    <p className="mt-0.5 truncate text-[#34313A]">{d.title}</p>
                  </div>
                  <span className="text-[11px] text-[#817C83]">{d.sourceRef}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Link2 className="h-4 w-4 text-[#4B315E]" />
              Relationships Across Evidence
            </CardTitle>
            <p className="text-xs text-[#817C83]">
              Connections linking multiple uploaded records together
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {scopedConnections.length === 0 ? (
              <p className="text-sm text-[#817C83]">
                No cross-evidence connections identified yet.
              </p>
            ) : (
              scopedConnections.map((rel) => (
                <div
                  key={rel.id}
                  className="space-y-2 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/45 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#34313A]">{rel.title}</span>
                    <Badge
                      variant={
                        rel.kind === "contradiction"
                          ? "terracotta"
                          : rel.kind === "corroboration"
                            ? "sage"
                            : "lavender"
                      }
                    >
                      {rel.kind === "contradiction"
                        ? "Conflicting Information"
                        : rel.kind === "corroboration"
                          ? "Supporting Evidence"
                          : "Missing Information"}
                    </Badge>
                  </div>
                  <p className="text-[#817C83]">{rel.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {rel.evidenceRefs.map((ref) => (
                      <span
                        key={ref}
                        className="rounded-md border border-[#E5DED5] bg-[#FFFEFC] px-2 py-0.5 text-[11px] font-medium text-[#4B315E]"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <VideoStatusCard videos={scopedVideos} />
    </div>
  );
}

export function EvidenceIntelligencePage() {
  return <IntelligenceWorkspace />;
}

export function CaseIntelligencePage({ caseId }: { caseId: string }) {
  return <IntelligenceWorkspace scopedCaseId={caseId} />;
}
