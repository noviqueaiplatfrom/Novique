"""Feed + ingest routes."""
from __future__ import annotations

from datetime import datetime, time, timedelta, timezone
from enum import Enum

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.jobs import run_job
from app.models import Article
from app.schemas import ArticleOut, IngestResult, StatsOut, TimelineDayOut

router = APIRouter(prefix="/api", tags=["feed"])


class Sort(str, Enum):
    impact = "impact"
    trend = "trend"
    recent = "recent"


class Kind(str, Enum):
    news = "news"
    paper = "paper"


@router.get("/feed", response_model=list[ArticleOut])
def get_feed(
    sort: Sort = Sort.impact,
    kind: Kind | None = Query(None, description="Filter to news or research papers."),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Personalized-feed precursor: the corpus ranked by a chosen signal.

    `kind=paper` powers the Research Hub view; omitting `kind` returns the mixed
    feed. The recommendation engine (reading history, interests) layers on top of
    this in the Personalized Feed module.
    """
    order = {
        Sort.impact: Article.impact_score.desc(),
        Sort.trend: Article.trend_score.desc(),
        Sort.recent: Article.published_at.desc(),
    }[sort]
    stmt = select(Article)
    if kind is not None:
        stmt = stmt.where(Article.kind == kind.value)
    rows = db.scalars(stmt.order_by(order).limit(limit)).all()
    return rows


@router.get("/search", response_model=list[ArticleOut])
def search_articles(
    q: str = Query(..., min_length=2, max_length=200),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Full-corpus search — unlike the client-side text filter on /intelligence,
    which only matches within whatever page of /feed is currently loaded, this
    searches every ingested article regardless of age or current feed sort."""
    needle = f"%{q.strip()}%"
    stmt = (
        select(Article)
        .where(
            or_(
                Article.title.ilike(needle),
                Article.summary_30s.ilike(needle),
                Article.source.ilike(needle),
                cast(Article.topics, String).ilike(needle),
            )
        )
        .order_by(Article.published_at.desc())
        .limit(limit)
    )
    return db.scalars(stmt).all()


@router.get("/timeline", response_model=list[TimelineDayOut])
def get_timeline(
    days: int = Query(5, ge=1, le=14),
    tz_offset_minutes: int = Query(0, ge=-720, le=840, description="Viewer's UTC offset, so days match their calendar."),
    db: Session = Depends(get_db),
):
    """Top story and story count for each of the last `days` days, oldest first."""
    offset = timedelta(minutes=tz_offset_minutes)
    today = (datetime.now(timezone.utc) + offset).date()
    out: list[TimelineDayOut] = []
    for back in range(days - 1, -1, -1):
        day = today - timedelta(days=back)
        start = datetime.combine(day, time.min, tzinfo=timezone.utc) - offset
        in_day = (Article.published_at >= start, Article.published_at < start + timedelta(days=1))
        count = db.scalar(select(func.count(Article.id)).where(*in_day)) or 0
        top = db.scalars(select(Article).where(*in_day).order_by(Article.impact_score.desc()).limit(1)).first()
        out.append(TimelineDayOut(date=day, count=count, top=top))
    return out


@router.get("/stats", response_model=StatsOut)
def get_stats(db: Session = Depends(get_db)):
    """Live corpus counters for homepage trust indicators."""
    total_articles = db.scalar(select(func.count(Article.id))) or 0
    total_sources = db.scalar(select(func.count(func.distinct(Article.source)))) or 0
    total_papers = db.scalar(select(func.count(Article.id)).where(Article.kind == "paper")) or 0
    return StatsOut(
        total_articles=total_articles,
        total_sources=total_sources,
        total_papers=total_papers,
    )


@router.post("/ingest", response_model=IngestResult)
def ingest(x_ingest_secret: str | None = Header(default=None)):
    """Trigger one news ingestion cycle on demand.

    Not used by the scheduler (app/scheduler.py runs jobs itself) — this is
    purely a manual/admin trigger, so it must not be reachable by the public.
    Requires INGEST_SECRET to be configured. Goes through run_job, so it is
    locked against a concurrent scheduled run and recorded in ingest_runs.
    """
    if not settings.ingest_secret or x_ingest_secret != settings.ingest_secret:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    result = run_job("news")
    if result.get("skipped"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A news cycle is already running.")
    if result.get("error"):
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=result["error"])
    return IngestResult(
        fetched=result.get("fetched", 0),
        cleaned=result.get("cleaned", 0),
        created=result.get("created", 0),
        updated=result.get("updated", 0),
    )
