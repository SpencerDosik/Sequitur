"use client";

import { useState } from "react";
import type { Treatment } from "@/lib/types";

const TREATMENT_STYLES: Record<Treatment, { bg: string; text: string; label: string }> = {
  applied: { bg: "bg-transparent border border-[#6B6258]", text: "text-[#6B6258]", label: "APPLIED" },
  extended: { bg: "bg-transparent border border-[#2C4A6E]", text: "text-[#2C4A6E]", label: "EXTENDED" },
  narrowed: { bg: "bg-transparent border border-[#8B6F4E]", text: "text-[#8B6F4E]", label: "NARROWED" },
  distinguished: { bg: "bg-transparent border border-[#5C4A6E]", text: "text-[#5C4A6E]", label: "DISTINGUISHED" },
  reframed: { bg: "bg-transparent border border-[#7A1F1F]", text: "text-[#7A1F1F]", label: "REFRAMED" },
  abrogated: { bg: "bg-transparent border border-[#7A1F1F]", text: "text-[#7A1F1F]", label: "ABROGATED" },
  overruled: { bg: "bg-[#7A1F1F]", text: "text-bone", label: "OVERRULED" },
};

const TREATMENT_EXPLANATIONS: Record<Treatment, string> = {
  applied:
    "The later case followed the earlier precedent without modification. The rule was applied to new facts, but the doctrine itself was left unchanged.",
  extended:
    "The later case broadened the reach of the earlier rule, applying it to situations or persons the original case did not address. The doctrine expanded.",
  narrowed:
    "The later case limited the earlier rule's scope, holding that it does not apply in certain circumstances the original case appeared to cover. The doctrine contracted.",
  distinguished:
    "The later case declined to apply the earlier rule based on factual differences. The precedent was not overruled but held inapplicable to the case at hand.",
  reframed:
    "The later case restated the earlier rule in new terms, adopting a different test or doctrinal vocabulary while not explicitly overruling the precedent.",
  abrogated:
    "The later case weakened the earlier rule without explicitly overruling it. The precedent lost authority but remains technically intact on the books.",
  overruled:
    "The later case explicitly overruled the earlier precedent, holding that it was wrongly decided. The earlier rule is no longer good law.",
};

interface TreatmentChipProps {
  treatment: Treatment;
}

export function TreatmentChip({ treatment }: TreatmentChipProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const style = TREATMENT_STYLES[treatment];

  return (
    <div className="relative inline-block">
      <button
        className={`
          ${style.bg} ${style.text}
          font-mono uppercase text-xs tracking-tracked
          px-2 py-0.5 rounded-sm cursor-pointer
          transition-opacity hover:opacity-80
          ${treatment === "abrogated" ? "treatment-abrogated-chip" : ""}
        `}
        onClick={() => setShowTooltip((v) => !v)}
        title={`What does "${treatment}" mean?`}
      >
        {style.label}
      </button>
      {showTooltip && (
        <div
          className="absolute z-50 top-full left-0 mt-2 w-72 p-3 bg-bone-secondary border border-[rgba(26,22,18,0.1)] rounded-sm shadow-sm"
          onClick={() => setShowTooltip(false)}
        >
          <p className="font-sans text-xs text-ink-secondary leading-relaxed">
            {TREATMENT_EXPLANATIONS[treatment]}
          </p>
        </div>
      )}
    </div>
  );
}
