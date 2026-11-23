from fastapi import APIRouter, Depends
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import SearchObservation, User
from app.schemas import EntryResponse, SearchRequest, SearchResponse
from app.services import dashboard_metrics, execute_search


router = APIRouter(prefix="/search", tags=["encrypted search"])


@router.post("", response_model=SearchResponse)
def search(payload: SearchRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> SearchResponse:
    entries, elapsed, observation = execute_search(db, user, payload.token)
    db.commit()
    return SearchResponse(
        entries=[EntryResponse.model_validate(entry, from_attributes=True) for entry in entries],
        result_count=len(entries),
        server_time_ms=elapsed,
        observation_id=observation.id,
    )


@router.get("/metrics")
def metrics(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    base = dashboard_metrics(db, user)
    average = db.scalar(select(func.avg(SearchObservation.server_time_ms)).where(SearchObservation.user_id == user.id)) or 0
    base["average_server_search_ms"] = round(float(average), 3)
    return base

