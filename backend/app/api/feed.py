"""Feed + ingest routes."""
from __future__ import annotations

import re
from datetime import datetime, time, timedelta, timezone
from enum import Enum

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.jobs import run_job
from app.models import Article
from app.schemas import (
    ActivityOut,
    ArticleOut,
    IngestResult,
    MentionOut,
    ResearchSnapshotOut,
    StatsOut,
    TimelineDayOut,
    TopicActivityOut,
)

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
    days: int | None = Query(None, ge=1, le=365, description="Only items published in the last N days. Impact sort defaults to 7."),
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
    # Impact doesn't decay with age, so without a window the top of the list
    # would freeze on whatever scored highest months ago.
    if days is None and sort == Sort.impact:
        days = 7
    if days is not None:
        stmt = stmt.where(Article.published_at >= datetime.now(timezone.utc) - timedelta(days=days))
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


_FUNDING = re.compile(r"\b(raises|raised|funding round|series [a-f]\b|seed round|valuation|valued at)", re.I)
_ACQUISITION = re.compile(r"\b(acquires|acquired|acquisition|to acquire|merger|buys)\b", re.I)
_LAUNCH = re.compile(r"\b(launch(es|ed)?|releases?|released|unveil(s|ed)?|introduc(es|ed|ing)|announc(es|ed))\b", re.I)


@router.get("/activity", response_model=ActivityOut)
def get_activity(days: int = Query(7, ge=1, le=30), db: Session = Depends(get_db)):
    """Category counts for the last `days` days, plus per-topic counts against the
    `days` before that, so the UI can show what's rising and cooling."""
    from app.ingestion.model_discovery import _COMPILED as MODEL_PATTERNS

    now = datetime.now(timezone.utc)
    start, prev_start = now - timedelta(days=days), now - timedelta(days=2 * days)
    rows = db.execute(
        select(Article.kind, Article.title, Article.summary_30s, Article.topics, Article.published_at).where(
            Article.published_at >= prev_start, Article.published_at <= now
        )
    ).all()

    def aware(d: datetime) -> datetime:
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)

    current = [r for r in rows if aware(r.published_at) >= start]
    topic_now: dict[str, int] = {}
    topic_prev: dict[str, int] = {}
    for r in rows:
        bucket = topic_now if aware(r.published_at) >= start else topic_prev
        for t in r.topics or []:
            bucket[t] = bucket.get(t, 0) + 1

    def text(r) -> str:
        return f"{r.title} {r.summary_30s or ''}"

    news = [r for r in current if r.kind == "news"]
    return ActivityOut(
        days=days,
        total=len(current),
        papers=sum(1 for r in current if r.kind == "paper"),
        model_mentions=sum(1 for r in current if any(p.search(text(r)) for p, _ in MODEL_PATTERNS)),
        funding=sum(1 for r in news if _FUNDING.search(text(r))),
        acquisitions=sum(1 for r in news if _ACQUISITION.search(text(r))),
        launches=sum(1 for r in news if _LAUNCH.search(r.title)),
        topics=sorted(
            (TopicActivityOut(topic=t, count=topic_now.get(t, 0), previous=topic_prev.get(t, 0)) for t in set(topic_now) | set(topic_prev)),
            key=lambda x: (-x.count, x.topic),
        ),
    )


_BREAKTHROUGH = re.compile(
    r"state[- ]of[- ]the[- ]art|\bsota\b|\boutperform\w*|\bsurpass\w*|\bnew record|\bbreakthrough|\bfirst (?:to|ever)\b", re.I
)
# Case-sensitive so "meta-learning" and "apple" the fruit don't count.
_INDUSTRY = re.compile(
    r"\b(?:Google|DeepMind|OpenAI|Anthropic|Microsoft|NVIDIA|Nvidia|Apple|Amazon|AWS|IBM|Alibaba|Tencent|Baidu|ByteDance"
    r"|Huawei|Samsung|Mistral|DeepSeek|Hugging Face|Salesforce|Adobe|Intel|Qualcomm|xAI|Cohere)\b|\bMeta\b(?!-)"
)
_BENCHMARK = re.compile(r"\bbenchmark\w*|\bleaderboard", re.I)
HIGH_IMPACT = 45.0


