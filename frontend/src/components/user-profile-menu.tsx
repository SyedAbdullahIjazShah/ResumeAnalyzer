"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  userInitials,
  type StoredUser,
} from "@/lib/auth-storage";

export function UserProfileMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => {
    setHasToken(Boolean(getStoredToken()));
    setUser(getStoredUser());
  }, []);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onAuth = () => refresh();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "resume_analyzer_access_token" || e.key === "resume_analyzer_user") refresh();
    };
    window.addEventListener("resume-analyzer-auth-change", onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("resume-analyzer-auth-change", onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const signedIn = mounted && hasToken;
  const initials = userInitials(user);

  const onSignOut = () => {
    clearStoredSession();
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  if (!mounted) {
    return <div className="h-9 w-9 shrink-0 rounded-full bg-muted/40" aria-hidden />;
  }

  if (!signedIn) {
    return (
      <Button variant="outline" size="sm" className="rounded-full px-4" asChild>
        <Link href="/auth">Sign in</Link>
      </Button>
    );
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-border/70 bg-muted/20 py-1 pl-1 pr-2 transition hover:border-primary/40 hover:bg-muted/35"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary/90 to-primary/50 text-xs font-semibold text-primary-foreground shadow-inner">
          {user ? (
            <span aria-hidden>{initials}</span>
          ) : (
            <User className="h-4 w-4 text-primary-foreground" aria-hidden />
          )}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-border/70 bg-popover/95 p-2 shadow-lg backdrop-blur-md"
        >
          <div className="border-b border-border/60 px-3 py-3">
            <p className="truncate text-sm font-medium text-foreground">
              {user?.full_name || "Signed in"}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user?.email ?? "Session active"}</p>
          </div>
          <div className="py-1">
            <Link
              href="/dashboard"
              role="menuitem"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-foreground transition hover:bg-muted/60"
              onClick={() => setOpen(false)}
            >
              <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
              Dashboard
            </Link>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-foreground transition hover:bg-muted/60"
              onClick={onSignOut}
            >
              <LogOut className="h-4 w-4 text-muted-foreground" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
