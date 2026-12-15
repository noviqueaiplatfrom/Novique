"""AI Explainer Engine — turns a raw item into structured explainer fields.

Primary path: Anthropic Messages API with structured outputs (Pydantic schema)
on `claude-opus-4-8`. If no ANTHROPIC_API_KEY is configured, we fall back to a
deterministic heuristic so the whole pipeline still runs end-to-end for a demo.
"""
from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, Field

from app.config import settings
from app.ingestion.crawler import RawItem


class Explainer(BaseModel):
    """Structured output schema returned by the model (and the fallback)."""
    summary_30s: str = Field(description="A crisp 1-2 sentence, 30-second summary.")
    key_takeaways: list[str] = Field(description="2-4 bullet takeaways.")
    why_it_matters: str = Field(description="Why this matters for the AI field.")
    who_is_impacted: str = Field(description="Who is most affected (devs, founders, etc.).")
    what_changed: str = Field(description="What is new or different here compared with the prior state of the art / prior practice, based only on what the source text says.")
    what_to_watch: str = Field(description="What to watch next as a result.")
    topics: list[str] = Field(description="3-6 short topic tags, e.g. 'LLMs', 'Funding'.")
    sentiment: Literal["positive", "neutral", "negative"]


_SYSTEM = (
    "You are the analyst engine for Novique, a real-time AI intelligence "
    "platform. Given an AI news item or research paper, produce a tight, factual "
    "explainer. Answer: what happened, why it matters, who is impacted, what "
    "changed compared with the prior state of the art or prior practice, and what "
    "to watch next. For research papers (an abstract is provided), explain the "
    "contribution in plain English first, then note the technical significance. "
    "Be concise and concrete. Do not speculate beyond the given text; if details "
    "are unknown, say what a reader should look for. If the source text gives no "
    "basis for what changed, say that this is a new development rather than "
    "inventing a comparison."
)


# Whole-word patterns. Plain substring matching tagged "fundamental" as Funding,
# "provide" as Developer Tools and "research" as Knowledge & RAG.
_TOPIC_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(p, re.I), label)
    for p, label in [
        (r"\b(?:agents?|agentic|multi-agent|mcp|model context protocol|tool[- ](?:use|calls?|calling)|function[- ]calling)\b", "Agents"),
        (r"\b(?:llms?|(?:large )?language models?|fine-tun\w*|quantiz\w*|gguf|inference|transformers?|open[- ]weights?|foundation models?|reasoning models?|chatbots?)\b", "LLMs"),
        (r"\b(?:funding|fundrais\w*|series [a-f]|seed round|pre-seed|valuations?|ipo|acqui(?:re[sd]?|ring|sitions?)|investors?|venture capital)\b"
         r"|\brais(?:es|ed|ing) (?:a |an )?(?:new )?(?:\$|us\$|€|£) ?\d", "Funding"),
        (r"\b(?:robots?|robotic\w*|embodied|drones?|humanoids?|actuators?|lidar|self-driving|autonomous (?:driving|vehicles?))\b", "Robotics"),
        (r"\b(?:voice|audio|speech|tts|text-to-speech|whisper|asr)\b", "Voice AI"),
        (r"\b(?:coding|code|codebases?|cursor|copilot|ides?|developer tools?|dev ?tools?|github|pair programming|programming|software engineering|vs ?code)\b", "Developer Tools"),
        (r"\b(?:hiring|hires?|jobs?|recruit\w*|careers?|resumes?|talent|workforce|salar(?:y|ies)|layoffs?)\b", "Hiring"),
        (r"\b(?:safety|alignment|jailbreak\w*|bias(?:es|ed)?|ethic\w*|regulat\w*|governance|guardrails?|red[- ]teaming|misuse|deepfakes?|ai act)\b", "AI Safety"),
        (r"\b(?:images?|video|vision|visual|diffusion|text-to-(?:image|video)|sora|midjourney|generative media)\b", "Generative Media"),
        (r"\b(?:retrieval|rag|embeddings?|vector (?:search|databases?|stores?)|knowledge graphs?|semantic search|search engines?|re-?rank\w*)\b", "Knowledge & RAG"),
    ]
]


def detect_topics(text: str, kind: str) -> list[str]:
    detected = [label for rx, label in _TOPIC_PATTERNS if rx.search(text)]
    return detected[:6] or (["Research"] if kind == "paper" else ["AI"])


_WHO: dict[str, str] = {
    "Agents": "Software teams building automation workflows, product managers evaluating AI-native pipelines, and enterprises reducing manual processes.",
    "LLMs": "ML engineers selecting models for production, startups weighing build-vs-buy decisions, and researchers tracking capability improvements.",
    "Funding": "Founders benchmarking their own positioning, investors tracking deal flow, and engineers monitoring acquisition targets.",
    "Robotics": "Hardware engineers, supply-chain operators, and research labs working on embodied AI.",
    "Voice AI": "Product teams building conversational interfaces, call-center operators, and accessibility-tool developers.",
    "Developer Tools": "Software engineers adopting AI-assisted workflows, engineering managers setting team tooling standards, and technical recruiters updating evaluation criteria.",
    "Hiring": "Software engineers, technical recruiters, and engineering managers navigating AI-augmented hiring expectations.",
    "AI Safety": "Policy teams, AI researchers, legal counsel at AI companies, and regulators drafting AI governance frameworks.",
    "Generative Media": "Creative teams, media companies, content platforms, and IP lawyers tracking synthetic media.",
    "Knowledge & RAG": "Enterprise AI teams building internal search, data engineers, and product teams shipping knowledge assistants.",
}

