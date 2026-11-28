import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileBarChart2,
  FileSearch,
  FileText,
  FolderKanban,
  HelpCircle,
  Layers,
  Menu,
  Scale,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "how-it-works", label: "How It Works" },
  { id: "why-casebreak", label: "Why CaseBreak" },
  { id: "contact", label: "Contact" },
];

const PROBLEM_ITEMS = [
  {
    title: "Fragmented Evidence",
    description:
      "Evidence scattered across multiple sources, documents, videos, images, and records.",
    icon: Layers,
  },
  {
    title: "Manual Comparison",
    description:
      "Manual comparison of records and statements to see whether details agree or conflict.",
    icon: FileSearch,
  },
  {
    title: "Overlooked Inconsistencies",
    description:
      "Inconsistencies across timelines, logs, and written statements that are easy to miss.",
    icon: AlertTriangle,
  },
  {
    title: "Missing Information & Gaps",
    description:
      "Missing information, unanswered questions, and difficulty understanding how items relate.",
    icon: HelpCircle,
  },
];

const SIX_STEPS = [
  {
    step: "01",
    title: "Create a case",
    description: "Create an individual investigation case workspace.",
    icon: FolderKanban,
  },
  {
    step: "02",
    title: "Upload available evidence",
    description:
      "Upload supported documents, spreadsheets, images, and video files.",
    icon: Upload,
  },
  {
    step: "03",
    title: "Extract and organize information",
    description:
      "Extract and organize relevant text, observations, and source references.",
    icon: FileText,
  },
  {
    step: "04",
    title: "Analyze relationships and timelines",
    description:
      "Connect events chronologically and inspect relationships across sources.",
    icon: Sparkles,
  },
  {
    step: "05",
    title: "Review support, conflicts, and unknowns",
    description:
      "Examine supporting evidence, contradictions, and unknowns via human review.",
    icon: Scale,
  },
  {
    step: "06",
    title: "Ask grounded questions and generate reports",
    description:
      "Query uploaded case records with citations and export structured PDF reports.",
    icon: FileBarChart2,
  },
];

const WHY_POINTS = [
  {
    title: "Evidence-first analysis",
    description:
      "Starts from your uploaded records rather than ungrounded assumptions.",
  },
  {
    title: "Multiple perspectives instead of one-sided summaries",
    description:
      "Separates supporting observations from potentially conflicting evidence.",
  },
  {
    title: "Source-linked findings",
    description:
      "Keeps analytical observations connected to their underlying files and pages.",
  },
  {
    title: "Clear visibility into unknowns",
    description:
      "Highlights missing records and unresolved questions instead of hiding them.",
  },
  {
    title: "Human-controlled review",
    description:
      "Requires authorized human investigators to verify, accept, edit, or reject findings.",
  },
  {
    title: "Structured investigation workflows",
    description:
      "Brings evidence organization, timelines, Q&A, and reporting into one workspace.",
  },
];

const TRUST_PRINCIPLES = [
  "AI-generated findings require human verification.",
  "Potential contradictions are investigative leads, not proof.",
  "Source context and provenance matter.",
  "Missing information should be visible rather than silently assumed.",
  "CaseBreak-AI does not determine guilt or innocence.",
  "It does not replace investigators or make legal decisions.",
];

const FAQ_ITEMS = [
  {
    q: "What is CaseBreak-AI?",
    a: "CaseBreak-AI is an AI-assisted evidence intelligence and investigation workspace designed to help users organize, analyze, connect, and review digital evidence within a single case.",
  },
  {
    q: "Who can use it?",
    a: "Investigators, evidence reviewers, compliance analysts, and research teams who need a structured way to organize multi-format records and examine how they connect.",
  },
  {
    q: "What types of evidence can it analyze?",
    a: "Supported documents (PDF, DOCX, TXT), tabular logs (CSV, XLSX), images, and supported video files uploaded into a case workspace.",
  },
  {
    q: "Does it determine whether someone is guilty?",
    a: "No. CaseBreak-AI does not determine guilt, innocence, or legal outcomes. It surfaces neutral observations and potential discrepancies for human review.",
  },
  {
    q: "How does the Evidence Challenge Loop work?",
    a: "It examines extracted claims and records from three perspectives: Supporting Evidence, Contradicting Evidence, and Unknowns, helping prevent one-sided analysis.",
  },
  {
    q: "Are AI findings reviewed by humans?",
    a: "Yes. AI findings are suggestions requiring verification. Authorized users can accept, edit, reject, or mark findings as unknown.",
  },
  {
    q: "How can I explore the application?",
    a: "Click 'Open Application' or 'Explore CaseBreak-AI' to go directly to the application login page.",
  },
];

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.4, ease: "easeOut" as const },
};

