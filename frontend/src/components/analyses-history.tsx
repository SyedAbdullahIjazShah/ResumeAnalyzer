"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight, History, Loader2, RefreshCw } from "lucide-react";

import { AnalysisResults } from "@/components/analysis-results";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type AnalysisRead, getAnalysis, listAnalyses } from "@/lib/api";

function scoreLabel(score: AnalysisRead["overall_score"]) {
  if (score === null || score === undefined) return "—";
  const n = typeof score === "number" ? score : Number(score);
  return Number.isFinite(n) ? String(Math.round(n)) : "—";
}

export function AnalysesHistory({
  token,
  refreshKey,
}: {
  token: string;
  /** Increment after a new analysis to reload the list */
  refreshKey?: number;
}) {
  const [items, setItems] = useState<AnalysisRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AnalysisRead | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadList = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const list = await listAnalyses(token);
      setItems(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load analyses.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadList();
  }, [loadList, refreshKey]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setError(null);
    try {
      const row = await getAnalysis(token, id);
      setSelected(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load analysis.");
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            History
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">Past analyses</h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Same AI reasoning as on a fresh run—open any row to read scores, strengths, gaps, and the
            full narrative for that upload.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 rounded-xl"
          onClick={() => void loadList()}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <CardTitle className="text-lg">Your runs</CardTitle>
          </div>
          <CardDescription>Newest first. Select one to expand full results below.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          )}
          {error && !loading && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </p>
          )}
          {!loading && !error && items.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No analyses yet. Use <strong className="text-foreground">New analysis</strong> to upload
              a resume and job description.
            </p>
          )}
          {!loading &&
            items.map((row) => (
              <motion.button
                key={row.id}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex w-full items-center justify-between gap-4 rounded-2xl border border-border/60 bg-muted/5 px-4 py-4 text-left transition hover:border-primary/35 hover:bg-muted/15"
                onClick={() => void openDetail(row.id)}
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-medium text-foreground">
                    {row.resume_filename ?? "Resume"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(row.created_at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {" · "}
                    <span className="capitalize">{row.status}</span>
                    {row.scoring_details?.methodology_id === "ctp_v1" && (
                      <span className="text-primary"> · CTP</span>
                    )}
                    {row.scoring_details?.analysis_engine === "llm" &&
                      row.scoring_details?.methodology_id !== "ctp_v1" && (
                        <span className="text-primary"> · Model</span>
                      )}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="tabular-nums text-lg font-semibold text-foreground">
                    {scoreLabel(row.overall_score)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </motion.button>
            ))}
        </CardContent>
      </Card>

      {detailLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading full analysis…
        </div>
      )}

      {selected && !detailLoading && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-4"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Selected run
            </p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight">
              {selected.resume_filename ?? "Analysis detail"}
            </h3>
          </div>
          <AnalysisResults analysis={selected} />
        </motion.section>
      )}
    </div>
  );
}
