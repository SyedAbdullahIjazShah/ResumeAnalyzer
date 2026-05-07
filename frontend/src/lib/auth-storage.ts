const TOKEN_KEY = "resume_analyzer_access_token";
const USER_KEY = "resume_analyzer_user";

export type StoredUser = {
  email: string;
  full_name: string;
};

function emitAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("resume-analyzer-auth-change"));
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as StoredUser;
    if (typeof data?.email === "string" && typeof data?.full_name === "string") {
      return data;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/** Save token + profile after login/register. */
export function setStoredSession(token: string, user: StoredUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  emitAuthChange();
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  emitAuthChange();
}

/** @deprecated Use setStoredSession — kept for any legacy callers */
export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  emitAuthChange();
}

/** @deprecated Use clearStoredSession */
export function clearStoredToken() {
  clearStoredSession();
}

export function userInitials(user: StoredUser | null): string {
  if (user?.full_name?.trim()) {
    const parts = user.full_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    if (parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
    return parts[0].slice(0, 1).toUpperCase();
  }
  if (user?.email) return user.email.slice(0, 2).toUpperCase();
  return "?";
}
