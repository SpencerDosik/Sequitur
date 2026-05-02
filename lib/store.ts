"use client";

import { create } from "zustand";
import type { Line, CaseRef } from "./types";

interface LineState {
  line: Line | null;
  isLoading: boolean;
  error: string | null;
  swapped: boolean;
  highlightedSequiturIndex: number | null;
  setLine: (line: Line) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSwapped: (swapped: boolean) => void;
  setHighlightedSequiturIndex: (index: number | null) => void;
  reset: () => void;
}

export const useLineStore = create<LineState>((set) => ({
  line: null,
  isLoading: false,
  error: null,
  swapped: false,
  highlightedSequiturIndex: null,
  setLine: (line) => set({ line, isLoading: false, error: null }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  setSwapped: (swapped) => set({ swapped }),
  setHighlightedSequiturIndex: (index) => set({ highlightedSequiturIndex: index }),
  reset: () =>
    set({
      line: null,
      isLoading: false,
      error: null,
      swapped: false,
      highlightedSequiturIndex: null,
    }),
}));

interface SequiturSynthesisState {
  syntheses: Record<string, { treatment: string; synthesis: string; newRule: string; streaming: boolean; done: boolean }>;
  setSynthesis: (key: string, data: Partial<{ treatment: string; synthesis: string; newRule: string; streaming: boolean; done: boolean }>) => void;
}

export const useSynthesisStore = create<SequiturSynthesisState>((set) => ({
  syntheses: {},
  setSynthesis: (key, data) =>
    set((state) => ({
      syntheses: {
        ...state.syntheses,
        [key]: { ...state.syntheses[key], ...data },
      },
    })),
}));

interface HeldState {
  helds: Record<number, string>;
  setHeld: (clusterId: number, held: string) => void;
}

export const useHeldStore = create<HeldState>((set) => ({
  helds: {},
  setHeld: (clusterId, held) =>
    set((state) => ({ helds: { ...state.helds, [clusterId]: held } })),
}));

interface SearchState {
  fromCase: CaseRef | null;
  toCase: CaseRef | null;
  setFromCase: (c: CaseRef | null) => void;
  setToCase: (c: CaseRef | null) => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  fromCase: null,
  toCase: null,
  setFromCase: (fromCase) => set({ fromCase }),
  setToCase: (toCase) => set({ toCase }),
}));
