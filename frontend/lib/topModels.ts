// Top models per company, keyed by company slug. Facts only: names, dates,
// sizes and licenses as published on each source page (checked 2026-12-14).
// Leave a field out rather than guess it. Order within a company is by
// importance; `released` is YYYY, YYYY-MM or YYYY-MM-DD.

export interface TopModel {
  name: string;
  released?: string;
  summary: string;
  facts?: string[];
  license?: string;
  // /models/[slug] slug, when the name alone doesn't make a good one
  catalogSlug?: string;
  source: string;
}

const WIKI = "https://en.wikipedia.org/wiki/";

export const TOP_MODELS: Record<string, TopModel[]> = {
  openai: [
    {
      name: "GPT-6.3",
      released: "2026-12-11",
      summary: "OpenAI's newest model and the current engine behind ChatGPT.",
      license: "Proprietary",
      source: WIKI + "ChatGPT",
    },
    {
      name: "GPT-6.2",
      released: "2026-11",
      summary: "Point release of GPT-6, shipped in Sol and Astra versions.",
      license: "Proprietary",
      source: WIKI + "ChatGPT",
    },
    {
      name: "GPT-6",
      released: "2026-09",
      summary: "New generation in three versions: Luna, Sol and Astra, with Astra the most capable.",
      license: "Proprietary",
      source: WIKI + "ChatGPT",
    },
  ],
  anthropic: [
    {
      name: "Claude Fable 5.2",
      released: "2026-11-09",
      summary: "Anthropic's newest generally available model, with added safeguards around high-risk areas such as cybersecurity and biology.",
      license: "Proprietary",
      source: WIKI + "Claude_(AI)",
    },
    {
      name: "Claude Opus 5.5",
      released: "2026-09-22",
      summary: "Top tier (Opus) of the Claude 5.5 generation.",
      license: "Proprietary",
      source: WIKI + "Claude_(AI)",
    },
    {
      name: "Claude Sonnet 5.5",
      released: "2026-09-28",
      summary: "Mid tier (Sonnet) of the Claude 5.5 generation.",
      license: "Proprietary",
      source: WIKI + "Claude_(AI)",
    },
  ],
  "google-deepmind": [
    {
      name: "Gemini 4 Argon",
      released: "2026-09-30",
      summary: "First Gemini 4 model, aimed at conversation and coding, available to Google AI Pro and Ultra subscribers.",
      source: WIKI + "Google_Gemini",
    },
    {
      name: "Gemini 3.8 Flash",
      released: "2026-09-02",
      summary: "Latest model in the faster, lower-cost Flash line.",
      source: WIKI + "Google_Gemini",
    },
    {
      name: "Gemini 3 Pro",
      released: "2025-11-18",
      summary: "Previous flagship, generally available across the Gemini app, Search, AI Studio and Vertex AI.",
      catalogSlug: "gemini-3-pro",
      source: WIKI + "Google_Gemini",
    },
  ],
  "meta-ai": [
    {
      name: "Muse Spark",
      released: "2026-04",
      summary: "Meta Superintelligence Labs model that replaced Llama in Meta's chatbots.",
      source: WIKI + "Llama_(language_model)",
    },
    {
      name: "Llama 4 Maverick",
      released: "2025-04-05",
      summary: "Multimodal mixture-of-experts model taking text and images.",
      facts: ["17B active / 400B total parameters", "1M-token context"],
      license: "Llama 4 Community License (open weights)",
      source: WIKI + "Llama_(language_model)",
    },
    {
      name: "Llama 4 Scout",
      released: "2025-04-05",
      summary: "Smaller multimodal mixture-of-experts model with a very long context window.",
      facts: ["17B active / 109B total parameters", "10M-token context"],
      license: "Llama 4 Community License (open weights)",
      source: WIKI + "Llama_(language_model)",
    },
  ],
  mistral: [
    {
      name: "Mistral Large 4",
      released: "2026-10-29",
      summary: "Mistral's flagship mixture-of-experts model.",
      facts: ["1T total / 52B active parameters"],
      license: "Open weights (Mistral Ecosystem Open-Weight License)",
      source: WIKI + "Mistral_AI",
    },
    {
      name: "Mistral Medium 3.5",
      released: "2026-04",
      summary: "Mistral's first merged flagship model.",
      facts: ["128B parameters"],
      license: "Modified MIT",
      source: WIKI + "Mistral_AI",
    },
    {
      name: "Mistral Small 4",
      released: "2026-03",
      summary: "Mixture-of-experts model (128 experts, 4 active per token) that accepts text and images.",
      facts: ["119B parameters"],
      license: "Apache 2.0",
      source: WIKI + "Mistral_AI",
    },
  ],
  cursor: [
    {
      name: "Composer 2",
      released: "2026-03",
      catalogSlug: "cursor-composer-2",
      summary: "Cursor's in-house coding model, built on Moonshot AI's Kimi 2.5 base.",
      source: WIKI + "Cursor_(code_editor)",
    },
    {
      name: "Composer",
      released: "2025-10",
      catalogSlug: "cursor-composer",
      summary: "Cursor's first in-house coding model, launched with Cursor 2.0.",
      source: WIKI + "Cursor_(code_editor)",
    },
  ],
  perplexity: [
    {
      name: "Sonar 2",
      catalogSlug: "perplexity-sonar-2",
      summary: "Newer version of Perplexity's own Sonar engine.",
      source: WIKI + "Perplexity_AI",
    },
    {
      name: "Sonar",
      summary: "Perplexity's own search model, built on Llama 3.3.",
      catalogSlug: "perplexity-sonar",
      source: WIKI + "Perplexity_AI",
    },
    {
      name: "R1 1776",
      catalogSlug: "perplexity-r1-1776",
      summary: "Perplexity's post-trained version of DeepSeek R1.",
      source: WIKI + "Perplexity_AI",
    },
  ],
  "microsoft-ai": [
    {
      name: "Phi-4-reasoning-vision-15B",
      released: "2026-03",
      summary: "Small vision-language model that decides whether to reason before answering.",
      facts: ["15B parameters"],
      license: "MIT (open weights)",
      source: WIKI + "Phi_(language_model)",
    },
  ],
  xai: [
    {
      name: "Grok 4.7",
      released: "2026-09-21",
      summary: "Newest Grok model, at the same price as Grok 4.6.",
      license: "Proprietary",
      source: WIKI + "Grok_(chatbot)",
    },
    {
      name: "Grok 4.6",
      released: "2026-08-12",
      summary: "Available through the xAI API and third-party platforms.",
      license: "Proprietary",
      source: WIKI + "Grok_(chatbot)",
    },
    {
      name: "Grok 4.5",
      released: "2026-07-08",
      summary: "Model for coding and agentic tasks, co-developed with Cursor.",
      facts: ["API: $2 / M input, $6 / M output tokens"],
      license: "Proprietary",
      source: WIKI + "Grok_(chatbot)",
    },
  ],
  deepseek: [
    {
      name: "DeepSeek V4.1",
      released: "2026-09-10",
      summary: "Natively multimodal model on a new architecture. The October 17 update (V4.1 Flash 1017) added more coding training and became the most-used model on OpenRouter.",
      license: "Open weights",
      source: WIKI + "DeepSeek",
    },
    {
      name: "DeepSeek V4-Pro",
      released: "2026-08-13",
      summary: "Largest model of the V4 generation.",
      facts: ["1.6T parameters", "1M-token context"],
      license: "Open weights",
      source: WIKI + "DeepSeek",
    },
    {
      name: "DeepSeek V4-Flash",
      released: "2026-07-31",
      summary: "Smaller model of the V4 generation.",
      facts: ["284B parameters", "1M-token context"],
      license: "Open weights",
      source: WIKI + "DeepSeek",
    },
  ],
  cohere: [
    {
      name: "Command A+",
      catalogSlug: "command-a-plus",
      released: "2026-05-20",
      summary: "Newest model in Cohere's enterprise Command family.",
      source: WIKI + "Cohere",
    },
    {
      name: "Command A Reasoning",
      summary: "Reasoning model in the Command A family.",
      source: WIKI + "Cohere",
    },
    {
      name: "Aya Vision",
      released: "2025-03",
      summary: "Vision model that describes images, translates text and summarizes information.",
      license: "Free for research, not for commercial use",
      source: WIKI + "Cohere",
    },
  ],
  "hugging-face": [
    {
      name: "SmolLM3",
      released: "2025-07",
      summary: "Small multilingual model (six languages) with reasoning and long-context support.",
      facts: ["3B parameters"],
      source: WIKI + "Hugging_Face",
    },
    {
      name: "SmolVLM",
      released: "2024-11",
      summary: "Compact vision-language models built for memory-efficient, on-device use.",
      license: "Apache 2.0",
      source: WIKI + "Hugging_Face",
    },
    {
      name: "SmolLM2",
      summary: "On-device language models in 135M, 360M and 1.7B sizes.",
      source: WIKI + "Hugging_Face",
    },
  ],
  nvidia: [
    {
      name: "Nemotron 3.5 Lightning",
      released: "2026-08-11",
      summary: "Fast model for agent workloads.",
      facts: ["30B total parameters"],
      license: "NVIDIA Open Model License",
      source: WIKI + "Nemotron",
    },
    {
      name: "Nemotron 3 Ultra",
      released: "2026-06-04",
      summary: "Largest Nemotron 3 model, for complex reasoning.",
      facts: ["550B total parameters"],
      license: "NVIDIA Open Model License",
      source: WIKI + "Nemotron",
    },
    {
      name: "Nemotron 3 Nano Omni",
      released: "2026-04-28",
      summary: "Multimodal agent model that takes text, image, video and audio input.",
      facts: ["30B total parameters"],
      license: "NVIDIA Open Model License",
      source: WIKI + "Nemotron",
    },
  ],
  "stability-ai": [
    {
      name: "Stable Diffusion 3.5",
      summary: "Stability's current text-to-image model.",
      catalogSlug: "stable-diffusion-3-5",
      source: WIKI + "Stability_AI",
    },
    {
      name: "Stable Audio 2.5",
      summary: "Current audio generation model.",
      source: WIKI + "Stability_AI",
    },
    {
      name: "Stable Video Diffusion",
      summary: "Video generation model.",
      source: WIKI + "Stability_AI",
    },
  ],
  // No company page yet; listed for the model catalog.
  alibaba: [
    {
      name: "Qwen4-Max",
      released: "2026-11-16",
      summary: "Alibaba's newest Qwen flagship, accepting text, image and video input.",
      source: WIKI + "Qwen",
    },
    {
      name: "Qwen3.8-Max",
      released: "2026-08-03",
      summary: "Sparse mixture-of-experts model, released as a cloud model and, on August 12, as open weights (Qwen3.8-2.4T-A95B).",
      facts: ["2.4T total / ~95B active parameters", "Up to 1M-token context"],
      license: "Open weights; providers above US$50M revenue need a commercial license",
      source: WIKI + "Qwen",
    },
  ],
};

