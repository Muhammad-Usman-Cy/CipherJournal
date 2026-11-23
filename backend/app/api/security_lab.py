from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models import JournalEntry, SearchIndex, SearchObservation, User


router = APIRouter(prefix="/security", tags=["security research"])


@router.get("/leakage")
def leakage(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    observations = db.execute(
        select(
            SearchObservation.token,
            func.count(SearchObservation.id).label("frequency"),
            func.avg(SearchObservation.result_count).label("average_results"),
        )
        .where(SearchObservation.user_id == user.id)
        .group_by(SearchObservation.token)
        .order_by(func.count(SearchObservation.id).desc())
        .limit(20)
    ).all()
    recent = db.scalars(
        select(SearchObservation).where(SearchObservation.user_id == user.id).order_by(SearchObservation.created_at.desc()).limit(30)
    ).all()
    return {
        "token_frequencies": [
            {"token_prefix": token[:16], "frequency": frequency, "average_results": round(float(average_results), 2)}
            for token, frequency, average_results in observations
        ],
        "recent_access_patterns": [
            {
                "token_prefix": item.token[:16],
                "result_count": item.result_count,
                "result_fingerprint": item.result_fingerprint[:16],
                "observed_at": item.created_at,
            }
            for item in recent
        ],
        "disclosure": ["search equality", "result count", "access-set equality", "timing", "update volume"],
    }


@router.get("/compromise-view")
def compromise_view(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    entries = db.scalars(select(JournalEntry).where(JournalEntry.user_id == user.id).limit(20)).all()
    tokens = db.execute(
        select(SearchIndex.token, func.count(SearchIndex.entry_id))
        .where(SearchIndex.user_id == user.id)
        .group_by(SearchIndex.token)
        .limit(30)
    ).all()
    return {
        "stored_entries": [
            {
                "opaque_id": entry.id,
                "ciphertext_prefix": entry.ciphertext[:48],
                "nonce": entry.nonce,
                "ciphertext_bytes": entry.ciphertext_bytes,
                "algorithm": entry.algorithm,
            }
            for entry in entries
        ],
        "index_tokens": [{"token_prefix": token[:20], "document_count": count} for token, count in tokens],
        "server_does_not_have": ["master password", "encryption key", "search key", "plaintext entries", "plaintext keywords"],
    }


@router.get("/audit")
def audit(user: User = Depends(get_current_user)) -> dict:
    settings = get_settings()
    return {
        "environment": settings.environment,
        "cookie_secure": settings.session_cookie_secure,
        "cors_origins": settings.cors_origins,
        "security_headers": True,
        "database_parameterization": "SQLAlchemy bound parameters",
        "threat_model": "honest-but-curious storage server plus limited malicious tampering",
    }

