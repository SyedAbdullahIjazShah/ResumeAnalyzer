"""
Placeholder scoring: deterministic fake output from input lengths.

Replace ``compute_match_score_stub`` with real parsing + weighting + LLM or rules engine later.
"""

from __future__ import annotations

import re

from app.schemas.scoring import ScoringResult


def _tokenize(text: str) -> list[str]:
    return [t for t in re.findall(r"[A-Za-z0-9+#.]+", text.lower()) if len(t) >= 3]


def compute_match_score_stub(
    *,
    resume_text: str | None,
    job_description: str | None,
) -> ScoringResult:
    """
    Fake scoring using simple heuristics so responses change slightly with input size.

    Parameters
    ----------
    resume_text
        Plain resume text when available; ``None`` if not extracted yet.
    job_description
        Plain JD text when available; ``None`` or empty yields a neutral baseline.
    """
    jd = (job_description or "").strip()
    res = (resume_text or "").strip()

    jd_tokens = _tokenize(jd) if jd else []
    res_tokens = set(_tokenize(res)) if res else set()

    # Baseline overall score nudged by how much text we saw (still fake).
    base = 62.0
    if jd:
        base += min(18.0, len(jd_tokens) * 0.4)
    if res:
        base += min(12.0, len(res_tokens) * 0.15)
    base = min(94.0, max(55.0, base))

    skills = round(min(100.0, base + 4.0), 1)
    experience = round(min(100.0, base - 2.0), 1)
    education = round(min(100.0, base - 6.0), 1)
    keywords = round(min(100.0, base + 1.0), 1)

    # Fake keyword buckets from JD tokens (deterministic slice).
    matched: list[str] = []
    missing: list[str] = []
    seen: set[str] = set()
    for t in jd_tokens:
        if t in seen:
            continue
        seen.add(t)
        if t in res_tokens:
            matched.append(t)
        else:
            missing.append(t)
        if len(matched) >= 8 and len(missing) >= 8:
            break
    if not matched:
        matched = ["communication", "problem-solving", "teamwork"]
    if not missing:
        missing = ["domain-specific-tools", "leadership-at-scale"]

    overall = round(
        (skills + experience + education + keywords) / 4.0,
        1,
    )

    summary = (
        "- Local stub only (no LLM key): token overlap heuristics—not Claim Trace Protocol.\n"
        f"- Rough scale: ~{len(res_tokens)} resume tokens vs ~{len(jd_tokens)} JD tokens.\n"
        "- Set OPENAI_API_KEY (OpenAI cloud) or OPENAI_COMPAT_BASE_URL (e.g. Ollama at http://127.0.0.1:11434/v1) in `.env`, then restart Uvicorn."
    )

    return ScoringResult(
        overall_score=overall,
        category_scores={
            "skills": skills,
            "experience": experience,
            "education": education,
            "keywords": keywords,
        },
        matched_keywords=matched[:12],
        missing_keywords=missing[:12],
        suitability_summary=summary,
        strengths=[],
        gaps=[],
        category_reasoning={},
        analysis_engine="stub",
        methodology_id="stub_local",
        must_have_note="",
        evidence_audit=[],
        integrity_flags=[],
        differentiators=[],
    )
