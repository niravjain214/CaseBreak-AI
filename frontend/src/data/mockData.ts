import type {
  CaseItem,
  ChallengeFinding,
  EntityItem,
  EvidenceItem,
  TimelineEvent,
} from "@/types/casebreak";

export const INITIAL_CASES: CaseItem[] = [
  {
    id: "case-1",
    code: "CB-2026-041",
    title: "Meridian Port Customs Discrepancy",
    description:
      "Fictional audit of Berth 4 container manifest discrepancies between customs filings, gate logs, and loading-bay video records.",
    leadInvestigator: "Inspector R. Sharma",
    status: "active",
    createdAt: "2026-11-18",
  },
  {
    id: "case-2",
    code: "CB-2026-039",
    title: "Northgate Depot Logistics Audit",
    description:
      "Fictional review of after-hours cold-storage inventory transfers and driver badge access logs.",
    leadInvestigator: "Analyst M. Nair",
    status: "review",
    createdAt: "2026-11-12",
  },
];

export const INITIAL_EVIDENCE: EvidenceItem[] = [
  {
    id: "ev-1",
    caseId: "case-1",
    filename: "berth4_customs_manifest.pdf",
    type: "document",
    sizeLabel: "1.4 MB",
    status: "completed",
    extractedSummary:
      "Declares 18 sealed crates under Consignment #MP-882 cleared at 01:45 UTC with zero after-hours movement.",
    uploadedAt: "2026-11-18 09:15",
  },
  {
    id: "ev-2",
    caseId: "case-1",
    filename: "gate_access_ledger.csv",
    type: "tabular",
    sizeLabel: "240 KB",
    status: "completed",
    extractedSummary:
      "42 badge swipes parsed. Badge #409 (Contractor D. Verma) logged entry at Gate B at 02:11 UTC.",
    uploadedAt: "2026-11-18 09:22",
  },
  {
    id: "ev-3",
    caseId: "case-1",
    filename: "bay3_loading_clip.mp4",
    type: "video",
    sizeLabel: "18.6 MB",
    status: "completed",
    extractedSummary:
      "Processed via FFmpeg + YOLO + ByteTrack (3m 40s). Extracted 2 tracked vehicle/person events.",
    uploadedAt: "2026-11-18 10:04",
    videoObservations: [
      {
        id: "vo-1",
        trackLabel: "Track #4 · Forklift",
        timeRange: "02:14 – 02:19 UTC",
        confidence: 0.94,
        summary: "Forklift moved 2 unmarked pallets from Bay 3 toward East Exit.",
      },
      {
        id: "vo-2",
        trackLabel: "Track #7 · Person (High-Vis)",
        timeRange: "02:15 – 02:21 UTC",
        confidence: 0.91,
        summary: "Individual unsealed side-door latch near Container #MP-882.",
      },
    ],
  },
  {
    id: "ev-4",
    caseId: "case-2",
    filename: "cold_storage_shift_report.docx",
    type: "document",
    sizeLabel: "620 KB",
    status: "completed",
    extractedSummary:
      "Shift supervisor states Vault 2 remained locked between 22:00 and 05:00 UTC.",
    uploadedAt: "2026-11-12 14:10",
  },
  {
    id: "ev-5",
    caseId: "case-2",
    filename: "dock_west_summary.mp4",
    type: "video",
    sizeLabel: "11.2 MB",
    status: "processing",
    extractedSummary: "YOLO + ByteTrack frame sampling in progress (68% complete).",
    uploadedAt: "2026-11-12 14:35",
  },
];

export const INITIAL_TIMELINE: TimelineEvent[] = [
  {
    id: "tl-1",
    caseId: "case-1",
    timestamp: "2026-11-17 01:45 UTC",
    title: "Customs manifest #MP-882 filed",
    sourceRef: "berth4_customs_manifest.pdf · p.2",
    details: "Manifest records 18 sealed crates with no scheduled night transfer.",
    verified: true,
  },
  {
    id: "tl-2",
    caseId: "case-1",
    timestamp: "2026-11-17 02:11 UTC",
    title: "Gate B badge entry logged",
    sourceRef: "gate_access_ledger.csv · row 19",
    details: "Contractor badge #409 (D. Verma) recorded entering Berth 4.",
    verified: true,
  },
  {
    id: "tl-3",
    caseId: "case-1",
    timestamp: "2026-11-17 02:14 UTC",
    title: "Forklift pallet transfer observed",
    sourceRef: "bay3_loading_clip.mp4 · Track #4",
    details: "YOLO/ByteTrack detected 2 unmarked pallets moved from Bay 3.",
    verified: false,
  },
  {
    id: "tl-4",
    caseId: "case-2",
    timestamp: "2026-11-11 22:00 UTC",
    title: "Vault 2 night lock-up logged",
    sourceRef: "cold_storage_shift_report.docx · sec.1",
    details: "Supervisor signed off on overnight seal integrity.",
    verified: true,
  },
];

export const INITIAL_ENTITIES: EntityItem[] = [
  {
    id: "ent-1",
    caseId: "case-1",
    name: "D. Verma (Badge #409)",
    category: "person",
    mentions: 4,
    sourceRef: "gate_access_ledger.csv",
  },
  {
    id: "ent-2",
    caseId: "case-1",
    name: "Meridian Port Berth 4",
    category: "location",
    mentions: 7,
    sourceRef: "berth4_customs_manifest.pdf",
  },
  {
    id: "ent-3",
    caseId: "case-1",
    name: "Consignment #MP-882",
    category: "asset",
    mentions: 5,
    sourceRef: "berth4_customs_manifest.pdf",
  },
  {
    id: "ent-4",
    caseId: "case-2",
    name: "Northgate Vault 2",
    category: "location",
    mentions: 3,
    sourceRef: "cold_storage_shift_report.docx",
  },
];

export const INITIAL_FINDINGS: ChallengeFinding[] = [
  {
    id: "ecl-1",
    caseId: "case-1",
    kind: "contradiction",
    severity: "high",
    title: "After-hours movement contradicts zero-transfer manifest",
    description:
      "Manifest #MP-882 states zero after-hours movement after 01:45 UTC, but Gate B badge #409 and Bay 3 Track #4 show pallet movement at 02:14 UTC.",
    evidenceRefs: ["berth4_customs_manifest.pdf", "gate_access_ledger.csv", "bay3_loading_clip.mp4"],
    status: "open",
  },
  {
    id: "ecl-2",
    caseId: "case-1",
    kind: "corroboration",
    severity: "medium",
    title: "Gate entry aligns with Bay 3 person detection",
    description:
      "Gate B swipe at 02:11 UTC precedes Track #7 person sighting at Bay 3 (02:15 UTC) by 4 minutes.",
    evidenceRefs: ["gate_access_ledger.csv", "bay3_loading_clip.mp4"],
    status: "Accept",
  },
  {
    id: "ecl-3",
    caseId: "case-2",
    kind: "gap",
    severity: "medium",
    title: "Missing dock_west_summary.mp4 completion",
    description:
      "Video processing is still running; cannot yet corroborate Vault 2 lock-up claim.",
    evidenceRefs: ["cold_storage_shift_report.docx", "dock_west_summary.mp4"],
    status: "open",
  },
];
