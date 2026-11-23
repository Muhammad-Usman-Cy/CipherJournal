import base64
import hashlib
import time

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import AuditEvent, JournalEntry, SearchIndex, SearchObservation, User
from app.schemas import EntryWrite


def decoded_size(value: str) -> int:
    return len(base64.urlsafe_b64decode(value + "=" * (-len(value) % 4)))


def write_entry(db: Session, user: User, payload: EntryWrite) -> JournalEntry:
    entry = db.get(JournalEntry, payload.id)
    if entry and entry.user_id != user.id:
        raise PermissionError("entry identifier already exists")
    if not entry:
        entry = JournalEntry(id=payload.id, user_id=user.id)
        db.add(entry)
    entry.ciphertext = payload.ciphertext
    entry.nonce = payload.nonce
    entry.algorithm = payload.algorithm
    entry.crypto_version = payload.crypto_version
    entry.key_version = payload.key_version
    entry.ciphertext_bytes = decoded_size(payload.ciphertext)
    db.flush()
    db.execute(delete(SearchIndex).where(SearchIndex.user_id == user.id, SearchIndex.entry_id == entry.id))
    db.add_all(SearchIndex(user_id=user.id, entry_id=entry.id, token=token) for token in payload.index_tokens)
    db.add(AuditEvent(user_id=user.id, action="entry.upsert", subject_id=entry.id))
    return entry


def execute_search(db: Session, user: User, token: str) -> tuple[list[JournalEntry], float, SearchObservation]:
    start = time.perf_counter()
    entries = list(
        db.scalars(
            select(JournalEntry)
            .join(SearchIndex, SearchIndex.entry_id == JournalEntry.id)
            .where(SearchIndex.user_id == user.id, SearchIndex.token == token)
            .order_by(JournalEntry.updated_at.desc())
        )
    )
    elapsed_ms = (time.perf_counter() - start) * 1000
    fingerprint = hashlib.sha256("|".join(sorted(entry.id for entry in entries)).encode()).hexdigest()
    observation = SearchObservation(
        user_id=user.id,
        token=token,
        result_count=len(entries),
        result_fingerprint=fingerprint,
        server_time_ms=max(0, round(elapsed_ms)),
    )
    db.add(observation)
    db.flush()
    return entries, elapsed_ms, observation


def dashboard_metrics(db: Session, user: User) -> dict[str, int]:
    entry_count = db.scalar(select(func.count()).select_from(JournalEntry).where(JournalEntry.user_id == user.id)) or 0
    token_count = db.scalar(select(func.count(func.distinct(SearchIndex.token))).where(SearchIndex.user_id == user.id)) or 0
    search_count = db.scalar(select(func.count()).select_from(SearchObservation).where(SearchObservation.user_id == user.id)) or 0
    storage_bytes = db.scalar(select(func.sum(JournalEntry.ciphertext_bytes)).where(JournalEntry.user_id == user.id)) or 0
    return {"entry_count": entry_count, "token_count": token_count, "search_count": search_count, "storage_bytes": storage_bytes}

