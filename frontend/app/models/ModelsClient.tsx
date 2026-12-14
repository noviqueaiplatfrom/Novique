"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import Link from "next/link";
import { CURRENT_MODELS, MODELS, type ModelSummary, type PurposeTag } from "@/lib/modelsData";
import { fetchTrendingModels, fetchModelStats, type TrendingModel, type ModelStats } from "@/lib/api";

const PURPOSE_TAGS: PurposeTag[] = [
  "Coding", "Reasoning", "Vision", "Video", "Audio", "Agents", "Writing",
  "Research", "Math", "Enterprise", "Open Source", "Commercial",
  "API Available", "Free", "Multimodal", "Long Context", "Fast", "Cheap",
];

const LOGO_STYLES: Record<ModelSummary["logoColor"], string> = {
  accent: "bg-accent/10 border-accent/25 text-accent",
  teal: "bg-tealAccent/10 border-tealAccent/25 text-tealAccent",
  gold: "bg-goldAccent/10 border-goldAccent/25 text-goldAccent",
};

interface UseCase {
  id: string;
  label: string;
  score: (m: ModelSummary) => number;
  driver: string;
}

const USE_CASES: UseCase[] = [
  { id: "coding", label: "Coding assistant", score: (m) => m.scores.coding, driver: "coding" },
  { id: "support", label: "Customer support", score: (m) => (m.scores.speed + m.scores.creativity) / 2, driver: "speed & conversational fit" },
  { id: "rag", label: "RAG application", score: (m) => (m.scores.reasoning + m.scores.value + (m.tags.includes("Long Context") ? 10 : 0)) / 2, driver: "reasoning & retrieval economics" },
  { id: "voice", label: "Voice agent", score: (m) => (m.scores.multimodal + m.scores.speed) / 2, driver: "multimodal latency" },
  { id: "research", label: "Research", score: (m) => m.scores.reasoning + (m.tags.includes("Research") ? 10 : 0), driver: "reasoning depth" },
  { id: "data", label: "Data analysis", score: (m) => (m.scores.reasoning + m.scores.value) / 2, driver: "reasoning & value" },
];

