"""Weekly report synthesis — builds a Report row from the last 7 days of articles.

Primary path: Anthropic structured output, same pattern as summarize.py. Falls
back to a deterministic heuristic (built directly from real Article rows) so
the report always refreshes even without an API key.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Article, Report


class Signal(BaseModel):
    title: str
    source: str
    impact: int
    momentum: int
    summary: str
    topic: str


class ModelUpdate(BaseModel):
    name: str
    update: str
    significance: str


class FundingItem(BaseModel):
    company: str
    amount: str
    round: str
    focus: str


class PaperItem(BaseModel):
    title: str
    authors: str
    finding: str


class WeeklyReportContent(BaseModel):
    executive_summary: str = Field(description="3-5 sentence synthesis of the week's AI news.")
    top_signals: list[Signal] = Field(description="Up to 5 highest-impact stories of the week.")
    model_updates: list[ModelUpdate] = Field(description="Notable model releases/updates mentioned this week, if any.")
    funding: list[FundingItem] = Field(description="Funding rounds mentioned this week, if any.")
    papers: list[PaperItem] = Field(description="Notable research papers this week, if any.")
    outlook: list[str] = Field(description="3-5 short bullets on what to watch next week.")


def _fmt(d: datetime, with_year: bool = False) -> str:
    out = f"{d.strftime('%B')} {d.day}"
    return f"{out}, {d.year}" if with_year else out


def _iso_week_slug(d: datetime) -> tuple[str, str, str]:
    year, week, _ = d.isocalendar()
    slug = f"{year}-w{week:02d}"
    week_start = d - timedelta(days=d.isoweekday() - 1)
    week_end = week_start + timedelta(days=6)
    week_of = f"{_fmt(week_start)} – {_fmt(week_end, with_year=True)}"
    title = f"Weekly AI Synthesis — Week {week}, {year}"
    return slug, title, week_of


_FUNDING_RE = re.compile(r"\b(raises|raised|raising|funding round|series [a-f]\b|seed round|valuation|valued at)", re.I)
_AMOUNT_RE = re.compile(r"[$€£]\s?\d+(?:\.\d+)?\s?(?:billion|million|bn|[bmk])\b", re.I)
_ROUND_RE = re.compile(r"\b(series [a-f]|seed|pre-seed)\b", re.I)
_COMPANY_RE = re.compile(r"^(.{2,60}?)\s+(?:raises|raised|lands|secures|closes)\b", re.I)


def _heuristic_content(articles: list[Article]) -> WeeklyReportContent:
    top = sorted(articles, key=lambda a: a.impact_score, reverse=True)[:5]
    signals = [
        Signal(
            title=a.title,
            source=a.source,
            impact=round(a.impact_score),
            momentum=round(a.trend_score),
            summary=a.summary_30s or a.title,
            topic=(a.topics or ["AI"])[0],
        )
        for a in top
    ]

    from app.ingestion.model_discovery import _COMPILED as MODEL_NAME_PATTERNS

    model_updates: list[ModelUpdate] = []
    seen_models: set[str] = set()
    for a in articles:
        text = f"{a.title} {a.summary_30s or ''}"
        match = next((m for p, _ in MODEL_NAME_PATTERNS for m in [p.search(text)] if m), None)
        if not match:
            continue
        name = re.sub(r"\s+", " ", match.group(0)).strip()
        if name.lower() in seen_models:
            continue
        seen_models.add(name.lower())
        model_updates.append(
            ModelUpdate(
                name=name,
                update=a.title,
                significance=a.why_it_matters or a.summary_30s or "Mentioned in this week's tracked coverage.",
            )
        )
        if len(model_updates) == 4:
            break

    funding: list[FundingItem] = []
    for a in articles:
        if a.kind != "news":
            continue
        text = f"{a.title} {a.summary_30s or ''}"
        if not _FUNDING_RE.search(text):
            continue
        amount = _AMOUNT_RE.search(text)
        round_ = _ROUND_RE.search(text)
        company = _COMPANY_RE.match(a.title)
        funding.append(
            FundingItem(
                company=(company.group(1) if company else a.title)[:80],
                amount=amount.group(0) if amount else "Not disclosed",
                round=round_.group(0).title() if round_ else "Not disclosed",
                focus=a.summary_30s or a.title,
            )
        )
        if len(funding) == 4:
            break

    papers = [
        PaperItem(title=a.title, authors=a.author or a.source, finding=a.summary_30s or a.title)
        for a in articles
        if a.kind == "paper"
    ][:4]

    outlook = list(dict.fromkeys(a.what_to_watch for a in top if a.what_to_watch))[:5] or [
        "No standout signals this week — check back as the feed fills in."
    ]

    exec_summary = (
        f"Novique tracked {len(articles)} signals across {len({a.source for a in articles})} sources this week. "
        + (signals[0].summary if signals else "No major developments were detected in this window.")
    )

    return WeeklyReportContent(
        executive_summary=exec_summary,
        top_signals=signals,
        model_updates=model_updates,
        funding=funding,
        papers=papers,
        outlook=outlook,
    )


def _llm_content(articles: list[Article]) -> tuple[WeeklyReportContent, str]:
    if not settings.anthropic_api_key:
        return _heuristic_content(articles), "heuristic"

    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    top = sorted(articles, key=lambda a: a.impact_score, reverse=True)[:25]
    digest = "\n".join(
        f"- [{a.kind}] {a.title} (source: {a.source}, topics: {', '.join(a.topics or [])}, "
        f"impact: {a.impact_score:.0f}, trend: {a.trend_score:.0f})\n"
        f"  {a.summary_30s or ''}"
        for a in top
    )
    prompt = (
        "Here are this week's highest-impact AI news items and papers tracked by Novique:\n\n"
        f"{digest}\n\n"
        "Synthesize this into a weekly report. Only use what is in the items above — do not "
        "invent facts, companies, or figures not present in the source material."
    )
    try:
        resp = client.messages.parse(
            model=settings.ai_model,
            max_tokens=2048,
            thinking={"type": "adaptive"},
            system="You are Novique's weekly synthesis engine, producing a structured AI intelligence report from real tracked items.",
            messages=[{"role": "user", "content": prompt}],
            output_format=WeeklyReportContent,
        )
        parsed = resp.parsed_output
        if parsed is None:
            return _heuristic_content(articles), "heuristic"
        return parsed, settings.ai_model
    except Exception:
        return _heuristic_content(articles), "heuristic"


def _week_start(d: datetime) -> datetime:
    monday = d - timedelta(days=d.isoweekday() - 1)
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)


def generate_weekly_report(db: Session, week_start: datetime | None = None) -> Report:
    """Upsert the report for one ISO week (Monday to Sunday, UTC), built only from
    articles published in that week. Defaults to the current week, so far."""
    now = datetime.now(timezone.utc)
    week_start = week_start or _week_start(now)
    week_end = min(week_start + timedelta(days=7), now)
    articles = list(
        db.scalars(
            select(Article)
            .where(Article.published_at >= week_start, Article.published_at < week_end)
            .order_by(Article.impact_score.desc())
            .limit(100)
        )
    )

    slug, title, week_of = _iso_week_slug(week_start)
    content, generated_by = _llm_content(articles) if articles else (_heuristic_content([]), "heuristic")

    existing = db.scalar(select(Report).where(Report.slug == slug))
    row = existing or Report(slug=slug)
    row.title = title
    row.week_of = week_of
    row.date_label = _fmt(week_end if week_end < week_start + timedelta(days=7) else week_start + timedelta(days=6), with_year=True)
    row.executive_summary = content.executive_summary
    row.top_signals = [s.model_dump() for s in content.top_signals]
    row.model_updates = [m.model_dump() for m in content.model_updates]
    row.funding = [f.model_dump() for f in content.funding]
    row.papers = [p.model_dump() for p in content.papers]
    row.outlook = content.outlook
    row.source_count = len({a.source for a in articles})
    row.signal_count = len(articles)
    row.generated_by = generated_by

    if not existing:
        db.add(row)
    db.commit()
    db.refresh(row)
    return row


def refresh_reports(db: Session) -> Report:
    """Refresh this week's report, and finalize last week's so the archive has
    the complete week even if the current week just started."""
    now = datetime.now(timezone.utc)
    this_week = _week_start(now)
    last_week = this_week - timedelta(days=7)
    last_slug, _, _ = _iso_week_slug(last_week)
    last = db.scalar(select(Report).where(Report.slug == last_slug))
    # Rebuild last week until a run has happened after it ended (date_label is
    # then its Sunday), which also covers it never having been built.
    if last is None or last.date_label != _fmt(last_week + timedelta(days=6), with_year=True):
        generate_weekly_report(db, last_week)
    return generate_weekly_report(db, this_week)
