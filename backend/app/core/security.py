import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models import SessionRecord, User


settings = get_settings()
password_hasher = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=1, hash_len=32, salt_len=16)


def token_digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def hash_auth_verifier(value: str) -> str:
    return password_hasher.hash(value)


def verify_auth_verifier(stored: str, supplied: str) -> bool:
    try:
        return password_hasher.verify(stored, supplied)
    except VerifyMismatchError:
        return False


def new_session(db: Session, user: User, request: Request) -> tuple[str, str, SessionRecord]:
    raw_session = secrets.token_urlsafe(32)
    raw_csrf = secrets.token_urlsafe(24)
    record = SessionRecord(
        user_id=user.id,
        token_hash=token_digest(raw_session),
        csrf_hash=token_digest(raw_csrf),
        expires_at=datetime.now(UTC) + timedelta(hours=settings.session_ttl_hours),
        user_agent_hash=token_digest(request.headers.get("user-agent", ""))[:24],
    )
    db.add(record)
    db.flush()
    return raw_session, raw_csrf, record


def get_current_session(
    cj_session: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> SessionRecord:
    if not cj_session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    record = db.scalar(
        select(SessionRecord).where(
            SessionRecord.token_hash == token_digest(cj_session),
            SessionRecord.revoked_at.is_(None),
        )
    )
    expires_at = record.expires_at.replace(tzinfo=UTC) if record and record.expires_at.tzinfo is None else (record.expires_at if record else None)
    if not record or not expires_at or expires_at <= datetime.now(UTC):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")
    return record


def require_csrf(
    session: SessionRecord = Depends(get_current_session),
    x_csrf_token: str | None = Header(default=None),
) -> SessionRecord:
    if not x_csrf_token or not secrets.compare_digest(session.csrf_hash, token_digest(x_csrf_token)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="CSRF validation failed")
    return session


def get_current_user(
    session: SessionRecord = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> User:
    user = db.get(User, session.user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account unavailable")
    return user