export function LandingPage({ onOpenApp }: { onOpenApp: () => void }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div
      id="home"
      className="min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)] antialiased"
    >
      {/* A. NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-[var(--cb-border)] bg-[var(--cb-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => scrollToSection("home")}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="inline-flex rounded-xl border border-[var(--cb-border)] bg-[var(--cb-logo-bg)] p-1">
              <img
                src="/casebreak-icon.png"
                alt="CaseBreak-AI logo"
                className="h-8 w-8 rounded-lg object-cover"
              />
            </span>
            <span className="text-base font-bold tracking-tight text-[var(--cb-primary)]">
              CaseBreak-AI
            </span>
          </button>

          <nav
            className="hidden items-center gap-6 lg:flex"
            aria-label="Landing navigation"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="text-sm font-medium text-[var(--cb-text-muted)] transition-colors hover:text-[var(--cb-primary)]"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Button onClick={onOpenApp} size="sm" className="hidden sm:inline-flex">
              Open Application
              <ArrowRight className="h-4 w-4" />
            </Button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2 text-[var(--cb-primary)] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[var(--cb-border)] bg-[var(--cb-surface)] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    scrollToSection(link.id);
                  }}
                  className="rounded-xl px-3 py-2 text-left text-sm font-medium text-[var(--cb-text)] hover:bg-[var(--cb-accent-bg)] hover:text-[var(--cb-primary)]"
                >
                  {link.label}
                </button>
              ))}
              <Button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenApp();
                }}
                className="mt-2 w-full"
              >
                Open Application
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* B. HERO SECTION */}
        <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-center px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid w-full items-center gap-12 lg:grid-cols-12">
            <motion.div {...fadeUp} className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cb-border)] bg-[var(--cb-accent-bg)] px-4 py-1.5 text-xs font-semibold tracking-wider text-[var(--cb-primary)]">
                EVIDENCE INTELLIGENCE WORKSPACE
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Every piece of evidence tells a story. We help connect the pieces.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[var(--cb-text-muted)] sm:text-lg">
                CaseBreak-AI helps organize fragmented evidence, identify potential
                contradictions, and uncover unresolved questions through structured,
                AI-assisted analysis.
              </p>

              <p className="text-base font-semibold text-[var(--cb-text)]">
                &ldquo;Don&apos;t just collect evidence. Understand how it connects.&rdquo;
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Button size="lg" onClick={onOpenApp}>
                  Explore CaseBreak-AI
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => scrollToSection("how-it-works")}
                >
                  See How It Works
                </Button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="flex items-center justify-center lg:col-span-5"
            >
              <div className="rounded-full border border-[var(--cb-border)] bg-[var(--cb-logo-bg)] p-4 shadow-[var(--cb-shadow)]">
                <img
                  src="/casebreak-icon.png"
                  alt="Detective emblem"
                  className="h-72 w-72 rounded-full object-contain sm:h-80 sm:w-80 lg:h-96 lg:w-96"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* C. THE PROBLEM */}
        <section className="border-y border-[var(--cb-border)] bg-[var(--cb-surface)] py-16 sm:py-20">
          <motion.div {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                The Problem
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                Evidence is everywhere. The connections are not.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--cb-text-muted)] sm:text-base">
                Investigations and reviews often involve records spread across
                different formats and sources, making it difficult to see how
                details relate.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PROBLEM_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title}>
                    <CardHeader className="pb-2">
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-[var(--cb-text-muted)]">
                        {item.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* D. WHAT IS CASEBREAK-AI? */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            {...fadeUp}
            className="rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-8 shadow-[var(--cb-shadow)] sm:p-10"
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                  What Is CaseBreak-AI?
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                  An AI-assisted evidence intelligence and investigation workspace.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--cb-text-muted)] sm:text-base">
                  CaseBreak-AI helps investigators organize information, examine
                  relationships across sources, identify potential contradictions,
                  and recognize evidence gaps — supporting human investigation
                  rather than replacing human judgment.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
                <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-4">
                  <p className="text-xs font-semibold text-[var(--cb-primary)]">
                    Organize &amp; Connect
                  </p>
                  <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
                    Bring documents, logs, images, and video together in one case.
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-4">
                  <p className="text-xs font-semibold text-[var(--cb-primary)]">
                    Human-Led Review
                  </p>
                  <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
                    Keep final verification and decisions with authorized reviewers.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* E. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="border-y border-[var(--cb-border)] bg-[var(--cb-surface)] py-16 sm:py-20"
        >
          <motion.div {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                How It Works
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                From scattered evidence to structured review.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SIX_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-[var(--cb-accent-strong)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-primary)]">
                        STEP {item.step}
                      </span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cb-surface)] text-[var(--cb-primary)] shadow-sm">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[var(--cb-text)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--cb-text-muted)]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* F. EVIDENCE CHALLENGE LOOP */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div {...fadeUp}>
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                Evidence Challenge Loop
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                AI that doesn&apos;t just summarize. It challenges.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--cb-text-muted)] sm:text-base">
                Examining a hypothesis from three distinct perspectives helps
                prevent one-sided analysis before human review.
              </p>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-[var(--cb-sage-dot)]/40 bg-[var(--cb-sage-bg)] p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--cb-sage-fg)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Supporting Evidence
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--cb-sage-fg)]">
                  Information that may support a hypothesis.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--cb-terra-solid)]/40 bg-[var(--cb-terra-bg)] p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--cb-terra-fg)]">
                  <AlertTriangle className="h-4 w-4" />
                  Contradicting Evidence
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--cb-terra-fg)]">
                  Information that may challenge or conflict with a hypothesis.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-accent-bg)] p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--cb-accent-fg)]">
                  <HelpCircle className="h-4 w-4" />
                  Unknowns
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--cb-accent-fg)]">
                  Missing evidence, unresolved questions, and information gaps.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-6 py-4 shadow-[var(--cb-shadow)]">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--cb-primary)]">
                    Human Review Stage
                  </p>
                  <p className="text-xs text-[var(--cb-text-muted)]">
                    AI findings are suggestions requiring verification. Authorized
                    investigators accept, edit, reject, or mark them unknown.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* H. WHY CASEBREAK-AI? */}
        <section
          id="why-casebreak"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <motion.div {...fadeUp}>
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                Why CaseBreak-AI?
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                Designed around the evidence, not just the answer.
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {WHY_POINTS.map((pt) => (
                <div
                  key={pt.title}
                  className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-[var(--cb-shadow)]"
                >
                  <h3 className="text-sm font-semibold text-[var(--cb-primary)]">
                    {pt.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--cb-text-muted)]">
                    {pt.description}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* I. ABOUT & J. TRUST AND RESPONSIBLE AI */}
        <section
          id="about"
          className="border-y border-[var(--cb-border)] bg-[var(--cb-surface)] py-16 sm:py-20"
        >
          <motion.div {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                  About CaseBreak-AI
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                  Built to make complex evidence easier to examine.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--cb-text-muted)] sm:text-base">
                  CaseBreak-AI exists to give investigators and reviewers a calm,
                  structured workspace where digital evidence can be organized,
                  challenged, and verified without losing sight of original source
                  context.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-6 lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                  Trust &amp; Responsible AI
                </p>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {TRUST_PRINCIPLES.map((principle) => (
                    <li
                      key={principle}
                      className="flex items-start gap-2.5 text-sm text-[var(--cb-text)]"
                    >
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cb-primary)]" />
                      <span>{principle}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        </section>

        {/* K. FAQ */}
        <section
          id="faq"
          className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <motion.div {...fadeUp}>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
                FAQ
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-3xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--cb-text)] sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-[var(--cb-primary)] transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[var(--cb-border)] px-5 py-3.5 text-sm leading-relaxed text-[var(--cb-text-muted)]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* L. FINAL CTA */}
        <section
          id="contact"
          className="border-t border-[var(--cb-border)] bg-[var(--cb-surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-accent-bg)] px-6 py-12 sm:px-12">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--cb-primary)] sm:text-4xl">
                Bring the pieces together. See what the evidence reveals.
              </h2>
              <div className="mt-7 flex justify-center">
                <Button size="lg" onClick={onOpenApp}>
                  Open CaseBreak-AI
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* M. FOOTER */}
      <footer className="border-t border-[var(--cb-border)] bg-[var(--cb-bg)] py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-start gap-3">
            <span className="inline-flex rounded-xl border border-[var(--cb-border)] bg-[var(--cb-logo-bg)] p-1">
              <img
                src="/casebreak-icon.png"
                alt="CaseBreak-AI logo"
                className="h-8 w-8 rounded-lg object-cover"
              />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--cb-primary)]">
                CaseBreak-AI
              </p>
              <p className="mt-0.5 max-w-sm text-xs text-[var(--cb-text-muted)]">
                AI-assisted evidence intelligence and investigation workspace.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[var(--cb-text-muted)]">
            <button
              type="button"
              onClick={() => scrollToSection("about")}
              className="hover:text-[var(--cb-primary)]"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("how-it-works")}
              className="hover:text-[var(--cb-primary)]"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("faq")}
              className="hover:text-[var(--cb-primary)]"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={onOpenApp}
              className="font-semibold text-[var(--cb-primary)] hover:underline"
            >
              Open Application
            </button>
          </div>

          <p className="text-xs text-[var(--cb-text-muted)]">
            &copy; {new Date().getFullYear()} CaseBreak-AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
