import React, { useState } from "react";
import { Clock, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

export function CaseTimelinePage({ caseId }: { caseId: string }) {
  const { timeline, addTimelineEvent } = useAppStore();
  const events = timeline.filter((t) => t.caseId === caseId);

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
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F33]">Case Timeline</h1>
        <p className="text-sm text-slate-600">
          Chronological reconstruction from documents, logs, and video observations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Add Timeline Event</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              required
              placeholder="2026-11-17 02:25 UTC"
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
              placeholder="Source ref (e.g., log row 21)"
              value={sourceRef}
              onChange={(e) => setSourceRef(e.target.value)}
            />
            <Input
              placeholder="Short details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Add Event
            </Button>
          </form>
        </CardContent>
      </Card>

      {events.length === 0 ? (
        <EmptyState
          title="No timeline events yet"
          description="Upload evidence or add a verified timeline event above."
        />
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <Card key={ev.id}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#147D76]" />
                    <span className="font-mono text-xs font-semibold text-[#147D76]">
                      {ev.timestamp}
                    </span>
                    <span className="text-sm font-semibold text-[#0B1F33]">{ev.title}</span>
                  </div>
                  <Badge variant={ev.verified ? "teal" : "amber"}>
                    {ev.verified ? "Verified" : "Unverified"}
                  </Badge>
                </div>
                {ev.details && <p className="mt-1 text-sm text-slate-600">{ev.details}</p>}
                <p className="mt-1 text-xs text-slate-400">Source: {ev.sourceRef}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
