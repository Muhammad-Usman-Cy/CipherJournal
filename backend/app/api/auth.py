from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limit_auth
from app.core.security import (
    get_current_session,
    hash_auth_verifier,
    new_session,
    verify_auth_verifier,
)
from app.models import AuditEvent, SessionRecord, User
from app.schemas import BootstrapRequest, KdfMetadata, LoginRequest, RegisterRequest, SessionResponse


router = APIRouter(prefix="/auth", tags=["authentication"])
settings = get_settings()


def set_session_cookies(response: Response, session_token: str, csrf_token: str) -> None:
    common = dict(secure=settings.session_cookie_secure, samesite=settings.session_cookie_samesite, max_age=settings.session_ttl_hours * 3600, path="/")
    response.set_cookie("cj_session", session_token, httponly=True, **common)
    response.set_cookie("cj_csrf", csrf_token, httponly=False, **common)


def kdf_for(user: User) -> KdfMetadata:
    return KdfMetadata(
        salt=user.kdf_salt,
        memory_kib=user.kdf_memory_kib,
        iterations=user.kdf_iterations,
        parallelism=user.kdf_parallelism,
        key_version=user.key_version,
    )


@router.post("/bootstrap", response_model=KdfMetadata)
def bootstrap(payload: BootstrapRequest, request: Request, db: Session = Depends(get_db)) -> KdfMetadata:
    rate_limit_auth(request)
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    return kdf_for(user)


@router.post("/register", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> SessionResponse:
    rate_limit_auth(request)
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Account already exists")
    user = User(
        email=email,
        auth_verifier_hash=hash_auth_verifier(payload.auth_verifier),
        kdf_salt=payload.kdf.salt,
        kdf_memory_kib=payload.kdf.memory_kib,
        kdf_iterations=payload.kdf.iterations,
        kdf_parallelism=payload.kdf.parallelism,
        key_version=payload.kdf.key_version,
    )
    db.add(user)
    db.flush()
    session_token, csrf_token, _ = new_session(db, user, request)
    db.add(AuditEvent(user_id=user.id, action="account.register"))
    db.commit()
    set_session_cookies(response, session_token, csrf_token)
    return SessionResponse(email=user.email, csrf_token=csrf_token, kdf=kdf_for(user))


@router.post("/login", response_model=SessionResponse)
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> SessionResponse:
    rate_limit_auth(request)
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_auth_verifier(user.auth_verifier_hash, payload.auth_verifier):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    session_token, csrf_token, _ = new_session(db, user, request)
    db.add(AuditEvent(user_id=user.id, action="account.login"))
    db.commit()
    set_session_cookies(response, session_token, csrf_token)
    return SessionResponse(email=user.email, csrf_token=csrf_token, kdf=kdf_for(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response, session: SessionRecord = Depends(get_current_session), db: Session = Depends(get_db)) -> Response:
    session.revoked_at = datetime.now(UTC)
    db.add(AuditEvent(user_id=session.user_id, action="account.logout"))
    db.commit()
    response.delete_cookie("cj_session", path="/")
    response.delete_cookie("cj_csrf", path="/")
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/session", response_model=SessionResponse)
def session_status(session: SessionRecord = Depends(get_current_session), db: Session = Depends(get_db)) -> SessionResponse:
    user = db.get(User, session.user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account unavailable")
    return SessionResponse(email=user.email, csrf_token="cookie", kdf=kdf_for(user))

