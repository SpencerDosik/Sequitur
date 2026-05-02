import type { CaseRef, Line, Branch, Sequitur } from "./types";
import {
  fetchCluster,
  fetchCitingOpinions,
  fetchCitedByOpinions,
  resolveOpinionToCluster,
  fetchClustersParallel,
} from "./courtlistener";
import { pathCache, pathCacheKey, citationPageCache } from "./cache";

const MAX_HOPS = 4;
const MAX_SPINE = 8;

interface EdgeInfo {
  opinionId: number;
  depth: number;
}

type AdjMap = Map<number, EdgeInfo[]>;

async function expandFrontier(
  opinionId: number,
  direction: "downstream" | "upstream",
  hops: number,
  adj: AdjMap,
  clusterToOpinion: Map<number, number>
): Promise<void> {
  if (hops <= 0) return;

  const cacheKey = `${direction}:${opinionId}`;
  let data = citationPageCache.get(cacheKey) as ({ count: number; results: { citing_opinion: string; cited_opinion: string; depth: number }[] }) | undefined;

  if (!data) {
    try {
      const raw =
        direction === "downstream"
          ? await fetchCitedByOpinions(opinionId, 100)
          : await fetchCitingOpinions(opinionId, 100);
      data = raw as { count: number; results: { citing_opinion: string; cited_opinion: string; depth: number }[] };
      citationPageCache.set(cacheKey, data);
    } catch {
      return;
    }
  }

  const nextOpinionIds: number[] = [];

  for (const result of (data?.results ?? [])) {
    const neighborOpUrl =
      direction === "downstream" ? result.citing_opinion : result.cited_opinion;
    const match = neighborOpUrl.match(/\/(\d+)\/?$/);
    if (!match) continue;
    const neighborOpId = parseInt(match[1]);

    let neighborClusterId: number;
    try {
      neighborClusterId = await resolveOpinionToCluster(neighborOpId);
    } catch {
      continue;
    }
    if (!neighborClusterId) continue;

    clusterToOpinion.set(neighborClusterId, neighborOpId);

    const existing = adj.get(neighborClusterId) ?? [];
    if (!existing.some((e) => e.opinionId === opinionId)) {
      existing.push({ opinionId, depth: result.depth });
    }
    adj.set(neighborClusterId, existing);

    nextOpinionIds.push(neighborOpId);
  }

  if (hops > 1) {
    const concurrency = 5;
    for (let i = 0; i < nextOpinionIds.slice(0, 20).length; i += concurrency) {
      const batch = nextOpinionIds.slice(i, i + concurrency);
      await Promise.allSettled(
        batch.map((id) =>
          expandFrontier(id, direction, hops - 1, adj, clusterToOpinion)
        )
      );
    }
  }
}

