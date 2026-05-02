"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HeldLine } from "./HeldLine";
import type { CaseRef } from "@/lib/types";

interface SpineCaseProps {
  caseRef: CaseRef;
  isOrigin: boolean;
  isTerminus: boolean;
  isPivot: boolean;
  delay: number;
  onHover?: () => void;
  onHoverEnd?: () => void;
  highlighted?: boolean;
}

function formatCaseName(caseName: string): React.ReactNode {
  const vIndex = caseName.toLowerCase().indexOf(" v. ");
  if (vIndex === -1) return <span>{caseName}</span>;

  const before = caseName.slice(0, vIndex);
  const after = caseName.slice(vIndex + 4);

  return (
    <>
      {before}
      <span className="case-v"> v. </span>
      {after}
    </>
  );
}

export function SpineCase({
  caseRef,
  isOrigin,
  isTerminus,
  isPivot,
  delay,
  onHover,
  onHoverEnd,
  highlighted,
}: SpineCaseProps) {
  const [expanded, setExpanded] = useState(false);

  const nodeColor = isPivot ? "#7A1F1F" : "#1A1612";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="relative flex items-start gap-5"
      onMouseEnter={onHover}
      onMouseLeave={onHoverEnd}
    >
      <div className="flex flex-col items-center flex-shrink-0" style={{ width: "28px", marginTop: "8px" }}>
        <div
          className={`rounded-full border-2 transition-all duration-300 ${
            highlighted ? "ring-2 ring-oxblood ring-offset-1" : ""
          }`}
          style={{
            width: "14px",
            height: "14px",
            background: nodeColor,
            borderColor: nodeColor,
            flexShrink: 0,
          }}
        />
      </div>

      <div className="flex-1 pb-2">
        <button
          className="text-left w-full group"
          onClick={() => setExpanded((v) => !v)}
        >
          <h2
            className="font-serif font-normal text-ink group-hover:text-oxblood transition-colors"
            style={{
              fontFamily: "var(--font-source-serif)",
              fontSize: "32px",
              lineHeight: "1.15",
              fontWeight: 400,
            }}
          >
            {formatCaseName(caseRef.caseName)}
          </h2>
          <div className="flex items-center gap-3 mt-1">
            <span
              className="font-mono uppercase text-ink-secondary tracking-tracked"
              style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "12px" }}
            >
              {caseRef.citation}
            </span>
            <span
              className="font-mono text-ink-secondary"
              style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "12px" }}
            >
              {caseRef.year}
            </span>
            {isOrigin && (
              <span className="font-mono text-xs text-ink-secondary opacity-50 tracking-tracked uppercase">
                Origin
              </span>
            )}
            {isTerminus && (
              <span className="font-mono text-xs text-ink-secondary opacity-50 tracking-tracked uppercase">
                Terminus
              </span>
            )}
          </div>
        </button>

        <div className="mt-3">
          <HeldLine clusterId={caseRef.clusterId} />
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-[rgba(26,22,18,0.08)]">
                {caseRef.citation && (
                  <p className="font-mono text-xs text-ink-secondary tracking-tracked mb-2">
                    {caseRef.citation} · {caseRef.citeCount.toLocaleString()} citations
                  </p>
                )}
                <a
                  href={`https://www.courtlistener.com/opinion/${caseRef.clusterId}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-ink-secondary hover:text-oxblood transition-colors tracking-tracked uppercase"
                >
                  View on CourtListener →
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
