"""Trending-model auto-detection from the live article feed.

Scans recent article titles/summaries for known AI-model name patterns and
tracks mention volume. A name crossing the mention threshold within the last
30 days and not already tracked gets auto-added as a trending model — this
supplements (doesn't replace) the hand-curated baseline index in the frontend.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AIModel, Article

# Expandable: each pattern should match a specific model name/family, not a
# generic word, so mention counts stay meaningful.
MODEL_PATTERNS: list[tuple[str, str]] = [
    (r"\bGPT-6(\.\d)?( (Luna|Sol|Astra))?\b", "OpenAI"),
    (r"\bGPT-5(\.\d)?( (Luna|Terra|Sol)|-Codex)?\b", "OpenAI"),
    (r"\bClaude (Fable|Mythos|Opus|Sonnet|Haiku) ?[45](\.\d)?\b", "Anthropic"),
    (r"\bGemini ?4( (Argon|Carbon|Hydrogen|Neon))?\b", "Google DeepMind"),
    (r"\bGemini ?3(\.\d)?( Pro| Flash(-Lite)?| Ultra)?\b", "Google DeepMind"),
    (r"\bMuse Spark\b", "Meta AI"),
    (r"\bLlama ?4( (Maverick|Scout|Behemoth))?\b", "Meta AI"),
    (r"\bGrok ?[45](\.\d)?\b", "xAI"),
    (r"\bMistral (Large|Medium|Small) ?[34](\.\d)?\b", "Mistral AI"),
    (r"\bQwen ?[34](\.\d)?\b", "Alibaba"),
    (r"\bDeepSeek[- ]?(V4(\.\d)?(-(Pro|Flash))?|R[12])\b", "DeepSeek AI"),
    (r"\b(?-i:Command A)(\+| Reasoning| Vision| Translate)?(?![\w+])", "Cohere"),
    (r"\bPhi-4(-[a-z0-9]+)*\b", "Microsoft AI"),
    (r"\bNemotron ?3(\.5)?( (Nano|Super|Ultra|Lightning)( Omni)?)?\b", "NVIDIA"),
    (r"\b(?-i:Composer 2)\b", "Cursor"),
    (r"\bKimi K2(\.\d)?\b", "Moonshot AI"),
]

# Case-insensitive, except the (?-i:...) names that are also ordinary English.
_COMPILED = [(re.compile(pat, re.IGNORECASE), maker) for pat, maker in MODEL_PATTERNS]

MENTION_THRESHOLD = 2  # distinct articles within 30d before we call it "trending"


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def discover_trending_models(db: Session) -> dict:
    # published_at is timezone-aware; a naive now() makes the 7-day comparison below raise.
    now = datetime.now(timezone.utc)
    window_30d = now - timedelta(days=30)
    window_7d = now - timedelta(days=7)

    articles = list(
        db.scalars(select(Article).where(Article.published_at >= window_30d))
    )

    # name -> {"maker": str, "mentions_30d": set[int], "mentions_7d": set[int], "blurb": str, "topics": set}
    found: dict[str, dict] = {}
    for a in articles:
        haystack = f"{a.title} {a.summary_30s or ''}"
        for pattern, maker in _COMPILED:
            m = pattern.search(haystack)
            if not m:
                continue
            name = re.sub(r"\s+", " ", m.group(0)).strip()
            # Same model in different casing ("gpt-6.3" vs "GPT-6.3") is one entry;
            # keep the first spelling that isn't all lowercase for display.
            key = _slugify(name)
            entry = found.setdefault(
                key, {"name": name, "maker": maker, "mentions_30d": set(), "mentions_7d": set(), "blurb": a.summary_30s or a.title, "topics": set()}
            )
            if entry["name"].islower() and not name.islower():
                entry["name"] = name
            entry["mentions_30d"].add(a.id)
            if a.published_at >= window_7d:
                entry["mentions_7d"].add(a.id)
            if a.topics:
                entry["topics"].update(a.topics)

    created, updated = 0, 0
    for slug, info in found.items():
        if len(info["mentions_30d"]) < MENTION_THRESHOLD:
            continue
        name = info["name"]
        row = db.scalar(select(AIModel).where(AIModel.slug == slug))
        if row is None:
            row = AIModel(
                slug=slug,
                name=name,
                maker=info["maker"],
                blurb=info["blurb"][:500],
                topics=sorted(info["topics"]),
                mention_count_7d=len(info["mentions_7d"]),
                mention_count_30d=len(info["mentions_30d"]),
                is_trending=True,
                first_seen_at=now,
                last_seen_at=now,
            )
            db.add(row)
            created += 1
        else:
            row.mention_count_7d = len(info["mentions_7d"])
            row.mention_count_30d = len(info["mentions_30d"])
            row.last_seen_at = now
            updated += 1

    db.commit()
    return {"scanned_articles": len(articles), "created": created, "updated": updated}
