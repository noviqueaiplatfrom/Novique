// Catalog entries for the current generation of models. Names, dates, sizes,
// licenses and sources come from TOP_MODELS (lib/topModels.ts); this file adds
// what the catalog needs on top: type, inputs, availability, purpose tags and
// Novique's editorial ratings. Anything a source doesn't state is left out and
// shown as "Not published" rather than guessed.

import { formatReleased, MAKER_NAMES, TOP_MODELS, topModelSlug, type TopModel } from "@/lib/topModels";
import type {
  EvolutionStep,
  License,
  ModelDetail,
  ModelSummary,
  PurposeTag,
  SupportedFeatures,
} from "@/lib/modelTypes";

// coding, reasoning, creativity, multimodal, value, speed (0-100, editorial)
type Scores = [number, number, number, number, number, number];

interface Spec {
  kind: string;
  family: string;
  license: License;
  version?: string;
  api?: boolean;
  context?: number;
  input?: string;
  output?: string;
  pricing?: string;
  freePlan?: string;
  subscription?: string;
  bestFor: string;
  tags: PurposeTag[];
  scores: Scores;
  ai: number;
  popularity: number;
  logo: [string, ModelSummary["logoColor"]];
  notes?: string[];
  limitations?: string[];
  availability?: string[];
  integrations?: string[];
  features?: Partial<SupportedFeatures>;
  benchmarks?: { name: string; score: string }[];
  searchQuery?: string;
}

const NOT_PUBLISHED = "Not published";

