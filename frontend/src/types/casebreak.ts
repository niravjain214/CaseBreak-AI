export type CaseStatus = "active" | "review" | "closed";
export type EvidenceType = "document" | "tabular" | "image" | "video";
export type ProcessingStatus = "queued" | "processing" | "completed" | "failed";
export type HumanDecision = "Accept" | "Edit" | "Reject" | "Unknown";
export type EclStatus = "open" | HumanDecision;

export interface CaseItem {
  id: string;
  code: string;
  title: string;
  description: string;
  leadInvestigator: string;
  status: CaseStatus;
  createdAt: string;
}

export interface VideoObservation {
  id: string;
  trackLabel: string;
  timeRange: string;
  confidence: number;
  summary: string;
}

export type VerificationStatus = "Unverified" | "Verified" | "Disputed";

export interface RedactionJobItem {
  id: string;
  evidenceId: string;
  blurStrength: number;
  status: "queued" | "completed" | "failed";
  facesDetected: number;
  reviewStatus: "pending_review" | "approved" | "rejected";
}

export interface HumanAnnotation {
  id: string;
  evidenceId: string;
  reviewerName: string;
  identityLabel: string;
  sourceReference: string;
  timestampSec: number;
  note: string;
  verificationStatus: VerificationStatus;
}

export interface EvidenceItem {
  id: string;
  caseId: string;
  filename: string;
  type: EvidenceType;
  sizeLabel: string;
  status: ProcessingStatus;
  extractedSummary: string;
  uploadedAt: string;
  videoObservations?: VideoObservation[];
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  timestamp: string;
  title: string;
  sourceRef: string;
  details: string;
  verified: boolean;
}

export interface EntityItem {
  id: string;
  caseId: string;
  name: string;
  category: "person" | "organization" | "location" | "asset";
  mentions: number;
  sourceRef: string;
}

export interface ChallengeFinding {
  id: string;
  caseId: string;
  kind: "contradiction" | "corroboration" | "gap";
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  evidenceRefs: string[];
  status: EclStatus;
  editedSummary?: string;
  challengeNote?: string;
}

export interface ChatCitation {
  id: string;
  label: string;
  location: string;
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  caseId: string;
  role: "user" | "assistant";
  content: string;
  answerState?: "grounded" | "insufficient_information" | "outdated_context";
  citations?: ChatCitation[];
  timestamp: string;
}
