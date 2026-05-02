"use client";

import { useEffect, useState } from "react";
import { useHeldStore } from "@/lib/store";

interface HeldLineProps {
  clusterId: number;
}

export function HeldLine({ clusterId }: HeldLineProps) {
  const { helds, setHeld } = useHeldStore();
  const [loading, setLoading] = useState(false);
  const held = helds[clusterId];

  useEffect(() => {
    if (held || loading) return;
    setLoading(true);
    fetch("/api/synthesize/held", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clusterId }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.held) setHeld(clusterId, d.held);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [clusterId, held, loading, setHeld]);

  if (!held && loading) {
    return (
      <p className="font-sans text-base text-ink-secondary italic opacity-60">...</p>
    );
  }

  if (!held) return null;

  return (
    <p className="font-sans text-base text-ink leading-relaxed">
      {held}
    </p>
  );
}
