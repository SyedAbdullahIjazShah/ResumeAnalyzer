from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class JobDescriptionTextIn(BaseModel):
    """Plain-text job description (parsing / structure extraction is a later step)."""

    job_description: str = Field(min_length=1, max_length=50_000)


class TailorResponse(BaseModel):
    """Output of POST /analyses/{id}/tailor (rule-based until LLM replaces it)."""

    tailored_resume_text: str
    suggestions: list[str]


class AnalysisRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID | None
    status: str
    resume_filename: str | None
    resume_file_url: str | None
    resume_text: str | None
    jd_source_type: str
    jd_source_value: str | None
    jd_fetch_url: str | None
    overall_score: Decimal | None
    suitability_summary: str | None
    scoring_details: dict | None
    tailored_resume_text: str | None
    tailoring_suggestions: list[str] | None
    created_at: datetime
    updated_at: datetime
