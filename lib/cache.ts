import { LRUCache } from "lru-cache";
import type { CaseRef, Line } from "./types";

export const clusterCache = new LRUCache<number, CaseRef>({ max: 500 });

export const opinionToClusterCache = new LRUCache<number, number>({ max: 500 });

export const citationPageCache = new LRUCache<string, object>({ max: 200 });

export const evidenceTextCache = new LRUCache<string, string>({ max: 200 });

export const llmSequiturCache = new LRUCache<string, { treatment: string; synthesis: string; newRule: string }>({
  max: 200,
});

export const llmHeldCache = new LRUCache<number, string>({ max: 500 });

export const llmBranchCache = new LRUCache<string, string>({ max: 100 });

export const pathCache = new LRUCache<string, Line>({ max: 50 });

export function pathCacheKey(a: number, b: number): string {
  return [a, b].sort((x, y) => x - y).join("-");
}
