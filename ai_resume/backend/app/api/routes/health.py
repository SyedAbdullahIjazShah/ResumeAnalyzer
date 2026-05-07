from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict:
    return {"status": "ok"}


@router.get("/health/db")
def health_db(db: Session = Depends(get_db)) -> dict:
    """Runs ``SELECT 1`` against PostgreSQL; use to confirm DATABASE_URL and DB are reachable."""
    try:
        one = db.execute(text("SELECT 1")).scalar_one()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Database unreachable. Check PostgreSQL is running and DATABASE_URL in .env.",
        ) from exc
    if one != 1:
        raise HTTPException(status_code=503, detail="Database check returned unexpected result.")
    return {"status": "ok", "database": "connected"}
