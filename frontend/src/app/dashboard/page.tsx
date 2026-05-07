"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FileQuestion, Loader2, LogOut, UploadCloud } from "lucide-react";

import { AnalysesHistory } from "@/components/analyses-history";
import { AnalysisResults } from "@/components/analysis-results";
import { DashboardStepRail } from "@/components/dashboard-step-rail";
import { ResultsSkeleton } from "@/components/results-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { createAnalysis, type AnalysisRead } from "@/lib/api";
import { clearStoredSession, getStoredToken } from "@/lib/auth-storage";

type LoadPhase = "uploading" | "analyzing" | "scoring";

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function PhaseChip({ phase }: { phase: LoadPhase | null }) {
  const label =
    phase === "uploading"
      ? "Uploading…"
      : phase === "analyzing"
        ? "Analyzing…"
        : phase === "scoring"
          ? "Scoring…"
          : "";

  return (
    <AnimatePresence mode="wait">
      {phase && (
        <motion.div
          key={phase}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-muted/30 px-3 py-1 text-xs font-medium text-muted-foreground"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          {label}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [jd, setJd] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadPhase, setLoadPhase] = useState<LoadPhase | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRead | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  useEffect(() => {
    const t = getStoredToken();
    if (!t) {
      router.replace("/auth");
      return;
    }
    setToken(t);
  }, [router]);

  const jdReady = useMemo(() => Boolean(jd.trim()), [jd]);

  const activeStep = useMemo(() => {
    if (!file) return 1 as const;
    if (!jdReady) return 2 as const;
    return 3 as const;
  }, [file, jdReady]);

  const canAnalyze = Boolean(file && jdReady && !loading);

  const onLogout = () => {
    clearStoredSession();
    router.push("/auth");
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  }, []);

  const onAnalyze = async () => {
    if (!token) return;
    if (!file || !jdReady) return;
    setError(null);
    setLoading(true);
    setLoadPhase("uploading");
    setResult(null);
    try {
      await delay(300);
      setLoadPhase("analyzing");
      const data = await createAnalysis(token, { jobDescription: jd.trim() }, file);
      setLoadPhase("scoring");
      setResult(data);
      setHistoryRefresh((n) => n + 1);
      await delay(400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
      setResult(null);
    } finally {
      setLoading(false);
      setLoadPhase(null);
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Checking session…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 pb-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Workspace
          </p>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">Dashboard</h1>
          <p className="max-w-xl text-pretty text-base leading-relaxed text-muted-foreground">
            Run an AI-powered match (with OpenAI configured on the API) or open past runs from the
            History tab.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/">Home</Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={onLogout} className="rounded-xl">
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </motion.div>

      <Tabs defaultValue="analyze" className="w-full">
        <TabsList className="grid h-auto w-full max-w-md grid-cols-2 rounded-2xl border border-border/60 bg-muted/20 p-1">
          <TabsTrigger value="analyze" className="rounded-xl py-2.5 text-sm font-medium">
            New analysis
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-xl py-2.5 text-sm font-medium">
            Past analyses
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analyze" className="mt-10 space-y-10 outline-none">
          <DashboardStepRail activeStep={activeStep} fileReady={Boolean(file)} jdReady={jdReady} />

          <div className="grid gap-8 lg:grid-cols-2">
        <motion.div
          id="resume-step"
          className="scroll-mt-24"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Step 1 · Resume</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                PDF, DOCX, or TXT — drag and drop or browse. We only send this file when you analyze.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDrop}
                className={`group flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-12 text-center transition-all duration-300 ${
                  dragActive
                    ? "border-primary/60 bg-primary/[0.07]"
                    : "border-border/70 bg-muted/10 hover:border-primary/35 hover:bg-muted/20"
                }`}
              >
                {file ? (
                  <motion.div
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center gap-2"
                  >
                    <UploadCloud className="h-9 w-9 text-primary" />
                    <p className="text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">Ready for analysis</p>
                  </motion.div>
                ) : (
                  <>
                    <FileQuestion className="mb-3 h-9 w-9 text-muted-foreground transition-colors group-hover:text-primary" />
                    <p className="text-sm font-medium text-foreground">Drop your resume here</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">or</p>
                    <label className="mt-4">
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) setFile(f);
                        }}
                      />
                      <span className="text-sm font-medium text-primary underline-offset-4 transition hover:underline">
                        Choose from device
                      </span>
                    </label>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          id="job-description"
          className="scroll-mt-24"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Step 2 · Job description</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Copy the full posting from the employer site (title, requirements, responsibilities). Analysis
                uses <span className="font-medium text-foreground">this text only</span>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor="jd-input" className="sr-only">
                Job description
              </Label>
              <Textarea
                id="jd-input"
                placeholder="Paste the job description here (title, requirements, responsibilities)…"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                className="min-h-[220px] resize-y rounded-2xl border-border/70 bg-background/60 text-base leading-relaxed transition focus-visible:ring-primary/30"
              />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-gradient-to-br from-card/90 via-card/60 to-muted/10 p-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Step 3
          </p>
          <h2 className="text-xl font-semibold tracking-tight">Run analysis</h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            We&apos;ll upload your resume and score it against the pasted job description. Progress chips run
            while the request completes on the server.
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <PhaseChip phase={loadPhase} />
          <Button
            size="lg"
            onClick={onAnalyze}
            disabled={!canAnalyze}
            className="min-w-[200px] rounded-2xl text-base shadow-none"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Working…
              </>
            ) : (
              "Analyze resume"
            )}
          </Button>
          {!canAnalyze && !loading && (
            <p className="text-xs text-muted-foreground">
              {!file && !jdReady && "Add a resume and paste a job description to continue."}
              {file && !jdReady && "Paste a job description to unlock analyze."}
              {!file && jdReady && "Attach a resume to unlock analyze."}
            </p>
          )}
          {error && <p className="max-w-md text-sm text-rose-400">{error}</p>}
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {loading && (
          <motion.section
            key="skeleton"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="space-y-4"
          >
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Building results
            </h2>
            <ResultsSkeleton />
          </motion.section>
        )}
      </AnimatePresence>

      {result && !loading && (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Results
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">Your latest analysis</h2>
            </div>
            <a
              href="#job-description"
              className="shrink-0 text-sm font-medium text-primary underline-offset-4 transition hover:underline"
            >
              Edit job text &amp; re-run →
            </a>
          </div>
          <AnalysisResults analysis={result} />
        </motion.section>
      )}
        </TabsContent>

        <TabsContent value="history" className="mt-10 outline-none">
          <AnalysesHistory token={token} refreshKey={historyRefresh} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
