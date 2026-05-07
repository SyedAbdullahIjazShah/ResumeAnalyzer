"""
Synchronous end-to-end analysis: extract resume text, score vs JD, persist results.

Call after the resume file is stored and ``jd_source_value`` is set.
"""

from __future__ import annotations

import logging
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.analysis import Analysis
from app.services.keyword_filters import filter_keyword_list
from app.services.llm_scoring import compute_match_score_llm
from app.services.scoring import compute_match_score_stub
from app.services.text_extraction import extract_text_from_resume_path

logger = logging.getLogger(__name__)


def _scoring_details_payload(scoring) -> dict:
    return {
        "category_scores": scoring.category_scores,
        "matched_keywords": scoring.matched_keywords,
        "missing_keywords": scoring.missing_keywords,
        "strengths": scoring.strengths,
        "gaps": scoring.gaps,
        "category_reasoning": scoring.category_reasoning,
        "analysis_engine": scoring.analysis_engine,
        "methodology_id": scoring.methodology_id,
        "must_have_note": scoring.must_have_note,
        "evidence_audit": scoring.evidence_audit,
        "integrity_flags": scoring.integrity_flags,
        "differentiators": scoring.differentiators,
    }


def run_analysis_pipeline_sync(db: Session, analysis_id: UUID) -> Analysis:
    """
    Load analysis, extract text, compute score (LLM when configured, else stub), update row.

    On success: ``status="completed"``, ``resume_text``, ``overall_score``, ``suitability_summary``.
    On any error: ``status="failed"`` and a short message in ``suitability_summary``.
    """
    analysis = db.get(Analysis, analysis_id)
    if analysis is None:
        raise ValueError(f"Analysis not found: {analysis_id}")

    resume_plain: str | None = None
    try:
        if not analysis.resume_file_url:
            raise ValueError("No resume file attached.")
        if not (analysis.jd_source_value or "").strip():
            raise ValueError("No job description text on this analysis.")

        resume_plain = extract_text_from_resume_path(analysis.resume_file_url)

        scoring = None
        key = (settings.OPENAI_API_KEY or "").strip()
        compat = (settings.OPENAI_COMPAT_BASE_URL or "").strip()
        if key or compat:
            try:
                scoring = compute_match_score_llm(
                    resume_text=resume_plain or None,
                    job_description=analysis.jd_source_value,
                )
            except Exception as exc:  # noqa: BLE001 — fall back to stub
                logger.warning("LLM scoring failed (%s); using stub scorer.", exc)

        if scoring is None:
            scoring = compute_match_score_stub(
                resume_text=resume_plain or None,
                job_description=analysis.jd_source_value,
            )

        mk = filter_keyword_list(list(scoring.matched_keywords))
        miss = filter_keyword_list(list(scoring.missing_keywords))
        if scoring.analysis_engine == "stub":
            if not mk:
                mk = ["communication", "problem-solving", "teamwork"]
            if not miss:
                miss = ["domain-specific-tools", "leadership-at-scale"]
        scoring = scoring.model_copy(update={"matched_keywords": mk, "missing_keywords": miss})

        analysis.resume_text = resume_plain or None
        analysis.overall_score = round(float(scoring.overall_score), 2)
        analysis.suitability_summary = scoring.suitability_summary
        analysis.scoring_details = _scoring_details_payload(scoring)
        analysis.status = "completed"
    except Exception as exc:  # noqa: BLE001 — intentional catch-all for pipeline failures
        if resume_plain is not None:
            analysis.resume_text = resume_plain
        else:
            analysis.resume_text = None
        analysis.overall_score = None
        analysis.scoring_details = None
        analysis.status = "failed"
        analysis.suitability_summary = f"Analysis failed: {exc}"[:10000]

    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return analysis
