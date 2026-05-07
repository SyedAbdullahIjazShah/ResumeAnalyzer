"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlignLeft,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ListTree,
  ChevronDown,
  Gauge,
  Info,
  ListChecks,
  Sparkles,
  Tags,
} from "lucide-react";

import type { AnalysisRead } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function toNumber(score: string | number | null | undefined): number | null {
  if (score === null || score === undefined) return null;
  if (typeof score === "number") return score;
  const n = Number(score);
  return Number.isFinite(n) ? n : null;
}

function useAnimatedScore(target: number | null, durationMs = 1100) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (target === null) {
      setValue(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setValue(Math.round(target * ease(t)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return value;
}

const RING_R = 56;
const RING_C = 2 * Math.PI * RING_R;

function ScoreRing({ value, gradId }: { value: number; gradId: string }) {
  const pct = Math.min(100, Math.max(0, value)) / 100;
  const offset = RING_C * (1 - pct);

  return (
    <div className="relative flex h-48 w-48 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
        <circle
          cx="60"
          cy="60"
          r={RING_R}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="8"
          opacity={0.35}
        />
        <motion.circle
          cx="60"
          cy="60"
          r={RING_R}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={offset}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ type: "spring", stiffness: 80, damping: 18 }}
        />
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.85" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Match
        </span>
        <span className="mt-1 text-5xl font-semibold tabular-nums tracking-tight text-foreground">
          {value}
        </span>
        <span className="text-sm text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}

function formatKeywordLabel(keyword: string) {
  const k = keyword.trim();
  if (!k) return keyword;
  if (k.length <= 3) return k.toUpperCase();
  return k.charAt(0).toUpperCase() + k.slice(1);
}

/** Turn model prose or "- line" blocks into clean bullet strings for <ul> rendering. */
function textToBulletItems(text: string | null | undefined): string[] {
  const raw = (text ?? "").trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const stripped = lines
    .map((l) => l.replace(/^[-*+•]\s*/, "").replace(/^\d+[.)]\s+/, "").trim())
    .filter(Boolean);
  if (stripped.length >= 2) return stripped.slice(0, 24);
  if (lines.length >= 2) return lines.slice(0, 24);
  const oneLine = raw.replace(/\s+/g, " ").trim();
  const sentences = oneLine
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
  if (sentences.length >= 2) return sentences.slice(0, 18);
  return [raw];
}

function BulletList({
  items,
  className,
  itemClassName,
}: {
  items: string[];
  className?: string;
  itemClassName?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={className ?? "list-disc space-y-2.5 pl-5 text-left text-sm leading-relaxed text-foreground/95"}>
      {items.map((line, i) => (
        <li key={`${line.slice(0, 48)}-${i}`} className={itemClassName}>
          {line}
        </li>
      ))}
    </ul>
  );
}

export type ImprovementBlock = { section: string; detail: string };

function mergeThemeLabels(missing: string[], gaps?: string[], differentiators?: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...missing, ...(gaps ?? []), ...(differentiators ?? [])]) {
    const t = raw.trim();
    if (!t) continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(formatKeywordLabel(t));
    if (out.length >= 14) break;
  }
  return out;
}

function buildSectionSuggestions(missing: string[], gaps?: string[], differentiators?: string[]): ImprovementBlock[] {
  const labels = mergeThemeLabels(missing, gaps, differentiators);
  const themeTail =
    labels.length > 0
      ? ` Where it’s true for you, echo these themes from the posting: ${labels.slice(0, 8).join(", ")}.`
      : "";

  const base: ImprovementBlock[] = [
    {
      section: "Professional summary",
      detail: `Write something concrete you could paste at the top—e.g. “My name is Moin; I’m a data scientist, and I focus on production ML and experimentation.” or “I’m a backend engineer with five years shipping APIs in …” Then tighten names, stack, and impact to match you—not boilerplate.${themeTail}`,
    },
    {
      section: "Core skills (grouped)",
      detail: `Example layout: “Languages: Python, SQL · Platforms: AWS, Kubernetes · Methods: CI/CD, A/B testing.” Swap in tools you actually use; group so a recruiter scans your fit in seconds.${themeTail}`,
    },
    {
      section: "Experience — impact bullets",
      detail: `Example bullet: “Cut inference latency 35% by caching embeddings on Redis for the fraud model (Python, AWS).” Pair metric + tool + scope; only mention posting themes you truly touched.${themeTail}`,
    },
    {
      section: "Projects or portfolio",
      detail: `Example mini-blurb: “Demand forecast model — built Prophet + monitoring in Airflow; forecast error −18% QoQ.” One project card beats a skills-only list when the role wants depth.${themeTail}`,
    },
    {
      section: "Certifications & learning",
      detail: `Example row: “AWS Solutions Architect — Associate (2024)” or “Coursera ML Specialization.” List real items only.${themeTail}`,
    },
    {
      section: "Optional: volunteering / leadership",
      detail: `Example: “Mentor, local hackathon (2023–2024) — coached 12 teams on pitching.” Use only if you have a specific story.`,
    },
  ];

  return base;
}