function jaccardOverlap(a: number[], b: number[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = [...setA].filter((x) => setB.has(x)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

function scorePathEdgeWeight(
  path: number[],
  downAdj: AdjMap,
  upAdj: AdjMap
): number {
  if (path.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i];
    const to = path[i + 1];
    const downEdge = downAdj.get(to)?.find((e) => e.opinionId !== undefined);
    const upEdge = upAdj.get(from)?.find((e) => e.opinionId !== undefined);
    const depth = downEdge?.depth ?? upEdge?.depth ?? 1;
    total += Math.log(depth + 1);
  }
  return total / (path.length - 1);
}

function buildPaths(
  fromClusterId: number,
  toClusterId: number,
  downAdj: AdjMap,
  upAdj: AdjMap,
  allClusters: Set<number>
): number[][] {
  const candidates: number[] = [];
  for (const clusterId of allClusters) {
    if (
      (downAdj.has(clusterId) || clusterId === fromClusterId) &&
      (upAdj.has(clusterId) || clusterId === toClusterId)
    ) {
      candidates.push(clusterId);
    }
  }

  const paths: number[][] = [];

  for (const mid of candidates) {
    if (mid === fromClusterId || mid === toClusterId) continue;

    const downPath = bfsPath(fromClusterId, mid, downAdj);
    const upPath = bfsPath(toClusterId, mid, upAdj);

    if (downPath.length > 0 && upPath.length > 0) {
      const fullPath = [...downPath, ...upPath.slice(1).reverse()];
      if (fullPath[0] === fromClusterId && fullPath[fullPath.length - 1] === toClusterId) {
        paths.push(fullPath);
      }
    }
  }

  const directDown = bfsPath(fromClusterId, toClusterId, downAdj);
  if (directDown.length > 0) paths.push(directDown);

  const directUp = bfsPath(toClusterId, fromClusterId, upAdj);
  if (directUp.length > 0) paths.push([...directUp].reverse());

  return paths;
}

function bfsPath(start: number, end: number, adj: AdjMap): number[] {
  if (start === end) return [start];
  const queue: number[][] = [[start]];
  const visited = new Set<number>([start]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    const neighbors = adj.get(last) ?? [];

    for (const edge of neighbors) {
      let neighborClusterId = 0;
      for (const [clusterId, edges] of adj.entries()) {
        if (edges.some((e) => e.opinionId === edge.opinionId)) {
          neighborClusterId = clusterId;
          break;
        }
      }
      if (!neighborClusterId) continue;
      if (neighborClusterId === end) return [...path, end];
      if (!visited.has(neighborClusterId)) {
        visited.add(neighborClusterId);
        queue.push([...path, neighborClusterId]);
      }
    }
  }
  return [];
}

function bfsPathInMap(
  start: number,
  end: number,
  neighborMap: Map<number, number[]>
): number[] {
  if (start === end) return [start];
  const queue: number[][] = [[start]];
  const visited = new Set<number>([start]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    const neighbors = neighborMap.get(last) ?? [];

    for (const n of neighbors) {
      if (n === end) return [...path, end];
      if (!visited.has(n)) {
        visited.add(n);
        queue.push([...path, n]);
      }
    }
  }
  return [];
}

function getEdgeDepth(
  fromClusterId: number,
  toClusterId: number,
  downAdj: AdjMap,
  upAdj: AdjMap
): number {
  const neighbors = downAdj.get(toClusterId) ?? [];
  for (const e of neighbors) {
    if (e.depth > 0) return e.depth;
  }
  const upNeighbors = upAdj.get(fromClusterId) ?? [];
  for (const e of upNeighbors) {
    if (e.depth > 0) return e.depth;
  }
  return 1;
}

export async function findLine(
  fromClusterId: number,
  toClusterId: number
): Promise<Line | null> {
  const cacheKey = pathCacheKey(fromClusterId, toClusterId);
  const cached = pathCache.get(cacheKey);
  if (cached) return cached;

  const [fromRef, toRef] = await Promise.all([
    fetchCluster(fromClusterId),
    fetchCluster(toClusterId),
  ]);

  let originRef = fromRef;
  let terminusRef = toRef;
  let swapped = false;

  if (originRef.year > terminusRef.year) {
    [originRef, terminusRef] = [terminusRef, originRef];
    swapped = true;
  }

  const fromOpinionId = originRef.opinionId || (await import("./courtlistener").then(m => m.fetchOpinionId(originRef.clusterId)));
  const toOpinionId = terminusRef.opinionId || (await import("./courtlistener").then(m => m.fetchOpinionId(terminusRef.clusterId)));

  if (!fromOpinionId || !toOpinionId) return null;

  const downAdj: AdjMap = new Map();
  const upAdj: AdjMap = new Map();
  const clusterToOpinion = new Map<number, number>();

  clusterToOpinion.set(originRef.clusterId, fromOpinionId);
  clusterToOpinion.set(terminusRef.clusterId, toOpinionId);

  await Promise.all([
    expandFrontier(fromOpinionId, "downstream", MAX_HOPS, downAdj, clusterToOpinion),
    expandFrontier(toOpinionId, "upstream", MAX_HOPS, upAdj, clusterToOpinion),
  ]);

  const allClusters = new Set<number>([
    originRef.clusterId,
    terminusRef.clusterId,
    ...downAdj.keys(),
    ...upAdj.keys(),
  ]);

  const neighborMap = new Map<number, number[]>();
  neighborMap.set(originRef.clusterId, []);

  for (const [clusterId, edges] of downAdj.entries()) {
    for (const e of edges) {
      const sourceCluster = resolveFromMap(e.opinionId, clusterToOpinion);
      if (sourceCluster) {
        const arr = neighborMap.get(sourceCluster) ?? [];
        arr.push(clusterId);
        neighborMap.set(sourceCluster, arr);
      }
    }
  }
  for (const [clusterId, edges] of upAdj.entries()) {
    for (const e of edges) {
      const targetCluster = resolveFromMap(e.opinionId, clusterToOpinion);
      if (targetCluster) {
        const arr = neighborMap.get(clusterId) ?? [];
        arr.push(targetCluster);
        neighborMap.set(clusterId, arr);
      }
    }
  }

  const spinePath = bfsPathInMap(originRef.clusterId, terminusRef.clusterId, neighborMap);

  if (spinePath.length === 0) {
    return null;
  }

  const spineWaypoints =
    spinePath.length > MAX_SPINE
      ? selectWaypoints(spinePath, MAX_SPINE)
      : spinePath;

  const spineClusterIds = spineWaypoints;
  const spineRefs = await fetchClustersParallel(
    spineClusterIds.filter((id) => id !== originRef.clusterId && id !== terminusRef.clusterId)
  );
  const refMap = new Map<number, CaseRef>();
  refMap.set(originRef.clusterId, originRef);
  refMap.set(terminusRef.clusterId, terminusRef);
  for (const r of spineRefs) refMap.set(r.clusterId, r);

  const spine: CaseRef[] = spineClusterIds.map((id) => refMap.get(id)!).filter(Boolean);

  const velocityYears: number[] = [];
  for (let i = 0; i < spine.length - 1; i++) {
    velocityYears.push(Math.abs(spine[i + 1].year - spine[i].year));
  }

  const sequiturs: Sequitur[] = spine.slice(0, -1).map((from, i) => {
    const to = spine[i + 1];
    const depth = getEdgeDepth(from.clusterId, to.clusterId, downAdj, upAdj);
    return {
      from,
      to,
      citationDepth: depth,
      treatment: "applied" as const,
      synthesis: "",
      newRule: "",
      textEvidence: undefined,
      isPivot: false,
    };
  });

  const branches: Branch[] = [];
  const spineSet = new Set(spineClusterIds);
  let branchCount = 0;

  for (const [candidateClusterId] of neighborMap.entries()) {
    if (branchCount >= 2) break;
    if (spineSet.has(candidateClusterId)) continue;

    const branchPath = bfsPathInMap(originRef.clusterId, terminusRef.clusterId, new Map([
      ...neighborMap.entries(),
      [candidateClusterId, neighborMap.get(candidateClusterId) ?? []],
    ]));

    if (branchPath.length < 2) continue;

    const intermediates = branchPath.slice(1, -1);
    const spineIntermediates = spineClusterIds.slice(1, -1);
    if (jaccardOverlap(intermediates, spineIntermediates) >= 0.5) continue;

    const branchRefs = await fetchClustersParallel(
      intermediates.filter((id) => !refMap.has(id))
    );
    for (const r of branchRefs) refMap.set(r.clusterId, r);

    const branchCases: CaseRef[] = intermediates.map((id) => refMap.get(id)!).filter(Boolean);
    if (branchCases.length === 0) continue;

    const divergeIndex = 0;

    const branchSequiturs: Sequitur[] = branchCases.map((bc, idx) => {
      const prevCase = idx === 0 ? spine[divergeIndex] : branchCases[idx - 1];
      const depth = getEdgeDepth(prevCase.clusterId, bc.clusterId, downAdj, upAdj);
      return {
        from: prevCase,
        to: bc,
        citationDepth: depth,
        treatment: "applied" as const,
        synthesis: "",
        newRule: "",
        textEvidence: undefined,
        isPivot: false,
      };
    });

    branches.push({
      divergesAfterIndex: divergeIndex,
      cases: branchCases,
      sequiturs: branchSequiturs,
    });
    branchCount++;
  }

  const neighborhoodNodes = new Set<number>();
  const neighborhoodEdges: { source: number; target: number; depth: number }[] = [];

  for (const id of spineClusterIds) neighborhoodNodes.add(id);

  for (const [clusterId, edges] of downAdj.entries()) {
    neighborhoodNodes.add(clusterId);
    for (const e of edges) {
      const src = resolveFromMap(e.opinionId, clusterToOpinion);
      if (src) {
        neighborhoodEdges.push({ source: src, target: clusterId, depth: e.depth });
      }
    }
    if (neighborhoodNodes.size >= 30) break;
  }

  const neighborhoodNodeList = [...neighborhoodNodes].slice(0, 30);
  const neighborhoodRefs = await fetchClustersParallel(
    neighborhoodNodeList.filter((id) => !refMap.has(id))
  );
  for (const r of neighborhoodRefs) refMap.set(r.clusterId, r);

  const line: Line = {
    origin: swapped ? terminusRef : originRef,
    terminus: swapped ? originRef : terminusRef,
    spine,
    sequiturs,
    branches,
    velocityYears,
    contextNeighborhood: {
      nodes: neighborhoodNodeList.map((id) => refMap.get(id)!).filter(Boolean),
      edges: neighborhoodEdges.filter(
        (e) =>
          neighborhoodNodes.has(e.source) && neighborhoodNodes.has(e.target)
      ),
    },
  };

  pathCache.set(cacheKey, line);
  return line;
}

function selectWaypoints(path: number[], maxCount: number): number[] {
  if (path.length <= maxCount) return path;
  const result = [path[0]];
  const step = (path.length - 2) / (maxCount - 2);
  for (let i = 1; i < maxCount - 1; i++) {
    result.push(path[Math.round(i * step)]);
  }
  result.push(path[path.length - 1]);
  return result;
}

function resolveFromMap(
  opinionId: number,
  clusterToOpinion: Map<number, number>
): number | undefined {
  for (const [clusterId, opId] of clusterToOpinion.entries()) {
    if (opId === opinionId) return clusterId;
  }
  return undefined;
}
