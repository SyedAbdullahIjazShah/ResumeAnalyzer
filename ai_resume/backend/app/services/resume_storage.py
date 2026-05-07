import re
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_RESUME_SUFFIXES = {".pdf", ".docx", ".txt"}
MAX_RESUME_BYTES = 10 * 1024 * 1024


def upload_root() -> Path:
    root = Path(settings.UPLOAD_DIR)
    if not root.is_absolute():
        root = Path.cwd() / root
    return root


def ensure_upload_root() -> Path:
    root = upload_root()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _safe_filename(original: str | None) -> str:
    if not original:
        return "resume"
    name = Path(original).name
    name = re.sub(r"[^\w.\-]", "_", name, flags=re.UNICODE)
    if not name or name in {".", ".."}:
        return "resume"
    return name[:200]


async def save_resume_file(*, analysis_id: UUID, upload: UploadFile) -> tuple[str, str]:
    """Write upload to disk; returns (absolute_path_str, original_display_filename)."""
    suffix = Path(upload.filename or "").suffix.lower()
    if suffix not in ALLOWED_RESUME_SUFFIXES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_RESUME_SUFFIXES))}",
        )
    data = await upload.read()
    if len(data) > MAX_RESUME_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume file too large (max 10 MB).",
        )
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty file.",
        )

    root = ensure_upload_root()
    dest_dir = root / str(analysis_id)
    dest_dir.mkdir(parents=True, exist_ok=True)
    safe = _safe_filename(upload.filename)
    if not safe.lower().endswith(suffix):
        safe = f"{safe}{suffix}"
    dest = dest_dir / safe
    dest.write_bytes(data)
    # Parsing / text extraction will read from this path in a later step.

    return str(dest.resolve()), Path(upload.filename or safe).name
