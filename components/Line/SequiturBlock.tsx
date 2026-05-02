"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TreatmentChip } from "@/components/ui/TreatmentChip";
import { DisclosureBlock } from "@/components/ui/DisclosureBlock";
import { useSynthesisStore } from "@/lib/store";
import type { Sequitur, Treatment } from "@/lib/types";

interface SequiturBlockProps {
  sequitur: Sequitur;
  index: number;
  highlighted: boolean;
  muted?: boolean;
  delay?: number;
}

export function SequiturBlock({ sequitur, index, highlighted, muted = false, delay = 0 }: SequiturBlockProps) {
  const { syntheses, setSynthesis } = useSynthesisStore();
  const key = `${sequitur.from.opinionId}:${sequitur.to.opinionId}`;
  const synth = syntheses[key];

  const [streamedText, setStreamedText] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [textEvidence, setTextEvidence] = useState<string | undefined>(sequitur.textEvidence);
  const hasStarted = useRef(false);

  const treatment = (synth?.treatment ?? sequitur.treatment) as Treatment;
  const synthesis = synth?.synthesis ?? sequitur.synthesis;
  const newRule = synth?.newRule ?? sequitur.newRule;

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    if (synth?.done) {
      setStreamedText(synth.synthesis);
      setIsDone(true);
      return;
    }

    const fetchSynthesis = async () => {
      setSynthesis(key, { streaming: true, done: false, synthesis: "" });
      try {
        const res = await fetch("/api/synthesize/sequitur", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromOpinionId: sequitur.from.opinionId,
            toOpinionId: sequitur.to.opinionId,
            fromClusterId: sequitur.from.clusterId,
            toClusterId: sequitur.to.clusterId,
            depth: sequitur.citationDepth,
          }),
        });

        const contentType = res.headers.get("content-type") ?? "";

        if (contentType.includes("text/event-stream")) {
          const reader = res.body!.getReader();
          const decoder = new TextDecoder();
          let accumulated = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value, { stream: true });
            const lines = text.split("\n");

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const jsonStr = line.slice(6);
              try {
                const msg = JSON.parse(jsonStr);
                if (msg.token) {
                  accumulated += msg.token;
                  setStreamedText(accumulated);
                }
                if (msg.done && msg.result) {
                  const result = msg.result;
                  setSynthesis(key, {
                    treatment: result.treatment,
                    synthesis: result.synthesis,
                    newRule: result.newRule,
                    streaming: false,
                    done: true,
                  });
                  if (msg.textEvidence) setTextEvidence(msg.textEvidence);
                  setStreamedText(result.synthesis);
                  setIsDone(true);
                }
              } catch {}
            }
          }
        } else {
          const data = await res.json();
          setSynthesis(key, {
            treatment: data.treatment ?? "applied",
            synthesis: data.synthesis ?? "",
            newRule: data.newRule ?? "",
            streaming: false,
            done: true,
          });
          if (data.textEvidence) setTextEvidence(data.textEvidence);
          setStreamedText(data.synthesis ?? "");
          setIsDone(true);
        }
      } catch {
        setIsDone(true);
      }
    };

    fetchSynthesis();
  }, [key]);

  const displaySynthesis = isDone ? (synth?.synthesis ?? streamedText) : streamedText;
  const displayTreatment = (synth?.treatment ?? sequitur.treatment) as Treatment;
  const displayNewRule = synth?.newRule ?? sequitur.newRule;
  const isPivot =
    displayTreatment === "overruled" ||
    displayTreatment === "abrogated" ||
    displayTreatment === "reframed";

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: muted ? 0.78 : 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`
        pl-6 border-l-2
        ${isPivot && highlighted ? "border-oxblood" : "border-transparent"}
        ${highlighted ? "ring-1 ring-oxblood ring-opacity-20 rounded-sm" : ""}
        ${isPivot ? "pivot-pulse" : ""}
        transition-all duration-300
      `}
      style={{ marginLeft: "24px" }}
    >
      <div className="flex items-start gap-3 mb-4">
        <TreatmentChip treatment={displayTreatment} />
      </div>

      <div className="max-w-prose">
        {!displaySynthesis && !isDone ? (
          <p className="font-serif text-lg text-ink-secondary italic opacity-60 text-center py-4">
            ...
          </p>
        ) : (
          <p
            className={`font-serif text-lg text-ink leading-[1.55] ${!isDone ? "streaming-cursor" : ""}`}
            style={{ fontFamily: "var(--font-source-serif)", fontSize: "18px", lineHeight: "1.55" }}
          >
            {displaySynthesis}
          </p>
        )}
      </div>

      {(displayNewRule || (!isDone && streamedText)) && (
        <div className="mt-7 flex items-start gap-2">
          <span className="font-mono text-xs text-ink-secondary mt-1 flex-shrink-0">→</span>
          <p
            className="font-serif italic text-ink-secondary"
            style={{ fontFamily: "var(--font-source-serif)", fontSize: "17px", lineHeight: "1.55" }}
          >
            {displayNewRule || "..."}
          </p>
        </div>
      )}

      {textEvidence && isDone && (
        <div className="mt-4">
          <DisclosureBlock label="Show evidence">
            <div
              className="p-3 bg-bone-secondary border border-[rgba(26,22,18,0.08)] rounded-sm"
              style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "14px", lineHeight: "1.6" }}
            >
              <EvidenceText text={textEvidence} highlight={sequitur.from.caseName} />
            </div>
            {!textEvidence && (
              <p className="font-mono text-xs text-ink-secondary mt-1">
                Citation context not located in the opinion text; synthesis based on syllabi alone.
              </p>
            )}
          </DisclosureBlock>
        </div>
      )}
    </motion.div>
  );
}

function EvidenceText({ text, highlight }: { text: string; highlight: string }) {
  if (!highlight || !text) return <span className="text-ink">{text}</span>;

  const shortName = highlight.split(" v. ")[0]?.trim() ?? highlight;
  const escapedName = shortName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedFull = highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedFull}|${escapedName})`, "gi");
  const parts = text.split(regex);

  return (
    <span className="text-ink">
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-transparent text-oxblood font-medium not-italic">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}
