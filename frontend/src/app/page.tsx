import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="space-y-16">
      <section className="rounded-3xl border border-border/60 bg-gradient-to-b from-card/95 to-background px-6 py-16 shadow-none sm:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            FastAPI + Next.js
          </div>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            AI Resume Analyzer
          </h1>
          <p className="mt-4 text-pretty text-base text-muted-foreground sm:text-lg">
            Upload your resume, paste a job description, and get a clear score, keyword gaps, and
            a short suitability summary—styled like a product you would ship.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="min-w-[180px]">
              <Link href="/dashboard">
                Open dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="min-w-[180px]">
              <Link href="/auth">Create account</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Secure auth</CardTitle>
            <CardDescription>JWT stored locally; every analysis request is authenticated.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Register or sign in, then stay in the dashboard for a focused workflow.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Drag & drop resume</CardTitle>
            <CardDescription>PDF, DOCX, or TXT—matched to your pasted job description.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Clean layout, obvious loading state, and structured results when the run finishes.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Actionable results</CardTitle>
            <CardDescription>Score, categories, matched and missing keywords, plus summary.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Built for swapping in a stronger model later without redesigning the UI shell.
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
