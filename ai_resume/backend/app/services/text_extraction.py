"""Extract plain text from resume files on disk (TXT, PDF, DOCX)."""

from __future__ import annotations

from pathlib import Path

from docx import Document
from pypdf import PdfReader


def extract_text_from_resume_path(file_path: str) -> str:
    """
    Return UTF-8 plain text suitable for keyword / scoring stubs.

    Raises
    ------
    FileNotFoundError
        If the path does not exist.
    ValueError
        If the extension is not supported.
    """
    path = Path(file_path)
    if not path.is_file():
        raise FileNotFoundError(f"Resume file not found: {file_path}")

    suffix = path.suffix.lower()
    if suffix == ".txt":
        return path.read_text(encoding="utf-8", errors="replace").strip()

    if suffix == ".pdf":
        reader = PdfReader(str(path))
        parts: list[str] = []
        for page in reader.pages:
            parts.append(page.extract_text() or "")
        return "\n".join(parts).strip()

    if suffix == ".docx":
        document = Document(str(path))
        return "\n".join(p.text for p in document.paragraphs if p.text).strip()

    raise ValueError(f"Unsupported resume type for text extraction: {suffix}")
