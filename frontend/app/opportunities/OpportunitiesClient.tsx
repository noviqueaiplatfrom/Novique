"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { fetchMentions, type Mention } from "@/lib/api";

// Phrases that count as coverage of each opportunity in the live feed.
const SIGNALS: Record<string, string[]> = {
  "mcp-server-development": ["mcp", "model context protocol"],
  "agentic-rag-pipelines": ["rag", "retrieval-augmented", "retrieval augmented", "vector database", "vector search", "reranking", "re-ranking"],
  "voice-ai-agent-pipeline": ["voice agent", "voice agents", "voice ai", "speech recognition", "text-to-speech", "speech-to-speech", "realtime voice", "real-time voice"],
  "local-llm-fine-tuning-unsloth": ["fine-tuning", "fine-tune", "fine-tuned", "lora", "qlora", "unsloth", "local llm", "local llms", "gguf", "ollama"],
  "prompt-engineering-production": ["prompt engineering", "prompting", "context engineering", "system prompt", "prompt optimization"],
  "kolmogorov-arnold-networks": ["kolmogorov-arnold", "kolmogorov arnold"],
};

function signalLine(m: Mention | undefined, loading: boolean): string | null {
  if (loading) return "Checking this week's coverage...";
  if (!m) return null;
  const stories = `${m.count} ${m.count === 1 ? "story" : "stories"}`;
  let change = "";
  if (m.previous !== null) {
    change =
      m.count > m.previous ? `, up from ${m.previous} the week before`
      : m.count < m.previous ? `, down from ${m.previous} the week before`
      : ", same as the week before";
  }
  return `${stories} in Novique's feed mentioned this in the last 7 days${change}.`;
}

