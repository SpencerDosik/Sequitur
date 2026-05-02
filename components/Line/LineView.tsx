"use client";

import { useLineStore } from "@/lib/store";
import { SpineCase } from "./SpineCase";
import { SequiturBlock } from "./SequiturBlock";
import { VelocityGap } from "./VelocityGap";
import { BranchTrack } from "./BranchTrack";
import type { Line } from "@/lib/types";

interface LineViewProps {
  line: Line;
  highlightedIndex: number | null;
  onNodeHover: (index: number | null) => void;
}

export function LineView({ line, highlightedIndex, onNodeHover }: LineViewProps) {
  const { spine, sequiturs, branches, velocityYears } = line;

  const pivotIndices = new Set<number>();
  sequiturs.forEach((sq, i) => {
    if (["overruled", "abrogated", "reframed"].includes(sq.treatment)) {
      pivotIndices.add(i + 1);
    }
  });

  const branchesByIndex = new Map<number, typeof branches[number]>();
  for (const branch of branches) {
    branchesByIndex.set(branch.divergesAfterIndex, branch);
  }

  return (
    <div className="relative">
      <div
        className="absolute left-[13px] top-0 bottom-0 w-px"
        style={{ background: "rgba(26,22,18,0.12)" }}
      />

      {spine.map((caseRef, i) => {
        const isOrigin = i === 0;
        const isTerminus = i === spine.length - 1;
        const isPivot = pivotIndices.has(i);
        const seqDelay = i * 0.09;
        const hasSequitur = i < sequiturs.length;
        const velocityYears_i = velocityYears[i] ?? 0;
        const branch = branchesByIndex.get(i);

        return (
          <div key={caseRef.clusterId} className="relative">
            <SpineCase
              caseRef={caseRef}
              isOrigin={isOrigin}
              isTerminus={isTerminus}
              isPivot={isPivot}
              delay={seqDelay}
              highlighted={highlightedIndex === i}
              onHover={() => onNodeHover(i)}
              onHoverEnd={() => onNodeHover(null)}
            />

            {hasSequitur && (
              <>
                <div className="relative" style={{ marginTop: "28px" }}>
                  {branch && (
                    <div className="relative">
                      <BranchTrack
                        branch={branch}
                        spineCase={caseRef}
                        branchIndex={i}
                      />
                    </div>
                  )}
                  <SequiturBlock
                    sequitur={sequiturs[i]}
                    index={i}
                    highlighted={highlightedIndex === i}
                    delay={seqDelay + 0.15}
                  />
                </div>

                <VelocityGap
                  years={velocityYears_i}
                  fromYear={caseRef.year}
                  toYear={spine[i + 1]?.year ?? caseRef.year}
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
