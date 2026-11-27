import React, { useState } from "react";
import {
  AlertTriangle,
  BookOpenCheck,
  ChevronDown,
  ChevronRight,
  FileText,
  Lock,
  Send,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

const QUICK_PROMPTS = [
  "What happened according to the uploaded evidence?",
  "Show the chronological sequence of events.",
  "Which documents mention Contractor D. Verma?",
  "Are there any contradictions between the uploaded records?",
  "What information is still missing?",
  "Which evidence supports this finding?",
];

function formatAnswerState(state?: "grounded" | "insufficient_information" | "outdated_context") {
  if (state === "grounded") {
    return { label: "Grounded in case records", variant: "sage" as const };
  }
  if (state === "outdated_context") {
    return { label: "Context updating", variant: "terracotta" as const };
  }
  return { label: "Insufficient evidence", variant: "neutral" as const };
}

export function AssistantPage({ scopedCaseId }: { scopedCaseId?: string } = {}) {
  const { cases, evidence, messages, loading, sendQuery } = useAppStore();
  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id ?? "");
  const [question, setQuestion] = useState("");
  const [expandedCiteId, setExpandedCiteId] = useState<string | null>(null);
  const [unlockedOverride, setUnlockedOverride] = useState<Record<string, boolean>>({});

  const caseId =
    scopedCaseId ??
    (cases.some((c) => c.id === selectedCaseId) ? selectedCaseId : (cases[0]?.id ?? ""));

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            Ask CaseBreak
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Ask questions about the uploaded evidence in your case. Every answer cites its source documents and highlights uncertainty.
          </p>
        </div>
        {!scopedCaseId && (
          <Select
            value={caseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="w-full sm:w-80"
            aria-label="Select case for AI Assistant"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </Select>
        )}
      </div>

      {isLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DED5] bg-[#FFFEFC] px-4 py-3.5 text-sm">
          <div className="flex items-center gap-2.5 text-[#34313A]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8ECE8] text-[#8C4F3B]">
              <Lock className="h-4 w-4" />
            </div>
            <span>
              The assistant unlocks once initial evidence has been uploaded and processed for this case.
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
        <div className="flex items-center gap-2.5 rounded-xl border border-[#B97862]/40 bg-[#F8ECE8] px-4 py-3 text-xs text-[#34313A]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#B97862]" />
          <span>
            New evidence is still processing in the background. Answers will update once extraction finishes.
          </span>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#817C83]">Suggested case questions</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void sendQuery(caseId, p)}
              disabled={!caseId || loading || isLocked}
              className="rounded-xl border border-[#E5DED5] bg-[#FFFEFC] px-3 py-1.5 text-xs font-medium text-[#34313A] transition-colors hover:border-[#4B315E]/40 hover:bg-[#F0EAF3] hover:text-[#4B315E] disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          {caseMessages.length === 0 ? (
            <EmptyState
              title="Evidence-Grounded Case Assistant"
              description="Ask a question below or pick a prompt above. Responses reference only the files, pages, and timestamps uploaded to the selected case."
            />
          ) : (
            <div className="max-h-[480px] space-y-4 overflow-y-auto pr-1">
              {caseMessages.map((m) => {
                const stateBadge = formatAnswerState(m.answerState);
                return (
                  <div
                    key={m.id}
                    className={
                      m.role === "user"
                        ? "ml-auto max-w-xl rounded-2xl bg-[#4B315E] px-4 py-3.5 text-sm text-[#FFFEFC]"
                        : "mr-auto max-w-3xl rounded-2xl border border-[#E5DED5] bg-[#F4F0E8]/55 px-4 py-4 text-sm text-[#34313A]"
                    }
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                      {m.role === "assistant" ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#4B315E]">
                          <BookOpenCheck className="h-3.5 w-3.5" />
                          CaseBreak AI Evidence Assistant
                        </span>
                      ) : (
                        <span className="font-medium text-[#E9E1EF]">You</span>
                      )}
                      <span className={m.role === "user" ? "text-[#E9E1EF]/80" : "text-[#817C83]"}>
                        · {m.timestamp}
                      </span>
                      {m.role === "assistant" && m.answerState && (
                        <Badge variant={stateBadge.variant}>{stateBadge.label}</Badge>
                      )}
                    </div>

                    <p className="leading-relaxed">{m.content}</p>

                    {m.citations && m.citations.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-[#E5DED5] pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#817C83]">
                          Supporting Sources ({m.citations.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {m.citations.map((cit) => {
                            const key = `${m.id}-${cit.id}`;
                            const isExp = expandedCiteId === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setExpandedCiteId(isExp ? null : key)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E1EF] bg-[#F0EAF3] px-2.5 py-1 text-xs font-medium text-[#4B315E] transition-colors hover:bg-[#E9E1EF]"
                              >
                                <FileText className="h-3 w-3" />
                                <span>{cit.label}</span>
                                <span className="text-[#817C83]">({cit.location})</span>
                                {isExp ? (
                                  <ChevronDown className="h-3 w-3" />
                                ) : (
                                  <ChevronRight className="h-3 w-3" />
                                )}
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
                              className="rounded-xl border border-[#E5DED5] bg-[#FFFEFC] p-3 text-xs text-[#34313A]"
                            >
                              <div className="font-semibold text-[#4B315E]">
                                {cit.label} · {cit.location}
                              </div>
                              <p className="mt-1 text-[#817C83]">{cit.excerpt}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {loading && <LoadingState label="Reviewing case records for grounded answer..." />}

          <form onSubmit={handleSubmit} className="flex flex-wrap gap-2.5 border-t border-[#E5DED5] pt-4">
            <Input
              placeholder={
                isLocked
                  ? "Assistant locked until initial case check completes..."
                  : "Ask about events, documents, contradictions, or missing details..."
              }
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!caseId || loading || isLocked}
              className="min-w-[220px] flex-1"
            />
            <Button type="submit" disabled={!caseId || loading || isLocked || !question.trim()}>
              <Send className="h-4 w-4" />
              Ask Assistant
            </Button>
          </form>

          <p className="flex items-center gap-1.5 text-[11px] text-[#817C83]">
            <Sparkles className="h-3 w-3 text-[#4B315E]" />
            CaseBreak AI only answers from your selected case records and reports uncertainty when evidence is incomplete.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
