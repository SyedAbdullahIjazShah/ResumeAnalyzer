from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.analysis import Analysis
from app.models.user import User
from app.schemas.analysis import AnalysisRead, JobDescriptionTextIn, TailorResponse
from app.services.analysis_pipeline import run_analysis_pipeline_sync
from app.services.job_page_fetch import JobFetchError, fetch_job_description_text
from app.services.resume_storage import save_resume_file
from app.services.tailoring import rule_based_tailor

router = APIRouter(prefix="/analyses", tags=["analyses"])


@router.get(
    "",
    response_model=list[AnalysisRead],
    summary="List my analyses (newest first)",
)
def list_my_analyses(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[Analysis]:
    stmt = (
        select(Analysis)
        .where(Analysis.user_id == current_user.id)
        .order_by(Analysis.created_at.desc())
    )
    return list(db.scalars(stmt).all())


@router.get(
    "/{analysis_id}",
    response_model=AnalysisRead,
    summary="Get one analysis by id",
)
def get_analysis(
    analysis_id: UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Analysis:
    return _get_owned_analysis(db, analysis_id=analysis_id, user_id=current_user.id)


def _get_owned_analysis(
    db: Session,
    *,
    analysis_id: UUID,
    user_id: UUID,
) -> Analysis:
    row = db.get(Analysis, analysis_id)
    if row is None or row.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
    return row


@router.post(
    "/draft",
    response_model=AnalysisRead,
    status_code=status.HTTP_201_CREATED,
    summary="Job description text intake",
)
def create_analysis_from_job_description(
    body: JobDescriptionTextIn,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Analysis:
    """
    Creates a **pending** analysis with JD text only (resume can be attached afterward).
    """
    text = body.job_description.strip()
    analysis = Analysis(
        user_id=current_user.id,
        status="pending",
        jd_source_type="text",
        jd_source_value=text,
        resume_filename=None,
        resume_file_url=None,
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return analysis


@router.post(
    "/{analysis_id}/tailor",
    response_model=TailorResponse,
    summary="Tailor resume to job description (rule-based)",
)
def tailor_resume_for_analysis(
    analysis_id: UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> TailorResponse:
    """
    Uses stored ``resume_text`` and ``jd_source_value``. Persists ``tailored_resume_text``
    and ``tailoring_suggestions`` for reload/history. Replace ``rule_based_tailor`` with an LLM later.
    """
    analysis = _get_owned_analysis(db, analysis_id=analysis_id, user_id=current_user.id)
    if not (analysis.resume_text or "").strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No stored resume text for this analysis. Complete analysis with a resume first.",
        )
    if not (analysis.jd_source_value or "").strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No stored job description for this analysis.",
        )

    improved, suggestions = rule_based_tailor(
        resume_text=analysis.resume_text.strip(),
        job_description=analysis.jd_source_value.strip(),
    )
    analysis.tailored_resume_text = improved
    analysis.tailoring_suggestions = suggestions
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return TailorResponse(tailored_resume_text=improved, suggestions=suggestions)


@router.post(
    "/{analysis_id}/resume",
    response_model=AnalysisRead,
    summary="Resume upload",
)
async def upload_resume_for_analysis(
    analysis_id: UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    resume: Annotated[UploadFile, File(description="Resume file (PDF, DOCX, or TXT)")],
) -> Analysis:
    """
    Attaches a resume file, then runs the synchronous analysis pipeline when JD text exists.
    """
    analysis = _get_owned_analysis(db, analysis_id=analysis_id, user_id=current_user.id)
    path_str, display_name = await save_resume_file(analysis_id=analysis.id, upload=resume)
    analysis.resume_filename = display_name
    analysis.resume_file_url = path_str
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    if (analysis.jd_source_value or "").strip():
        analysis = run_analysis_pipeline_sync(db, analysis.id)
    return analysis


@router.post(
    "",
    response_model=AnalysisRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create analysis (resume + job description)",
)
async def create_analysis_with_resume_and_jd(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    resume: Annotated[UploadFile, File(description="Resume file (PDF, DOCX, or TXT)")],
    job_description: str = Form(
        default="",
        description="Full job description as plain text (optional if job_posting_url is set)",
    ),
    job_posting_url: str = Form(
        default="",
        description="Public http(s) URL of the job posting — server fetches and extracts text",
    ),
) -> Analysis:
    """
    One-shot flow: save resume on disk, extract text, score vs JD, persist **completed** or **failed**.

    Supply **either** ``job_posting_url`` (preferred for live pages) **or** ``job_description`` text.
    If both are sent, the URL wins.
    """
    url_u = job_posting_url.strip()
    jd_plain = job_description.strip()
    jd_fetch_url: str | None = None

    if url_u:
        jd_fetch_url = url_u
        try:
            jd_plain = fetch_job_description_text(url_u)
        except JobFetchError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc
    elif not jd_plain:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide job_description text or job_posting_url.",
        )

    analysis = Analysis(
        user_id=current_user.id,
        status="pending",
        jd_source_type="url" if jd_fetch_url else "text",
        jd_source_value=jd_plain,
        jd_fetch_url=jd_fetch_url,
    )
    db.add(analysis)
    db.flush()

    path_str, display_name = await save_resume_file(analysis_id=analysis.id, upload=resume)
    analysis.resume_filename = display_name
    analysis.resume_file_url = path_str
    db.commit()
    db.refresh(analysis)
    analysis = run_analysis_pipeline_sync(db, analysis.id)
    return analysis