const SPECS: Record<string, Spec> = {
  // OpenAI
  "gpt-6-3": {
    kind: "Frontier Model", family: "GPT-6 Family", license: "Commercial",
    bestFor: "General-purpose reasoning, coding & writing in ChatGPT",
    tags: ["Reasoning", "Coding", "Writing", "Research", "Agents", "Enterprise"],
    scores: [96, 97, 93, 88, 72, 78], ai: 97, popularity: 96, logo: ["6.3", "teal"],
    availability: ["ChatGPT"],
  },
  "gpt-6-2": {
    kind: "Frontier Model", family: "GPT-6 Family", license: "Commercial", version: "Sol, Astra",
    bestFor: "Frontier reasoning with a lower-cost Sol option",
    tags: ["Reasoning", "Coding", "Writing", "Research", "Enterprise"],
    scores: [95, 96, 92, 87, 74, 78], ai: 95, popularity: 88, logo: ["6.2", "teal"],
    notes: ["Released in two versions: Sol and Astra."],
  },
  "gpt-6": {
    kind: "Frontier Model", family: "GPT-6 Family", license: "Commercial", version: "Luna, Sol, Astra",
    bestFor: "Frontier reasoning across three capability tiers",
    tags: ["Reasoning", "Coding", "Writing", "Research", "Enterprise"],
    scores: [94, 95, 92, 86, 75, 77], ai: 94, popularity: 90, logo: ["G6", "teal"],
    notes: [
      "Three versions: Luna, Sol and Astra, with Astra the most capable.",
      "Astra is partly based on a \"looped transformers\" architecture.",
      "GPT-6.1 Sol was described as near-Astra intelligence at a significantly lower cost per task.",
      "GPT-6 Cyber released November 5, 2026, initially to a selected group of customers.",
    ],
    limitations: ["The looped-transformer architecture is described as more efficient but harder to monitor."],
  },

  // Anthropic
  "claude-fable-5-2": {
    kind: "Frontier Model", family: "Claude Fable", license: "Commercial", api: true,
    bestFor: "Frontier reasoning, coding & long agentic work",
    tags: ["Reasoning", "Coding", "Agents", "Writing", "Research", "Enterprise"],
    scores: [97, 98, 93, 86, 70, 74], ai: 98, popularity: 92, logo: ["F5", "accent"],
    notes: ["Generally available with added safeguards around high-risk areas.", "Knowledge cutoff: June 2026."],
    limitations: ["Safeguards limit its use in high-risk areas such as cybersecurity and biology."],
  },
  "claude-opus-5-5": {
    kind: "Frontier Model", family: "Claude 5.5 Family", license: "Commercial", api: true,
    bestFor: "Deep multi-step reasoning & complex coding",
    tags: ["Reasoning", "Coding", "Agents", "Writing", "Research", "Enterprise"],
    scores: [97, 97, 92, 85, 68, 72], ai: 96, popularity: 90, logo: ["O5", "accent"],
    notes: ["Knowledge cutoff: June 2026."],
  },
  "claude-sonnet-5-5": {
    kind: "Frontier Model", family: "Claude 5.5 Family", license: "Commercial", api: true,
    bestFor: "Everyday coding, agents & writing at mid-tier cost",
    tags: ["Coding", "Agents", "Writing", "Reasoning", "Enterprise"],
    scores: [95, 94, 91, 84, 80, 82], ai: 94, popularity: 91, logo: ["S5", "accent"],
    notes: ["Knowledge cutoff: June 2026."],
  },

  // Google DeepMind
  "gemini-4-argon": {
    kind: "Frontier Model", family: "Gemini 4 Family", license: "Commercial",
    bestFor: "Conversation & coding for Google AI subscribers",
    tags: ["Coding", "Reasoning", "Writing", "Research"],
    scores: [95, 96, 91, 90, 74, 78], ai: 96, popularity: 89, logo: ["G4", "gold"],
    subscription: "Google AI Pro and Ultra subscribers",
    availability: ["Google AI Pro", "Google AI Ultra"],
  },
  "gemini-3-8-flash": {
    kind: "Fast Model", family: "Gemini 3 Family", license: "Commercial",
    bestFor: "Fast, lower-cost everyday tasks",
    tags: ["Fast", "Cheap", "Writing"],
    scores: [88, 88, 85, 86, 90, 95], ai: 89, popularity: 84, logo: ["3.8", "gold"],
  },

  // Meta
  "muse-spark": {
    kind: "Assistant Model", family: "Muse", license: "Undisclosed",
    bestFor: "Meta AI assistant experiences",
    tags: ["Writing", "Reasoning"],
    scores: [90, 91, 90, 85, 80, 82], ai: 91, popularity: 85, logo: ["MS", "accent"],
    notes: ["Built by Meta Superintelligence Labs; replaced Llama in Meta's chatbots."],
    availability: ["Meta AI chatbots across Meta services"],
  },
  "llama-4-maverick": {
    kind: "Open-Weight Multimodal Model", family: "Llama 4 Family", license: "Open Source",
    version: "Llama-4-Maverick-17B-128E", context: 1_000_000, input: "Text, Images", output: "Text",
    bestFor: "Self-hosted multimodal assistants",
    tags: ["Multimodal", "Vision", "Writing"],
    scores: [85, 86, 85, 84, 92, 80], ai: 86, popularity: 84, logo: ["L4", "accent"],
    notes: ["Mixture of experts with 128 experts; co-distilled from Llama 4 Behemoth.", "Supports 12 languages; knowledge cutoff August 2024."],
    limitations: [
      "Meta's LMArena result came from an experimental chat version that differed from the public release.",
      "Llama 4 Community License terms apply.",
    ],
    integrations: ["Hugging Face"],
  },
  "llama-4-scout": {
    kind: "Open-Weight Multimodal Model", family: "Llama 4 Family", license: "Open Source",
    context: 10_000_000, input: "Text, Images", output: "Text",
    bestFor: "Very long documents on self-hosted hardware",
    tags: ["Multimodal", "Vision", "Fast"],
    scores: [80, 82, 80, 80, 93, 86], ai: 83, popularity: 78, logo: ["L4", "accent"],
    notes: ["Mixture of experts with 16 experts, trained from scratch.", "10M-token context window."],
    limitations: ["Llama 4 Community License terms apply."],
  },

  // Mistral
  "mistral-large-4": {
    kind: "Open-Weight Frontier Model", family: "Mistral Large", license: "Open Source",
    bestFor: "Open-weight flagship for enterprise deployments",
    tags: ["Reasoning", "Coding", "Enterprise", "Writing"],
    scores: [91, 92, 89, 82, 86, 80], ai: 92, popularity: 80, logo: ["L4", "gold"],
    notes: ["Mixture of experts; open weights released October 29, 2026."],
    limitations: ["Released under the Mistral Ecosystem Open-Weight License, not a standard open-source license."],
  },
  "mistral-medium-3-5": {
    kind: "Open-Weight Model", family: "Mistral Medium", license: "Open Source",
    bestFor: "Enterprise assistants on Microsoft's stack",
    tags: ["Enterprise", "Writing", "Coding"],
    scores: [88, 88, 87, 80, 88, 84], ai: 88, popularity: 76, logo: ["M3", "gold"],
    notes: ["Added to Microsoft Foundry and Copilot Studio in July 2026."],
    availability: ["Microsoft Foundry", "Copilot Studio"],
  },
  "mistral-small-4": {
    kind: "Open-Weight Multimodal Model", family: "Mistral Small", license: "Open Source",
    input: "Text, Images",
    bestFor: "Efficient multimodal workloads under Apache 2.0",
    tags: ["Multimodal", "Vision", "Fast", "Cheap", "Coding"],
    scores: [84, 84, 82, 82, 93, 90], ai: 85, popularity: 78, logo: ["S4", "gold"],
  },

  // Cursor
  "cursor-composer-2": {
    kind: "Coding Model", family: "Composer", license: "Commercial",
    bestFor: "Agentic coding inside Cursor",
    tags: ["Coding", "Agents", "Fast"],
    scores: [93, 86, 78, 60, 84, 90], ai: 88, popularity: 82, logo: ["C2", "accent"],
    availability: ["Cursor"], searchQuery: "Composer 2",
  },
  "cursor-composer": {
    kind: "Coding Model", family: "Composer", license: "Commercial",
    bestFor: "Fast coding inside Cursor",
    tags: ["Coding", "Agents", "Fast"],
    scores: [88, 82, 75, 55, 82, 90], ai: 84, popularity: 75, logo: ["Co", "accent"],
    availability: ["Cursor 2.0"], searchQuery: "Cursor Composer",
  },

  // Perplexity
  "perplexity-sonar-2": {
    kind: "Search-Augmented Language Model", family: "Sonar Family", license: "Commercial",
    bestFor: "Answer engine with live web sources",
    tags: ["Research"],
    scores: [84, 86, 80, 70, 84, 90], ai: 86, popularity: 74, logo: ["S2", "teal"],
    features: { webSearch: true },
    availability: ["Perplexity"], searchQuery: "Perplexity Sonar",
  },
  "perplexity-r1-1776": {
    kind: "Reasoning Model", family: "R1 1776", license: "Undisclosed",
    bestFor: "Step-by-step reasoning",
    tags: ["Reasoning", "Math"],
    scores: [84, 88, 76, 50, 85, 72], ai: 84, popularity: 66, logo: ["R1", "teal"],
    notes: ["Post-trained by Perplexity on top of DeepSeek R1."],
    searchQuery: "R1 1776",
  },

  // Microsoft
  "phi-4-reasoning-vision-15b": {
    kind: "Small Vision-Language Model", family: "Phi-4 Family", license: "Open Source",
    input: "Text, Images", output: "Text",
    bestFor: "On-device image understanding with optional reasoning",
    tags: ["Vision", "Multimodal", "Reasoning", "Fast", "Cheap"],
    scores: [76, 82, 72, 80, 94, 90], ai: 80, popularity: 70, logo: ["P4", "teal"],
    searchQuery: "Phi-4",
  },

  // xAI
  "grok-4-7": {
    kind: "Frontier Model", family: "Grok 4 Family", license: "Commercial",
    bestFor: "Reasoning & coding with Grok",
    tags: ["Reasoning", "Coding", "Agents"],
    scores: [94, 95, 88, 84, 80, 82], ai: 94, popularity: 84, logo: ["4.7", "accent"],
    notes: ["Priced the same as Grok 4.6.", "Training used data from Cursor."],
    limitations: ["Uses more tokens than Grok 4.6 on the same tasks."],
  },
  "grok-4-6": {
    kind: "Frontier Model", family: "Grok 4 Family", license: "Commercial", api: true,
    bestFor: "Grok through the API and enterprise platforms",
    tags: ["Reasoning", "Coding", "Agents", "Enterprise"],
    scores: [93, 93, 87, 83, 82, 83], ai: 93, popularity: 82, logo: ["4.6", "accent"],
    availability: ["GitHub Copilot", "Amazon Bedrock"],
    integrations: ["SpaceXSI API", "GitHub Copilot", "Amazon Bedrock"],
  },
  "grok-4-5": {
    kind: "Coding Model", family: "Grok 4 Family", license: "Commercial", api: true,
    pricing: "$2.00 / million input, $6.00 / million output tokens",
    bestFor: "Low-cost coding & agentic tasks",
    tags: ["Coding", "Agents", "Cheap", "Fast"],
    scores: [93, 90, 84, 75, 90, 88], ai: 91, popularity: 80, logo: ["4.5", "accent"],
    notes: [
      "Co-developed with Cursor.",
      "Trained on tens of thousands of Nvidia GB300 GPUs, with RL on hundreds of thousands of software-engineering tasks.",
    ],
    limitations: ["Not available in the EU at launch."],
    availability: ["Grok Build", "Cursor"],
    integrations: ["SpaceXSI API console", "Cursor"],
  },

  // DeepSeek
  "deepseek-v4-1": {
    kind: "Open-Weight Multimodal Model", family: "DeepSeek V4 Family", license: "Open Source",
    bestFor: "Open-weight coding & multimodal work",
    tags: ["Coding", "Multimodal", "Reasoning", "Cheap"],
    scores: [93, 93, 86, 84, 95, 84], ai: 93, popularity: 88, logo: ["V4", "teal"],
    notes: [
      "Natively multimodal, on a new architecture.",
      "The October 17 update (V4.1 Flash 1017) added more coding training.",
      "V4.1 Flash 1017 was the most-used model on OpenRouter the week after release.",
    ],
    availability: ["OpenRouter"],
  },
  "deepseek-v4-pro": {
    kind: "Open-Weight Frontier Model", family: "DeepSeek V4 Family", license: "Open Source",
    context: 1_000_000,
    bestFor: "Very long context on open weights",
    tags: ["Reasoning", "Coding"],
    scores: [92, 93, 86, 78, 92, 78], ai: 92, popularity: 82, logo: ["V4", "teal"],
    notes: ["Preview on April 24, 2026; full version on August 13, 2026."],
  },
  "deepseek-v4-flash": {
    kind: "Open-Weight Model", family: "DeepSeek V4 Family", license: "Open Source",
    context: 1_000_000,
    bestFor: "Low-cost long-context inference",
    tags: ["Fast", "Cheap", "Coding"],
    scores: [88, 88, 84, 74, 96, 90], ai: 88, popularity: 80, logo: ["V4", "teal"],
    notes: ["Preview on April 24, 2026; full version on July 31, 2026."],
  },

  // Cohere
  "command-a-plus": {
    kind: "Enterprise Model", family: "Command A Family", license: "Commercial",
    bestFor: "Enterprise assistants and RAG",
    tags: ["Enterprise", "Writing", "Research"],
    scores: [86, 87, 84, 75, 84, 84], ai: 87, popularity: 70, logo: ["A+", "gold"],
    searchQuery: "Command A",
  },
  "command-a-reasoning": {
    kind: "Reasoning Model", family: "Command A Family", license: "Commercial",
    bestFor: "Enterprise reasoning tasks",
    tags: ["Reasoning", "Enterprise"],
    scores: [84, 89, 80, 70, 82, 76], ai: 85, popularity: 64, logo: ["AR", "gold"],
    searchQuery: "Command A",
  },
  "aya-vision": {
    kind: "Vision-Language Model", family: "Aya", license: "Open Source",
    bestFor: "Image description, translation & summaries for research",
    tags: ["Vision", "Multimodal", "Research"],
    scores: [65, 72, 74, 82, 88, 82], ai: 76, popularity: 58, logo: ["Ay", "gold"],
    notes: ["Introduced by Cohere's nonprofit research lab."],
    limitations: ["Free for research but not permitted for commercial use."],
  },

  // Hugging Face
  smollm3: {
    kind: "Small Language Model", family: "SmolLM", license: "Open Source",
    bestFor: "Small multilingual model with reasoning",
    tags: ["Fast", "Cheap", "Reasoning"],
    scores: [62, 66, 64, 40, 95, 95], ai: 70, popularity: 62, logo: ["S3", "gold"],
    notes: ["Supports six languages, reasoning and long context."],
    integrations: ["Hugging Face"],
  },
  smolvlm: {
    kind: "Small Vision-Language Model", family: "SmolLM", license: "Open Source",
    input: "Text, Images", output: "Text",
    bestFor: "Memory-efficient, on-device image understanding",
    tags: ["Vision", "Multimodal", "Fast", "Cheap"],
    scores: [50, 55, 55, 70, 95, 94], ai: 64, popularity: 55, logo: ["SV", "gold"],
    integrations: ["Hugging Face"],
  },
  smollm2: {
    kind: "Small Language Model", family: "SmolLM", license: "Open Source",
    bestFor: "On-device text generation",
    tags: ["Fast", "Cheap"],
    scores: [48, 50, 52, 30, 96, 97], ai: 60, popularity: 55, logo: ["S2", "gold"],
    integrations: ["Hugging Face"],
  },

  // NVIDIA
  "nemotron-3-5-lightning": {
    kind: "Open-Weight Agent Model", family: "Nemotron 3 Family", license: "Open Source",
    bestFor: "Fast local agents",
    tags: ["Agents", "Fast", "Cheap"],
    scores: [80, 80, 74, 60, 92, 95], ai: 82, popularity: 66, logo: ["N3", "accent"],
    notes: ["Hybrid Mamba, Transformer and mixture-of-experts design."],
    integrations: ["NVIDIA NIM"],
  },
  "nemotron-3-ultra": {
    kind: "Open-Weight Reasoning Model", family: "Nemotron 3 Family", license: "Open Source",
    bestFor: "Complex reasoning on open weights",
    tags: ["Reasoning", "Enterprise", "Math"],
    scores: [88, 92, 82, 70, 86, 72], ai: 89, popularity: 70, logo: ["N3", "accent"],
    notes: ["Hybrid Mamba, Transformer and mixture-of-experts design."],
    integrations: ["NVIDIA NIM"],
  },
  "nemotron-3-nano-omni": {
    kind: "Open-Weight Multimodal Model", family: "Nemotron 3 Family", license: "Open Source",
    input: "Text, Images, Video, Audio",
    bestFor: "Multimodal agents across text, image, video & audio",
    tags: ["Multimodal", "Vision", "Audio", "Video", "Agents"],
    scores: [74, 76, 72, 88, 90, 88], ai: 80, popularity: 64, logo: ["NO", "accent"],
    integrations: ["NVIDIA NIM"],
  },

  // Stability AI
  "stable-audio-2-5": {
    kind: "Audio Generation Model", family: "Stable Audio", license: "Undisclosed",
    input: "Text", output: "Audio",
    bestFor: "Generating music and sound from prompts",
    tags: ["Audio"],
    scores: [20, 30, 86, 80, 80, 80], ai: 78, popularity: 60, logo: ["SA", "gold"],
    features: { text: false, audio: true },
  },
  "stable-video-diffusion": {
    kind: "Video Generation Model", family: "Stable Video", license: "Undisclosed",
    output: "Video",
    bestFor: "Generating short video clips",
    tags: ["Video"],
    scores: [15, 25, 84, 82, 80, 60], ai: 72, popularity: 58, logo: ["SV", "gold"],
    features: { text: false, video: true },
  },

  // Alibaba
  "qwen4-max": {
    kind: "Frontier Multimodal Model", family: "Qwen4 Family", license: "Undisclosed",
    input: "Text, Images, Video",
    bestFor: "Multimodal reasoning across text, image & video",
    tags: ["Multimodal", "Vision", "Video", "Reasoning", "Coding"],
    scores: [94, 95, 88, 90, 82, 80], ai: 94, popularity: 82, logo: ["Q4", "teal"],
    limitations: ["Release details are still thinly sourced."],
    searchQuery: "Qwen",
  },
  "qwen3-8-max": {
    kind: "Open-Weight Frontier Model", family: "Qwen3 Family", license: "Open Source",
    context: 1_000_000,
    bestFor: "Very large open-weight model for long context",
    tags: ["Reasoning", "Coding", "Enterprise"],
    scores: [92, 93, 86, 82, 88, 78], ai: 92, popularity: 78, logo: ["Q3", "teal"],
    notes: [
      "Preview in July 2026; cloud version August 3, 2026.",
      "Open weights released August 12, 2026 as Qwen3.8-2.4T-A95B.",
    ],
    limitations: [
      "The open-weights release omits the cloud model's image input and non-thinking mode.",
      "Providers with more than US$50 million in revenue within 12 months need a commercial license from Alibaba.",
    ],
    searchQuery: "Qwen",
  },
};

