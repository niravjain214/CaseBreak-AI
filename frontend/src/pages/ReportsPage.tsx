import { useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

export function ReportsPage({ scopedCaseId }: { scopedCaseId?: string } = {}) {
  const { cases, evidence, timeline, findings, downloadPdfReport } = useAppStore();
  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id ?? "");

  const caseId =
    scopedCaseId ??
    (cases.some((c) => c.id === selectedCaseId) ? selectedCaseId : (cases[0]?.id ?? ""));

  const selectedCase = cases.find((c) => c.id === caseId);
  const caseEv = evidence.filter((e) => e.caseId === caseId);
  const caseTl = timeline.filter((t) => t.caseId === caseId);
  const caseEcl = findings.filter((f) => f.caseId === caseId);

  const exportMarkdown = () => {
    if (!selectedCase) return;
    const md = [
      `# Investigation Brief — ${selectedCase.code}: ${selectedCase.title}`,
      `Lead: ${selectedCase.leadInvestigator} | Status: ${selectedCase.status}`,
      `\n## Summary\n${selectedCase.description}`,
      `\n## Evidence (${caseEv.length})\n` +
        caseEv.map((e) => `- **${e.filename}** (${e.type}): ${e.extractedSummary}`).join("\n"),
      `\n## Timeline (${caseTl.length})\n` +
        caseTl.map((t) => `- **${t.timestamp}** — ${t.title} (${t.sourceRef})`).join("\n"),
      `\n## ECL Findings (${caseEcl.length})\n` +
        caseEcl.map((f) => `- [${f.status}] **${f.title}**: ${f.description}`).join("\n"),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedCase.code}-brief.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#4B315E] sm:text-2xl">
            Case Reports
          </h1>
          <p className="mt-1 text-sm text-[#817C83]">
            Generated {new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · Analysis v{Math.max(1, caseEcl.length)} · Export in PDF or Markdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!scopedCaseId && (
            <Select
              value={caseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              className="w-full sm:w-64"
              aria-label="Select case for report"
            >
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </option>
              ))}
            </Select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            disabled={!selectedCase}
          >
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" size="sm" onClick={exportMarkdown} disabled={!selectedCase}>
            <FileText className="h-4 w-4" />
            Export .md
          </Button>
          <Button
            size="sm"
            onClick={() => selectedCase && void downloadPdfReport(selectedCase.id, selectedCase.code)}
            disabled={!selectedCase}
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {!selectedCase ? (
        <EmptyState
          title="No case selected"
          description="Create an investigation case first to preview and export a report."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-[#E5DED5] bg-[#F4F0E8]/65">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="plum">{selectedCase.code}</Badge>
                  <Badge variant={selectedCase.status === "active" ? "sage" : "neutral"}>
                    {selectedCase.status}
                  </Badge>
                </div>
                <CardTitle className="text-lg sm:text-xl">{selectedCase.title}</CardTitle>
                <p className="text-xs text-[#817C83]">
                  Lead: {selectedCase.leadInvestigator} · Created {selectedCase.createdAt}
                </p>
              </div>
              <img
                src="/casebreak-lockup.png"
                alt="CaseBreak AI"
                className="h-9 w-auto object-contain"
              />
            </div>
          </CardHeader>

          <CardContent className="space-y-6 p-6 text-sm text-[#34313A]">
            <section className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#817C83]">
                Case Summary
              </h2>
              <p className="leading-relaxed text-[#34313A]">
                {selectedCase.description || "No summary provided."}
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#817C83]">
                Evidence Summary ({caseEv.length})
              </h2>
              {caseEv.length === 0 ? (
                <p className="text-xs text-[#817C83]">No evidence files uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {caseEv.map((e) => (
                    <div
                      key={e.id}
                      className="rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/40 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#4B315E]">{e.filename}</span>{" "}
                      <span className="text-[#817C83]">({e.type})</span> — {e.extractedSummary}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#817C83]">
                Timeline Highlights ({caseTl.length})
              </h2>
              {caseTl.length === 0 ? (
                <p className="text-xs text-[#817C83]">No timeline events recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {caseTl.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/40 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#4B315E]">{t.timestamp}</span> —{" "}
                        <span className="font-medium text-[#34313A]">{t.title}</span>
                      </div>
                      <span className="text-[#817C83]">{t.sourceRef}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#817C83]">
                Evidence Challenge Loop Findings ({caseEcl.length})
              </h2>
              {caseEcl.length === 0 ? (
                <p className="text-xs text-[#817C83]">No findings recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {caseEcl.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-[#E5DED5] bg-[#F4F0E8]/40 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={f.status === "Accept" ? "sage" : "terracotta"}>
                          {f.status === "open" ? "Needs Review" : f.status}
                        </Badge>
                        <span className="font-semibold text-[#34313A]">{f.title}</span>
                      </div>
                      <p className="mt-1 text-[#817C83]">{f.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
