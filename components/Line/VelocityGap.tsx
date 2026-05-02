"use client";

import { useState } from "react";

interface VelocityGapProps {
  years: number;
  fromYear: number;
  toYear: number;
}

export function VelocityGap({ years, fromYear, toYear }: VelocityGapProps) {
  const [showDetail, setShowDetail] = useState(false);
  const height = Math.max(40, Math.min(240, years * 4));

  return (
    <div
      className="relative flex items-center cursor-pointer group"
      style={{ height: `${height}px` }}
      onClick={() => setShowDetail((v) => !v)}
    >
      <div
        className="absolute left-0 w-px bg-ink opacity-15"
        style={{ height: "100%", top: 0 }}
      />

      <div
        className="absolute left-4 font-mono text-xs text-ink-secondary opacity-0 group-hover:opacity-60 transition-opacity tracking-tracked"
        style={{ whiteSpace: "nowrap" }}
      >
        {years === 0 ? "Same year" : `${years} year${years !== 1 ? "s" : ""}`}
      </div>

      {showDetail && (
        <div className="absolute left-16 z-10 bg-bone-secondary border border-[rgba(26,22,18,0.1)] px-3 py-2 rounded-sm">
          <p className="font-mono text-xs text-ink-secondary">
            {years} year{years !== 1 ? "s" : ""} passed ({fromYear}–{toYear}).
          </p>
        </div>
      )}
    </div>
  );
}
