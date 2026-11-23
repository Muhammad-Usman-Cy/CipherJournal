from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_csrf
from app.models import AuditEvent, JournalEntry, SessionRecord, User
from app.schemas import EntryResponse, EntryWrite
from app.services import write_entry


router = APIRouter(prefix="/journal", tags=["journal"])


def serialize(entry: JournalEntry) -> EntryResponse:
    return EntryResponse.model_validate(entry, from_attributes=True)


@router.get("", response_model=list[EntryResponse])
def list_entries(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[EntryResponse]:
    entries = db.scalars(select(JournalEntry).where(JournalEntry.user_id == user.id).order_by(JournalEntry.updated_at.desc())).all()
    return [serialize(entry) for entry in entries]


@router.get("/{entry_id}", response_model=EntryResponse)
def get_entry(entry_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> EntryResponse:
    entry = db.get(JournalEntry, entry_id)
    if not entry or entry.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")
    return serialize(entry)


@router.post("", response_model=EntryResponse, status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: EntryWrite,
    _: SessionRecord = Depends(require_csrf),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EntryResponse:
    if db.get(JournalEntry, payload.id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Entry already exists")
    entry = write_entry(db, user, payload)
    db.commit()
    db.refresh(entry)
    return serialize(entry)


@router.put("/{entry_id}", response_model=EntryResponse)
def update_entry(
    entry_id: str,
    payload: EntryWrite,
    _: SessionRecord = Depends(require_csrf),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EntryResponse:
    if entry_id != payload.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Identifier mismatch")
    current = db.get(JournalEntry, entry_id)
    if not current or current.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")
    entry = write_entry(db, user, payload)
    db.commit()
    db.refresh(entry)
    return serialize(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(
    entry_id: str,
    _: SessionRecord = Depends(require_csrf),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    entry = db.get(JournalEntry, entry_id)
    if not entry or entry.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")
    db.add(AuditEvent(user_id=user.id, action="entry.delete", subject_id=entry.id))
    db.delete(entry)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/rebuild-index", status_code=status.HTTP_204_NO_CONTENT)
def rebuild_index(
    index_map: dict[str, list[str]],
    _: SessionRecord = Depends(require_csrf),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    from app.models import SearchIndex

    owned = set(db.scalars(select(JournalEntry.id).where(JournalEntry.user_id == user.id)))
    if set(index_map) != owned:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Index map must cover every owned entry")
    db.execute(delete(SearchIndex).where(SearchIndex.user_id == user.id))
    for entry_id, tokens in index_map.items():
        if len(tokens) != len(set(tokens)) or any(len(token) != 64 for token in tokens):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid token set")
        db.add_all(SearchIndex(user_id=user.id, entry_id=entry_id, token=token) for token in tokens)
    db.add(AuditEvent(user_id=user.id, action="index.rebuild"))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