// ---------------------------------------------------------------------------

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const stars = (n: number) => (n >= 93 ? 5 : n >= 85 ? 4 : n >= 75 ? 3 : n >= 60 ? 2 : 1);

function isoDate(released?: string): string {
  if (!released) return "";
  const [y, m = "01", d = "01"] = released.split("-");
  return `${y}-${m}-${d}`;
}

const TAG_BEST_FOR: Partial<Record<PurposeTag, string>> = {
  Coding: "Software Development",
  Agents: "AI Agents",
  Reasoning: "Complex Reasoning",
  Research: "Research",
  Writing: "Writing",
  Enterprise: "Enterprise",
  Multimodal: "Multimodal Apps",
  Vision: "Image Understanding",
  Audio: "Audio",
  Video: "Video",
  Fast: "Low-Latency Apps",
  Cheap: "Cost-Sensitive Workloads",
  "Long Context": "Long Documents",
  "Open Source": "Self-Hosting",
  Math: "Math",
};

const TAG_USE_CASES: Partial<Record<PurposeTag, string>> = {
  Coding: "Coding assistants and code review",
  Agents: "Multi-step agent workflows",
  Reasoning: "Analysis that needs step-by-step reasoning",
  Research: "Research and source-backed answers",
  Writing: "Drafting and editing long-form text",
  Enterprise: "Internal enterprise assistants",
  Multimodal: "Apps that mix text with other media",
  Vision: "Understanding screenshots, photos and documents",
  Audio: "Music and sound generation",
  Video: "Video generation",
  Fast: "High-volume, low-latency requests",
  "Long Context": "Whole-document and codebase analysis",
  "Open Source": "Self-hosted or fine-tuned deployments",
};

