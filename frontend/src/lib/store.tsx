import React, { createContext, useContext, useEffect, useState } from "react";
import {
  INITIAL_CASES,
  INITIAL_ENTITIES,
  INITIAL_EVIDENCE,
  INITIAL_FINDINGS,
  INITIAL_TIMELINE,
} from "@/data/mockData";
import {
  apiFetch,
  apiFetchBlob,
  fetchBackendHealth,
  getAuthToken,
  setAuthToken,
  tryApiPost,
  type AuthUser,
} from "@/lib/api";
import type {
  CaseItem,
  CaseStatus,
  ChallengeFinding,
  ChatMessage,
  EntityItem,
  EvidenceItem,
  EvidenceType,
  HumanAnnotation,
  HumanDecision,
  ProcessingStatus,
  RedactionJobItem,
  TimelineEvent,
  VerificationStatus,
} from "@/types/casebreak";

export type ThemeMode = "default" | "light" | "dark";

const THEME_KEY = "casebreak_theme";
const DEMO_SESSION_KEY = "casebreak_demo_session";
const DEMO_USERNAME = "Dr.Mishra";
const DEMO_PASSWORD = "@1234";

function getInitialTheme(): ThemeMode {
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === "default" || saved === "light" || saved === "dark") return saved;
  return "default";
}

function getInitialSession(): boolean {
  return (
    window.localStorage.getItem(DEMO_SESSION_KEY) === DEMO_USERNAME || Boolean(getAuthToken())
  );
}

interface RemoteCase {
  id: string;
  code: string;
  title: string;
  description: string;
  status: CaseStatus;
  created_at: string;
}

interface RemoteEvidence {
  id: string;
  case_id: string;
  filename: string;
  media_type: EvidenceType;
  file_size_bytes: number;
  status: EvidenceItem["status"];
  extracted_summary: string;
  created_at: string;
}

interface RemoteEclResponse {
  challenges: {
    id: string;
    kind: ChallengeFinding["kind"];
    severity: ChallengeFinding["severity"];
    title: string;
    description: string;
    evidence_refs: string[];
    status: ChallengeFinding["status"];
    latest_review: {
      decision: HumanDecision;
      edited_summary: string;
      note: string;
    } | null;
  }[];
}

