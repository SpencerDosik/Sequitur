"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { LineView } from "@/components/Line/LineView";
import { ContextMap } from "@/components/ContextMap/ContextMap";
import { Button } from "@/components/ui/Button";
import type { Line } from "@/lib/types";

function LinePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromId = searchParams.get("from");
  const toId = searchParams.get("to");

  const [line, setLine] = useState<Line | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [noLlm, setNoLlm] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [rateLimitCountdown, setRateLimitCountdown] = useState(0);

  useEffect(() => {
    if (rateLimitCountdown > 0) {
      const t = setTimeout(() => setRateLimitCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [rateLimitCountdown]);

  useEffect(() => {
    if (!fromId || !toId) {
      setError("Missing case parameters.");
      setLoading(false);
      return;
    }

    const fetchLine = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/path", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromCluster: parseInt(fromId),
            toCluster: parseInt(toId),
          }),
        });

        if (res.status === 429) {
          setRateLimitCountdown(60);
          setError("CourtListener rate limit reached. Wait 60s.");
          setLoading(false);
          return;
        }

        const data = await res.json();

        if (!res.ok) {
          if (data.error === "NO_PATH") {
            setError("NO_PATH");
          } else {
            setError(data.message ?? "Failed to trace this line.");
          }
          setLoading(false);
          return;
        }

        if (data.swapped) setSwapped(true);
        setLine(data);
        setLoading(false);

        if (!process.env.NEXT_PUBLIC_GROQ_AVAILABLE) {
          setNoLlm(false);
        }
      } catch {
        setError("Network error. Check your connection.");
        setLoading(false);
      }
    };

    fetchLine();
  }, [fromId, toId]);

  const pivotCount =
    line?.sequiturs.filter((s) =>
      ["overruled", "abrogated", "reframed"].includes(s.treatment)
    ).length ?? 0;

  const yearsSpan =
    line && line.spine.length > 1
      ? line.spine[line.spine.length - 1].year - line.spine[0].year
      : 0;

  return (
    <div className="min-h-screen bg-bone flex">
      <aside
        className="hidden xl:flex flex-col gap-6 flex-shrink-0 border-r hairline bg-bone-secondary"
        style={{
          width: "240px",
          position: "sticky",
          top: 0,
          height: "100vh",
          padding: "32px 20px",
        }}
      >
        {line && (
          <>
            <div>
              <p
                className="font-serif font-normal text-ink"
                style={{
                  fontFamily: "var(--font-source-serif)",
                  fontSize: "17px",
                  lineHeight: "1.4",
                }}
              >
                {line.origin.caseName}
              </p>
              <p className="font-mono text-xs text-ink-secondary mt-1 tracking-tracked">to</p>
              <p
                className="font-serif font-normal text-ink mt-1"
                style={{
                  fontFamily: "var(--font-source-serif)",
                  fontSize: "17px",
                  lineHeight: "1.4",
                }}
              >
                {line.terminus.caseName}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <p className="font-mono text-xs text-ink-secondary tracking-tracked">
                {yearsSpan} years
              </p>
              <p className="font-mono text-xs text-ink-secondary tracking-tracked">
                {line.sequiturs.length} sequitur
                {line.sequiturs.length !== 1 ? "s" : ""}
              </p>
              {pivotCount > 0 && (
                <p className="font-mono text-xs text-oxblood tracking-tracked">
                  {pivotCount} doctrinal pivot{pivotCount !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </>
        )}

        {swapped && (
          <p className="font-mono text-xs text-ink-secondary tracking-tracked">
            Reordered chronologically.
          </p>
        )}

        <Button
          variant="secondary"
          onClick={() => router.push("/")}
          className="mt-auto"
        >
          New line
        </Button>
      </aside>

      <main className="flex-1 flex justify-center">
        <div
          className="w-full max-w-line line-texture py-16 px-8 relative"
          style={{ maxWidth: "560px" }}
        >
          {noLlm && (
            <div className="mb-8 px-3 py-2 border border-[rgba(122,31,31,0.2)] bg-[rgba(122,31,31,0.04)] rounded-sm">
              <p className="font-mono text-xs text-oxblood tracking-tracked">
                LLM offline — syntheses generated from CourtListener syllabi only.
              </p>
            </div>
          )}

          {rateLimitCountdown > 0 && (
            <div className="mb-8 px-3 py-2 border border-[rgba(122,31,31,0.2)] bg-[rgba(122,31,31,0.04)] rounded-sm">
              <p className="font-mono text-xs text-oxblood tracking-tracked">
                CourtListener rate limit reached. Wait {rateLimitCountdown}s.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center gap-6 py-32">
              <p
                className="font-serif italic text-ink-secondary opacity-60 text-center"
                style={{ fontFamily: "var(--font-source-serif)", fontSize: "22px" }}
              >
                Tracing the line...
              </p>
              <p className="font-mono text-xs text-ink-secondary tracking-tracked">
                Traversing the citation graph
              </p>
            </div>
          )}

          {!loading && error === "NO_PATH" && (
            <NoPathView fromId={fromId} toId={toId} />
          )}

          {!loading && error && error !== "NO_PATH" && (
            <div className="py-16 text-center">
              <p className="font-serif text-lg text-ink-secondary italic mb-4">{error}</p>
              <Button onClick={() => router.push("/")} variant="secondary">
                Back to home
              </Button>
            </div>
          )}

          {!loading && line && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
            >
              <LineView
                line={line}
                highlightedIndex={highlightedIndex}
                onNodeHover={setHighlightedIndex}
              />
            </motion.div>
          )}
        </div>
      </main>

      {line && (
        <aside
          className="hidden xl:flex flex-col flex-shrink-0 border-l hairline"
          style={{
            width: "360px",
            position: "sticky",
            top: 0,
            height: "100vh",
            padding: "24px 20px",
            overflowY: "auto",
          }}
        >
          <p className="font-mono text-xs text-ink-secondary tracking-tracked uppercase mb-4">
            Citation neighborhood
          </p>
          <ContextMap
            line={line}
            highlightedNodeIndex={highlightedIndex}
            onNodeHover={setHighlightedIndex}
          />
          <p className="font-mono text-xs text-ink-secondary mt-3 leading-relaxed">
            Spine cases are filled circles connected by oxblood edges. Neighboring cases are shown
            at lower opacity. Hover to identify; click non-spine cases to learn why they did not end
            up controlling.
          </p>
        </aside>
      )}
    </div>
  );
}

export default function LinePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bone flex items-center justify-center">
          <p
            className="font-serif italic text-ink-secondary opacity-60"
            style={{ fontFamily: "var(--font-source-serif)", fontSize: "22px" }}
          >
            ...
          </p>
        </div>
      }
    >
      <LinePageInner />
    </Suspense>
  );
}

