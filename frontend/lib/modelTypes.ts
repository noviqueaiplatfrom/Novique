// Shared shapes for the model catalog (/models) and model detail pages.

export type License = "Open Source" | "Commercial" | "Undisclosed";
export type ModelStatus = "current" | "previous";

export type PurposeTag =
  | "Coding"
  | "Reasoning"
  | "Vision"
  | "Video"
  | "Audio"
  | "Agents"
  | "Writing"
  | "Research"
  | "Math"
  | "Enterprise"
  | "Open Source"
  | "Commercial"
  | "API Available"
  | "Free"
  | "Multimodal"
  | "Long Context"
  | "Fast"
  | "Cheap";

export interface ModelSummary {
  slug: string;
  name: string;
  maker: string;
  type: string;
  version: string;
  latestReleaseDate: string;
  aiScore: number;
  bestFor: string;
  popularity: number;
  license: License;
  tags: PurposeTag[];
  scores: {
    coding: number;
    reasoning: number;
    creativity: number;
    multimodal: number;
    value: number;
    speed: number;
  };
  contextWindowTokens: number;
  logoLetter: string;
  logoColor: "accent" | "teal" | "gold";
  blurb: string;
  companySlug?: string;
  status?: ModelStatus;
  supersededBy?: { slug: string; name: string };
}

export interface ModelDNA {
  reasoning: number;
  coding: number;
  creativity: number;
  vision: number;
  math: number;
  agents: number;
  toolUse: number;
}

export interface Personality {
  creativity: number;
  precision: number;
  reasoning: number;
  conversation: number;
  codingStyle: number;
  riskTaking: number;
  humor: number;
}

export interface SupportedFeatures {
  text: boolean | null;
  images: boolean | null;
  audio: boolean | null;
  video: boolean | null;
  pdfs: boolean | null;
  functionCalling: boolean | null;
  mcp: boolean | null;
  toolUse: boolean | null;
  webSearch: boolean | null;
  streaming: boolean | null;
  fineTuning: boolean | null;
  jsonMode: boolean | null;
  vision: boolean | null;
}

export interface PricingDetail {
  freePlan: string;
  apiCost: string;
  subscription: string;
  enterprise: string;
}

export interface BenchmarkStars {
  coding: number;
  math: number;
  reasoning: number;
  writing: number;
  vision: number;
  speed: number;
  accuracy: number;
}

export interface EvolutionStep {
  label: string;
  date: string;
  note: string;
  current?: boolean;
}

export interface Alternative {
  slug: string;
  name: string;
  reason: string;
}

export interface SuitabilityScore {
  label: string;
  score: number;
}

export interface ModelHealth {
  releaseFrequency: string;
  improvementVelocity: string;
  communityAdoption: string;
  enterpriseAdoption: string;
  ecosystemGrowth: string;
  apiStability: string;
  documentationQuality: string;
}

export interface ModelDetail {
  slug: string;
  name: string;
  maker: string;
  version: string;
  family: string;
  releaseDate: string;
  license: License;
  apiAvailable: boolean | null;
  contextWindow: string;
  contextWindowTokens: number;
  inputTypes: string;
  outputTypes: string;
  latency: string;
  pricing: string;
  latestUpdate: string;
  communityRating: number | null;
  aiScore: number;
  logoLetter: string;
  logoColor: "accent" | "teal" | "gold";
  capabilities: string;
  benchmarks: { name: string; score: string }[];
  updates: string[];
  timeline: { date: string; update: string }[];
  papers: string[];
  dna: ModelDNA;
  bestForTags: string[];
  limitations: string[];
  personality: Personality;
  features: SupportedFeatures;
  pricingDetail: PricingDetail;
  benchmarkStars: BenchmarkStars;
  useCases: string[];
  evolutionChain: EvolutionStep[];
  adoption: string[];
  integrations: string[];
  communitySentimentSummary: string;
  overallSentiment: number | null;
  alternatives: Alternative[];
  suitability: SuitabilityScore[];
  health: ModelHealth;
  industriesAffected: string[];
  skillsRequired: string[];
  companySlug?: string;
  status?: ModelStatus;
  supersededBy?: { slug: string; name: string };
  // Ratings (DNA, stars, personality, suitability, AI score) are editorial
  // estimates rather than measured results.
  estimated?: boolean;
  sources?: { label: string; url: string }[];
  // Search term for live coverage, when the bare name is too ambiguous.
  searchQuery?: string;
}
