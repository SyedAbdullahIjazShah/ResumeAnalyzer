"""
Rule-based resume tailoring (placeholder for future LLM output).

Does not invent employers, dates, or credentials—only formatting hints and optional
alignment snippets the user should verify before use.
"""

from __future__ import annotations

import re

# Minimal stopword list so JD tokens skew toward skills/tools.
_STOPWORDS = frozenset(
    """
    a an the and or for to of in on at with by from as is are was were be been being
    this that these those we you our your they their them it its will can could should
    must may might work team role looking seeking experience years plus etc us all any
    some more most other into about over such than then not no yes if so do does did
    have has had using use used including include included responsible responsibilities
    strong excellent good great opportunity join company client customers
    """.split()
)


def _tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"[A-Za-z0-9+#][A-Za-z0-9+#./-]*", text.lower()) if len(t) >= 3]


def _normalize_whitespace(text: str) -> str:
    t = text.strip()
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t


def rule_based_tailor(*, resume_text: str, job_description: str) -> tuple[str, list[str]]:
    """
    Return (improved_resume_text, suggestions).

    Improved text is the original resume (normalized) plus a clearly marked
    appendix of *optional* alignment lines derived from JD terms missing in the resume.
    """
    resume = _normalize_whitespace(resume_text)
    jd = job_description.strip()
    resume_l = resume.lower()

    jd_tokens = _tokens(jd)
    important: list[str] = []
    seen: set[str] = set()
    for tok in jd_tokens:
        if tok in _STOPWORDS or tok.isdigit():
            continue
        if len(tok) < 4:
            continue
        if tok in seen:
            continue
        seen.add(tok)
        if tok not in resume_l:
            important.append(tok)
        if len(important) >= 24:
            break

    suggestions: list[str] = []
    jd_head = jd.split("\n", 1)[0].strip()
    if jd_head:
        suggestions.append(
            "Echo the role or product focus from the job description near the top of your resume "
            f"(first line of JD: {jd_head[:180]!r}).",
        )
    suggestions.append(
        "Replace generic bullets with outcomes (metrics, scope, tools) that match phrasing in the JD—only where truthful.",
    )
    suggestions.append(
        "Keep one column, consistent dates, and ATS-friendly headings (Experience, Education, Skills).",
    )

    missing_for_bullets = important[:8]
    for term in missing_for_bullets[:5]:
        suggestions.append(
            f'The job mentions "{term}"; if you have real experience with it, add one concrete bullet—do not claim it otherwise.',
        )

    appendix_lines = [
        "",
        "---",
        "Suggested alignment (rule-based preview — verify before sending)",
        "The lines below are optional phrases to merge into your real sections if accurate.",
    ]
    for term in missing_for_bullets:
        appendix_lines.append(f"- If applicable: highlight experience with {term} mirroring the JD language.")

    improved = resume + "\n".join(appendix_lines)
    return improved, suggestions
