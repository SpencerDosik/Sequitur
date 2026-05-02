"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChipInput } from "@/components/ui/ChipInput";
import { Button } from "@/components/ui/Button";
import { TraceView } from "@/components/Trace/TraceView";
import type { CaseRef } from "@/lib/types";

function TracePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const caseId = searchParams.get("case");

  const [caseRef, setCaseRef] = useState<CaseRef | null>(null);
  const [inputCase, setInputCase] = useState<CaseRef | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!caseId) return;
    setLoading(true);
    fetch(`/api/case/${caseId}`)
      .then((r) => r.json())
      .then((data: CaseRef) => {
        setCaseRef(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not load this case.");
        setLoading(false);
      });
  }, [caseId]);

  const handleTrace = () => {
    if (!inputCase) return;
    router.push(`/trace?case=${inputCase.clusterId}`);
  };

  return (
    <div className="min-h-screen bg-bone">
      <header className="border-b hairline bg-bone-secondary px-8 py-4 flex items-center gap-6">
        <a
          href="/"
          className="font-serif font-normal text-ink hover:text-oxblood transition-colors"
          style={{ fontFamily: "var(--font-source-serif)", fontSize: "22px" }}
        >
          Sequitur
        </a>
        <span className="font-mono text-xs text-ink-secondary tracking-tracked opacity-40">|</span>
        <span className="font-mono text-xs text-ink-secondary tracking-tracked uppercase">
          Single-case trace
        </span>
      </header>

      <main className="max-w-3xl mx-auto px-8 py-16">
        {!caseRef && !loading && (
          <div className="flex flex-col gap-8">
            <div>
              <h1
                className="font-serif font-normal text-ink mb-2"
                style={{ fontFamily: "var(--font-source-serif)", fontSize: "36px" }}
              >
                Trace a single case
              </h1>
              <p className="font-sans text-base text-ink-secondary leading-relaxed max-w-prose">
                Enter a Supreme Court case. Sequitur will show what came before it and what came
                after — two short lines, one upstream, one downstream.
              </p>
            </div>

            <div className="max-w-md">
              <ChipInput
                value={inputCase}
                onChange={setInputCase}
                placeholder="United States v. Lopez"
                label="Case"
              />
            </div>

            <Button onClick={handleTrace} disabled={!inputCase}>
              Trace this case
            </Button>
          </div>
        )}

        {loading && (
          <p
            className="font-serif italic text-ink-secondary opacity-60 text-center py-32"
            style={{ fontFamily: "var(--font-source-serif)", fontSize: "22px" }}
          >
            ...
          </p>
        )}

        {error && <p className="font-sans text-base text-ink-secondary">{error}</p>}

        {caseRef && !loading && (
          <div>
            <div className="mb-12">
              <h1
                className="font-serif font-normal text-ink"
                style={{
                  fontFamily: "var(--font-source-serif)",
                  fontSize: "36px",
                  lineHeight: "1.15",
                }}
              >
                {caseRef.caseName}
              </h1>
              <p className="font-mono text-xs text-ink-secondary mt-2 tracking-tracked uppercase">
                {caseRef.citation} · {caseRef.year}
              </p>
              <p className="font-sans text-base text-ink-secondary mt-4 max-w-prose leading-relaxed">
                {caseRef.caseName} answered earlier questions and raised new ones. Here is what
                shifted at each junction.
              </p>
            </div>

            <TraceView caseRef={caseRef} />
          </div>
        )}
      </main>
    </div>
  );
}

export default function TracePage() {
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
      <TracePageInner />
    </Suspense>
  );
}
