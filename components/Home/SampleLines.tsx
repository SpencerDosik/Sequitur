"use client";

import { useRouter } from "next/navigation";

const SAMPLES = [
  { label: "Lochner → West Coast Hotel", from: "Lochner v New York", to: "West Coast Hotel v Parrish" },
  { label: "Plessy → Brown", from: "Plessy v Ferguson", to: "Brown v Board of Education" },
  { label: "Wickard → Lopez", from: "Wickard v Filburn", to: "United States v Lopez" },
];

interface SampleLinesProps {
  onSelect: (fromQuery: string, toQuery: string) => void;
}

export function SampleLines({ onSelect }: SampleLinesProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap gap-2 justify-center">
        {SAMPLES.map((s) => (
          <button
            key={s.label}
            onClick={() => onSelect(s.from, s.to)}
            className="font-mono text-xs text-ink-secondary tracking-tracked px-3 py-1.5 border border-[rgba(26,22,18,0.12)] hover:border-ink hover:text-ink transition-colors rounded-sm"
          >
            {s.label}
          </button>
        ))}
      </div>
      <a
        href="/trace"
        className="font-sans text-sm text-ink-secondary hover:text-oxblood transition-colors underline underline-offset-2"
      >
        Or trace from a single case to see what came before and after.
      </a>
    </div>
  );
}