function NoPathView({
  fromId,
  toId,
}: {
  fromId: string | null;
  toId: string | null;
}) {
  return (
    <div className="py-16 flex flex-col gap-6">
      <p
        className="font-serif text-2xl font-normal text-ink"
        style={{ fontFamily: "var(--font-source-serif)" }}
      >
        No path found.
      </p>
      <p className="font-sans text-base text-ink-secondary leading-relaxed max-w-prose">
        Sequitur could not find a citation path between these two cases through Supreme Court
        precedent. The cases may not be connected in the CourtListener citation graph at the depth
        searched (4 hops).
      </p>
      {fromId && (
        <a
          href={`/trace?case=${fromId}`}
          className="font-mono text-xs text-ink-secondary hover:text-oxblood tracking-tracked uppercase transition-colors"
        >
          Trace from the first case →
        </a>
      )}
      {toId && (
        <a
          href={`/trace?case=${toId}`}
          className="font-mono text-xs text-ink-secondary hover:text-oxblood tracking-tracked uppercase transition-colors"
        >
          Trace from the second case →
        </a>
      )}
      <a
        href="/"
        className="font-mono text-xs text-ink-secondary hover:text-ink tracking-tracked uppercase transition-colors"
      >
        Back to home
      </a>
    </div>
  );
}