export default function OpportunitiesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [completed, setCompleted] = useState<Record<string, { pct: number; certId: string }>>({});
  const router = useRouter();

  useEffect(() => {
    try { setCompleted(JSON.parse(localStorage.getItem("novique_completed") || "{}")); } catch {}
  }, []);

  const opportunities = [
    {
      slug: "mcp-server-development",
      type: "Skill",
      title: "Model Context Protocol (MCP) Server Development",
      reason: "MCP has become the standard way to connect models to tools and data. Teams integrating AI into their products need engineers who can build, secure and maintain MCP servers.",
      time: "20 minutes",
      impact: "High",
      adopters: ["Anthropic", "OpenAI", "Microsoft"],
      highlight: true,
    },
    {
      slug: "agentic-rag-pipelines",
      type: "Architecture",
      title: "Agentic RAG Pipeline Engineering",
      reason: "RAG is the default architecture for enterprise AI assistants. Engineers who can tune chunking, embeddings, re-ranking and retrieval strategies are in steady demand.",
      time: "35 minutes",
      impact: "Very High",
      adopters: ["LangChain", "LlamaIndex", "Pinecone"],
      highlight: false,
    },
    {
      slug: "voice-ai-agent-pipeline",
      type: "Startup Integration",
      title: "Voice AI Agent Pipeline Engineering",
      reason: "Low-latency voice agents are replacing legacy phone menus (IVR). Teams need engineers who can wire real-time audio, speech recognition and LLM reasoning together.",
      time: "30 minutes",
      impact: "Very High",
      adopters: ["Retell AI", "Vapi", "Bland AI"],
      highlight: false,
    },
    {
      slug: "local-llm-fine-tuning-unsloth",
      type: "Technology",
      title: "Local LLM Fine-Tuning with Unsloth",
      reason: "Unsloth makes LoRA fine-tuning faster and lighter on memory, so small teams can build domain-specific open models on a single GPU instead of a cluster.",
      time: "45 minutes",
      impact: "Medium-High",
      adopters: ["Anysphere (Cursor)", "Replicate", "Together AI"],
      highlight: false,
    },
    {
      slug: "prompt-engineering-production",
      type: "Skill",
      title: "Prompt Engineering for Production",
      reason: "Structured prompting and evaluation cut token costs and improve accuracy. Every team shipping LLM features needs people who can design, test and version prompts.",
      time: "25 minutes",
      impact: "High",
      adopters: ["Brex", "Notion", "Linear"],
      highlight: false,
    },
    {
      slug: "kolmogorov-arnold-networks",
      type: "Research",
      title: "Implementing Kolmogorov-Arnold Networks (KANs)",
      reason: "KANs have shown a high performance-to-compute ratio in scientific models. High demand for engineers who can convert KAN research into production code.",
      time: "60 minutes",
      impact: "High",
      adopters: ["MIT Physics Labs", "DeepMind Biological Research"],
      highlight: false,
    },
  ];

  const { data: mentions, isLoading: mentionsLoading } = useQuery({
    queryKey: ["opportunity-mentions"],
    queryFn: () => fetchMentions(opportunities.map((o) => SIGNALS[o.slug])),
    refetchInterval: 5 * 60_000,
  });
  const mentionFor = (slug: string) => {
    const i = opportunities.findIndex((o) => o.slug === slug);
    return mentions?.[i];
  };

  // Most-covered opportunity this week leads; the rest follow by coverage.
  const ranked = mentions
    ? [...opportunities].sort((a, b) => (mentionFor(b.slug)?.count ?? 0) - (mentionFor(a.slug)?.count ?? 0))
    : opportunities;
  const featured = ranked[0];
  const featuredLatest = mentionFor(featured.slug)?.latest[0];

  const filteredOpps = ranked.filter((o) => {
    const q = searchQuery.toLowerCase();
    return o.title.toLowerCase().includes(q) || o.reason.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-ink text-textPrimary relative font-sans selection:bg-accent/30 selection:text-white">
      <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none z-0" />
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <main className="max-w-7xl mx-auto px-6 py-12 flex flex-col gap-10 relative z-10 animate-fade-in">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-goldAccent mb-1.5 block">Career Signals</span>
          <h1 className="text-3xl md:text-4xl font-display font-extrabold text-white">AI Opportunities</h1>
          <p className="text-sm text-textSecondary mt-1">High-impact skills, open-source technologies, and startups showing substantial momentum spikes.</p>
        </div>

        {/* Featured */}
        {featured && (
          <div className="bg-panel border-2 border-goldAccent/40 rounded-3xl p-7 md:p-8 relative overflow-hidden flex flex-col md:flex-row gap-8 justify-between shadow-[0_20px_50px_rgba(246,196,83,0.06)]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-goldAccent/2 rounded-full blur-3xl pointer-events-none" />
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-black bg-goldAccent px-3.5 py-0.5 rounded-full">
                    AI Opportunity of the Day
                  </span>
                  {completed[featured.slug] && (
                    <span className="inline-flex items-center gap-1 bg-tealAccent/10 border border-tealAccent/25 rounded-full px-2.5 py-0.5">
                      <svg className="w-3 h-3 text-tealAccent" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                      <span className="text-[9px] font-bold text-tealAccent uppercase tracking-widest">Passed {completed[featured.slug].pct}%</span>
                    </span>
                  )}
                </div>
                <h3 className="text-2xl md:text-3xl font-display font-extrabold text-white leading-tight mb-2">{featured.title}</h3>
                <p className="text-sm text-textSecondary mt-2 leading-relaxed max-w-2xl">{featured.reason}</p>
                {signalLine(mentionFor(featured.slug), mentionsLoading) && (
                  <p className="text-xs text-zinc-500 mt-3 leading-relaxed max-w-2xl">
                    {signalLine(mentionFor(featured.slug), mentionsLoading)}
                    {featuredLatest && (
                      <>
                        {" "}Latest:{" "}
                        <a href={featuredLatest.url} target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-white underline decoration-white/20">
                          {featuredLatest.title}
                        </a>
                      </>
                    )}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-white/[0.06] pt-5 mt-5">
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Type</span>
                  <span className="text-xs font-semibold text-white">{featured.type}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Learning Time</span>
                  <span className="text-xs font-semibold text-white">{featured.time}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Career Impact</span>
                  <span className="text-xs font-semibold text-tealAccent">{featured.impact}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Adopters</span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {featured.adopters.map((a) => (
                      <span key={a} className="text-[9px] bg-white/[0.04] px-1 py-0.5 rounded text-white">{a}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="md:w-1/6 flex items-center justify-end">
              <button
                onClick={() => router.push(`/learning/${featured.slug}`)}
                className="w-full md:w-auto px-5 py-3 rounded-xl font-bold bg-goldAccent hover:bg-[#e0b23f] text-black transition-all text-xs text-center shadow-lg shadow-goldAccent/10"
              >
                {completed[featured.slug] ? "Review Lesson" : "Start Learning"}
              </button>
            </div>
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          {filteredOpps.filter((o) => o.slug !== featured.slug).map((opp) => {
            const done = !!completed[opp.slug];
            const signal = signalLine(mentionFor(opp.slug), mentionsLoading);
            const latest = mentionFor(opp.slug)?.latest[0];
            return (
              <div key={opp.slug} className="bg-panel border border-white/[0.05] p-6 rounded-3xl hover:border-accent/30 hover:bg-panel/80 transition-all flex flex-col justify-between group shadow-md relative">
                {done && (
                  <div className="absolute top-4 right-4 flex items-center gap-1 bg-tealAccent/10 border border-tealAccent/25 rounded-full px-2 py-0.5">
                    <svg className="w-2.5 h-2.5 text-tealAccent" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                    <span className="text-[8px] font-bold text-tealAccent uppercase tracking-widest">{completed[opp.slug].pct}%</span>
                  </div>
                )}
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-accent uppercase tracking-widest mb-4">
                    <span>{opp.type}</span>
                    <span className="text-tealAccent">{opp.impact} Impact</span>
                  </div>
                  <h4 className="text-lg font-display font-extrabold text-white mb-2 group-hover:text-accent transition-colors leading-snug pr-12">{opp.title}</h4>
                  <p className="text-xs text-textSecondary leading-relaxed mb-6">
                    {opp.reason}
                    {signal && <span className="block mt-2 text-zinc-500">{signal}</span>}
                    {latest && (
                      <a href={latest.url} target="_blank" rel="noopener noreferrer" className="block mt-1 text-zinc-400 hover:text-white line-clamp-2">
                        Latest: {latest.title}
                      </a>
                    )}
                  </p>
                </div>
                <div className="border-t border-white/[0.04] pt-4 mt-auto">
                  <div className="flex justify-between text-xs mb-4">
                    <span className="text-zinc-500">Adopters:</span>
                    <span className="font-semibold text-white">{opp.adopters.join(", ")}</span>
                  </div>
                  <button
                    onClick={() => router.push(`/learning/${opp.slug}`)}
                    className="w-full text-center py-2 bg-secondaryBg/60 hover:bg-secondaryBg border border-white/[0.05] hover:border-accent/30 rounded-xl text-xs font-bold text-zinc-300 hover:text-white transition-all"
                  >
                    {done ? "Review Lesson" : "Start Learning"} &rarr;
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
