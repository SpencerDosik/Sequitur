"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChipInput } from "@/components/ui/ChipInput";
import { Button } from "@/components/ui/Button";
import { SampleLines } from "./SampleLines";
import type { CaseRef } from "@/lib/types";

interface DualCaseInputProps {
  initialFrom?: string;
  initialTo?: string;
}

export function DualCaseInput({ initialFrom, initialTo }: DualCaseInputProps) {
  const router = useRouter();
  const [fromCase, setFromCase] = useState<CaseRef | null>(null);
  const [toCase, setToCase] = useState<CaseRef | null>(null);
  const [isTracing, setIsTracing] = useState(false);
  const [rateLimitCountdown, setRateLimitCountdown] = useState(0);

  useEffect(() => {
    if (rateLimitCountdown > 0) {
      const t = setTimeout(() => setRateLimitCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [rateLimitCountdown]);

  const handleSampleSelect = async (fromQuery: string, toQuery: string) => {
    setIsTracing(true);
    try {
      const [fromRes, toRes] = await Promise.all([
        fetch(`/api/search?q=${encodeURIComponent(fromQuery)}`).then((r) => r.json()),
        fetch(`/api/search?q=${encodeURIComponent(toQuery)}`).then((r) => r.json()),
      ]);
      const from: CaseRef = fromRes.results?.[0];
      const to: CaseRef = toRes.results?.[0];
      if (from && to) {
        router.push(`/line?from=${from.clusterId}&to=${to.clusterId}`);
      }
    } catch {
      setIsTracing(false);
    }
  };

  const handleTrace = () => {
    if (!fromCase || !toCase) return;
    router.push(`/line?from=${fromCase.clusterId}&to=${toCase.clusterId}`);
  };

  const canTrace = fromCase && toCase && !isTracing;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-8">
      <div>
        <p
          className="text-center font-sans text-ink-secondary mb-6"
          style={{ fontSize: "15px" }}
        >
          Enter two Supreme Court cases. Sequitur finds the line between them and shows exactly what changed at each step.
        </p>

        <div className="flex items-end gap-4">
          <div className="flex-1">
            <ChipInput
              value={fromCase}
              onChange={setFromCase}
              placeholder="Lochner v. New York"
              label="From"
            />
          </div>
          <div
            className="pb-2 font-serif italic text-ink-secondary text-lg flex-shrink-0"
            style={{ fontFamily: "var(--font-source-serif)" }}
          >
            to
          </div>
          <div className="flex-1">
            <ChipInput
              value={toCase}
              onChange={setToCase}
              placeholder="West Coast Hotel"
              label="To"
            />
          </div>
        </div>

        {rateLimitCountdown > 0 && (
          <p className="mt-3 font-mono text-xs text-oxblood tracking-tracked">
            CourtListener rate limit reached. Wait {rateLimitCountdown}s.
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-6">
        <Button
          onClick={handleTrace}
          disabled={!canTrace}
          className="min-w-48"
        >
          {isTracing ? "Tracing..." : "Trace the line"}
        </Button>

        <SampleLines onSelect={handleSampleSelect} />
      </div>
    </div>
  );
}
