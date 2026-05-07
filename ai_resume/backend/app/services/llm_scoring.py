"""
Claim Trace Protocol (CTP): structured resume-vs-JD analysis via OpenAI JSON mode.

CTP is internal methodology—not a generic “AI resume review.” It stresses evidence chains,
must-have coverage, and integrity risk instead of keyword percentages or template prose.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from app.core.config import settings
from app.schemas.scoring import ScoringResult

logger = logging.getLogger(__name__)

_MAX_CHARS = 14_000

_CATEGORY_KEYS = ("skills", "experience", "education", "keywords")


CTP_JSON_HINT = """{
  "overall_score": <number 0-100>,
  "category_scores": {
    "skills": <number 0-100>,
    "experience": <number 0-100>,
    "education": <number 0-100>,
    "keywords": <number 0-100>
  },
  "category_reasoning": {
    "skills": "<why this score; cite evident toolkit/stack vs JD—not buzzwords>",
    "experience": "<scope, seniority, domain relevance vs role—not years alone>",
    "education": "<credentials/tests/cert paths vs what JD implies>",
    "keywords": "<CTP: signal traceability—JD-critical themes visible on a skim; NOT keyword density>"
  },
  "matched_keywords": [<concise strings: JD obligations the resume substantiates with evidence>],
  "missing_keywords": [<concise strings: JD obligations weak or absent in resume narrative>],
  "must_have_note": "<4-10 bullet lines as a single string: each line starts with '- ' ; implied non-negotiables from JD; honest coverage assessment; no paragraph blobs>",
  "evidence_audit": [
    "<each line: JD expectation → resume evidence (short quote or paraphrase) → verdict: supported | partial | absent | unclear>",
    "… up to 12 lines"
  ],
  "integrity_flags": [
    "<possible oversell, vagueness, or verification risk—max 8>",
  ],
  "differentiators": [
    "<concrete leverage vs median applicant—not generic traits—max 8>",
  ],
  "strengths": [<aligned bullets, max 10>],
  "gaps": [<posting-tied gap bullets, max 10>],
  "suitability_summary": "<10-18 bullet lines as one string: each line starts with '- ' ; verdict tied to audit; one clear point per line; no filler; admit uncertainty; no multi-sentence paragraphs>"
}"""


CTP_SYSTEM = """You implement the Claim Trace Protocol (CTP)—an internal evidence-first methodology.

WHAT CTP IS NOT (avoid these failure modes of common tools):
- Not ATS keyword percentage scoring or synonym stuffing advice.
- Not a generic “chatbot career coach” tone or motivational filler.
- Not inventing achievements: every positive claim must trace to text on the resume or be marked unclear/absent.
- Not collapsing fit into vibes: scores must be justified from stated JD obligations vs evidenced work.

WHAT CTP DOES:
1) Parse the JD into implied obligations; distinguish likely must-haves vs nice-to-haves before judging.
2) For each major obligation cluster, trace whether the resume offers direct evidence, indirect evidence, or silence.
3) Score dimensions independently: skills (demonstrated capability vs stack), experience (fit of scope/seniority),
   education (credential/tests vs asks), keywords category = SIGNAL TRACEABILITY (clarity that JD-relevant themes are visible to a human skim—not token counts).
4) integrity_flags: flag ambiguous claims, buzzwords without metrics, or mismatched titles vs described work.
5) differentiators: only concrete, rare signals—not “hard worker” or “passionate.”

Output valid JSON only, matching the schema shape provided in the user message. Use plain ASCII arrows -> where helpful inside strings.

