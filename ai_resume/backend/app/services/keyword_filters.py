"""
Filter keyword/theme lists for UI: drop English stopwords, boilerplate, and ultra-short noise.

Does not claim NER for names; long uncommon tokens still pass—pair with LLM for best results.
"""

from __future__ import annotations

# Common English + job-board chrome that should never count as a “skill/theme” chip.
_STOPWORDS: frozenset[str] = frozenset(
    {
        "the",
        "and",
        "for",
        "are",
        "but",
        "not",
        "you",
        "all",
        "can",
        "her",
        "was",
        "one",
        "our",
        "out",
        "day",
        "get",
        "has",
        "him",
        "his",
        "how",
        "its",
        "may",
        "new",
        "now",
        "old",
        "see",
        "two",
        "who",
        "way",
        "use",
        "she",
        "any",
        "did",
        "let",
        "say",
        "too",
        "job",
        "jobs",
        "work",
        "role",
        "team",
        "will",
        "with",
        "from",
        "this",
        "that",
        "these",
        "those",
        "have",
        "been",
        "were",
        "they",
        "them",
        "than",
        "then",
        "what",
        "when",
        "where",
        "which",
        "while",
        "your",
        "about",
        "after",
        "also",
        "back",
        "because",
        "before",
        "being",
        "between",
        "both",
        "each",
        "few",
        "more",
        "most",
        "other",
        "some",
        "such",
        "into",
        "only",
        "same",
        "so",
        "very",
        "just",
        "here",
        "there",
        "once",
        "even",
        "well",
        "must",
        "make",
        "like",
        "time",
        "year",
        "years",
        "company",
        "position",
        "description",
        "requirements",
        "responsibilities",
        "summary",
        "overview",
        "full",
        "part",
        "application",
        "applications",
        "apply",
        "click",
        "submit",
        "careers",
        "hiring",
        "based",
        "remote",
        "onsite",
        "daily",
        "service",
        "services",
        "mobile",
        "web",
        "using",
        "used",
        "including",
        "looking",
        "seeking",
        "candidate",
        "candidates",
        "required",
        "preferred",
        "plus",
        "etc",
        "eases",
        "commuting",
        "middle",
        "east",
        "global",
        "worldwide",
        "join",
        "today",
        "best",
        "great",
        "strong",
        "good",
        "able",
        "well",
    }
)

# Short tech tokens we still want after length threshold.
_ALLOW_SHORT: frozenset[str] = frozenset(
    {"sql", "aws", "gcp", "api", "llm", "etl", "bi", "nlp", "ml", "ai", "dba", "erp", "crm", "ci", "cd"}
)


def filter_keyword_list(words: list[str], *, max_items: int = 24) -> list[str]:
    """Return a deduped, cleaned list suitable for matched/missing theme chips."""
    out: list[str] = []
    seen: set[str] = set()
    for raw in words:
        t = (raw or "").strip().lower()
        if not t:
            continue
        # Strip trailing punctuation from accidental tokens
        t = "".join(ch for ch in t if ch.isalnum() or ch in "+#.-").strip(".-")
        if not t or t in _STOPWORDS:
            continue
        if len(t) < 4 and t not in _ALLOW_SHORT:
            continue
        if len(t) > 48:
            continue
        if t in seen:
            continue
        seen.add(t)
        out.append(t if t in _ALLOW_SHORT else _titleish(t))
        if len(out) >= max_items:
            break
    return out


def _titleish(w: str) -> str:
    if len(w) <= 3:
        return w.upper()
    return w[0].upper() + w[1:]