function formatBytes(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

interface AppStoreValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  isAuthenticated: boolean;
  backendOnline: boolean;
  authUser: AuthUser | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  refreshHealth: () => Promise<void>;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (credential: string) => Promise<{ ok: boolean; error?: string }>;
  loginDemo: () => Promise<boolean>;
  logout: () => void;
  cases: CaseItem[];
  evidence: EvidenceItem[];
  timeline: TimelineEvent[];
  entities: EntityItem[];
  findings: ChallengeFinding[];
  messages: ChatMessage[];
  redactions: RedactionJobItem[];
  annotations: HumanAnnotation[];
  createCase: (input: { title: string; description: string; leadInvestigator: string }) => Promise<CaseItem>;
  updateCaseStatus: (caseId: string, status: CaseStatus) => void;
  deleteCase: (caseId: string) => void;
  uploadEvidence: (input: { caseId: string; file: File; type: EvidenceType }) => void;
  deleteEvidence: (evidenceId: string) => void;
  addTimelineEvent: (input: {
    caseId: string;
    timestamp: string;
    title: string;
    sourceRef: string;
    details: string;
  }) => void;
  updateFindingStatus: (
    findingId: string,
    decision: HumanDecision,
    note?: string,
    editedSummary?: string
  ) => void;
  sendQuery: (caseId: string, question: string) => Promise<void>;
  downloadPdfReport: (caseId: string, caseCode: string) => Promise<boolean>;
  startFaceRedaction: (evidenceId: string, blurStrength: number) => void;
  reviewRedaction: (jobId: string, reviewStatus: "approved" | "rejected") => void;
  addIdentityAnnotation: (input: {
    evidenceId: string;
    identityLabel: string;
    sourceReference: string;
    timestampSec: number;
    note: string;
    verificationStatus: VerificationStatus;
  }) => void;
  updateAnnotationStatus: (annotationId: string, status: VerificationStatus) => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getInitialSession);
  const [backendOnline, setBackendOnline] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() =>
    getInitialSession()
      ? {
          id: "demo-dr-mishra",
          email: "demo@casebreak.local",
          full_name: DEMO_USERNAME,
          role: "investigator",
        }
      : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cases, setCases] = useState<CaseItem[]>(INITIAL_CASES);
  const [evidence, setEvidence] = useState<EvidenceItem[]>(INITIAL_EVIDENCE);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(INITIAL_TIMELINE);
  const [entities, setEntities] = useState<EntityItem[]>(INITIAL_ENTITIES);
  const [findings, setFindings] = useState<ChallengeFinding[]>(INITIAL_FINDINGS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [redactions, setRedactions] = useState<RedactionJobItem[]>([
    {
      id: "red-1",
      evidenceId: "ev-3",
      blurStrength: 25,
      status: "completed",
      facesDetected: 1,
      reviewStatus: "pending_review",
    },
  ]);
  const [annotations, setAnnotations] = useState<HumanAnnotation[]>([
    {
      id: "ann-1",
      evidenceId: "ev-3",
      reviewerName: "Dr.Mishra",
      identityLabel: "Contractor D. Verma (Badge #409)",
      sourceReference: "gate_access_ledger.csv · row 19 (02:11 UTC)",
      timestampSec: 15,
      note: "Authorized badge swipe precedes Bay 3 entry by 4 minutes.",
      verificationStatus: "Verified",
    },
  ]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  };

  const syncFromBackend = async () => {
    const me = await apiFetch<AuthUser>("/auth/me");
    if (!me) return;
    const displayName = me.email === "demo@casebreak.local" ? DEMO_USERNAME : me.full_name;
    setAuthUser({ ...me, full_name: displayName });

    const remoteCases = await apiFetch<RemoteCase[]>("/cases");
    if (!remoteCases) return;

    setCases(
      remoteCases.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description,
        leadInvestigator: displayName,
        status: c.status,
        createdAt: c.created_at.slice(0, 10),
      }))
    );

    if (remoteCases.length === 0) {
      setEvidence([]);
      setTimeline([]);
      setEntities([]);
      setFindings([]);
      setRedactions([]);
      setAnnotations([]);
      return;
    }

    const perCase = await Promise.all(
      remoteCases.map(async (c) => {
        const [evList, vidSummary, tlList, intel, ecl] = await Promise.all([
          apiFetch<RemoteEvidence[]>(`/cases/${c.id}/evidence`),
          apiFetch<{
            videos: {
              id: string;
              observations: { id: string; track_label: string; time_range: string; summary: string }[];
            }[];
          }>(`/cases/${c.id}/video/summary`),
          apiFetch<
            { id: string; event_time: string; title: string; details: string; source_ref: string; verified: boolean }[]
          >(`/cases/${c.id}/timeline`),
          apiFetch<{
            entities: { id: string; name: string; category: EntityItem["category"]; mentions: number }[];
          }>(`/cases/${c.id}/intelligence`),
          apiFetch<RemoteEclResponse>(`/cases/${c.id}/ecl`),
        ]);

        const obsByVid = new Map(
          (vidSummary?.videos ?? []).map((v) => [
            v.id,
            v.observations.map((o) => ({
              id: o.id,
              trackLabel: o.track_label,
              timeRange: o.time_range,
              confidence: 0.9,
              summary: o.summary,
            })),
          ])
        );

        const mappedEvidence: EvidenceItem[] = (evList ?? []).map((e) => ({
          id: e.id,
          caseId: e.case_id,
          filename: e.filename,
          type: e.media_type,
          sizeLabel: formatBytes(e.file_size_bytes),
          status: e.status,
          extractedSummary: e.extracted_summary,
          uploadedAt: e.created_at.slice(0, 16).replace("T", " "),
          videoObservations: obsByVid.get(e.id),
        }));

        const videoDetails = await Promise.all(
          mappedEvidence
            .filter((e) => e.type === "video")
            .map(async (v) => {
              const [redList, annList] = await Promise.all([
                apiFetch<
                  {
                    id: string;
                    evidence_id: string;
                    blur_strength: number;
                    status: RedactionJobItem["status"];
                    faces_detected: number;
                    review_status: RedactionJobItem["reviewStatus"];
                  }[]
                >(`/cases/${c.id}/video/${v.id}/redactions`),
                apiFetch<
                  {
                    id: string;
                    evidence_id: string;
                    reviewer_name: string;
                    identity_label: string;
                    source_reference: string;
                    timestamp_sec: number;
                    note: string;
                    verification_status: VerificationStatus;
                  }[]
                >(`/cases/${c.id}/video/${v.id}/annotations`),
              ]);
              return { redList: redList ?? [], annList: annList ?? [] };
            })
        );

        return {
          mappedEvidence,
          mappedTimeline: (tlList ?? []).map((t) => ({
            id: t.id,
            caseId: c.id,
            timestamp: t.event_time,
            title: t.title,
            sourceRef: t.source_ref,
            details: t.details,
            verified: t.verified,
          })),
          mappedEntities: (intel?.entities ?? []).map((ent) => ({
            id: ent.id,
            caseId: c.id,
            name: ent.name,
            category: ent.category,
            mentions: ent.mentions,
            sourceRef: c.code,
          })),
          mappedFindings: (ecl?.challenges ?? []).map((ch) => ({
            id: ch.id,
            caseId: c.id,
            kind: ch.kind,
            severity: ch.severity,
            title: ch.title,
            description: ch.description,
            evidenceRefs: ch.evidence_refs,
            status: ch.latest_review?.decision ?? ch.status,
            editedSummary: ch.latest_review?.edited_summary || undefined,
            challengeNote: ch.latest_review?.note || undefined,
          })),
          mappedRedactions: videoDetails.flatMap((d) =>
            d.redList.map((r) => ({
              id: r.id,
              evidenceId: r.evidence_id,
              blurStrength: r.blur_strength,
              status: r.status,
              facesDetected: r.faces_detected,
              reviewStatus: r.review_status,
            }))
          ),
          mappedAnnotations: videoDetails.flatMap((d) =>
            d.annList.map((a) => ({
              id: a.id,
              evidenceId: a.evidence_id,
              reviewerName: a.reviewer_name,
              identityLabel: a.identity_label,
              sourceReference: a.source_reference,
              timestampSec: a.timestamp_sec,
              note: a.note,
              verificationStatus: a.verification_status,
            }))
          ),
        };
      })
    );

    setEvidence(perCase.flatMap((x) => x.mappedEvidence));
    setTimeline(perCase.flatMap((x) => x.mappedTimeline));
    setEntities(perCase.flatMap((x) => x.mappedEntities));
    setFindings(perCase.flatMap((x) => x.mappedFindings));
    setRedactions(perCase.flatMap((x) => x.mappedRedactions));
    setAnnotations(perCase.flatMap((x) => x.mappedAnnotations));
  };

  const refreshHealth = async () => {
    const health = await fetchBackendHealth();
    const online = Boolean(health?.status === "ok");
    setBackendOnline(online);
    if (online && getInitialSession()) {
      if (getAuthToken()) {
        await syncFromBackend();
      } else {
        const res = await tryApiPost<{ access_token: string; user: AuthUser }>("/auth/login", {
          email: "demo@casebreak.local",
          password: "DemoCasebreak2026!",
        });
        if (res) {
          setAuthToken(res.access_token);
          await syncFromBackend();
        }
      }
    }
  };

  useEffect(() => {
    void refreshHealth();
  }, []);

  const loginDemo = async (): Promise<boolean> => {
    const res = await tryApiPost<{ access_token: string; user: AuthUser }>("/auth/login", {
      email: "demo@casebreak.local",
      password: "DemoCasebreak2026!",
    });
    if (!res) {
      return false;
    }
    setAuthToken(res.access_token);
    setAuthUser({ ...res.user, full_name: DEMO_USERNAME });
    await syncFromBackend();
    return true;
  };

  const login: AppStoreValue["login"] = async (username, password) => {
    const trimmedUser = username.trim();
    if (trimmedUser === DEMO_USERNAME && password === DEMO_PASSWORD) {
      window.localStorage.setItem(DEMO_SESSION_KEY, DEMO_USERNAME);
      setIsAuthenticated(true);
      setAuthUser({
        id: "demo-dr-mishra",
        email: "demo@casebreak.local",
        full_name: DEMO_USERNAME,
        role: "investigator",
      });
      setError(null);

      const health = await fetchBackendHealth();
      const online = Boolean(health?.status === "ok");
      setBackendOnline(online);
      if (online) {
        await loginDemo();
      }
      return { ok: true };
    }

    if (trimmedUser.includes("@")) {
      const res = await tryApiPost<{ access_token: string; user: AuthUser }>("/auth/login", {
        email: trimmedUser,
        password,
      });
      if (res) {
        setAuthToken(res.access_token);
        setAuthUser(res.user);
        setIsAuthenticated(true);
        setBackendOnline(true);
        setError(null);
        await syncFromBackend();
        return { ok: true };
      }
    }

    return {
      ok: false,
      error: "Incorrect email/username or password. Please verify your credentials and try again.",
    };
  };

  const registerAccount: AppStoreValue["registerAccount"] = async (
    fullName,
    email,
    password
  ) => {
    const res = await tryApiPost<{ access_token: string; user: AuthUser }>("/auth/register", {
      full_name: fullName.trim(),
      email: email.trim(),
      password,
      role: "investigator",
    });
    if (!res) {
      return {
        ok: false,
        error: "Unable to create account. Email may already be registered or backend is offline.",
      };
    }
    setAuthToken(res.access_token);
    setAuthUser(res.user);
    setIsAuthenticated(true);
    setBackendOnline(true);
    setError(null);
    await syncFromBackend();
    return { ok: true };
  };

  const loginWithGoogle: AppStoreValue["loginWithGoogle"] = async (credential) => {
    const res = await tryApiPost<{ access_token: string; user: AuthUser }>("/auth/google", {
      credential,
    });
    if (!res) {
      return {
        ok: false,
        error: "Google sign-in failed. Ensure the backend is running and Google Client ID is valid.",
      };
    }
    setAuthToken(res.access_token);
    setAuthUser(res.user);
    setIsAuthenticated(true);
    setBackendOnline(true);
    setError(null);
    await syncFromBackend();
    return { ok: true };
  };

  const logout = () => {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
    setAuthToken(null);
    setAuthUser(null);
    setIsAuthenticated(false);
    setError(null);
    setCases(INITIAL_CASES);
    setEvidence(INITIAL_EVIDENCE);
    setTimeline(INITIAL_TIMELINE);
    setEntities(INITIAL_ENTITIES);
    setFindings(INITIAL_FINDINGS);
    window.location.hash = "#/login";
  };

  const createCase: AppStoreValue["createCase"] = async ({ title, description, leadInvestigator }) => {
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const remote = await tryApiPost<RemoteCase>("/cases", {
      title: cleanTitle,
      description: cleanDesc,
    });
    const newCase: CaseItem = remote
      ? {
          id: remote.id,
          code: remote.code,
          title: remote.title,
          description: remote.description,
          leadInvestigator: authUser?.full_name ?? (leadInvestigator.trim() || DEMO_USERNAME),
          status: remote.status,
          createdAt: remote.created_at.slice(0, 10),
        }
      : {
          id: `case-${Date.now()}`,
          code: `CB-2026-${String(cases.length + 42).padStart(3, "0")}`,
          title: cleanTitle,
          description: cleanDesc,
          leadInvestigator: leadInvestigator.trim() || authUser?.full_name || DEMO_USERNAME,
          status: "active",
          createdAt: new Date().toISOString().slice(0, 10),
        };
    setCases((prev) => [newCase, ...prev]);
    return newCase;
  };

  const updateCaseStatus: AppStoreValue["updateCaseStatus"] = (caseId, status) => {
    setCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, status } : c)));
    void apiFetch(`/cases/${caseId}`, { method: "PATCH", body: JSON.stringify({ status }) });
  };

  const deleteCase: AppStoreValue["deleteCase"] = (caseId) => {
    setCases((prev) => prev.filter((c) => c.id !== caseId));
    setEvidence((prev) => prev.filter((e) => e.caseId !== caseId));
    setTimeline((prev) => prev.filter((t) => t.caseId !== caseId));
    setFindings((prev) => prev.filter((f) => f.caseId !== caseId));
    void apiFetch(`/cases/${caseId}`, { method: "DELETE" });
  };

  const uploadEvidence: AppStoreValue["uploadEvidence"] = ({ caseId, file, type }) => {
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const isVideo = type === "video";
    const tempId = `ev-${Date.now()}`;
    const newItem: EvidenceItem = {
      id: tempId,
      caseId,
      filename: file.name,
      type,
      sizeLabel: formatBytes(file.size),
      status: isVideo ? "processing" : "completed",
      extractedSummary: isVideo
        ? "Queued for FFmpeg + YOLO + ByteTrack observation extraction."
        : `Parsed ${file.name} (${sizeKb} KB) and indexed for Gemini grounded retrieval.`,
      uploadedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
    setEvidence((prev) => [newItem, ...prev]);

    const fd = new FormData();
    fd.append("file", file);
    if (isVideo) {
      void apiFetch<{ evidence_id: string }>(`/cases/${caseId}/video/upload`, {
        method: "POST",
        body: fd,
      }).then((res) => {
        if (res?.evidence_id) {
          setEvidence((prev) =>
            prev.map((item) => (item.id === tempId ? { ...item, id: res.evidence_id } : item))
          );
        }
      });
      window.setTimeout(() => {
        setEvidence((prev) =>
          prev.map((item) =>
            item.id === tempId || item.filename === file.name
              ? { ...item, status: "completed", extractedSummary: `Processed ${file.name}.` }
              : item
          )
        );
      }, 2000);
    } else {
      fd.append("media_type", type);
      void apiFetch<RemoteEvidence>(`/cases/${caseId}/evidence`, {
        method: "POST",
        body: fd,
      }).then(async (res) => {
        if (res) {
          setEvidence((prev) =>
            prev.map((item) =>
              item.id === tempId
                ? { ...item, id: res.id, status: res.status, extractedSummary: res.extracted_summary }
                : item
            )
          );
          const remoteTl = await apiFetch<
            {
              id: string;
              event_time: string;
              title: string;
              details: string;
              source_ref: string;
              verified: boolean;
            }[]
          >(`/cases/${caseId}/timeline`);
          if (remoteTl) {
            setTimeline((prev) => [
              ...prev.filter((t) => t.caseId !== caseId),
              ...remoteTl.map((t) => ({
                id: t.id,
                caseId,
                timestamp: t.event_time,
                title: t.title,
                details: t.details,
                sourceRef: t.source_ref,
                verified: t.verified,
              })),
            ]);
          }
        }
      });
    }
  };

  const deleteEvidence: AppStoreValue["deleteEvidence"] = (evidenceId) => {
    const target = evidence.find((e) => e.id === evidenceId);
    setEvidence((prev) => prev.filter((e) => e.id !== evidenceId));
    if (target) {
      void apiFetch(`/cases/${target.caseId}/evidence/${evidenceId}`, { method: "DELETE" });
    }
  };

  const addTimelineEvent: AppStoreValue["addTimelineEvent"] = (input) => {
    const tempId = `tl-${Date.now()}`;
    const ev: TimelineEvent = {
      id: tempId,
      caseId: input.caseId,
      timestamp: input.timestamp.trim(),
      title: input.title.trim(),
      sourceRef: input.sourceRef.trim() || "Investigator Entry",
      details: input.details.trim(),
      verified: true,
    };
    setTimeline((prev) => [...prev, ev]);
    void tryApiPost<{ id: string }>(`/cases/${input.caseId}/timeline`, {
      event_time: ev.timestamp,
      title: ev.title,
      details: ev.details,
      source_ref: ev.sourceRef,
    }).then((res) => {
      if (res?.id) {
        setTimeline((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: res.id } : t)));
      }
    });
  };

  const updateFindingStatus: AppStoreValue["updateFindingStatus"] = (
    findingId,
    decision,
    note,
    editedSummary
  ) => {
    const target = findings.find((f) => f.id === findingId);
    setFindings((prev) =>
      prev.map((f) =>
        f.id === findingId
          ? {
              ...f,
              status: decision,
              editedSummary: editedSummary !== undefined ? editedSummary : f.editedSummary,
              challengeNote: note !== undefined ? note : f.challengeNote,
            }
          : f
      )
    );
    if (target) {
      void tryApiPost(`/cases/${target.caseId}/ecl/challenges/${findingId}/review`, {
        decision,
        edited_summary: editedSummary ?? "",
        note: note ?? "",
      });
    }
  };

  const sendQuery: AppStoreValue["sendQuery"] = async (caseId, question) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setError(null);
    setLoading(true);
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      caseId,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);

    const remote = await tryApiPost<{
      answer: string;
      answer_state?: "grounded" | "insufficient_information" | "outdated_context";
      citations?: { id: string; label: string; location: string; excerpt: string }[];
    }>(`/cases/${caseId}/query`, { question: trimmed });

    const caseEv = evidence.filter((e) => e.caseId === caseId);
    const tokens = trimmed
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2);
    const matchedEv = caseEv.filter((e) =>
      tokens.some((t) => `${e.filename} ${e.extractedSummary}`.toLowerCase().includes(t))
    );
    const fallbackCitations = matchedEv.slice(0, 3).map((e) => ({
      id: e.id,
      label: e.filename,
      location: e.type === "video" ? "02:14 - 02:19 UTC" : "page 1",
      excerpt: e.extractedSummary,
    }));

    const answerState =
      remote?.answer_state ??
      (fallbackCitations.length > 0 ? "grounded" : "insufficient_information");
    const fallbackAnswer =
      remote?.answer ??
      (fallbackCitations.length === 0
        ? "Insufficient information in the selected case records to answer this question."
        : `Based on ${fallbackCitations.length} retrieved source(s): ${fallbackCitations
            .map((c) => `[${c.label} | ${c.location}] ${c.excerpt}`)
            .join(" ")}`);

    const assistantMsg: ChatMessage = {
      id: `msg-${Date.now() + 1}`,
      caseId,
      role: "assistant",
      content: fallbackAnswer,
      answerState,
      citations: remote?.citations ?? fallbackCitations,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setLoading(false);
  };

  const downloadPdfReport = async (caseId: string, caseCode: string): Promise<boolean> => {
    const blob = await apiFetchBlob(`/cases/${caseId}/reports/pdf`);
    if (!blob) {
      setError("Connect to the FastAPI backend to generate the ReportLab PDF.");
      return false;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${caseCode}-report.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  };

  const startFaceRedaction: AppStoreValue["startFaceRedaction"] = (evidenceId, blurStrength) => {
    const ev = evidence.find((e) => e.id === evidenceId);
    const tempId = `red-${Date.now()}`;
    const job: RedactionJobItem = {
      id: tempId,
      evidenceId,
      blurStrength,
      status: "completed",
      facesDetected: 1,
      reviewStatus: "pending_review",
    };
    setRedactions((prev) => [job, ...prev]);
    if (ev) {
      void tryApiPost<{ job_id: string }>(`/cases/${ev.caseId}/video/${evidenceId}/redact`, {
        blur_strength: blurStrength,
      }).then((res) => {
        if (res?.job_id) {
          setRedactions((prev) => prev.map((r) => (r.id === tempId ? { ...r, id: res.job_id } : r)));
        }
      });
    }
  };

  const reviewRedaction: AppStoreValue["reviewRedaction"] = (jobId, reviewStatus) => {
    const job = redactions.find((r) => r.id === jobId);
    const ev = job ? evidence.find((e) => e.id === job.evidenceId) : undefined;
    setRedactions((prev) =>
      prev.map((r) => (r.id === jobId ? { ...r, reviewStatus } : r))
    );
    if (ev) {
      void tryApiPost(`/cases/${ev.caseId}/video/redactions/${jobId}/review`, {
        review_status: reviewStatus,
      });
    }
  };

  const addIdentityAnnotation: AppStoreValue["addIdentityAnnotation"] = (input) => {
    const ev = evidence.find((e) => e.id === input.evidenceId);
    const tempId = `ann-${Date.now()}`;
    const ann: HumanAnnotation = {
      id: tempId,
      evidenceId: input.evidenceId,
      reviewerName: authUser?.full_name ?? DEMO_USERNAME,
      identityLabel: input.identityLabel.trim(),
      sourceReference: input.sourceReference.trim(),
      timestampSec: input.timestampSec,
      note: input.note.trim(),
      verificationStatus: input.verificationStatus,
    };
    setAnnotations((prev) => [...prev, ann]);
    if (ev) {
      void tryApiPost<{ id: string }>(`/cases/${ev.caseId}/video/${input.evidenceId}/annotations`, {
        identity_label: ann.identityLabel,
        source_reference: ann.sourceReference,
        timestamp_sec: ann.timestampSec,
        note: ann.note,
        verification_status: ann.verificationStatus,
      }).then((res) => {
        if (res?.id) {
          setAnnotations((prev) => prev.map((a) => (a.id === tempId ? { ...a, id: res.id } : a)));
        }
      });
    }
  };

  const updateAnnotationStatus: AppStoreValue["updateAnnotationStatus"] = (
    annotationId,
    verificationStatus
  ) => {
    const target = annotations.find((a) => a.id === annotationId);
    const ev = target ? evidence.find((e) => e.id === target.evidenceId) : undefined;
    setAnnotations((prev) =>
      prev.map((a) => (a.id === annotationId ? { ...a, verificationStatus } : a))
    );
    if (ev) {
      void apiFetch(`/cases/${ev.caseId}/video/annotations/${annotationId}`, {
        method: "PATCH",
        body: JSON.stringify({ verification_status: verificationStatus }),
      });
    }
  };

  return (
    <AppStoreContext.Provider
      value={{
        theme,
        setTheme,
        isAuthenticated,
        backendOnline,
        authUser,
        loading,
        error,
        clearError: () => setError(null),
        refreshHealth,
        login,
        registerAccount,
        loginWithGoogle,
        loginDemo,
        logout,
        cases,
        evidence,
        timeline,
        entities,
        findings,
        messages,
        redactions,
        annotations,
        createCase,
        updateCaseStatus,
        deleteCase,
        uploadEvidence,
        deleteEvidence,
        addTimelineEvent,
        updateFindingStatus,
        sendQuery,
        downloadPdfReport,
        startFaceRedaction,
        reviewRedaction,
        addIdentityAnnotation,
        updateAnnotationStatus,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}
