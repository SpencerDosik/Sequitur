"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { CaseRef } from "@/lib/types";

interface ChipInputProps {
  value: CaseRef | null;
  onChange: (ref: CaseRef | null) => void;
  placeholder: string;
  label: string;
}

export function ChipInput({ value, onChange, placeholder, label }: ChipInputProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CaseRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  const search = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data.results ?? []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => clearTimeout(debounceRef.current);
  }, [query, search]);

  const select = (ref: CaseRef) => {
    onChange(ref);
    setQuery("");
    setResults([]);
    setFocused(false);
  };

  const clear = () => {
    onChange(null);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      select(results[activeIndex]);
    } else if (e.key === "Escape") {
      setFocused(false);
      setResults([]);
    }
  };

  if (value) {
    return (
      <div className="flex flex-col gap-1">
        <span className="font-mono text-xs text-ink-secondary uppercase tracking-tracked">{label}</span>
        <div className="flex items-center gap-2 px-3 py-2 border-b border-ink bg-transparent">
          <span className="font-serif text-lg text-ink flex-1 truncate">{value.caseName}</span>
          <span className="font-mono text-xs text-ink-secondary tracking-tracked whitespace-nowrap">{value.citation}</span>
          <button
            className="font-mono text-xs text-ink-secondary hover:text-oxblood ml-1 transition-colors"
            onClick={clear}
            title="Clear"
          >
            ×
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-1">
      <span className="font-mono text-xs text-ink-secondary uppercase tracking-tracked">{label}</span>
      <div
        className={`border-b transition-all duration-150 ${
          focused ? "border-oxblood border-b-2" : "border-ink"
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActiveIndex(-1); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => { setFocused(false); }, 150)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent font-serif text-lg text-ink placeholder:text-ink-secondary placeholder:opacity-50 py-2 outline-none"
        />
      </div>

      {focused && (results.length > 0 || loading) && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-bone border border-[rgba(26,22,18,0.1)] shadow-sm">
          {loading && (
            <div className="px-3 py-2 font-mono text-xs text-ink-secondary">Searching...</div>
          )}
          {results.slice(0, 5).map((r, i) => (
            <button
              key={r.clusterId}
              className={`w-full text-left px-3 py-2 border-b border-[rgba(26,22,18,0.05)] last:border-0 transition-colors ${
                i === activeIndex ? "bg-bone-secondary" : "hover:bg-bone-secondary"
              }`}
              onMouseDown={() => select(r)}
            >
              <div className="font-serif text-sm text-ink">{r.caseName}</div>
              <div className="flex gap-3 mt-0.5">
                <span className="font-mono text-xs text-ink-secondary tracking-tracked">{r.citation}</span>
                <span className="font-mono text-xs text-ink-secondary">{r.year}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
