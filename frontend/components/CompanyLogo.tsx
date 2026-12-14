"use client";

import { useState } from "react";

// Slugs with a file in public/logos/<slug>.svg. Anything else (or a file that
// fails to load) falls back to the letter tile.
const LOGO_SLUGS = new Set([
  "openai",
  "anthropic",
  "google-deepmind",
  "meta-ai",
  "mistral",
  "cursor",
  "perplexity",
  "microsoft-ai",
  "xai",
  "deepseek",
  "cohere",
  "hugging-face",
  "nvidia",
  "stability-ai",
]);

const SIZES = {
  sm: { box: "w-8 h-8 rounded-xl text-xs", img: "w-5 h-5" },
  md: { box: "w-11 h-11 rounded-2xl text-base", img: "w-6 h-6" },
  lg: { box: "w-16 h-16 rounded-3xl text-2xl", img: "w-9 h-9" },
};

type Props = {
  slug: string;
  name: string;
  letter: string;
  size?: keyof typeof SIZES;
};

export function CompanyLogo({ slug, name, letter, size = "md" }: Props) {
  const [failed, setFailed] = useState(false);
  const s = SIZES[size];
  const hasLogo = LOGO_SLUGS.has(slug) && !failed;

  if (!hasLogo) {
    return (
      <div
        className={`${s.box} shrink-0 bg-gradient-to-br from-accent/25 to-tealAccent/15 border border-white/[0.08] flex items-center justify-center font-display font-extrabold text-white`}
      >
        {letter}
      </div>
    );
  }

  return (
    <div className={`${s.box} shrink-0 bg-white/[0.06] border border-white/[0.08] flex items-center justify-center`}>
      <img
        src={`/logos/${slug}.svg`}
        alt={`${name} logo`}
        className={`${s.img} object-contain`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