export const MAKER_NAMES: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  "google-deepmind": "Google DeepMind",
  "meta-ai": "Meta AI",
  mistral: "Mistral AI",
  cursor: "Cursor",
  perplexity: "Perplexity AI",
  "microsoft-ai": "Microsoft",
  xai: "xAI",
  deepseek: "DeepSeek",
  cohere: "Cohere",
  "hugging-face": "Hugging Face",
  nvidia: "NVIDIA",
  "stability-ai": "Stability AI",
  alibaba: "Alibaba Cloud",
};

export function topModelSlug(m: TopModel): string {
  return m.catalogSlug ?? m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatReleased(released?: string): string | null {
  if (!released) return null;
  const [y, m, d] = released.split("-");
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

// Newest dated model for a company, falling back to its first listed model.
export function latestTopModel(slug: string): TopModel | undefined {
  const models = TOP_MODELS[slug] ?? [];
  const dated = models.filter((m) => m.released).sort((a, b) => b.released!.localeCompare(a.released!));
  return dated[0] ?? models[0];
}

// Newest releases across every tracked company, for "Trending Models".
export function newestModels(limit: number): (TopModel & { companySlug: string })[] {
  return Object.entries(TOP_MODELS)
    .flatMap(([companySlug, models]) => models.map((m) => ({ ...m, companySlug })))
    .filter((m) => m.released && m.released.length >= 7)
    .sort((a, b) => b.released!.localeCompare(a.released!))
    .slice(0, limit);
}
