"use client";

import { motion } from "framer-motion";
import { SequiturBlock } from "./SequiturBlock";
import type { Branch, CaseRef, Treatment } from "@/lib/types";

interface BranchTrackProps {
  branch: Branch;
  spineCase: CaseRef;
  branchIndex: number;
}

function formatCaseName(name: string): React.ReactNode {
  const v = name.toLowerCase().indexOf(" v. ");
  if (v === -1) return <span>{name}</span>;
  return (
    <>
      {name.slice(0, v)}
      <span className="case-v italic"> v. </span>
      {name.slice(v + 4)}
    </>
  );
}

export function BranchTrack({ branch, spineCase, branchIndex }: BranchTrackProps) {
  const firstCase = branch.cases[0];
  const lastCase = branch.cases[branch.cases.length - 1];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 0.78, x: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="absolute"
      style={{ left: "180px", top: 0 }}
    >
      <div className="relative">
        <div
          className="absolute -left-4 top-4 w-4 h-px bg-ink"
          style={{ opacity: 0.2 }}
        />

        <div className="pl-4 border-l border-ink border-opacity-20">
          <div className="mb-3">
            <p
              className="font-serif italic text-ink-secondary"
              style={{
                fontFamily: "var(--font-source-serif)",
                fontSize: "13px",
              }}
            >
              An alternative line:{" "}
              {firstCase ? formatCaseName(firstCase.caseName) : "—"}{" "}
              {lastCase && lastCase !== firstCase ? (
                <>→ {formatCaseName(lastCase.caseName)}</>
              ) : null}
            </p>
          </div>

          {branch.cases.map((c, i) => (
            <div key={c.clusterId} className="mb-4">
              <div
                className="flex items-start gap-3 opacity-75"
                style={{ transform: "scale(0.95)", transformOrigin: "top left" }}
              >
                <div
                  className="rounded-full mt-2 flex-shrink-0"
                  style={{
                    width: "10px",
                    height: "10px",
                    background: "#6B6258",
                    opacity: 0.6,
                  }}
                />
                <div>
                  <p
                    className="font-serif text-ink-secondary font-normal"
                    style={{
                      fontFamily: "var(--font-source-serif)",
                      fontSize: "22px",
                      lineHeight: "1.2",
                    }}
                  >
                    {formatCaseName(c.caseName)}
                  </p>
                  <p
                    className="font-mono text-ink-secondary uppercase tracking-tracked mt-0.5"
                    style={{ fontSize: "11px" }}
                  >
                    {c.citation} · {c.year}
                  </p>
                </div>
              </div>

              {i < branch.sequiturs.length && branch.sequiturs[i] && (
                <div className="mt-3 ml-5">
                  <SequiturBlock
                    sequitur={branch.sequiturs[i]}
                    index={i}
                    highlighted={false}
                    muted={true}
                    delay={0.1 * i}
                  />
                </div>
              )}
            </div>
          ))}

          {branch.rejoinsBeforeIndex !== undefined && (
            <div
              className="mt-2 font-mono text-xs text-ink-secondary opacity-50 tracking-tracked"
            >
              ↩ rejoins main line
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