const TAG_INDUSTRIES: Partial<Record<PurposeTag, string>> = {
  Coding: "Software Engineering",
  Agents: "Business Automation",
  Research: "Research & Academia",
  Writing: "Media & Publishing",
  Enterprise: "Enterprise IT",
  Vision: "Retail & E-commerce",
  Audio: "Music & Audio",
  Video: "Film & Video",
  Multimodal: "Creative & Design",
  Math: "Finance & Analytics",
};

const TAG_SKILLS: Partial<Record<PurposeTag, string>> = {
  Coding: "Code review and testing",
  Agents: "Agentic workflow design",
  Reasoning: "Prompt design for multi-step tasks",
  Research: "Source evaluation",
  "Open Source": "Self-hosting / inference ops",
  "Long Context": "Long-context prompt design",
  Multimodal: "Multimodal pipeline integration",
  Vision: "Image data preparation",
  Audio: "Audio prompt design",
  Video: "Video prompt design",
  Enterprise: "Access control and governance",
};

const RATED_TAGS = new Set<PurposeTag>(["Open Source", "Commercial", "API Available", "Free"]);

function allTags(spec: Spec): PurposeTag[] {
  const tags = new Set<PurposeTag>(spec.tags);
  if (spec.license === "Open Source") {
    tags.add("Open Source");
    tags.add("Free");
  }
  if (spec.license === "Commercial") tags.add("Commercial");
  if (spec.api) tags.add("API Available");
  if ((spec.context ?? 0) >= 500_000) tags.add("Long Context");
  return Array.from(tags);
}

