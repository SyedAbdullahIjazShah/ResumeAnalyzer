const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

export type UserPublic = {
  id: string;
  email: string;
  full_name: string;
  role: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: UserPublic;
};

export type ScoringDetails = {
  category_scores: Record<string, number>;
  matched_keywords: string[];
  missing_keywords: string[];
  strengths?: string[];
  gaps?: string[];
  category_reasoning?: Record<string, string>;
  analysis_engine?: "llm" | "stub";
  methodology_id?: string;
  must_have_note?: string;
  evidence_audit?: string[];
  integrity_flags?: string[];
  differentiators?: string[];
};

export type AnalysisRead = {
  id: string;
  user_id: string | null;
  status: string;
  resume_filename: string | null;
  resume_file_url: string | null;
  resume_text: string | null;
  jd_source_type: string;
  jd_source_value: string | null;
  jd_fetch_url?: string | null;
  overall_score: string | number | null;
  suitability_summary: string | null;
  scoring_details: ScoringDetails | null;
  tailored_resume_text: string | null;
  tailoring_suggestions: string[] | null;
  created_at: string;
  updated_at: string;
};

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) {
      return data.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join("; ");
    }
    return JSON.stringify(data);
  } catch {
    return await res.text();
  }
}

export async function register(payload: {
  email: string;
  password: string;
  full_name: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function login(payload: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function createAnalysis(
  token: string,
  opts: { jobDescription?: string; jobPostingUrl?: string },
  file: File,
): Promise<AnalysisRead> {
  const body = new FormData();
  body.append("resume", file);
  body.append("job_description", opts.jobDescription ?? "");
  body.append("job_posting_url", opts.jobPostingUrl ?? "");

  const res = await fetch(`${API_BASE}/api/v1/analyses`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function listAnalyses(token: string): Promise<AnalysisRead[]> {
  const res = await fetch(`${API_BASE}/api/v1/analyses`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function getAnalysis(token: string, analysisId: string): Promise<AnalysisRead> {
  const res = await fetch(`${API_BASE}/api/v1/analyses/${analysisId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export { API_BASE };
