from typing import Literal

from pydantic import BaseModel, Field


class ScoringResult(BaseModel):
    """Structured match output from stub or Claim Trace Protocol (CTP) LLM pass."""

    overall_score: float = Field(ge=0, le=100, description="Single headline fit score.")
    category_scores: dict[str, float] = Field(
        description="Named sub-scores (e.g. skills, experience), each 0–100.",
    )
    matched_keywords: list[str] = Field(
        description="Signals/themes from the JD that the resume substantiates (CTP: not raw token hits).",
    )
    missing_keywords: list[str] = Field(
        description="JD expectations still weak or absent in the resume narrative.",
    )
    suitability_summary: str = Field(description="Human-readable explanation of fit and reasoning.")
    strengths: list[str] = Field(
        default_factory=list,
        description="Aligned capability signals for this posting.",
    )
    gaps: list[str] = Field(
        default_factory=list,
        description="Concrete gaps or risks vs the posting.",
    )
    category_reasoning: dict[str, str] = Field(
        default_factory=dict,
        description="One short justification per category key (LLM may populate).",
    )
    analysis_engine: Literal["llm", "stub"] = Field(
        default="stub",
        description="Which scorer produced this result.",
    )
    methodology_id: str = Field(
        default="stub_local",
        description="ctp_v1 = Claim Trace Protocol; stub_local = local heuristic.",
    )
    must_have_note: str = Field(
        default="",
        description="CTP: how non-negotiable JD asks are covered or missed.",
    )
    evidence_audit: list[str] = Field(
        default_factory=list,
        description="CTP: JD expectation → resume evidence → verdict lines.",
    )
    integrity_flags: list[str] = Field(
        default_factory=list,
        description="CTP: possible oversell, ambiguity, or verification risk.",
    )
    differentiators: list[str] = Field(
        default_factory=list,
        description="Rare or specific leverage vs a generic applicant pool.",
    )