function pick<T>(tags: PurposeTag[], map: Partial<Record<PurposeTag, T>>, limit: number, fallback: T[]): T[] {
  const out = tags.map((t) => map[t]).filter((x): x is T => x !== undefined);
  return (out.length ? Array.from(new Set(out)) : fallback).slice(0, limit);
}

function releaseFrequency(family: TopModel[]): string {
  const months = family
    .filter((m) => m.released && m.released.length >= 7)
    .map((m) => {
      const [y, mo] = m.released!.split("-").map(Number);
      return y * 12 + mo;
    })
    .sort((a, b) => a - b);
  if (months.length < 2) return "Not enough releases to rate";
  const gap = (months[months.length - 1] - months[0]) / (months.length - 1);
  return gap < 2 ? "Very frequent" : gap < 4 ? "Frequent" : gap < 8 ? "Steady" : "Occasional";
}

interface Entry {
  slug: string;
  companySlug: string;
  top: TopModel;
  spec: Spec;
  tags: PurposeTag[];
}

const ENTRIES: Entry[] = Object.entries(TOP_MODELS).flatMap(([companySlug, models]) =>
  models.flatMap((top) => {
    const slug = topModelSlug(top);
    const spec = SPECS[slug];
    return spec ? [{ slug, companySlug, top, spec, tags: allTags(spec) }] : [];
  })
);

