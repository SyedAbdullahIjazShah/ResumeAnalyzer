from __future__ import annotations

from app.services.scoring import compute_match_score_stub


def test_stub_scorer_returns_bounded_scores() -> None:
    result = compute_match_score_stub(
        resume_text="Python developer with ten years building APIs.",
        job_description="Need Python, Django, and PostgreSQL expertise.",
    )
    assert 0 <= result.overall_score <= 100
    for _k, v in result.category_scores.items():
        assert 0 <= v <= 100
    assert result.analysis_engine == "stub"
    assert result.matched_keywords
    assert result.missing_keywords
