import React, { useState } from "react";
import { AlertTriangle, Bot, ChevronDown, ChevronRight, Lock, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

const QUICK_PROMPTS = [
  "Summarize manifest and customs claims.",
  "What did video observations record in Bay 3?",
  "List gate badge timestamps.",
];

export function AssistantPage() {
  const { cases, evidence, messages, loading, sendQuery } = useAppStore();
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [question, setQuestion] = useState("");
  const [expandedCiteId, setExpandedCiteId] = useState<string | null>(null);
  const [unlockedOverride, setUnlockedOverride] = useState<Record<string, boolean>>({});

  const caseEv = evidence.filter((e) => e.caseId === caseId);
  const hasProcessing = caseEv.some((e) => e.status === "processing" || e.status === "queued");
  const isLocked = caseEv.length === 0 && !unlockedOverride[caseId];
  const caseMessages = messages.filter((m) => m.caseId === caseId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !question.trim() || isLocked) return;
    const q = question;
    setQuestion("");
    await sendQuery(caseId, q);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">AI Assistant</h1>
          <p className="text-sm text-slate-600">
            Case-scoped Gemini Q&A with database-validated citations.
          </p>
        </div>
        <Select
          value={caseId}
          onChange={(e) => setCaseId(e.target.value)}
          className="w-72"
          aria-label="Select case for AI Assistant"
        >
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.title}
            </option>
          ))}
        </Select>
      </div>

      {isLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm">
          <div className="flex items-center gap-2 text-[#0B1F33]">
            <Lock className="h-4 w-4 text-[#D49A32]" />
            <span>
              Assistant is locked until initial case evidence analysis completes.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setUnlockedOverride((prev) => ({ ...prev, [caseId]: true }))}
          >
            Run Initial Check
          </Button>
        </div>
      )}

      {hasProcessing && (
        <div className="flex items-center gap-2 rounded-lg border border-[#D49A32]/50 bg-[#D49A32]/10 px-4 py-2.5 text-xs text-[#0B1F33]">
          <AlertTriangle className="h-4 w-4 text-[#D49A32]" />
          <span>
            New evidence is still processing; analysis context may be outdated until completed.
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <Button
            key={p}
            variant="outline"
            size="sm"
            onClick={() => void sendQuery(caseId, p)}
            disabled={!caseId || loading || isLocked}
          >
            {p}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-5 space-y-4">
          {caseMessages.length === 0 ? (
            <EmptyState
              title="Ask a grounded case question"
              description="Answers cite retrieved documents, pages, video timestamps, and reviewed findings from this case only."
            />
          ) : (
            <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
              {caseMessages.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.role === "user"
                      ? "ml-auto max-w-xl rounded-lg bg-[#0B1F33] px-4 py-3 text-sm text-white"
                      : "mr-auto max-w-2xl rounded-lg border border-slate-200 bg-[#F7F9FC] px-4 py-3 text-sm text-[#0B1F33]"
                  }
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                    {m.role === "assistant" && <Bot className="h-3.5 w-3.5 text-[#147D76]" />}
                    <span className="opacity-75">
                      {m.role === "user" ? "Investigator" : "CASEBREAK AI"} · {m.timestamp}
                    </span>
                    {m.answerState && (
                      <Badge
                        variant={
                          m.answerState === "grounded"
                            ? "teal"
                            : m.answerState === "outdated_context"
                              ? "amber"
                              : "neutral"
                        }
                      >
                        {m.answerState.replace("_", " ")}
                      </Badge>
                    )}
                  </div>
                  <p>{m.content}</p>
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {m.citations.map((cit) => {
                          const key = `${m.id}-${cit.id}`;
                          const isExp = expandedCiteId === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setExpandedCiteId(isExp ? null : key)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#DCEFEB] px-2.5 py-0.5 text-xs font-medium text-[#147D76] hover:bg-[#cde5df]"
                            >
                              {isExp ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                              {cit.label} ({cit.location})
                            </button>
                          );
                        })}
                      </div>
                      {m.citations.map((cit) => {
                        const key = `${m.id}-${cit.id}`;
                        if (expandedCiteId !== key) return null;
                        return (
                          <div
                            key={`${key}-exp`}
                            className="rounded border border-slate-200 bg-white p-2.5 text-xs text-slate-700"
                          >
                            <div className="font-semibold text-[#0B1F33]">
                              {cit.label} · {cit.location}
                            </div>
                            <p className="mt-0.5">{cit.excerpt}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {loading && <LoadingState label="Retrieving case records..." />}

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 pt-4">
            <Input
              placeholder={
                isLocked
                  ? "Assistant locked until initial analysis completes..."
                  : "Ask about timestamps, claims, or video observations..."
              }
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!caseId || loading || isLocked}
            />
            <Button type="submit" disabled={!caseId || loading || isLocked || !question.trim()}>
              <Send className="h-4 w-4" />
              Ask
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