_CHANGED: dict[str, str] = {
    "Agents": "Agent frameworks are moving from single-tool demos toward standardized, multi-step, multi-tool workflows.",
    "LLMs": "New capability or efficiency gains versus the previous generation of models in this class.",
    "Funding": "A new capital event that shifts the competitive or valuation baseline for this company/segment.",
    "Robotics": "A new hardware or software capability that moves embodied systems closer to real-world deployment.",
    "Voice AI": "Latency, naturalness, or pricing has moved versus the prior generation of voice systems.",
    "Developer Tools": "AI-assisted workflows are shifting from optional add-ons toward default parts of the developer toolchain.",
    "Hiring": "AI fluency is shifting from a nice-to-have to an explicit hiring/evaluation criterion.",
    "AI Safety": "A new proposal, incident, or requirement shifts what companies are expected to do versus prior practice.",
    "Generative Media": "Generation quality or accessibility has moved versus the prior generation of tools.",
    "Knowledge & RAG": "Retrieval or grounding techniques are improving versus prior approaches to this problem.",
}

_WATCH: dict[str, str] = {
    "Agents": "Emerging MCP integrations, standardization proposals, and enterprise pilots measuring agent error rates.",
    "LLMs": "Follow-up benchmarks, downstream fine-tune results, and hardware cost curves as newer models ship.",
    "Funding": "Follow-on rounds, product announcements, and whether the acquired team ships under the new parent.",
    "Robotics": "Hardware cost-per-unit trends, VLA model transfer results, and pilot deployments in logistics.",
    "Voice AI": "Latency improvements, real-time API pricing changes, and regulatory stances on synthetic voice.",
    "Developer Tools": "Adoption rates in open job postings, changes to interview rubrics at large tech companies, and competing tool benchmarks.",
    "Hiring": "How major employers update job descriptions, new AI screening tools, and survey data on tool adoption among engineers.",
    "AI Safety": "Regulatory timelines, company responses to new requirements, and independent audit results.",
    "Generative Media": "Platform content policies, watermarking standards, and litigation outcomes on synthetic content.",
    "Knowledge & RAG": "Retrieval accuracy benchmarks, enterprise adoption case studies, and open-source retrieval framework updates.",
}


def _heuristic(item: RawItem, domain: str) -> Explainer:
    """Key-free fallback: derives context from title+content instead of hardcoded strings."""
    blurb = (item.content[:240] + "...") if item.content and len(item.content) > 60 else f"{item.title}."

    if item.content and len(item.content) > 120:
        first_sentence = item.content[:300].split(". ")[0].strip()
        why = (first_sentence + ".") if len(first_sentence) > 40 else blurb
    else:
        why = f"{item.title}."

    # Tag from the title and the lead only (the same text that gets stored), so
    # refresh_heuristic_fields can re-derive identical tags later.
    detected = detect_topics(f"{item.title} {blurb} {why}", item.kind)
    primary = detected[0]

    return Explainer(
        summary_30s=blurb,
        key_takeaways=[item.title, f"Source: {domain or item.source}"],
        why_it_matters=why,
        who_is_impacted=_WHO.get(primary, "Engineers, product teams, and researchers tracking AI developments."),
        what_changed=_CHANGED.get(primary, "A new development in this area; no direct prior-state comparison is available from the source."),
        what_to_watch=_WATCH.get(primary, "Follow-up coverage, related announcements, and technical deep-dives."),
        topics=detected,
        sentiment="neutral",
    )


def refresh_heuristic_fields(article) -> bool:
    """Re-derive topics and the topic-based explainer lines of a heuristic
    article with the current rules. Returns True if anything changed."""
    detected = detect_topics(f"{article.title} {article.summary_30s or ''} {article.why_it_matters or ''}", article.kind)
    if detected == (article.topics or []):
        return False
    primary = detected[0]
    article.topics = detected
    article.who_is_impacted = _WHO.get(primary, "Engineers, product teams, and researchers tracking AI developments.")
    article.what_changed = _CHANGED.get(primary, "A new development in this area; no direct prior-state comparison is available from the source.")
    article.what_to_watch = _WATCH.get(primary, "Follow-up coverage, related announcements, and technical deep-dives.")
    return True


def summarize(item: RawItem, domain: str) -> tuple[Explainer, str]:
    """Return (explainer, summarized_by). `summarized_by` is the model id or 'heuristic'."""
    if not settings.anthropic_api_key:
        return _heuristic(item, domain), "heuristic"

    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    kind_label = "Research paper" if item.kind == "paper" else "News item"
    abstract = f"Abstract: {item.content[:1500]}\n" if item.content else ""
    prompt = (
        f"Type: {kind_label}\n"
        f"Title: {item.title}\n"
        f"Source: {item.source}\n"
        f"Domain: {domain}\n"
        f"URL: {item.url}\n"
        f"{abstract}\n"
        "Produce the structured explainer."
    )
    try:
        resp = client.messages.parse(
            model=settings.ai_model,
            max_tokens=1024,
            thinking={"type": "adaptive"},
            system=_SYSTEM,
            messages=[{"role": "user", "content": prompt}],
            output_format=Explainer,
        )
        parsed = resp.parsed_output
        if parsed is None:  # refusal or unparseable
            return _heuristic(item, domain), "heuristic"
        return parsed, settings.ai_model
    except Exception:
        # Network / rate-limit / parse failure — keep the pipeline moving.
        return _heuristic(item, domain), "heuristic"
