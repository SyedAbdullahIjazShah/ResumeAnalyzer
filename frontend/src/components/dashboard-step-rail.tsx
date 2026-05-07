"use client";

import { Check, FileText, ListChecks, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3;

const steps: { step: Step; label: string; description: string; icon: typeof FileText }[] = [
  { step: 1, label: "Upload resume", description: "PDF, DOCX, or TXT", icon: FileText },
  { step: 2, label: "Job description", description: "Paste the posting", icon: ListChecks },
  { step: 3, label: "Analyze", description: "Run match score", icon: Sparkles },
];

export function DashboardStepRail({
  activeStep,
  fileReady,
  jdReady,
}: {
  activeStep: Step;
  fileReady: boolean;
  jdReady: boolean;
}) {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {steps.map(({ step, label, description, icon: Icon }, idx) => {
        const done = step === 1 ? fileReady : step === 2 ? jdReady : fileReady && jdReady;
        const current = activeStep === step;
        return (
          <li key={step} className="relative">
            {idx < steps.length - 1 && (
              <div
                className="absolute left-[calc(50%+1.25rem)] top-7 hidden h-px w-[calc(100%-2.5rem)] bg-border/70 sm:block"
                aria-hidden
              />
            )}
            <div
              className={cn(
                "relative flex gap-3 rounded-2xl border p-4 transition-all duration-300",
                done && !current && "border-emerald-500/25 bg-emerald-500/[0.04]",
                current && "border-primary/40 bg-primary/[0.06] shadow-[0_0_0_1px_hsl(var(--primary)/0.12)]",
                !done && !current && "border-border/60 bg-card/40",
              )}
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-all duration-300",
                  done && "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
                  current && !done && "border-primary/50 bg-primary/10 text-foreground",
                  !done && !current && "border-border bg-muted/40 text-muted-foreground",
                )}
              >
                {done && !current ? (
                  <Check className="h-5 w-5 text-emerald-300" strokeWidth={2.5} />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Step {step}
                </p>
                <p className="truncate text-sm font-semibold text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
