"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { COMPANY_DATABASE } from "@/lib/companyProfiles";
import { TOP_MODELS, formatReleased } from "@/lib/topModels";
import Link from "next/link";

function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  const started = useRef(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const start = () => {
      if (started.current) return;
      started.current = true;
      const steps = 30;
      let step = 0;
      const timer = setInterval(() => {
        step++;
        const ease = 1 - Math.pow(1 - step / steps, 3);
        setDisplay(Math.round(value * ease));
        if (step >= steps) clearInterval(timer);
      }, 900 / steps);
    };
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
      },
      { threshold: 0.3 }
    );
    obs.observe(ref.current);
    // Safety net: if the observer never fires (element too small, hidden
    // ancestor, backgrounded tab, etc.), the real value must still show up
    // rather than staying frozen at 0 forever.
    const fallback = setTimeout(start, 1500);
    return () => {
      obs.disconnect();
      clearTimeout(fallback);
    };
  }, [value]);

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  );
}

function MeterBar({ value, colorClass = "bg-accent" }: { value: number; colorClass?: string }) {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setWidth(value);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(ref.current);
    // Safety net: guarantee the real width renders even if the observer never fires.
    const fallback = setTimeout(() => setWidth(value), 1500);
    return () => {
      obs.disconnect();
      clearTimeout(fallback);
    };
  }, [value]);

  return (
    <div ref={ref} className="h-1.5 rounded-full bg-white/10 overflow-hidden">
      <div
        className={`h-full rounded-full ${colorClass} transition-all duration-[1100ms] ease-out`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function CompanyDetailPage() {
  const { slug } = useParams();
  const [searchQuery, setSearchQuery] = useState("");

  const companyKey = String(slug || "").toLowerCase();
  const company = COMPANY_DATABASE[companyKey];
  const topModels = TOP_MODELS[companyKey] ?? [];

  useEffect(() => {
    const reveal = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in-view"); }),
      { threshold: 0.1 }
    );
    document.querySelectorAll("[data-animate]").forEach((el) => reveal.observe(el));
    return () => reveal.disconnect();
  }, [companyKey]);

  if (!company) {
    return (
      <div className="min-h-screen bg-ink text-textPrimary relative flex flex-col items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold mb-4">Company Profile Not Found</h1>
          <p className="text-textSecondary mb-6">The requested index target could not be verified.</p>
          <Link href="/companies" className="px-6 py-2.5 bg-accent rounded-xl text-xs font-bold text-white">
            Return to Companies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink text-textPrimary relative font-sans selection:bg-accent/30 selection:text-white">
      <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none z-0" />
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <main className="max-w-5xl mx-auto px-6 py-12 flex flex-col gap-10 relative z-10 animate-fade-in">

        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Companies", href: "/companies" }, { label: company.name }]} />

        {/* Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/[0.05]" data-animate>
          <div className="flex items-center gap-5">
            <CompanyLogo slug={companyKey} name={company.name} letter={company.logoLetter} size="lg" />
            <div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-white">{company.name}</h1>
              <p className="text-sm text-textSecondary mt-1.5 max-w-md">{company.tagline}</p>
              <span className="inline-block mt-2.5 text-[10px] font-extrabold text-tealAccent bg-tealAccent/10 border border-tealAccent/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {company.industry}
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-[11px] text-zinc-500 font-semibold">
                <span>{company.location}</span>
                <span>Founded {company.founded}</span>
                <span className="text-accent">{company.website}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end gap-3">
            <div className="flex gap-2">
              <button className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] text-xs font-bold text-zinc-300 hover:text-white hover:border-accent/30 transition-all">
                Follow
              </button>
              <button className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] text-xs font-bold text-zinc-300 hover:text-white hover:border-accent/30 transition-all">
                Share
              </button>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-textSecondary uppercase tracking-wider font-bold block">AI Momentum Score</span>
              <span className="text-2xl font-display font-extrabold text-goldAccent">
                <AnimatedNumber value={company.momentumScore} />/100
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div data-animate className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Top Models", value: topModels.length },
            { label: "Intelligence", value: company.quickStats.signals },
            { label: "Research Papers", value: company.quickStats.papers },
          ].map((stat) => (
            <div key={stat.label} className="bg-panel border border-white/[0.05] rounded-2xl p-5 text-center">
              <p className="text-2xl font-display font-extrabold text-white">
                <AnimatedNumber value={stat.value} />
              </p>
              <p className="text-[10px] text-textSecondary uppercase tracking-wider font-bold mt-1">{stat.label}</p>
            </div>
          ))}
          <div className="bg-panel border border-white/[0.05] rounded-2xl p-5 text-center">
            <p className="text-2xl font-display font-extrabold text-white">{company.quickStats.employees}</p>
            <p className="text-[10px] text-textSecondary uppercase tracking-wider font-bold mt-1">Employees</p>
          </div>
        </div>

        {/* Intelligence Metrics */}
        <div data-animate>
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-3">Intelligence Metrics</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "AI Score", value: company.momentumScore, color: "text-goldAccent" },
              { label: "Trend Score", value: company.trendScore, color: "text-tealAccent" },
              { label: "Popularity Score", value: company.popularityScore, color: "text-accent" },
              {
                label: "Enterprise Adoption",
                value: company.health.find((m) => m.label === "Enterprise Adoption")?.value ?? null,
                color: "text-positive",
              },
              { label: "Innovation Score", value: company.innovationScore, color: "text-white" },
            ].map((metric) => (
              <div key={metric.label} className="bg-panel border border-white/[0.05] rounded-2xl p-5 text-center">
                <p className={`text-2xl font-display font-extrabold ${metric.color}`}>
                  {metric.value === null ? "N/A" : <AnimatedNumber value={metric.value} />}
                </p>
                <p className="text-[10px] text-textSecondary uppercase tracking-wider font-bold mt-1">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

          {/* Main Info Columns */}
          <div className="md:col-span-2 flex flex-col gap-8">

            {/* Company Overview */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-3">Company Overview</h3>
              <p className="text-sm text-textSecondary leading-relaxed font-normal">{company.overview}</p>
            </div>

            {/* Latest Intelligence */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Latest Intelligence</h3>
              <div className="flex flex-col gap-4">
                {company.latestSignals.map((sig, idx) => (
                  <div key={idx} className="p-4 bg-white/[0.02] border border-white/[0.04] rounded-2xl flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-white leading-snug">{sig.headline}</p>
                      <span className="text-[9px] text-zinc-500 font-semibold shrink-0 whitespace-nowrap mt-0.5">{sig.timestamp}</span>
                    </div>
                    <p className="text-xs text-textSecondary leading-relaxed">{sig.summary}</p>
                    <p className="text-xs text-zinc-300 leading-relaxed"><span className="font-bold text-tealAccent">Why it matters:</span> {sig.whyItMatters}</p>
                    <div className="flex gap-4 mt-1 text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-accent">Impact {sig.impactScore}</span>
                      <span className="text-goldAccent">Trend {sig.trendScore}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Release Timeline */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-6">Interactive Release Timeline</h3>
              <div className="relative border-l border-white/[0.08] ml-2 pl-6 flex flex-col gap-6">
                {company.timeline.map((step, idx) => (
                  <div key={idx} className="relative group">
                    <span className="absolute -left-9 top-1 w-2.5 h-2.5 rounded-full bg-accent border border-ink group-hover:scale-125 transition-transform"></span>
                    <strong className="text-xs text-accent block">{step.date}</strong>
                    <p className="text-xs text-textSecondary mt-0.5 leading-relaxed">{step.event}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Research Section */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Research</h3>
              <div className="flex flex-col gap-4">
                {company.research.map((paper, idx) => (
                  <div key={idx} className="pb-4 border-b border-white/[0.04] last:border-0 last:pb-0">
                    <span className="font-bold text-white block leading-snug text-sm">{paper.title}</span>
                    <p className="text-xs text-textSecondary mt-1.5 leading-relaxed">{paper.summary}</p>
                    <div className="flex items-center justify-between mt-2.5">
                      <span className="text-[10px] text-zinc-500 font-semibold">{paper.citations} &middot; {paper.date}</span>
                      <Link href="/research" className="text-[10px] text-accent font-bold hover:underline">Read Paper &rarr;</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Insight */}
            <div data-animate className="bg-gradient-to-br from-accent/10 to-tealAccent/5 border border-accent/20 p-6 rounded-3xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest text-accent">AI Insight &middot; Novique Exclusive</h3>
                <span className="text-[10px] font-extrabold text-tealAccent bg-tealAccent/10 border border-tealAccent/20 px-2.5 py-0.5 rounded-full">
                  {company.aiInsight.confidence}% Confidence
                </span>
              </div>
              <p className="text-sm text-textSecondary leading-relaxed">{company.aiInsight.paragraph}</p>
              <p className="text-xs text-zinc-300 leading-relaxed"><span className="font-bold text-white">Why it matters:</span> {company.aiInsight.whyItMatters}</p>
              <div>
                <span className="text-[10px] font-bold text-textSecondary uppercase tracking-wider block mb-2">Key Takeaways</span>
                <ul className="flex flex-col gap-1.5">
                  {company.aiInsight.keyTakeaways.map((kt, idx) => (
                    <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                      <span className="text-accent shrink-0">&bull;</span>
                      <span>{kt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-white/[0.06]">
                <span className="text-[10px] font-bold text-textSecondary uppercase tracking-wider block mb-1">Recommended Follow-up</span>
                <p className="text-xs text-zinc-300 leading-relaxed">{company.aiInsight.recommendedFollowUp}</p>
              </div>
            </div>

          </div>

          {/* Sidebar Columns */}
          <div className="flex flex-col gap-6">

            {/* Top Models */}
            <div id="top-models" data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl scroll-mt-24">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Top Models</h3>
              {topModels.length === 0 ? (
                <p className="text-xs text-textSecondary">No models tracked for this company yet.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {topModels.map((m) => {
                    const released = formatReleased(m.released);
                    return (
                      <div key={m.name} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 flex flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          {m.catalogSlug ? (
                            <Link href={`/models/${m.catalogSlug}`} className="text-sm font-bold text-white hover:text-accent transition-colors">
                              {m.name} &rarr;
                            </Link>
                          ) : (
                            <span className="text-sm font-bold text-white">{m.name}</span>
                          )}
                          {released && <span className="text-[10px] text-zinc-500 shrink-0">{released}</span>}
                        </div>
                        <p className="text-xs text-textSecondary leading-relaxed">{m.summary}</p>
                        {(m.facts?.length || m.license) && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {m.facts?.map((f) => (
                              <span key={f} className="text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-white/[0.06] text-zinc-400">{f}</span>
                            ))}
                            {m.license && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-tealAccent/20 text-tealAccent">{m.license}</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <p className="text-[10px] text-zinc-500">
                    Source:{" "}
                    {Array.from(new Set(topModels.map((m) => m.source))).map((src, i) => (
                      <span key={src}>
                        {i > 0 && ", "}
                        <a href={src} target="_blank" rel="noopener noreferrer" className="hover:text-zinc-300 underline-offset-2 hover:underline">
                          {decodeURIComponent(src.split("/wiki/")[1] ?? src).replace(/_/g, " ")}
                        </a>
                      </span>
                    ))}
                  </p>
                </div>
              )}
            </div>

            {/* Product Ecosystem */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Product Ecosystem</h3>
              <div className="flex flex-wrap gap-2">
                {company.productEcosystem.map((prod) => (
                  <span key={prod} className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] text-zinc-300">
                    {prod}
                  </span>
                ))}
              </div>
            </div>

            {/* Company Activity */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Company Activity</h3>
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-zinc-400">GitHub Activity</span>
                    <span className="text-[10px] font-extrabold text-tealAccent bg-tealAccent/10 border border-tealAccent/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {company.githubActivity.level}
                    </span>
                  </div>
                  <p className="text-xs text-textSecondary leading-relaxed">{company.githubActivity.detail}</p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-zinc-400 block mb-2">Recent Product Launches</span>
                  <ul className="flex flex-col gap-1.5">
                    {company.recentLaunches.map((launch, idx) => (
                      <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                        <span className="text-accent shrink-0">&bull;</span>
                        <span>{launch}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Competitors */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Competitors</h3>
              <div className="flex flex-col gap-2">
                {company.competitors.map((slug) => {
                  const comp = COMPANY_DATABASE[slug];
                  if (!comp) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/companies/${slug}`}
                      className="text-xs font-semibold p-2.5 rounded-xl border border-white/[0.06] hover:border-tealAccent bg-white/[0.02] transition-all flex items-center justify-between"
                    >
                      <span>{comp.name}</span>
                      <span className="text-[9px] text-[#9AA8BD]">&rarr;</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Company Health Dashboard */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Company Health Dashboard</h3>
              <div className="flex flex-col gap-3.5">
                {company.health.map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span className="text-zinc-400">{m.label}</span>
                      <span className="text-white"><AnimatedNumber value={m.value} /></span>
                    </div>
                    <MeterBar value={m.value} colorClass={m.label === "Overall Rating" ? "bg-goldAccent" : "bg-accent"} />
                  </div>
                ))}
              </div>
            </div>

            {/* AI DNA */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">AI DNA &middot; Novique Exclusive</h3>
              <p className="text-[11px] text-textSecondary mb-4">Technology focus split across the company&apos;s model portfolio.</p>
              <div className="flex flex-col gap-3.5">
                {company.aiDna.map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span className="text-zinc-400">{d.label}</span>
                      <span className="text-white">{d.value}%</span>
                    </div>
                    <MeterBar value={d.value} colorClass="bg-tealAccent" />
                  </div>
                ))}
              </div>
            </div>

            {/* Strategic Focus */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Strategic Focus</h3>
              <div className="flex flex-col gap-3.5">
                {company.strategicFocus.map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span className="text-zinc-400">{d.label}</span>
                      <span className="text-white">{d.value}%</span>
                    </div>
                    <MeterBar value={d.value} colorClass="bg-goldAccent" />
                  </div>
                ))}
              </div>
            </div>

            {/* Workforce Insights */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">Workforce Insights</h3>
              <p className="text-[11px] text-textSecondary mb-4">
                Directional, estimated departmental split. No verified LinkedIn or HR data exists for this mock dataset;
                treat these as illustrative signals only, not precise real figures.
              </p>
              <div className="flex flex-col gap-3.5">
                {company.workforce.map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span className="text-zinc-400">{d.label}</span>
                      <span className="text-white">~{d.value}%</span>
                    </div>
                    <MeterBar value={d.value} colorClass="bg-accent" />
                  </div>
                ))}
              </div>
            </div>

            {/* Related Learning */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Related Learning</h3>
              <div className="flex flex-wrap gap-2">
                {company.relatedLearning.map((topic) => (
                  <Link
                    key={topic}
                    href="/learning"
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-white/[0.08] hover:border-accent hover:text-white bg-white/[0.02] transition-all"
                  >
                    {topic}
                  </Link>
                ))}
              </div>
            </div>

            {/* Related Companies */}
            <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-4">Related Companies</h3>
              <div className="flex flex-col gap-2">
                {company.relatedCompanies.map((slug) => {
                  const rel = COMPANY_DATABASE[slug];
                  if (!rel) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/companies/${slug}`}
                      className="text-xs font-semibold p-2.5 rounded-xl border border-white/[0.06] hover:border-accent bg-white/[0.02] transition-all flex items-center justify-between"
                    >
                      <span>{rel.name}</span>
                      <span className="text-[9px] text-[#9AA8BD]">&rarr;</span>
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

        {/* Strategic Analysis */}
        <div data-animate className="bg-panel border border-white/[0.05] p-6 rounded-3xl">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#9AA8BD] mb-1">Strategic Analysis</h3>
          <p className="text-[11px] text-textSecondary mb-5">
            Novique&apos;s independent read on {company.name}&apos;s competitive position.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <span className="text-[10px] font-extrabold text-positive uppercase tracking-wider block mb-2.5">Strengths</span>
              <ul className="flex flex-col gap-2">
                {company.strengths.map((s, idx) => (
                  <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                    <span className="text-positive shrink-0">&bull;</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-negative uppercase tracking-wider block mb-2.5">Weaknesses</span>
              <ul className="flex flex-col gap-2">
                {company.weaknesses.map((w, idx) => (
                  <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                    <span className="text-negative shrink-0">&bull;</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-tealAccent uppercase tracking-wider block mb-2.5">Recommended Use Cases</span>
              <ul className="flex flex-col gap-2">
                {company.recommendedUseCases.map((u, idx) => (
                  <li key={idx} className="text-xs text-textSecondary leading-relaxed flex gap-2">
                    <span className="text-tealAccent shrink-0">&bull;</span>
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-goldAccent uppercase tracking-wider block mb-2.5">Alternatives / Competitors</span>
              <div className="flex flex-col gap-2">
                {company.competitors.map((slug) => {
                  const comp = COMPANY_DATABASE[slug];
                  if (!comp) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/companies/${slug}`}
                      className="text-xs font-semibold p-2 rounded-xl border border-white/[0.06] hover:border-goldAccent bg-white/[0.02] transition-all flex items-center justify-between"
                    >
                      <span>{comp.name}</span>
                      <span className="text-[9px] text-[#9AA8BD]">&rarr;</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
