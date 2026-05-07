"use client";

import Link from "next/link";

import { UserProfileMenu } from "@/components/user-profile-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link href="/" className="text-sm font-semibold tracking-tight text-foreground">
          AI Resume Analyzer
        </Link>
        <nav className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/dashboard"
            className="rounded-lg px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            Dashboard
          </Link>
          <UserProfileMenu />
        </nav>
      </div>
    </header>
  );
}
