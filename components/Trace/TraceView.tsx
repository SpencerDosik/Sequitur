"use client";

import { useEffect, useState } from "react";
import { LineView } from "@/components/Line/LineView";
import type { Line, CaseRef } from "@/lib/types";

interface TraceViewProps {
  caseRef: CaseRef;
}

interface MiniLine {
  direction: "upstream" | "downstream";
  line: Line | null;
  loading: boolean;
  error?: string;
}

export function TraceView({ caseRef }: TraceViewProps) {
  const [upstreamLines, setUpstreamLines] = useState<MiniLine[]>([]);
  const [downstreamLines, setDownstreamLines] = useState<MiniLine[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchConnections();
  }, [caseRef.clusterId]);

  const fetchConnections = async () => {
    try {
      const [upRes, downRes] = await Promise.all([
        fetch(`/api/citations?opinion=${caseRef.opinionId}&direction=upstream&page_size=5`).then((r) => r.json()),
        fetch(`/api/citations?opinion=${caseRef.opinionId}&direction=downstream&page_size=5`).then((r) => r.json()),
      ]);

      const upOpinionIds = (upRes.results ?? [])
        .sort((a: { depth: number }, b: { depth: number }) => b.depth - a.depth)
        .slice(0, 3)
        .map((r: { cited_opinion: string }) => {
          const m = r.cited_opinion.match(/\/(\d+)\/?$/);
          return m ? parseInt(m[1]) : null;
        })
        .filter(Boolean);

      const downOpinionIds = (downRes.results ?? [])
        .sort((a: { depth: number }, b: { depth: number }) => b.depth - a.depth)
        .slice(0, 3)
        .map((r: { citing_opinion: string }) => {
          const m = r.citing_opinion.match(/\/(\d+)\/?$/);
          return m ? parseInt(m[1]) : null;
        })
        .filter(Boolean);

      const upLines: MiniLine[] = upOpinionIds.map(() => ({
        direction: "upstream" as const,
        line: null,
        loading: true,
      }));
      const downLines: MiniLine[] = downOpinionIds.map(() => ({
        direction: "downstream" as const,
        line: null,
        loading: true,
      }));

      setUpstreamLines(upLines);
      setDownstreamLines(downLines);

      for (let i = 0; i < upOpinionIds.length; i++) {
        const opId = upOpinionIds[i];
        fetch(`/api/case/${opId}`)
          .then((r) => r.json())
          .then(async (c: CaseRef) => {
            const lineRes = await fetch("/api/path", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                fromCluster: c.clusterId,
                toCluster: caseRef.clusterId,
              }),
            });
            const lineData = await lineRes.json();
            setUpstreamLines((prev) => {
              const next = [...prev];
              next[i] = { direction: "upstream", line: lineData, loading: false };
              return next;
            });
          })
          .catch(() => {
            setUpstreamLines((prev) => {
              const next = [...prev];
              next[i] = { direction: "upstream", line: null, loading: false, error: "Could not load" };
              return next;
            });
          });
      }

      for (let i = 0; i < downOpinionIds.length; i++) {
        const opId = downOpinionIds[i];
        fetch(`/api/case/${opId}`)
          .then((r) => r.json())
          .then(async (c: CaseRef) => {
            const lineRes = await fetch("/api/path", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                fromCluster: caseRef.clusterId,
                toCluster: c.clusterId,
              }),
            });
            const lineData = await lineRes.json();
            setDownstreamLines((prev) => {
              const next = [...prev];
              next[i] = { direction: "downstream", line: lineData, loading: false };
              return next;
            });
          })
          .catch(() => {
            setDownstreamLines((prev) => {
              const next = [...prev];
              next[i] = { direction: "downstream", line: null, loading: false, error: "Could not load" };
              return next;
            });
          });
      }
    } catch {
      // handled per-item
    }
  };

  return (
    <div className="space-y-16">
      <div>
        <h2
          className="font-serif text-2xl font-normal text-ink mb-8"
          style={{ fontFamily: "var(--font-source-serif)" }}
        >
          Where this rule came from
        </h2>
        <div className="space-y-12">
          {upstreamLines.map((ml, i) =>
            ml.loading ? (
              <p key={i} className="font-serif italic text-ink-secondary opacity-60">...</p>
            ) : ml.line ? (
              <LineView
                key={i}
                line={ml.line}
                highlightedIndex={highlightedIndex}
                onNodeHover={setHighlightedIndex}
              />
            ) : (
              <p key={i} className="font-mono text-xs text-ink-secondary">{ml.error ?? "No upstream line found."}</p>
            )
          )}
          {upstreamLines.length === 0 && (
            <p className="font-mono text-xs text-ink-secondary">Loading upstream connections...</p>
          )}
        </div>
      </div>

      <div>
        <h2
          className="font-serif text-2xl font-normal text-ink mb-8"
          style={{ fontFamily: "var(--font-source-serif)" }}
        >
          Where this rule went
        </h2>
        <div className="space-y-12">
          {downstreamLines.map((ml, i) =>
            ml.loading ? (
              <p key={i} className="font-serif italic text-ink-secondary opacity-60">...</p>
            ) : ml.line ? (
              <LineView
                key={i}
                line={ml.line}
                highlightedIndex={highlightedIndex}
                onNodeHover={setHighlightedIndex}
              />
            ) : (
              <p key={i} className="font-mono text-xs text-ink-secondary">{ml.error ?? "No downstream line found."}</p>
            )
          )}
          {downstreamLines.length === 0 && (
            <p className="font-mono text-xs text-ink-secondary">Loading downstream connections...</p>
          )}
        </div>
      </div>
    </div>
  );
}
