"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { EvolutionStep, ModelDetail } from "@/lib/modelTypes";
import { CATALOG_MODEL_DETAILS } from "@/lib/catalogModelDetails";
import { CURRENT_MODEL_DETAILS } from "@/lib/currentModels";
import { COMPANIES } from "@/lib/companiesData";
import { fetchSearch } from "@/lib/api";

const MODEL_DATABASE: Record<string, ModelDetail> = { ...CURRENT_MODEL_DETAILS, ...CATALOG_MODEL_DETAILS };

const LOGO_STYLES: Record<ModelDetail["logoColor"], string> = {
  accent: "bg-accent/10 border-accent/25 text-accent",
  teal: "bg-tealAccent/10 border-tealAccent/25 text-tealAccent",
  gold: "bg-goldAccent/10 border-goldAccent/25 text-goldAccent",
};


const RECOMMENDATION_SCENARIOS: {
  id: string;
  label: string;
  metric: (m: ModelDetail) => number;
  reason: (m: ModelDetail) => string;
}[] = [
  {
    id: "coding",
    label: "Writing & debugging code",
    metric: (m) => m.dna.coding,
    reason: (m) => `Coding DNA score of ${m.dna.coding}/100, backed by a ${m.benchmarkStars.coding}-star coding benchmark rating.`
  },
  {
    id: "reasoning",
    label: "Deep multi-step reasoning",
    metric: (m) => m.dna.reasoning,
    reason: (m) => `Reasoning DNA score of ${m.dna.reasoning}/100, well suited to complex chains of logic.`
  },
  {
    id: "free",
    label: "Free & self-hosted",
    metric: (m) => (m.license === "Open Source" ? m.dna.reasoning + 25 : m.dna.reasoning),
    reason: (m) => `${m.license === "Open Source" ? "Open-weight license, free to self-host" : "Commercial license"} with strong all-round capability.`
  },
  {
    id: "context",
    label: "Processing huge documents",
    metric: (m) => m.contextWindowTokens,
    reason: (m) => `Context window of ${m.contextWindow}, built for large document ingestion.`
  },
  {
    id: "multimodal",
    label: "Realtime voice & multimodal",
    metric: (m) => m.dna.vision,
    reason: (m) => `Vision DNA score of ${m.dna.vision}/100 with native multimodal support.`
  }
];

function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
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
      <span className="absolute font-display font-extrabold text-white" style={{ fontSize: size * 0.28 }}>{score}</span>
    </div>
  );
}

function Bar({ label, value, colorClass = "bg-accent" }: { label: string; value: number; colorClass?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-zinc-400 font-semibold">{label}</span>
        <span className="text-white font-bold">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Stars({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`w-3.5 h-3.5 ${i < value ? "text-goldAccent" : "text-white/10"}`}
          fill="currentColor"
        >
          <path d="M10 1.5l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.2-5.4 3.2 1.3-6-4.6-4.1 6.1-.6z" />
        </svg>
      ))}
    </div>
  );
}

// null = not confirmed by a source, shown as "?" rather than a false "no"
function FeatureCheck({ label, on }: { label: string; on: boolean | null }) {
  return (
    <div
      title={on === null ? "Not confirmed by Novique's sources" : undefined}
      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold ${
        on ? "bg-tealAccent/5 border-tealAccent/20 text-white" : on === null ? "bg-white/[0.01] border-white/[0.04] text-zinc-400" : "bg-white/[0.01] border-white/[0.04] text-zinc-600"
      }`}
    >
      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] shrink-0 ${on ? "bg-tealAccent text-ink" : "bg-white/5 text-zinc-500"}`}>
        {on ? "✓" : on === null ? "?" : "✕"}
      </span>
      {label}
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-zinc-500 italic">{children}</p>;
}

function EstimateNote({ model }: { model: ModelDetail }) {
  if (!model.estimated) return null;
  return <p className="text-[10px] text-zinc-500 mt-3">Novique editorial estimate, not a measured result.</p>;
}

