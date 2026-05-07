from __future__ import annotations

import uuid

from sqlalchemy import DateTime, ForeignKey, JSON, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Analysis(Base):
    """One resume-vs-job-description scoring run and its stored outputs.

    Fields
    ------
    id
        Primary key for this analysis record (UUID v4).
    user_id
        Optional owner; ``NULL`` allows anonymous or pre-auth uploads if you use that flow. Indexed for lookups by user. Deleting the parent ``User`` deletes this row (``ON DELETE CASCADE``).
    status
        Pipeline state, e.g. ``pending``, ``processing``, ``completed``, ``failed`` — define allowed values in application code or an enum later.
    resume_filename
        Original uploaded filename for display and audits.
    resume_file_url
        Storage location or URL for the uploaded file (local path, S3 key, etc.); parsing reads from here.
    resume_text
        Extracted plain text from the resume file after upload (optional cache for scoring and audits).
    jd_source_type
        How the job description was supplied, e.g. ``text``, ``file``, ``url`` (extend as the product grows).
    jd_source_value
        Raw JD text, file path/key, or URL string depending on ``jd_source_type``.
    overall_score
        Aggregate match score (e.g. 0–100); ``NULL`` until scoring finishes.
    suitability_summary
        Short narrative explaining fit; ``NULL`` until generated.
    scoring_details
        JSON payload from the scorer (e.g. category_scores, matched_keywords, missing_keywords).
    tailored_resume_text
        Rule-based or LLM-generated resume text; replace when upgrading to an LLM pipeline.
    tailoring_suggestions
        List of human-readable suggestions from the last tailor run (JSON array of strings).
    created_at
        When this analysis was created (database server clock).
    updated_at
        Last update time; refreshed on ORM updates.
    user
        Owning ``User`` when ``user_id`` is set; ``None`` when anonymous.
    """

    __tablename__ = "analyses"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending", index=True)
    resume_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    resume_file_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    resume_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    jd_source_type: Mapped[str] = mapped_column(String(30), nullable=False)
    jd_source_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    jd_fetch_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    overall_score: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    suitability_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    scoring_details: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    tailored_resume_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    tailoring_suggestions: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User | None"] = relationship("User", back_populates="analyses")