function ModelRecommender() {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const activeCases = USE_CASES.filter((u) => selected.has(u.id));
  const ranked = activeCases.length
    ? CURRENT_MODELS.slice()
        .sort((a, b) => {
          const scoreA = activeCases.reduce((sum, u) => sum + u.score(a), 0) / activeCases.length;
          const scoreB = activeCases.reduce((sum, u) => sum + u.score(b), 0) / activeCases.length;
          return scoreB - scoreA;
        })
        .slice(0, 3)
    : [];

  const medals = ["\u{1F947}", "\u{1F948}", "\u{1F949}"];
  const fitLabels = ["Best overall fit", "Strong alternative", "Worth considering"];

  return (
    <div className="bg-panel border border-white/[0.05] rounded-3xl p-6 md:p-8">
      <span className="text-[10px] font-extrabold uppercase tracking-widest text-accent mb-2 block">AI Recommendation Engine</span>
      <h2 className="text-xl md:text-2xl font-display font-extrabold text-white mb-1.5">Which model should I use?</h2>
      <p className="text-sm text-textSecondary mb-5 max-w-xl">Tell us what you&rsquo;re building. Novique ranks the best-fit models from the full index.</p>

      <div className="mb-6">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-2 block">What are you building?</span>
        <div className="flex flex-wrap gap-2">
          {USE_CASES.map((u) => {
            const active = selected.has(u.id);
            return (
              <button
                key={u.id}
                onClick={() => toggle(u.id)}
                className={`flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-full border transition-all ${
                  active
                    ? "bg-accent border-accent text-white"
                    : "bg-white/[0.02] border-white/[0.08] text-textSecondary hover:border-accent/40 hover:text-white"
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] border ${active ? "bg-white text-accent border-white" : "border-white/20"}`}>
                  {active ? "✓" : ""}
                </span>
                {u.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeCases.length === 0 ? (
        <p className="text-xs text-zinc-500 italic">Select at least one use case to see Novique&rsquo;s recommendation.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Novique Recommendation</span>
          {ranked.map((m, idx) => (
            <Link
              key={m.slug}
              href={`/models/${m.slug}`}
              className="flex items-start gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl hover:border-accent/30 transition-all"
            >
              <span className="text-2xl leading-none shrink-0">{medals[idx]}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-white">{m.name}</span>
                  <span className="text-[10px] font-bold text-accent uppercase tracking-wide">{fitLabels[idx]}</span>
                </div>
                <p className="text-xs text-textSecondary mt-1 leading-relaxed">
                  {m.bestFor}. Selected for its {activeCases.map((c) => c.driver).join(", ")}
                  {" "}({activeCases.map((c) => `${c.label}: ${Math.round(c.score(m))}/100`).join(" · ")}).
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function topBy(models: ModelSummary[], keyFn: (m: ModelSummary) => number, n: number) {
  return models.slice().sort((a, b) => keyFn(b) - keyFn(a)).slice(0, n);
}

const FEATURED_SECTIONS: { title: string; desc: string; models: ModelSummary[] }[] = [
  { title: "Editor's Picks", desc: "Novique recommends these current models based on overall capability.", models: topBy(CURRENT_MODELS, (m) => m.aiScore, 3) },
  { title: "Best for Coding", desc: "Highest-scoring models for software development and code generation.", models: topBy(CURRENT_MODELS, (m) => m.scores.coding, 3) },
  { title: "Best for Reasoning", desc: "Strongest logical and multi-step reasoning performance.", models: topBy(CURRENT_MODELS, (m) => m.scores.reasoning, 3) },
  { title: "Best for Creativity", desc: "Top picks for writing, ideation, and creative generation.", models: topBy(CURRENT_MODELS, (m) => m.scores.creativity, 3) },
  { title: "Best Multimodal", desc: "Leading models across vision, audio, and video understanding.", models: topBy(CURRENT_MODELS, (m) => m.scores.multimodal, 3) },
  { title: "Best Value", desc: "The strongest capability-per-dollar across the field.", models: topBy(CURRENT_MODELS, (m) => m.scores.value, 3) },
  { title: "Fastest Models", desc: "Lowest latency and quickest token throughput.", models: topBy(CURRENT_MODELS, (m) => m.scores.speed, 3) },
  { title: "Longest Context", desc: "Models built to process the largest documents and codebases.", models: topBy(CURRENT_MODELS, (m) => m.contextWindowTokens, 3) },
  { title: "Open Source Models", desc: "Openly licensed weights for self-hosting and fine-tuning.", models: CURRENT_MODELS.filter((m) => m.license === "Open Source") },
  { title: "Recently Released", desc: "The newest model releases and version updates.", models: topBy(CURRENT_MODELS, (m) => Date.parse(m.latestReleaseDate) || 0, 3) },
  { title: "Most Popular", desc: "The most widely adopted models by developers and enterprises.", models: topBy(CURRENT_MODELS, (m) => m.popularity, 3) },
];

function ScoreRing({ score, size = 52 }: { score: number; size?: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color = score >= 90 ? "#16C79A" : score >= 80 ? "#6C63FF" : "#F6C453";
  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} stroke="rgba(255,255,255,0.06)" strokeWidth="8" fill="transparent" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={color}
          strokeWidth="8"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-display font-extrabold text-white" style={{ fontSize: size * 0.3 }}>{score}</span>
    </div>
  );
}

function ModelMiniCard({ model }: { model: ModelSummary }) {
  return (
    <Link
      href={`/models/${model.slug}`}
      className="shrink-0 w-64 bg-panel border border-white/[0.05] rounded-2xl p-5 hover:border-accent/30 transition-all flex flex-col gap-3 group"
    >
      <div className="flex items-center justify-between">
        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center text-[11px] font-extrabold ${LOGO_STYLES[model.logoColor]}`}>
          {model.logoLetter}
        </div>
        <ScoreRing score={model.aiScore} size={38} />
      </div>
      <div>
        <h4 className="text-sm font-display font-extrabold text-white group-hover:text-accent transition-colors leading-snug">{model.name}</h4>
        <p className="text-[11px] text-textSecondary mt-0.5 font-medium">{model.maker}</p>
      </div>
      <p className="text-[11px] text-textSecondary leading-relaxed">{model.bestFor}</p>
    </Link>
  );
}

const CATALOG_SLUGS = new Set(MODELS.map((m) => m.slug));

function TrendingModelsSection({ models }: { models: TrendingModel[] }) {
  if (models.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-tealAccent mb-1.5 block">Auto-Detected</span>
        <h3 className="text-lg font-display font-extrabold text-white">Trending Right Now</h3>
        <p className="text-xs text-textSecondary mt-1">
          Models Novique&rsquo;s live feed noticed gaining mention volume in the last 7 days.
        </p>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {models.map((m) => (
          <Link
            key={m.slug}
            href={CATALOG_SLUGS.has(m.slug) ? `/models/${m.slug}` : `/intelligence?q=${encodeURIComponent(m.name)}`}
            className="shrink-0 w-64 bg-panel border border-white/[0.05] rounded-2xl p-5 flex flex-col gap-2 hover:border-accent/30 transition-all"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-display font-extrabold text-white">{m.name}</h4>
              <span className="text-[10px] font-bold text-tealAccent bg-tealAccent/10 border border-tealAccent/20 px-2 py-0.5 rounded-full">
                {m.mention_count_7d} this week
              </span>
            </div>
            {m.maker && <p className="text-[11px] text-textSecondary font-medium">{m.maker}</p>}
            {m.blurb && <p className="text-[11px] text-textSecondary leading-relaxed line-clamp-3">{m.blurb}</p>}
          </Link>
        ))}
      </div>
    </section>
  );
}

function ReleaseStatsBox({ stats, curatedTotal }: { stats: ModelStats | null; curatedTotal: number }) {
  const weekly = stats?.weekly ?? [];
  const monthly = stats?.monthly ?? [];
  const max = Math.max(1, ...weekly.map((w) => w.count), ...monthly.map((m) => m.count));

  return (
    <div className="bg-panel border border-white/[0.05] rounded-3xl p-6 md:p-8">
      <span className="text-[10px] font-extrabold uppercase tracking-widest text-accent mb-2 block">Release Cadence</span>
      <h2 className="text-xl md:text-2xl font-display font-extrabold text-white mb-1.5">How often are new models appearing?</h2>
      <p className="text-sm text-textSecondary mb-5 max-w-xl">
        {curatedTotal} models in Novique&rsquo;s curated index, plus {stats?.total_tracked ?? 0} auto-detected signals from the live feed below.
        This tracks what Novique&rsquo;s own sources report — not a complete census of every model released worldwide.
      </p>

      {weekly.length === 0 && monthly.length === 0 ? (
        <p className="text-xs text-zinc-500 italic">No new-model signals detected yet — check back as the feed fills in.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-2 block">New signals / week</span>
            <div className="flex items-end gap-1.5 h-20">
              {weekly.map((w) => (
                <div key={w.period} className="flex-1 flex flex-col items-center gap-1" title={`${w.period}: ${w.count}`}>
                  <div className="w-full rounded-t bg-accent/70" style={{ height: `${(w.count / max) * 100}%`, minHeight: w.count > 0 ? 4 : 0 }} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-2 block">New signals / month</span>
            <div className="flex items-end gap-1.5 h-20">
              {monthly.map((m) => (
                <div key={m.period} className="flex-1 flex flex-col items-center gap-1" title={`${m.period}: ${m.count}`}>
                  <div className="w-full rounded-t bg-goldAccent/70" style={{ height: `${(m.count / max) * 100}%`, minHeight: m.count > 0 ? 4 : 0 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ModelsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTags, setActiveTags] = useState<Set<PurposeTag>>(new Set());
  const [trending, setTrending] = useState<TrendingModel[]>([]);
  const [modelStats, setModelStats] = useState<ModelStats | null>(null);

  useEffect(() => {
    fetchTrendingModels().then(setTrending).catch(() => {});
    fetchModelStats().then(setModelStats).catch(() => {});
  }, []);

  const toggleTag = (tag: PurposeTag) => {
    if (activeTags.size === 0) {
      requestAnimationFrame(() => document.getElementById("all-models")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) {
        next.delete(tag);
      } else {
        next.add(tag);
      }
      return next;
    });
  };

  const filteredModels = MODELS.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.maker.toLowerCase().includes(q) ||
      m.type.toLowerCase().includes(q) ||
      m.blurb.toLowerCase().includes(q);
    const matchesTags = activeTags.size === 0 || Array.from(activeTags).every((t) => m.tags.includes(t));
    return matchesSearch && matchesTags;
  });
  const isFiltering = activeTags.size > 0 || searchQuery.trim().length > 0;
  // How many models a tag would leave if added to the current selection.
  const countWith = (tag: PurposeTag) =>
    MODELS.filter((m) => m.tags.includes(tag) && Array.from(activeTags).every((t) => m.tags.includes(t))).length;

  return (
    <div className="min-h-screen bg-ink text-textPrimary relative font-sans selection:bg-accent/30 selection:text-white">
      <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none z-0" />
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <main className="max-w-7xl mx-auto px-6 py-12 flex flex-col gap-12 relative z-10 animate-fade-in">
        {/* Hero */}
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-accent mb-1.5 block">AI Models</span>
          <h1 className="text-3xl md:text-4xl font-display font-extrabold text-white">Discover, compare and understand every major AI model.</h1>
          <p className="text-sm text-textSecondary mt-2 max-w-2xl">Find the right model for your work, not just the newest one.</p>
        </div>

        {/* AI Recommendation Engine: "Which model should I use?" */}
        <ModelRecommender />

        {/* Auto-detected trending models */}
        <TrendingModelsSection models={trending} />

        {/* Release cadence stat box */}
        <ReleaseStatsBox stats={modelStats} curatedTotal={MODELS.length} />

        {/* Quick purpose filters */}
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-textSecondary mb-3 block">Filter by purpose</span>
          <div className="flex flex-wrap gap-2">
            {PURPOSE_TAGS.map((tag) => {
              const active = activeTags.has(tag);
              const count = active ? filteredModels.length : countWith(tag);
              return (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  disabled={!active && count === 0}
                  className={`text-xs font-bold px-3.5 py-1.5 rounded-full border transition-all disabled:opacity-35 disabled:cursor-not-allowed ${
                    active
                      ? "bg-accent border-accent text-white"
                      : "bg-panel border-white/[0.08] text-textSecondary hover:border-accent/40 hover:text-white"
                  }`}
                >
                  {tag} <span className={active ? "text-white/70" : "text-zinc-600"}>{count}</span>
                </button>
              );
            })}
            {activeTags.size > 0 && (
              <button
                onClick={() => setActiveTags(new Set())}
                className="text-xs font-bold px-3.5 py-1.5 rounded-full border border-white/[0.08] text-zinc-500 hover:text-white transition-all"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Featured sections */}
        <div className="flex flex-col gap-10">
          {FEATURED_SECTIONS.map((sec) => (
            <section key={sec.title} className="flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-display font-extrabold text-white">
                  {sec.title}
                </h3>
                <p className="text-xs text-textSecondary mt-1">{sec.desc}</p>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {sec.models.map((m) => (
                  <ModelMiniCard key={`${sec.title}-${m.slug}`} model={m} />
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Main model grid */}
        <div id="all-models" className="border-t border-white/[0.05] pt-10 scroll-mt-24">
          <div className="mb-6">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-tealAccent mb-1.5 block">
              {isFiltering ? "Filtered Results" : "Full Index"}
            </span>
            <h2 className="text-2xl font-display font-extrabold text-white">
              {isFiltering ? `${filteredModels.length} ${filteredModels.length === 1 ? "model matches" : "models match"}` : "All Models"}
            </h2>
            <p className="text-sm text-textSecondary mt-1">
              {isFiltering
                ? [Array.from(activeTags).join(" + "), searchQuery.trim() && `"${searchQuery.trim()}"`].filter(Boolean).join(", ")
                : "Deep specifications, capability reviews, and adoption trend tracking for every tracked model."}
            </p>
          </div>

          {filteredModels.length === 0 ? (
            <div className="bg-panel border border-white/[0.05] rounded-3xl p-10 text-center text-sm text-textSecondary">
              No models match your current filters. Try clearing a filter or search term.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredModels.map((model) => (
                <Link
                  key={model.slug}
                  href={`/models/${model.slug}`}
                  className="bg-panel border border-white/[0.05] p-7 md:p-8 rounded-3xl hover:border-accent/30 transition-all flex flex-col gap-5 group shadow-md text-left"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xs font-extrabold shrink-0 ${LOGO_STYLES[model.logoColor]}`}>
                        {model.logoLetter}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#C084FC] uppercase tracking-widest">
                          <span>{model.maker}</span>
                          <span className="text-zinc-600">&middot;</span>
                          <span className="text-zinc-500 font-semibold normal-case">{model.version}</span>
                        </div>
                        <h4 className="text-xl font-display font-extrabold text-white group-hover:text-accent transition-colors leading-snug">{model.name}</h4>
                      </div>
                    </div>
                    <ScoreRing score={model.aiScore} size={52} />
                  </div>

                  <p className="text-sm text-[#94A3B8] leading-relaxed font-normal">{model.blurb}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {model.status === "previous" && (
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-goldAccent/10 border border-goldAccent/20 text-goldAccent">
                        Previous generation
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-zinc-300">
                      {model.type}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border ${
                        model.license === "Open Source"
                          ? "bg-tealAccent/10 border-tealAccent/20 text-tealAccent"
                          : "bg-white/[0.04] border-white/[0.06] text-zinc-300"
                      }`}
                    >
                      {model.license}
                    </span>
                  </div>

                  <div className="border-t border-white/[0.04] pt-5 mt-auto grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-zinc-500 block text-[10px] uppercase tracking-wide mb-1">Best For</span>
                      <span className="font-semibold text-white">{model.bestFor}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[10px] uppercase tracking-wide mb-1">Popularity</span>
                      <div className="h-1.5 rounded-full bg-white/10 mt-2">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${model.popularity}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold text-accent group-hover:underline">View Intelligence &rarr;</span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        router.push(`/models/${model.slug}#compare`);
                      }}
                      className="text-[10px] font-bold text-zinc-300 border border-white/[0.08] px-2.5 py-1 rounded-lg hover:border-accent/40 hover:text-white transition-all"
                    >
                      Compare
                    </button>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Closing note */}
        <div className="text-center border-t border-white/[0.05] pt-8">
          <p className="text-xs text-textSecondary italic max-w-xl mx-auto">
            The Models page is not a technical specification sheet, it is an AI decision platform.
          </p>
        </div>
      </main>
    </div>
  );
}
