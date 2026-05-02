"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Line, CaseRef } from "@/lib/types";

const ForceGraph2D = dynamic(
  () => import("react-force-graph-2d"),
  { ssr: false }
);

interface ContextMapProps {
  line: Line;
  highlightedNodeIndex: number | null;
  onNodeHover: (index: number | null) => void;
}

interface GraphNode {
  id: number;
  name: string;
  shortName: string;
  year: number;
  citation: string;
  citeCount: number;
  isSpine: boolean;
  isOrigin: boolean;
  isTerminus: boolean;
  spineIndex: number;
  x?: number;
  y?: number;
}

interface GraphLink {
  source: number;
  target: number;
  depth: number;
  isSpine: boolean;
}

export function ContextMap({ line, highlightedNodeIndex, onNodeHover }: ContextMapProps) {
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [nonSpineExplanation, setNonSpineExplanation] = useState<{ node: GraphNode; text: string } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 340, height: 420 });

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const spineSet = new Set(line.spine.map((c) => c.clusterId));
  const spineIndexMap = new Map(line.spine.map((c, i) => [c.clusterId, i]));

  const neighborNodes = line.contextNeighborhood.nodes.slice(0, 30);
  const allNodeIds = new Set(neighborNodes.map((n) => n.clusterId));

  const nodes: GraphNode[] = neighborNodes.map((n) => ({
    id: n.clusterId,
    name: n.caseName,
    shortName: n.shortName,
    year: n.year,
    citation: n.citation,
    citeCount: n.citeCount,
    isSpine: spineSet.has(n.clusterId),
    isOrigin: n.clusterId === line.origin.clusterId,
    isTerminus: n.clusterId === line.terminus.clusterId,
    spineIndex: spineIndexMap.get(n.clusterId) ?? -1,
  }));

  const spineEdges: GraphLink[] = line.spine.slice(0, -1).map((c, i) => ({
    source: c.clusterId,
    target: line.spine[i + 1].clusterId,
    depth: line.sequiturs[i]?.citationDepth ?? 1,
    isSpine: true,
  }));

  const neighborEdges: GraphLink[] = line.contextNeighborhood.edges
    .filter((e) => allNodeIds.has(e.source) && allNodeIds.has(e.target))
    .map((e) => ({
      source: e.source,
      target: e.target,
      depth: e.depth,
      isSpine: false,
    }));

  const links = [...spineEdges, ...neighborEdges];

  const nodeCanvasObject = useCallback(
    (node: unknown, ctx: CanvasRenderingContext2D) => {
      const n = node as GraphNode & { x: number; y: number };
      const isSpine = n.isSpine;
      const isHighlighted = isSpine && n.spineIndex === highlightedNodeIndex;

      const baseRadius = isSpine
        ? Math.max(6, Math.min(14, 4 + Math.log10(n.citeCount + 1) * 3))
        : Math.max(3, Math.min(8, 2 + Math.log10(n.citeCount + 1) * 2));
      const radius = isHighlighted ? baseRadius + 3 : baseRadius;

      ctx.beginPath();
      ctx.arc(n.x, n.y, radius, 0, 2 * Math.PI);

      if (isSpine) {
        ctx.fillStyle = isHighlighted ? "#7A1F1F" : "#1A1612";
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "#8B6F4E";
        ctx.globalAlpha = 0.45;
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isHighlighted) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius + 3, 0, 2 * Math.PI);
        ctx.strokeStyle = "#7A1F1F";
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (isSpine) {
        ctx.font = `${Math.max(8, radius + 1)}px var(--font-jetbrains-mono, monospace)`;
        ctx.fillStyle = "#6B6258";
        ctx.globalAlpha = 0.7;
        ctx.textAlign = "center";
        ctx.fillText(String(n.year), n.x, n.y - radius - 4);
        ctx.globalAlpha = 1;
      }
    },
    [highlightedNodeIndex]
  );

  const linkCanvasObject = useCallback((link: unknown, ctx: CanvasRenderingContext2D) => {
    const l = link as GraphLink & { source: GraphNode & { x: number; y: number }; target: GraphNode & { x: number; y: number } };
    if (!l.source?.x || !l.target?.x) return;

    ctx.beginPath();
    ctx.moveTo(l.source.x, l.source.y);
    ctx.lineTo(l.target.x, l.target.y);

    if (l.isSpine) {
      ctx.strokeStyle = "#7A1F1F";
      ctx.lineWidth = Math.max(1.5, Math.min(4, l.depth * 0.5));
      ctx.globalAlpha = 0.7;
    } else {
      ctx.strokeStyle = "#6B6258";
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = 0.2;
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }, []);

  const handleNodeHover = useCallback(
    (node: unknown) => {
      const n = node as GraphNode | null;
      setHoveredNode(n);
      if (n?.isSpine) {
        onNodeHover(n.spineIndex);
      } else {
        onNodeHover(null);
      }
    },
    [onNodeHover]
  );

  const handleNodeClick = useCallback(
    async (node: unknown) => {
      const n = node as GraphNode;
      if (n.isSpine) return;

      setNonSpineExplanation({ node: n, text: "Loading..." });

      const spineFromCase = line.spine[0];
      const spineNextCase = line.spine[1] ?? line.spine[0];

      try {
        const res = await fetch("/api/synthesize/branch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branchClusterId: n.id,
            fromClusterId: spineFromCase.clusterId,
            actualNextSpineClusterId: spineNextCase.clusterId,
          }),
        });
        const data = await res.json();
        setNonSpineExplanation({ node: n, text: data.explanation ?? "No explanation available." });
      } catch {
        setNonSpineExplanation({ node: n, text: "Could not load explanation." });
      }
    },
    [line.spine]
  );

  const totalNodes = line.contextNeighborhood.nodes.length;
  const showingCount = neighborNodes.length;

  return (
    <div className="relative bg-bone-secondary rounded-sm overflow-hidden" ref={containerRef} style={{ width: "100%", height: "420px" }}>
      {ForceGraph2D && (
        <ForceGraph2D
          graphData={{ nodes, links }}
          width={dimensions.width}
          height={dimensions.height}
          nodeCanvasObject={nodeCanvasObject}
          nodeCanvasObjectMode={() => "replace"}
          linkCanvasObject={linkCanvasObject}
          linkCanvasObjectMode={() => "replace"}
          onNodeHover={handleNodeHover}
          onNodeClick={handleNodeClick}
          backgroundColor="#EBE6DB"
          cooldownTicks={80}
          nodeLabel={(node) => {
            const n = node as GraphNode;
            return `${n.name} (${n.year})`;
          }}
          enableZoomInteraction={true}
          enablePanInteraction={true}
          linkDirectionalArrowLength={4}
          linkDirectionalArrowRelPos={0.85}
        />
      )}

      {hoveredNode && !hoveredNode.isSpine && (
        <div className="absolute bottom-3 left-3 right-3 bg-bone border border-[rgba(26,22,18,0.1)] p-2 rounded-sm pointer-events-none">
          <p className="font-mono text-xs text-ink tracking-tracked truncate">{hoveredNode.name}</p>
          <p className="font-mono text-xs text-ink-secondary">{hoveredNode.citation} · {hoveredNode.year}</p>
        </div>
      )}

      {nonSpineExplanation && (
        <div className="absolute inset-2 bg-bone border border-[rgba(26,22,18,0.12)] p-4 rounded-sm overflow-auto">
          <button
            className="absolute top-2 right-3 font-mono text-xs text-ink-secondary hover:text-ink"
            onClick={() => setNonSpineExplanation(null)}
          >
            ×
          </button>
          <p className="font-mono text-xs text-oxblood uppercase tracking-tracked mb-2">
            Not on the line
          </p>
          <p className="font-serif text-sm text-ink mb-2">
            {nonSpineExplanation.node.name} ({nonSpineExplanation.node.year})
          </p>
          <p className="font-sans text-sm text-ink-secondary leading-relaxed">
            {nonSpineExplanation.text}
          </p>
        </div>
      )}

      {totalNodes > 30 && (
        <div className="absolute top-2 right-2 font-mono text-xs text-ink-secondary">
          Showing {showingCount} of {totalNodes} nearby cases
        </div>
      )}
    </div>
  );
}