function CategoryBars({
  categories,
  category_reasoning,
  engine,
  isCtp,
}: {
  categories: Record<string, number>;
  category_reasoning?: Record<string, string>;
  engine: "llm" | "stub";
  isCtp?: boolean;
}) {
  const entries = useMemo(() => Object.entries(categories), [categories]);

  const stubHints: Record<string, string> = {
    skills: "Heuristic: tooling signals vs JD length (stub—not semantic)",
    experience: "Heuristic seniority-style signal (stub)",
    education: "Placeholder until transcripts are modeled",
    keywords: "Simple tokenizer: JD words present or absent in resume text",
  };

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No category scores returned.</p>;
  }

  return (
    <div className="space-y-5">
      {entries.map(([name, raw], index) => {
        const value = Math.min(100, Math.max(0, Number(raw) || 0));
        const key = name.toLowerCase();
        const reasoningLine = category_reasoning?.[key]?.trim();
        const fallback =
          engine === "llm"
            ? isCtp && key === "keywords"
              ? "CTP: signal traceability—JD-critical themes visible on a skim (not keyword density)."
              : "No separate note returned for this dimension."
            : stubHints[key] ?? "Heuristic subscore for this dimension";
        const hint = reasoningLine || fallback;
        const hintItems = textToBulletItems(hint);
        return (
          <motion.div
            key={name}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 * index, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="capitalize text-muted-foreground">{name.replace(/_/g, " ")}</span>
              <span className="tabular-nums text-sm font-semibold text-foreground">{value}</span>
            </div>
            {hintItems.length > 1 ? (
              <BulletList
                items={hintItems}
                className="list-disc space-y-1.5 pl-4 text-[11px] leading-snug text-muted-foreground/90"
              />
            ) : (
              <p className="text-[11px] leading-snug text-muted-foreground/90">{hint}</p>
            )}
            <div className="h-2 overflow-hidden rounded-full bg-muted/50">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary/40"
                initial={{ width: 0 }}
                animate={{ width: `${value}%` }}
                transition={{ delay: 0.08 * index + 0.1, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function JobPostingPanel({
  text,
  fetchUrl,
}: {
  text: string | null | undefined;
  fetchUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const trimmed = (text ?? "").trim();
  const src = (fetchUrl ?? "").trim();
  if (!trimmed) {
    return (
      <p className="text-sm text-muted-foreground">
        No job description text was stored for this run.
      </p>
    );
  }
  const previewLen = 420;
  const needsToggle = trimmed.length > previewLen;
  const shown = open || !needsToggle ? trimmed : `${trimmed.slice(0, previewLen)}…`;

  return (
    <div className="space-y-3">
      {src && (
        <p className="text-xs text-muted-foreground">
          Fetched from{" "}
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline-offset-4 hover:underline break-all"
          >
            {src}
          </a>
        </p>
      )}
      <div className="max-h-[min(320px,50vh)] overflow-y-auto rounded-xl border border-border/60 bg-muted/15 px-4 py-3 text-sm leading-relaxed text-foreground/90">
        <p className="whitespace-pre-wrap">{shown}</p>
      </div>
      {needsToggle && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
          {open ? "Show less" : "Show full job posting"}
        </button>
      )}
      <p className="text-xs text-muted-foreground">
        Different posting?{" "}
        <a href="#job-description" className="font-medium text-primary underline-offset-4 hover:underline">
          Jump to Step 2
        </a>{" "}
        to paste new text and run <strong>Analyze resume</strong> again.
      </p>
    </div>
  );
}

export function AnalysisResults({ analysis }: { analysis: AnalysisRead }) {
  const overall = toNumber(analysis.overall_score);
  const displayScore = useAnimatedScore(overall, 1200);
  const details = analysis.scoring_details;
  const matched = details?.matched_keywords ?? [];
  const missing = details?.missing_keywords ?? [];
  const strengths = details?.strengths ?? [];
  const gaps = details?.gaps ?? [];
  const differentiators = details?.differentiators ?? [];
  const must_have_note = (details?.must_have_note ?? "").trim();
  const evidence_audit = details?.evidence_audit ?? [];
  const integrity_flags = details?.integrity_flags ?? [];
  const category_reasoning = details?.category_reasoning;
  const engine: "llm" | "stub" = details?.analysis_engine === "llm" ? "llm" : "stub";
  const isCtp = details?.methodology_id === "ctp_v1";
  const categories = details?.category_scores ?? {};
  const gradId = useMemo(
    () => `scoreGrad-${String(analysis.id).replace(/-/g, "")}`,
    [analysis.id],
  );
  const improvementBlocks = useMemo(
    () =>
      buildSectionSuggestions(
        details?.missing_keywords ?? [],
        details?.gaps,
        details?.differentiators,
      ),
    [details?.missing_keywords, details?.gaps, details?.differentiators],
  );
  const showCtpPanels =
    isCtp && (must_have_note.length > 0 || evidence_audit.length > 0 || integrity_flags.length > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-6 lg:grid-cols-3"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.02, duration: 0.4 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <CardTitle className="text-lg">
                How scoring works{" "}
                {isCtp ? (
                  <span className="font-normal text-primary">(Claim Trace Protocol)</span>
                ) : engine === "llm" ? (
                  <span className="font-normal text-primary">(model-assisted)</span>
                ) : (
                  <span className="font-normal text-muted-foreground">(local stub)</span>
                )}
              </CardTitle>
            </div>
            <CardDescription className="text-base leading-relaxed">
              {isCtp ? (
                <>
                  This product uses our own <span className="font-medium text-foreground">Claim Trace
                  Protocol (CTP)</span>: we trace job obligations to resume evidence, separate must-have
                  coverage from skim-friendly signaling, and flag integrity risk—instead of keyword
                  percentages or generic “AI career coach” prose. The LLM is an engine for structured CTP
                  output, not an off-the-shelf resume grader.
                </>
              ) : engine === "llm" ? (
                <>
                  Older run without CTP metadata: structured model comparison of resume vs posting.
                  New analyses use Claim Trace Protocol when the API key is set.
                </>
              ) : (
                <>
                  No API key was configured (or the model call failed), so you&apos;re seeing the{" "}
                  <span className="font-medium text-foreground">local stub</span>—token overlap only.
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
            {isCtp ? (
              <>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong className="text-foreground">Evidence audit</strong> is the core: each line
                    links a JD expectation to what the resume actually shows, with an explicit verdict.
                  </li>
                  <li>
                    <strong className="text-foreground">Must-have note</strong> isolates non-negotiables
                    implied by the posting and states coverage honestly—no ATS-style synonym matching.
                  </li>
                  <li>
                    <strong className="text-foreground">Category scores</strong> are independently
                    justified; the “keywords” bar means{" "}
                    <em>signal traceability</em> (themes visible on a skim)—not keyword density.
                  </li>
                </ul>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong className="text-foreground">Integrity flags</strong> mark ambiguous claims,
                    buzzwords without proof, or verification risk—something generic analyzers skip.
                  </li>
                  <li>
                    <strong className="text-foreground">Differentiators</strong> are concrete leverage vs a
                    median applicant—not motivational filler.
                  </li>
                  <li className="text-xs">
                    Configure <code className="rounded bg-muted px-1 py-0.5 text-foreground">OPENAI_API_KEY</code>{" "}
                    (cloud) or <code className="rounded bg-muted px-1 py-0.5 text-foreground">OPENAI_COMPAT_BASE_URL</code>{" "}
                    (e.g. Ollama) on the API server for CTP; responses still require human verification.
                  </li>
                </ul>
              </>
            ) : engine === "llm" ? (
              <>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong className="text-foreground">Overall match</strong> from model judgment,
                    cross-checked with category scores.
                  </li>
                  <li>
                    <strong className="text-foreground">Themes</strong> reflect semantic overlap vs the
                    posting—not spelling games.
                  </li>
                </ul>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    Re-run analysis to use <strong className="text-foreground">CTP</strong> on current
                    backend builds.
                  </li>
                </ul>
              </>
            ) : (
              <>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong className="text-foreground">Overall match (0–100)</strong> is the average of
                    the four category scores from the stub.
                  </li>
                  <li>
                    <strong className="text-foreground">Skills, Experience, Education</strong> use simple
                    length-based heuristics—not semantic understanding.
                  </li>
                  <li>
                    <strong className="text-foreground">Keywords</strong> uses a tokenizer: JD words
                    present or absent in resume text (no synonyms).
                  </li>
                </ul>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong className="text-foreground">Matched vs missing</strong> come from that token
                    pass only.
                  </li>
                  <li>
                    Add <code className="rounded bg-muted px-1 py-0.5 text-foreground">OPENAI_API_KEY</code>{" "}
                    or <code className="rounded bg-muted px-1 py-0.5 text-foreground">OPENAI_COMPAT_BASE_URL</code>{" "}
                    to your backend <code className="rounded bg-muted px-1 py-0.5 text-foreground">.env</code>{" "}
                    for Claim Trace (CTP) on the next run.
                  </li>
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04, duration: 0.4 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <CardTitle className="text-lg">Job posting used for this run</CardTitle>
                </div>
                <CardDescription className="mt-1 text-base leading-relaxed">
                  {isCtp
                    ? "CTP treats this text as the source of obligations to trace against your resume—not a bag of keywords."
                    : engine === "llm"
                      ? "The model compared your resume to this posting holistically."
                      : "Your score and keyword lists are compared against this text only."}
                </CardDescription>
              </div>
              <a
                href="#job-description"
                className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Edit posting →
              </a>
            </div>
          </CardHeader>
          <CardContent>
            <JobPostingPanel text={analysis.jd_source_value} fetchUrl={analysis.jd_fetch_url} />
          </CardContent>
        </Card>
      </motion.div>

      {showCtpPanels && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.045, duration: 0.4 }}
          className="lg:col-span-3 space-y-6"
        >
          {must_have_note.length > 0 && (
            <Card className="border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Must-have coverage</CardTitle>
                <CardDescription>
                  Non-negotiables implied by the posting—how your resume lines up (CTP).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BulletList
                  items={textToBulletItems(must_have_note)}
                  className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-foreground/95"
                />
              </CardContent>
            </Card>
          )}
          {evidence_audit.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <ListTree className="h-4 w-4 text-primary" />
                  <CardTitle className="text-lg">Evidence audit</CardTitle>
                </div>
                <CardDescription>
                  JD obligation → resume signal → verdict. This is the spine of Claim Trace—not a keyword
                  percentage.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-foreground/95">
                  {evidence_audit.map((line, i) => (
                    <motion.li
                      key={`${line}-${i}`}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.03 * i }}
                    >
                      {line}
                    </motion.li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
          {integrity_flags.length > 0 && (
            <Card className="border-amber-500/25">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <CardTitle className="text-lg">Integrity &amp; verification risk</CardTitle>
                </div>
                <CardDescription>
                  Places where claims may outrun proof—generic tools rarely surface this explicitly.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm leading-relaxed text-foreground/95">
                  {integrity_flags.map((line, i) => (
                    <li key={`${line}-${i}`} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-400/90" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.4 }}
        className="lg:col-span-1"
      >
        <Card className="h-full">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Overall score</CardTitle>
            </div>
            <CardDescription>
              {isCtp
                ? "Headline fit under CTP—tie-break with evidence audit and integrity flags."
                : engine === "llm"
                  ? "Headline fit from model judgment—paired with the narrative below."
                  : "Headline fit from the stub formula—see How scoring works above."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 pb-10 pt-2">
            {overall !== null ? (
              <ScoreRing value={displayScore} gradId={gradId} />
            ) : (
              <p className="text-sm text-muted-foreground">No score returned.</p>
            )}
            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              Status{" "}
              <span className="font-medium text-foreground">{analysis.status}</span>
            </p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="lg:col-span-2"
      >
        <Card className="h-full">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Tags className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Category fit</CardTitle>
            </div>
            <CardDescription>
              {engine === "llm"
                ? "Four dimensions with model-written captions—overall score is reconciled with these subscores."
                : "Four dimensions with heuristic captions; overall is a simple average of the four bars."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryBars
              categories={categories}
              category_reasoning={category_reasoning}
              engine={engine}
            />
          </CardContent>
        </Card>
      </motion.div>

      {(strengths.length > 0 || gaps.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.4 }}
          className="lg:col-span-3"
        >
          <div className="grid gap-6 md:grid-cols-2">
            {strengths.length > 0 && (
              <Card className="h-full border-emerald-500/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <CardTitle className="text-base">Strengths vs this role</CardTitle>
                  </div>
                  <CardDescription>
                    {isCtp ? "Aligned obligations backed by resume substance (CTP)." : "Aligned signals seen in your resume."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm leading-relaxed text-foreground/95">
                    {strengths.map((s, i) => (
                      <motion.li
                        key={`${s}-${i}`}
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i }}
                        className="flex gap-2"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/90" />
                        <span>{s}</span>
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
            {gaps.length > 0 && (
              <Card className="h-full border-amber-500/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <CardTitle className="text-base">Gaps &amp; risks</CardTitle>
                  </div>
                  <CardDescription>Where the posting asks for more than the resume shows.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm leading-relaxed text-foreground/95">
                    {gaps.map((g, i) => (
                      <motion.li
                        key={`${g}-${i}`}
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i }}
                        className="flex gap-2"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/90" />
                        <span>{g}</span>
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </motion.div>
      )}

      {differentiators.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.13, duration: 0.4 }}
          className="lg:col-span-3"
        >
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <CardTitle className="text-lg">Stand-out signals</CardTitle>
              </div>
              <CardDescription>
                {isCtp
                  ? "Concrete leverage vs a median applicant—not generic praise (CTP differentiators)."
                  : "Distinctive signals relative to the posting."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm leading-relaxed text-foreground/95">
                {differentiators.map((d, i) => (
                  <motion.li
                    key={`${d}-${i}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i }}
                    className="flex gap-2"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/80" />
                    <span>{d}</span>
                  </motion.li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.4 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Tags className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Themes &amp; keywords</CardTitle>
            </div>
            <CardDescription>
              {isCtp
                ? "CTP labels: substantiated obligations vs gaps—semantic, not spelling games."
                : engine === "llm"
                  ? "Semantic alignment—not literal spelling. Green = evidenced; red = weak or absent vs the JD."
                  : "Green = tokenizer hit in resume · Red = JD tokens not found as plain words"}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-8 md:grid-cols-2">
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400/90">
                Matched
              </p>
              <div className="flex flex-wrap gap-2">
                {matched.length === 0 && (
                  <span className="text-sm text-muted-foreground">None listed.</span>
                )}
                {matched.map((k, i) => (
                  <motion.span
                    key={k}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.03 * i, duration: 0.25 }}
                    whileHover={{ scale: 1.03 }}
                    className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-100 transition-colors hover:border-emerald-400/50"
                  >
                    {k}
                  </motion.span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-400/90">
                Missing
              </p>
              <div className="flex flex-wrap gap-2">
                {missing.length === 0 && (
                  <span className="text-sm text-muted-foreground">None listed.</span>
                )}
                {missing.map((k, i) => (
                  <motion.span
                    key={k}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.03 * i, duration: 0.25 }}
                    whileHover={{ scale: 1.03 }}
                    className="rounded-full border border-rose-500/35 bg-rose-500/10 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:border-rose-400/50"
                  >
                    {k}
                  </motion.span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, duration: 0.4 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-primary" />
                <CardTitle className="text-lg">How to improve your resume</CardTitle>
              </div>
              <CardDescription className="max-w-2xl text-base leading-relaxed">
                Sample lines you can adapt—replace with your facts. Themes listed pull from gaps vs this posting
                (noise words filtered); still verify everything yourself.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 rounded-xl"
              disabled
              title="Coming soon — will connect to resume generation."
            >
              <Sparkles className="h-4 w-4" />
              Generate improved resume
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-3">
              {improvementBlocks.map((block, i) => (
                <motion.li
                  key={`${block.section}-${i}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl border border-border/60 bg-muted/10 px-4 py-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/90">
                    {block.section}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground">{block.detail}</p>
                </motion.li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Re-run after edits: update Step 1 or Step 2, then <strong>Analyze resume</strong>.
              </p>
              <a
                href="#job-description"
                className="text-xs font-medium text-primary underline-offset-4 hover:underline sm:text-sm"
              >
                Edit pasted job text →
              </a>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader className="items-center pb-4 text-center">
            <div className="flex items-center gap-2">
              <AlignLeft className="h-4 w-4 text-primary" />
              <CardTitle className="text-lg">Summary</CardTitle>
            </div>
              <CardDescription className="max-w-xl">
              Full reasoning from the same run—read with scores and theme lists above.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mx-auto max-w-3xl text-base leading-[1.75] text-muted-foreground sm:text-lg">
              {(() => {
                const summary = (analysis.suitability_summary ?? "").trim();
                if (!summary) {
                  return (
                    <p className="text-center text-muted-foreground">No summary available.</p>
                  );
                }
                const items = textToBulletItems(summary);
                if (items.length === 1) {
                  return (
                    <p className="whitespace-pre-wrap text-center text-muted-foreground">{items[0]}</p>
                  );
                }
                return (
                  <BulletList
                    items={items}
                    className="list-disc space-y-3 pl-6 text-left marker:text-primary/80 sm:pl-7"
                    itemClassName="pl-1"
                  />
                );
              })()}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
