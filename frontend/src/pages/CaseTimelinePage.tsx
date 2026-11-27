import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, FileText, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

export function CaseTimelinePage({ caseId }: { caseId: string }) {
  const { timeline, addTimelineEvent } = useAppStore();
  const events = timeline.filter((t) => t.caseId === caseId);

  const [showAddForm, setShowAddForm] = useState(false);
  const [timestamp, setTimestamp] = useState("");
  const [title, setTitle] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [details, setDetails] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timestamp.trim() || !title.trim()) return;
    addTimelineEvent({ caseId, timestamp, title, sourceRef, details });
    setTimestamp("");
    setTitle("");
    setSourceRef("");
    setDetails("");
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            Timeline
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Chronological sequence of events combining uploaded records, AI-extracted observations, and manually verified entries.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowAddForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showAddForm ? "Hide Entry Form" : "Add Manual Event"}
        </Button>
      </div>

      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Manual Timeline Event</CardTitle>
            <p className="text-xs text-[#817C83]">
              Manually entered events are labeled separately from unverified AI-extracted events.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Input
                required
                placeholder="Date & time (e.g., 2026-11-17 02:25 UTC)"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
              />
              <Input
                required
                placeholder="Event title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Input
                placeholder="Evidence source (e.g., log row 21)"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
              />
              <Input
                placeholder="Event description"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Add Event
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {events.length === 0 ? (
        <EmptyState
          title="No timeline events yet"
          description="Upload case documents or add a manual timeline event above to build your chronology."
        />
      ) : (
        <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-2.5 before:top-3 before:w-0.5 before:bg-[#E5DED5]">
          {events.map((ev) => {
            const isManualOrVerified = ev.verified;
            return (
              <div key={ev.id} className="relative">
                <span
                  className={
                    isManualOrVerified
                      ? "absolute -left-6 top-5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFFEFC] bg-[#899B83]"
                      : "absolute -left-6 top-5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFFEFC] bg-[#B97862]"
                  }
                />
                <Card>
                  <CardContent className="space-y-2.5 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E9E1EF] px-2.5 py-0.5 text-xs font-semibold text-[#4B315E]">
                          <Clock className="h-3.5 w-3.5" />
                          {ev.timestamp}
                        </span>
                        <h2 className="text-sm font-semibold text-[#34313A] sm:text-base">
                          {ev.title}
                        </h2>
                      </div>
                      {isManualOrVerified ? (
                        <Badge variant="sage">
                          <CheckCircle2 className="h-3 w-3" />
                          Manual / Verified
                        </Badge>
                      ) : (
                        <Badge variant="terracotta">
                          <AlertCircle className="h-3 w-3" />
                          AI-Extracted · Unverified
                        </Badge>
                      )}
                    </div>

                    {ev.details && (
                      <p className="text-sm text-[#34313A]/85">{ev.details}</p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DED5] pt-2.5 text-xs text-[#817C83]">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-[#4B315E]" />
                        Source reference: <strong className="font-medium text-[#34313A]">{ev.sourceRef}</strong>
                      </span>
                      {!isManualOrVerified && (
                        <span className="text-[11px] text-[#8C4F3B]">
                          Requires human verification before treating as confirmed fact
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