Formatting rules for string fields:
- suitability_summary and must_have_note MUST be newline-separated bullet lines (each line begins with "- ").
- category_reasoning values: 2-4 short bullet lines each, newline-separated, each line starting with "- " (not one long paragraph)."""


def _clip(text: str, max_len: int = _MAX_CHARS) -> str:
    t = (text or "").strip()
    if len(t) <= max_len:
        return t
    return t[:max_len] + "\n\n[…truncated for model context…]"


def _clamp_score(v: Any, default: float = 70.0) -> float:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return default
    return max(0.0, min(100.0, round(x, 1)))


def _normalize_categories(raw: dict[str, Any] | None) -> dict[str, float]:
    if not raw:
        return {k: 70.0 for k in _CATEGORY_KEYS}
    out: dict[str, float] = {}
    lower_map = {str(k).lower(): k for k in raw}
    for cat in _CATEGORY_KEYS:
        key = lower_map.get(cat) or cat
        val = raw.get(key)
        if val is None and isinstance(raw.get(cat), (int, float, str)):
            val = raw.get(cat)
        out[cat] = _clamp_score(val)
    return out


def _parse_llm_payload(content: str) -> dict[str, Any]:
    content = content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        fence = re.search(r"\{[\s\S]*\}", content)
        if fence:
            return json.loads(fence.group())
        raise


def _list_str(raw: Any, cap: int) -> list[str]:
    if not isinstance(raw, list):
        return []
    out = [str(x).strip() for x in raw if str(x).strip()]
    return out[:cap]


def _normalize_openai_compat_base(url: str) -> str:
    """Ensure OpenAI SDK base_url ends with /v1 (Ollama, LM Studio, vLLM, etc.)."""
    u = url.strip().rstrip("/")
    if not u:
        return u
    return u if u.endswith("/v1") else f"{u}/v1"


def compute_match_score_llm(
    *,
    resume_text: str | None,
    job_description: str | None,
) -> ScoringResult:
    """
    Run Claim Trace Protocol via the configured chat model (JSON object mode).

    Raises on API errors or unrecoverable parse failures (caller may fall back to stub).
    """
    api_key = (settings.OPENAI_API_KEY or "").strip()
    compat_raw = (settings.OPENAI_COMPAT_BASE_URL or "").strip()
    compat_base = _normalize_openai_compat_base(compat_raw) if compat_raw else ""
    if not api_key and not compat_base:
        raise RuntimeError(
            "No LLM endpoint configured: set OPENAI_API_KEY (OpenAI cloud) or "
            "OPENAI_COMPAT_BASE_URL (local OpenAI-compatible server, e.g. Ollama)."
        )

    jd = _clip(job_description or "")
    res = _clip(resume_text or "")
    if not jd:
        raise ValueError("Job description is empty.")
    if not res:
        raise ValueError("Resume text is empty.")

    try:
        from openai import OpenAI
    except ImportError as exc:
        raise RuntimeError(
            "Optional dependency missing: install with `pip install openai` (inside your venv)."
        ) from exc

    client_kw: dict[str, Any] = {"api_key": api_key or "ollama"}
    if compat_base:
        client_kw["base_url"] = compat_base
    client = OpenAI(**client_kw)
    use_local = bool(compat_base)

    user_msg = (
        "Apply Claim Trace Protocol. Output exactly one JSON object using these keys:\n"
        f"{CTP_JSON_HINT}\n\n"
        "JOB DESCRIPTION:\n"
        f"{jd}\n\n"
        "RESUME:\n"
        f"{res}\n\n"
        "Return JSON only."
    )
    messages = [
        {"role": "system", "content": CTP_SYSTEM},
        {"role": "user", "content": user_msg},
    ]

    def _complete(*, json_object_mode: bool):
        kwargs: dict[str, Any] = {
            "model": settings.OPENAI_MODEL,
            "temperature": 0.25,
            "max_tokens": 5000,
            "messages": messages,
        }
        if json_object_mode:
            kwargs["response_format"] = {"type": "json_object"}
        return client.chat.completions.create(**kwargs)

    try:
        completion = _complete(json_object_mode=True)
    except Exception as first_exc:
        if use_local:
            logger.warning(
                "LLM json_object mode failed on compat server (%s); retrying without response_format.",
                first_exc,
            )
            completion = _complete(json_object_mode=False)
        else:
            raise

    raw_msg = completion.choices[0].message.content
    if not raw_msg:
        raise RuntimeError("Empty response from language model.")

    payload = _parse_llm_payload(raw_msg)

    aligned = payload.get("matched_keywords") or []
    unmet = payload.get("missing_keywords") or []
    matched_s = _list_str(aligned, 16)
    missing_s = _list_str(unmet, 16)

    overall = _clamp_score(payload.get("overall_score"), 72.0)
    cats_in = payload.get("category_scores")
    if not isinstance(cats_in, dict):
        cats_in = {}
    category_scores = _normalize_categories(cats_in)

    avg_cat = sum(category_scores.values()) / len(category_scores)
    if abs(overall - avg_cat) > 22:
        overall = round((overall + avg_cat) / 2, 1)

    summary = (payload.get("suitability_summary") or "").strip()
    line_count = summary.count("\n") + (1 if summary else 0)
    if len(summary) < 100 or line_count < 3:
        summary = (
            (summary + "\n") if summary else ""
        ) + (
            "- Expand the job description with responsibilities and must-haves so CTP can trace obligations to resume evidence."
        )

    strengths = _list_str(payload.get("strengths"), 10)
    gaps = _list_str(payload.get("gaps"), 10)
    differentiators = _list_str(payload.get("differentiators"), 8)
    evidence_audit = _list_str(payload.get("evidence_audit"), 12)
    integrity_flags = _list_str(payload.get("integrity_flags"), 8)

    must_have_note = (payload.get("must_have_note") or "").strip()[:8000]

    cr_raw = payload.get("category_reasoning") or {}
    category_reasoning: dict[str, str] = {}
    if isinstance(cr_raw, dict):
        for cat in _CATEGORY_KEYS:
            v = cr_raw.get(cat)
            if v is None:
                continue
            s = str(v).strip()
            if s:
                category_reasoning[cat] = s[:1200]

    return ScoringResult(
        overall_score=float(overall),
        category_scores=category_scores,
        matched_keywords=matched_s,
        missing_keywords=missing_s,
        suitability_summary=summary[:20000],
        strengths=strengths,
        gaps=gaps,
        category_reasoning=category_reasoning,
        analysis_engine="llm",
        methodology_id="ctp_v1",
        must_have_note=must_have_note,
        evidence_audit=evidence_audit,
        integrity_flags=integrity_flags,
        differentiators=differentiators,
    )