function alternativesFor(entry: Entry): ModelDetail["alternatives"] {
  const mine = entry.tags.filter((t) => !RATED_TAGS.has(t));
  return ENTRIES.filter((e) => e.companySlug !== entry.companySlug)
    .map((e) => {
      const shared = e.tags.filter((t) => mine.includes(t) && !RATED_TAGS.has(t));
      return { e, shared, score: shared.length * 10 - Math.abs(e.spec.ai - entry.spec.ai) };
    })
    .filter((x) => x.shared.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(({ e, shared }) => ({
      slug: e.slug,
      name: e.top.name,
      reason:
        `Also suited to ${shared.slice(0, 3).join(", ").toLowerCase()}` +
        (e.spec.license === "Open Source" && entry.spec.license !== "Open Source" ? ", with open weights." : "."),
    }));
}

function buildDetail(entry: Entry): ModelDetail {
  const { slug, companySlug, top, spec, tags } = entry;
  const [coding, reasoning, creativity, multimodal, value, speed] = spec.scores;
  const family = TOP_MODELS[companySlug] ?? [];
  const released = formatReleased(top.released) ?? NOT_PUBLISHED;
  const pricing = spec.pricing ?? NOT_PUBLISHED;
  const input = spec.input ?? NOT_PUBLISHED;
  const output = spec.output ?? (spec.input ? "Text" : NOT_PUBLISHED);
  const has = (kind: string) => (input.includes(kind) || output.includes(kind) ? true : null);

  const features: SupportedFeatures = {
    text: true,
    images: has("Image"),
    audio: has("Audio"),
    video: has("Video"),
    pdfs: null,
    functionCalling: null,
    mcp: null,
    toolUse: null,
    webSearch: null,
    streaming: null,
    fineTuning: spec.license === "Open Source" ? true : null,
    jsonMode: null,
    vision: input.includes("Image") ? true : null,
    ...spec.features,
  };

  const dna = {
    reasoning,
    coding,
    creativity,
    vision: multimodal,
    math: clamp(reasoning * 0.7 + coding * 0.3),
    agents: clamp((reasoning + coding) / 2 + (tags.includes("Agents") ? 2 : -3)),
    toolUse: clamp((reasoning + coding) / 2 + (tags.includes("Agents") ? 1 : -4)),
  };

  const familySteps: EvolutionStep[] = family
    .slice()
    .sort((a, b) => (a.released ?? "9999").localeCompare(b.released ?? "9999"))
    .map((m) => ({
      label: m.name,
      date: formatReleased(m.released) ?? "Undated",
      note: m.summary,
      current: m === top,
    }));

  const limitations = [...(spec.limitations ?? [])];
  if (!spec.benchmarks?.length) limitations.push("No benchmark figures published in Novique's sources yet.");

  const facts = top.facts?.length ? ` ${top.facts.join(". ")}.` : "";

  return {
    slug,
    name: top.name,
    maker: MAKER_NAMES[companySlug] ?? companySlug,
    version: spec.version ?? top.name,
    family: spec.family,
    releaseDate: released,
    license: spec.license,
    apiAvailable: spec.api ?? null,
    contextWindow: spec.context ? `${spec.context.toLocaleString("en-US")} tokens` : NOT_PUBLISHED,
    contextWindowTokens: spec.context ?? 0,
    inputTypes: input,
    outputTypes: output,
    latency: NOT_PUBLISHED,
    pricing,
    latestUpdate: released,
    communityRating: null,
    aiScore: spec.ai,
    logoLetter: spec.logo[0],
    logoColor: spec.logo[1],
    capabilities: top.summary + facts + (top.license ? ` License: ${top.license}.` : ""),
    benchmarks: spec.benchmarks ?? [],
    updates: spec.notes ?? [`Released ${released}.`],
    timeline: familySteps.map((s) => ({ date: s.date, update: `${s.label}: ${s.note}` })),
    papers: [],
    dna,
    bestForTags: pick(tags, TAG_BEST_FOR, 5, ["General Assistance"]),
    limitations,
    personality: {
      creativity: stars(creativity),
      precision: stars(reasoning),
      reasoning: stars(reasoning),
      conversation: stars((creativity + reasoning) / 2),
      codingStyle: stars(coding),
      riskTaking: 3,
      humor: 3,
    },
    features,
    pricingDetail: {
      freePlan: spec.freePlan ?? (spec.license === "Open Source" ? "Open weights available to download (license terms apply)" : NOT_PUBLISHED),
      apiCost: pricing,
      subscription: spec.subscription ?? NOT_PUBLISHED,
      enterprise: NOT_PUBLISHED,
    },
    benchmarkStars: {
      coding: stars(coding),
      math: stars(dna.math),
      reasoning: stars(reasoning),
      writing: stars(creativity),
      vision: stars(multimodal),
      speed: stars(speed),
      accuracy: stars(reasoning),
    },
    useCases: pick(tags, TAG_USE_CASES, 4, ["General assistance"]),
    evolutionChain: familySteps,
    adoption: spec.availability ?? [],
    integrations: spec.integrations ?? [],
    communitySentimentSummary:
      "Novique hasn't gathered enough community discussion to summarize yet. Live coverage from the feed is shown under In the News.",
    overallSentiment: null,
    alternatives: alternativesFor(entry),
    suitability: [
      { label: "Software Developers", score: coding },
      { label: "Researchers", score: reasoning },
      { label: "Enterprise Teams", score: clamp((reasoning + value) / 2 + (tags.includes("Enterprise") ? 4 : 0)) },
      { label: "Founders", score: clamp((value + speed) / 2) },
    ],
    health: {
      releaseFrequency: releaseFrequency(family),
      improvementVelocity: "Not yet rated",
      communityAdoption: "Not yet rated",
      enterpriseAdoption: "Not yet rated",
      ecosystemGrowth: "Not yet rated",
      apiStability: spec.api ? "Active" : "Not yet rated",
      documentationQuality: "Not yet rated",
    },
    industriesAffected: pick(tags, TAG_INDUSTRIES, 4, ["Technology"]),
    skillsRequired: pick(tags, TAG_SKILLS, 3, ["Prompt design"]),
    companySlug,
    status: "current",
    estimated: true,
    sources: [{ label: `Wikipedia: ${decodeURIComponent(top.source.split("/wiki/")[1] ?? top.source).replace(/_/g, " ")}`, url: top.source }],
    searchQuery: spec.searchQuery ?? top.name,
  };
}

function buildSummary(entry: Entry): ModelSummary {
  const { slug, companySlug, top, spec, tags } = entry;
  const [coding, reasoning, creativity, multimodal, value, speed] = spec.scores;
  return {
    slug,
    name: top.name,
    maker: MAKER_NAMES[companySlug] ?? companySlug,
    type: spec.kind,
    version: spec.version ?? top.name,
    latestReleaseDate: isoDate(top.released),
    aiScore: spec.ai,
    bestFor: spec.bestFor,
    popularity: spec.popularity,
    license: spec.license,
    tags,
    scores: { coding, reasoning, creativity, multimodal, value, speed },
    contextWindowTokens: spec.context ?? 0,
    logoLetter: spec.logo[0],
    logoColor: spec.logo[1],
    blurb: top.summary,
    companySlug,
    status: "current",
  };
}

export const CURRENT_MODEL_DETAILS: Record<string, ModelDetail> = Object.fromEntries(
  ENTRIES.map((e) => [e.slug, buildDetail(e)])
);

export const CURRENT_MODEL_SUMMARIES: ModelSummary[] = ENTRIES.map(buildSummary);
