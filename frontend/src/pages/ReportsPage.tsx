import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/StatusStates";
import { useAppStore } from "@/lib/store";

export function ReportsPage() {
  const { cases, evidence, timeline, findings, downloadPdfReport } = useAppStore();
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">Reports</h1>
          <p className="text-sm text-slate-600">
            Generate and export structured investigation briefs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="w-64"
            aria-label="Select case for report"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </Select>
          <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!selectedCase}>
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button size="sm" onClick={exportMarkdown} disabled={!selectedCase}>
            <Download className="h-4 w-4" />
            Export .md
          </Button>
          <Button
            variant="navy"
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
        <EmptyState title="No case selected" description="Create a case to generate a report." />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedCase.code}: {selectedCase.title}
            </CardTitle>
            <p className="text-xs text-slate-500">
              Lead: {selectedCase.leadInvestigator} · Created: {selectedCase.createdAt}
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#0B1F33]">
            <p className="text-slate-600">{selectedCase.description}</p>
            <div>
              <h4 className="font-semibold">Evidence Summary ({caseEv.length})</h4>
              <ul className="mt-1 list-disc pl-5 text-xs text-slate-600 space-y-1">
                {caseEv.map((e) => (
                  <li key={e.id}>
                    <span className="font-medium text-[#0B1F33]">{e.filename}:</span>{" "}
                    {e.extractedSummary}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold">ECL Findings ({caseEcl.length})</h4>
              <ul className="mt-1 list-disc pl-5 text-xs text-slate-600 space-y-1">
                {caseEcl.map((f) => (
                  <li key={f.id}>
                    <span className="font-medium text-[#0B1F33]">[{f.status}] {f.title}:</span>{" "}
                    {f.description}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