def _aware(d: datetime) -> datetime:
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def _covers(db: Session, since: datetime) -> bool:
    """Whether ingestion was already running at `since`, i.e. counts from then are complete."""
    first = db.scalar(select(func.min(Article.created_at)))
    return first is not None and _aware(first) <= since


@router.get("/research/snapshot", response_model=ResearchSnapshotOut)
def research_snapshot(days: int = Query(7, ge=1, le=30), db: Session = Depends(get_db)):
    """Counts over the papers tracked in the last `days` days, plus their topics
    against the period before."""
    now = datetime.now(timezone.utc)
    start, prev_start = now - timedelta(days=days), now - timedelta(days=2 * days)
    rows = db.execute(
        select(Article.title, Article.summary_30s, Article.why_it_matters, Article.abstract, Article.topics, Article.impact_score, Article.published_at).where(
            Article.kind == "paper", Article.published_at >= prev_start, Article.published_at <= now
        )
    ).all()
    current = [r for r in rows if _aware(r.published_at) >= start]
    topic_now: dict[str, int] = {}
    topic_prev: dict[str, int] = {}
    for r in rows:
        bucket = topic_now if _aware(r.published_at) >= start else topic_prev
        for t in r.topics or []:
            bucket[t] = bucket.get(t, 0) + 1

    def text(r) -> str:
        return f"{r.title} {r.abstract or r.summary_30s or ''}"

    return ResearchSnapshotOut(
        days=days,
        papers=len(current),
        breakthroughs=sum(1 for r in current if _BREAKTHROUGH.search(text(r))),
        industry=sum(1 for r in current if _INDUSTRY.search(text(r))),
        high_impact=sum(1 for r in current if (r.impact_score or 0) >= HIGH_IMPACT),
        benchmarks=sum(1 for r in current if _BENCHMARK.search(r.title)),
        topics=sorted(
            (TopicActivityOut(topic=t, count=topic_now.get(t, 0), previous=topic_prev.get(t, 0)) for t in set(topic_now) | set(topic_prev)),
            key=lambda x: (-x.count, x.topic),
        ),
    )


@router.get("/mentions", response_model=list[MentionOut])
def mentions(
    term: list[str] = Query(..., description="Comma-separated phrases per term, e.g. 'mcp,model context protocol'. Up to 12 terms."),
    days: int = Query(7, ge=1, le=30),
    db: Session = Depends(get_db),
):
    """How many tracked stories mention each term in the last `days` days, the
    count for the period before, and the latest few matches."""
    now = datetime.now(timezone.utc)
    start, prev_start = now - timedelta(days=days), now - timedelta(days=2 * days)
    rows = db.execute(
        select(Article.id, Article.title, Article.summary_30s, Article.abstract, Article.published_at).where(
            Article.published_at >= prev_start, Article.published_at <= now
        )
    ).all()
    complete = _covers(db, prev_start)

    out = []
    for t in term[:12]:
        phrases = [p.strip() for p in t.split(",") if p.strip()][:10]
        if not phrases:
            continue
        rx = re.compile(r"(?<!\w)(?:" + "|".join(re.escape(p) for p in phrases) + r")(?!\w)", re.I)
        hits = [r for r in rows if rx.search(f"{r.title} {r.abstract or r.summary_30s or ''}")]
        now_hits = sorted((r for r in hits if _aware(r.published_at) >= start), key=lambda r: _aware(r.published_at), reverse=True)
        latest_ids = [r.id for r in now_hits[:3]]
        by_id = {a.id: a for a in db.scalars(select(Article).where(Article.id.in_(latest_ids)))} if latest_ids else {}
        out.append(
            MentionOut(
                term=t,
                count=len(now_hits),
                previous=len(hits) - len(now_hits) if complete else None,
                latest=[ArticleOut.model_validate(by_id[i]) for i in latest_ids if i in by_id],
            )
        )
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