const ratingText = (m: ModelDetail) => (m.communityRating === null ? "Not enough ratings yet" : `${m.communityRating.toFixed(1)} / 5.0`);

function ModelNews({ model }: { model: ModelDetail }) {
  const query = model.searchQuery ?? model.name;
  const { data, isLoading, isError } = useQuery({
    queryKey: ["model-news", query],
    queryFn: () => fetchSearch(query, 6),
    refetchInterval: 5 * 60000,
  });

  return (
    <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD]">In the News</h3>
        <span className="flex items-center gap-1.5 text-[10px] font-bold text-tealAccent uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-tealAccent animate-pulse" />
          Live
        </span>
      </div>
      {isLoading && <EmptyNote>Loading coverage...</EmptyNote>}
      {isError && <EmptyNote>Couldn&apos;t load coverage right now.</EmptyNote>}
      {data && data.length === 0 && <EmptyNote>No stories in Novique&apos;s feed mention &ldquo;{query}&rdquo; yet.</EmptyNote>}
      {data && data.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.map((a) => (
            <a
              key={a.id}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl hover:border-accent/30 transition-all"
            >
              <span className="text-xs font-bold text-white block leading-snug">{a.title}</span>
              <span className="text-[10px] text-zinc-500 mt-1 block">
                {a.source} &middot; {new Date(a.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function EvolutionChain({ steps }: { steps: EvolutionStep[] }) {
  const defaultIdx = Math.max(steps.findIndex((s) => s.current), 0);
  const [activeIdx, setActiveIdx] = useState(defaultIdx);
  const active = steps[activeIdx];

  return (
    <div>
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {steps.map((step, idx) => (
          <div key={step.label} className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveIdx(idx)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all text-left ${
                idx === activeIdx
                  ? "bg-accent border-accent text-white"
                  : "bg-white/[0.02] border-white/[0.08] text-zinc-300 hover:border-accent/40"
              }`}
            >
              <span className="block">{step.label}</span>
              <span className="block text-[10px] font-semibold opacity-70">{step.date}</span>
            </button>
            {idx < steps.length - 1 && <span className="text-zinc-600">&rarr;</span>}
          </div>
        ))}
      </div>
      {active && (
        <p className="text-xs text-textSecondary leading-relaxed mt-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
          <strong className="text-white">{active.label}</strong> ({active.date}): {active.note}
        </p>
      )}
    </div>
  );
}

function RecommendationEngine({ database }: { database: ModelDetail[] }) {
  const [activeScenario, setActiveScenario] = useState<string | null>(null);
  const scenario = RECOMMENDATION_SCENARIOS.find((s) => s.id === activeScenario) ?? null;
  const ranked = scenario ? database.slice().sort((a, b) => scenario.metric(b) - scenario.metric(a)).slice(0, 3) : [];
  const medals = ["\u{1F947}", "\u{1F948}", "\u{1F949}"];

  return (
    <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
      <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">AI Recommendation Engine</h3>
      <p className="text-xs text-textSecondary mb-4">Tell us what you need. We will rank the best model for it across the full Novique index.</p>
      <div className="flex flex-wrap gap-2 mb-5">
        {RECOMMENDATION_SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveScenario(s.id)}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-full border transition-all ${
              activeScenario === s.id
                ? "bg-accent border-accent text-white"
                : "bg-white/[0.02] border-white/[0.08] text-textSecondary hover:border-accent/40 hover:text-white"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {scenario ? (
        <div className="flex flex-col gap-3">
          {ranked.map((m, idx) => (
            <Link
              key={m.slug}
              href={`/models/${m.slug}`}
              className="flex items-start gap-3 p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl hover:border-accent/30 transition-all"
            >
              <span className="text-xl leading-none">{medals[idx]}</span>
              <div>
                <span className="text-sm font-bold text-white block">{m.name}</span>
                <span className="text-xs text-textSecondary">{scenario.reason(m)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-xs text-zinc-500 italic">Pick a scenario above to see a ranked recommendation.</p>
      )}
    </div>
  );
}

function ComparePanel({ model, allModels }: { model: ModelDetail; allModels: ModelDetail[] }) {
  const others = allModels.filter((m) => m.slug !== model.slug);
  const defaultSlug = model.alternatives[0]?.slug ?? others[0]?.slug ?? "";
  const [compareSlug, setCompareSlug] = useState(defaultSlug);
  const other = allModels.find((m) => m.slug === compareSlug) ?? others[0];

  if (!other) return null;

  const rows: { label: string; a: string; b: string }[] = [
    { label: "AI Score", a: `${model.aiScore}/100`, b: `${other.aiScore}/100` },
    { label: "License", a: model.license, b: other.license },
    { label: "Context Window", a: model.contextWindow, b: other.contextWindow },
    { label: "Pricing", a: model.pricing, b: other.pricing },
    { label: "Reasoning DNA", a: `${model.dna.reasoning}/100`, b: `${other.dna.reasoning}/100` },
    { label: "Coding DNA", a: `${model.dna.coding}/100`, b: `${other.dna.coding}/100` },
    { label: "Vision DNA", a: `${model.dna.vision}/100`, b: `${other.dna.vision}/100` },
    { label: "Community Rating", a: ratingText(model), b: ratingText(other) },
  ];

  return (
    <div className="bg-panel border border-accent/20 p-6 rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD]">Compare With</h3>
        <select
          value={compareSlug}
          onChange={(e) => setCompareSlug(e.target.value)}
          className="bg-white/[0.03] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs font-bold text-white"
        >
          {others.map((m) => (
            <option key={m.slug} value={m.slug} className="bg-ink">{m.name}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[420px]">
          <thead>
            <tr>
              <th className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 py-2 px-2">Metric</th>
              <th className="text-[10px] font-bold uppercase tracking-wider text-accent py-2 px-2">{model.name}</th>
              <th className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 py-2 px-2">{other.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-white/[0.05]">
                <td className="text-xs text-zinc-400 font-semibold py-2.5 px-2">{r.label}</td>
                <td className="text-xs text-white font-bold py-2.5 px-2">{r.a}</td>
                <td className="text-xs text-zinc-300 font-semibold py-2.5 px-2">{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ModelDetailPage() {
  const { slug } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "done">("idle");

  const modelKey = String(slug || "").toLowerCase();
  const model = MODEL_DATABASE[modelKey];

  // Auto-open the compare panel when arriving via a "Compare" link (#compare)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#compare") {
      setCompareOpen(true);
      document.getElementById("compare")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  if (!model) {
    return (
      <div className="min-h-screen bg-ink text-textPrimary relative flex flex-col items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold mb-4">Model Specification Not Found</h1>
          <p className="text-textSecondary mb-6">The requested index target could not be verified.</p>
          <Link href="/models" className="px-6 py-2.5 bg-accent rounded-xl text-xs font-bold text-white">
            Return to Models list
          </Link>
        </div>
      </div>
    );
  }

  const allModels = Object.values(MODEL_DATABASE);
  const makerSlug = model.companySlug ?? model.maker.toLowerCase().replace(/\s+/g, "-");
  const hasCompanyPage = COMPANIES.some((c) => c.slug === makerSlug);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const shareData = { title: `${model.name} — Novique`, text: model.capabilities, url };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareState("done");
        setTimeout(() => setShareState("idle"), 2000);
      }
    } catch {
      // User cancelled the native share sheet — no-op
    }
  };

  const quickStats = [
    { label: "Context Window", value: model.contextWindow },
    { label: "Input Types", value: model.inputTypes },
    { label: "Output Types", value: model.outputTypes },
    { label: "Latency", value: model.latency },
    { label: "Pricing", value: model.pricing },
    { label: "Latest Update", value: model.latestUpdate },
    { label: "Community Rating", value: ratingText(model) }
  ];

  return (
    <div className="min-h-screen bg-ink text-textPrimary relative font-sans selection:bg-accent/30 selection:text-white">
      <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none z-0" />
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <main className="max-w-5xl mx-auto px-6 py-12 flex flex-col gap-10 relative z-10 animate-fade-in">

        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Models", href: "/models" }, { label: model.name }]} />

        {/* Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/[0.05]">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-sm font-extrabold shrink-0 ${LOGO_STYLES[model.logoColor]}`}>
              {model.logoLetter}
            </div>
            <div>
              <div className="flex items-center gap-3.5 flex-wrap">
                <h1 className="text-4xl font-display font-extrabold text-white">{model.name}</h1>
                <span className="text-xs font-semibold text-zinc-500">v: {model.version}</span>
              </div>
              <p className="text-sm text-textSecondary mt-2">
                Developed by:{" "}
                {hasCompanyPage ? (
                  <Link href={`/companies/${makerSlug}`} className="text-accent hover:underline font-bold">{model.maker}</Link>
                ) : (
                  <span className="text-white font-bold">{model.maker}</span>
                )}
                <span className="text-zinc-600 mx-2">&middot;</span>
                {model.releaseDate === "Not published" ? "Release date not published" : `Released ${model.releaseDate}`}
                <span className="text-zinc-600 mx-2">&middot;</span>
                {model.family}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border ${
                    model.license === "Open Source"
                      ? "bg-tealAccent/10 border-tealAccent/20 text-tealAccent"
                      : "bg-white/[0.04] border-white/[0.06] text-zinc-300"
                  }`}
                >
                  {model.license}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-zinc-300">
                  {model.apiAvailable === null ? "API: Not confirmed" : model.apiAvailable ? "API Available" : "No Public API"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-4">
            <ScoreRing score={model.aiScore} size={72} />
            <div className="flex items-center gap-2">
              <button
                onClick={() => setBookmarked((v) => !v)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                  bookmarked ? "bg-accent border-accent text-white" : "bg-panel border-white/[0.08] text-zinc-300 hover:text-white"
                }`}
              >
                {bookmarked ? "Bookmarked" : "Bookmark"}
              </button>
              <button
                onClick={() => setCompareOpen((v) => !v)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                  compareOpen ? "bg-accent border-accent text-white" : "border-white/[0.08] text-zinc-300 hover:text-white"
                }`}
              >
                {compareOpen ? "Comparing" : "Compare"}
              </button>
              <button
                onClick={handleShare}
                className="px-3.5 py-2 rounded-xl border border-white/[0.08] text-xs font-bold text-zinc-300 hover:text-white transition-all"
              >
                {shareState === "done" ? "Link Copied!" : "Share"}
              </button>
            </div>
          </div>
        </div>

        {model.status === "previous" && model.supersededBy && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-goldAccent/[0.06] border border-goldAccent/20 rounded-2xl px-5 py-3.5">
            <span className="text-xs text-zinc-300">
              <strong className="text-goldAccent">Previous generation.</strong> Kept for reference; the current model in this line is {model.supersededBy.name}.
            </span>
            <Link href={`/models/${model.supersededBy.slug}`} className="text-xs font-bold text-goldAccent hover:underline shrink-0">
              View {model.supersededBy.name} &rarr;
            </Link>
          </div>
        )}
        {model.estimated && (
          <p className="text-[11px] text-zinc-500 leading-relaxed -mt-4">
            Facts on this page (dates, sizes, licenses, availability, prices) come from the sources listed in the sidebar. The AI score, Model DNA,
            star ratings, personality and suitability scores are Novique editorial estimates based on each model&apos;s published positioning,
            not benchmark results. Anything a source doesn&apos;t state is marked &ldquo;Not published&rdquo; or &ldquo;?&rdquo;.
          </p>
        )}

        {/* Quick Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {quickStats.map((stat) => (
            <div key={stat.label} className="bg-panel border border-white/[0.05] rounded-2xl p-3.5">
              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 block mb-1">{stat.label}</span>
              <span className="text-xs font-bold text-white leading-snug block">{stat.value}</span>
            </div>
          ))}
        </div>

        {/* Compare Panel (toggled by the Compare button above) */}
        {compareOpen && (
          <div id="compare">
            <ComparePanel model={model} allModels={allModels} />
          </div>
        )}

        {/* Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

          {/* Main Info Columns */}
          <div className="md:col-span-2 flex flex-col gap-8">

            {/* AI Summary */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-3">AI Summary</h3>
              <p className="text-sm text-textSecondary leading-relaxed font-normal">{model.capabilities}</p>
            </div>

            <ModelNews model={model} />

            {/* Model DNA */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">Model DNA</h3>
              <p className="text-xs text-textSecondary mb-4">Novique-exclusive strength profile, scored 0-100 across core capability dimensions.</p>
              <div className="flex flex-col gap-3.5">
                <Bar label="Reasoning" value={model.dna.reasoning} />
                <Bar label="Coding" value={model.dna.coding} />
                <Bar label="Creativity" value={model.dna.creativity} />
                <Bar label="Vision" value={model.dna.vision} colorClass="bg-tealAccent" />
                <Bar label="Math" value={model.dna.math} />
                <Bar label="Agents" value={model.dna.agents} colorClass="bg-goldAccent" />
                <Bar label="Tool Use" value={model.dna.toolUse} colorClass="bg-goldAccent" />
              </div>
              <EstimateNote model={model} />
            </div>

            {/* Best For / Limitations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Best For</h3>
                <div className="flex flex-wrap gap-1.5">
                  {model.bestForTags.map((tag) => (
                    <span key={tag} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Limitations</h3>
                <ul className="flex flex-col gap-2">
                  {model.limitations.map((l, idx) => (
                    <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                      <span className="text-negative shrink-0">&bull;</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Industries Affected / Skills Required */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Industries Affected</h3>
                <div className="flex flex-wrap gap-1.5">
                  {model.industriesAffected.map((tag) => (
                    <span key={tag} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-tealAccent/10 border border-tealAccent/20 text-tealAccent">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Skills Required</h3>
                <div className="flex flex-wrap gap-1.5">
                  {model.skillsRequired.map((tag) => (
                    <span key={tag} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-goldAccent/10 border border-goldAccent/20 text-goldAccent">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Supported Features */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Supported Features</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <FeatureCheck label="Text" on={model.features.text} />
                <FeatureCheck label="Images" on={model.features.images} />
                <FeatureCheck label="Audio" on={model.features.audio} />
                <FeatureCheck label="Video" on={model.features.video} />
                <FeatureCheck label="PDFs" on={model.features.pdfs} />
                <FeatureCheck label="Function Calling" on={model.features.functionCalling} />
                <FeatureCheck label="MCP" on={model.features.mcp} />
                <FeatureCheck label="Tool Use" on={model.features.toolUse} />
                <FeatureCheck label="Web Search" on={model.features.webSearch} />
                <FeatureCheck label="Streaming" on={model.features.streaming} />
                <FeatureCheck label="Fine-Tuning" on={model.features.fineTuning} />
                <FeatureCheck label="JSON Mode" on={model.features.jsonMode} />
                <FeatureCheck label="Vision" on={model.features.vision} />
              </div>
            </div>

            {/* Benchmark Summary (stars) */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Benchmark Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Coding</span><Stars value={model.benchmarkStars.coding} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Math</span><Stars value={model.benchmarkStars.math} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Reasoning</span><Stars value={model.benchmarkStars.reasoning} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Writing</span><Stars value={model.benchmarkStars.writing} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Vision</span><Stars value={model.benchmarkStars.vision} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Speed</span><Stars value={model.benchmarkStars.speed} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-semibold">Accuracy</span><Stars value={model.benchmarkStars.accuracy} /></div>
              </div>
              <EstimateNote model={model} />
            </div>

            {/* Use Cases */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Use Cases</h3>
              <div className="flex flex-wrap gap-1.5">
                {model.useCases.map((uc) => (
                  <span key={uc} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-zinc-300">
                    {uc}
                  </span>
                ))}
              </div>
            </div>

            {/* Model Evolution Timeline (chain) */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Model Evolution</h3>
              <EvolutionChain steps={model.evolutionChain} />
            </div>

            {/* Existing detailed launch timeline, preserved */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-6">Model Launch Timeline</h3>
              <div className="relative border-l border-white/[0.08] ml-2 pl-6 flex flex-col gap-6">
                {model.timeline.map((step, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-9 top-1 w-2.5 h-2.5 rounded-full bg-tealAccent border border-ink"></span>
                    <strong className="text-xs text-tealAccent block">{step.date}</strong>
                    <p className="text-xs text-textSecondary mt-0.5 leading-relaxed">{step.update}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Updates list */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Latest Updates</h3>
              <div className="flex flex-col gap-3">
                {model.updates.length === 0 && <EmptyNote>No updates tracked yet.</EmptyNote>}
                {model.updates.map((update, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl text-xs font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
                    <span>{update}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Adoption */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Adoption</h3>
              <div className="flex flex-wrap gap-1.5">
                {model.adoption.length === 0 && <EmptyNote>Not tracked in Novique&apos;s sources yet.</EmptyNote>}
                {model.adoption.map((a) => (
                  <span key={a} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-zinc-300">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            {/* Integrations */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Integrations</h3>
              <div className="flex flex-wrap gap-1.5">
                {model.integrations.length === 0 && <EmptyNote>Not tracked in Novique&apos;s sources yet.</EmptyNote>}
                {model.integrations.map((i) => (
                  <span key={i} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-goldAccent/10 border border-goldAccent/20 text-goldAccent">
                    {i}
                  </span>
                ))}
              </div>
            </div>

            {/* Community Intelligence */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-3">Community Intelligence</h3>
              <p className="text-sm text-textSecondary leading-relaxed mb-4">{model.communitySentimentSummary}</p>
              {model.overallSentiment === null ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400 font-semibold">Overall Sentiment</span>
                  <span className="text-zinc-500 font-semibold">Not enough data yet</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-zinc-400 font-semibold">Overall Sentiment</span>
                    <span className="text-positive font-bold">{model.overallSentiment}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-positive" style={{ width: `${model.overallSentiment}%` }} />
                  </div>
                </>
              )}
            </div>

            {/* AI Recommendation Engine */}
            <RecommendationEngine database={allModels.filter((m) => m.status !== "previous")} />

            {/* AI Suitability Score */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">AI Suitability Score</h3>
              <p className="text-xs text-textSecondary mb-4">How well this model fits different kinds of users.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                {model.suitability.map((s) => (
                  <Bar key={s.label} label={s.label} value={s.score} colorClass="bg-tealAccent" />
                ))}
              </div>
              <EstimateNote model={model} />
            </div>
          </div>

          {/* Sidebar Columns */}
          <div className="flex flex-col gap-6">

            {/* Pricing */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Pricing</h3>
              <div className="flex flex-col gap-3.5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 block mb-0.5">Free Plan</span>
                  <span className="text-xs text-white font-semibold">{model.pricingDetail.freePlan}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 block mb-0.5">API Cost</span>
                  <span className="text-xs text-white font-semibold">{model.pricingDetail.apiCost}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 block mb-0.5">Subscription</span>
                  <span className="text-xs text-white font-semibold">{model.pricingDetail.subscription}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 block mb-0.5">Enterprise Pricing</span>
                  <span className="text-xs text-white font-semibold">{model.pricingDetail.enterprise}</span>
                </div>
              </div>
            </div>

            {/* Model Personality */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Model Personality</h3>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Creativity</span><Stars value={model.personality.creativity} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Precision</span><Stars value={model.personality.precision} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Reasoning</span><Stars value={model.personality.reasoning} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Conversation</span><Stars value={model.personality.conversation} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Coding Style</span><Stars value={model.personality.codingStyle} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Risk Taking</span><Stars value={model.personality.riskTaking} /></div>
                <div className="flex items-center justify-between text-xs"><span className="text-zinc-400 font-medium">Humor</span><Stars value={model.personality.humor} /></div>
              </div>
              <EstimateNote model={model} />
            </div>

            {/* Model Health */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Model Health</h3>
              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Release Frequency</span><span className="font-bold text-white">{model.health.releaseFrequency}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Improvement Velocity</span><span className="font-bold text-white">{model.health.improvementVelocity}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Community Adoption</span><span className="font-bold text-white">{model.health.communityAdoption}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Enterprise Adoption</span><span className="font-bold text-white">{model.health.enterpriseAdoption}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Ecosystem Growth</span><span className="font-bold text-white">{model.health.ecosystemGrowth}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">API Stability</span><span className="font-bold text-white">{model.health.apiStability}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 font-medium">Documentation Quality</span><span className="font-bold text-white">{model.health.documentationQuality}</span></div>
              </div>
            </div>

            {/* Alternatives */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Alternatives</h3>
              <div className="flex flex-col gap-3.5">
                {model.alternatives.length === 0 && <EmptyNote>No close alternatives in the index yet.</EmptyNote>}
                {model.alternatives.map((alt) => (
                  <Link key={alt.slug} href={`/models/${alt.slug}`} className="block p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl hover:border-accent/30 transition-all">
                    <span className="text-xs font-bold text-white block mb-1">{alt.name}</span>
                    <span className="text-[11px] text-textSecondary leading-relaxed">{alt.reason}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Key Benchmarks (raw scores, preserved) */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Key Benchmarks</h3>
              <div className="flex flex-col gap-4">
                {model.benchmarks.length === 0 && <EmptyNote>No benchmark figures published in Novique&apos;s sources yet.</EmptyNote>}
                {model.benchmarks.map((bench) => (
                  <div key={bench.name} className="flex justify-between items-center text-xs pb-3 border-b border-white/[0.04] last:border-0 last:pb-0">
                    <span className="text-zinc-500 font-medium">{bench.name}</span>
                    <span className="font-bold text-white bg-white/[0.04] border border-white/[0.08] px-2 py-0.5 rounded">{bench.score}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Related Research Papers */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Related Research</h3>
              <div className="flex flex-col gap-3.5">
                {model.papers.length === 0 && <EmptyNote>No linked research yet.</EmptyNote>}
                {model.papers.map((paper, idx) => (
                  <div key={idx} className="text-xs pb-3 border-b border-white/[0.04] last:border-0 last:pb-0">
                    <span className="font-bold text-zinc-300 block leading-tight">{paper}</span>
                    <Link href="/research" className="text-[10px] text-accent font-semibold hover:underline block mt-1">Read Review &rarr;</Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Developer Company Card */}
            <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">Developer Firm</h3>
              <span className="text-sm font-bold text-white">{model.maker}</span>
              {hasCompanyPage && (
                <Link
                  href={`/companies/${makerSlug}`}
                  className="text-center py-2 bg-secondaryBg/60 hover:bg-secondaryBg border border-white/[0.05] rounded-xl text-xs font-bold text-zinc-300 hover:text-white transition-all block mt-2"
                >
                  Inspect Firm &rarr;
                </Link>
              )}
            </div>

            {model.sources && model.sources.length > 0 && (
              <div className="bg-panel border border-white/[0.05] p-6 rounded-3xl flex flex-col gap-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">Sources</h3>
                {model.sources.map((src) => (
                  <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline font-semibold">
                    {src.label} &rarr;
                  </a>
                ))}
                <span className="text-[10px] text-zinc-500">Facts checked December 14, 2026.</span>
              </div>
            )}

          </div>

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
