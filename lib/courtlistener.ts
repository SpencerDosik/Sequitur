import type { CLCluster, CLOpinionsCited, CLOpinion, CLSearchResponse, CaseRef } from "./types";
import { clusterCache, opinionToClusterCache } from "./cache";

const BASE = "https://www.courtlistener.com/api/rest/v4";

function authHeaders(): Record<string, string> {
  const token = process.env.COURTLISTENER_TOKEN;
  return token ? { Authorization: `Token ${token}` } : {};
}

async function clFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`CourtListener ${res.status}: ${url} — ${text.slice(0, 200)}`);
    (err as Error & { status: number }).status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}

export async function searchCases(query: string, limit = 5): Promise<CaseRef[]> {
  const url = `${BASE}/search/?type=o&court=scotus&q=${encodeURIComponent(query)}&page_size=${limit}`;
  const data = await clFetch<CLSearchResponse>(url);
  return data.results.map((r) => {
    const citation = Array.isArray(r.citation) ? r.citation[0] ?? "" : String(r.citation ?? "");
    const year = r.dateFiled ? parseInt(r.dateFiled.slice(0, 4)) : 0;
    return {
      clusterId: r.cluster_id,
      opinionId: 0,
      caseName: r.caseName,
      shortName: r.caseName.split(" v. ")[0]?.trim() ?? r.caseName,
      citation,
      year,
      dateFiled: r.dateFiled,
      citeCount: r.citeCount ?? 0,
    };
  });
}

export async function fetchCluster(clusterId: number): Promise<CaseRef & { rawCluster: CLCluster }> {
  const cached = clusterCache.get(clusterId);
  if (cached) {
    return { ...cached, rawCluster: {} as CLCluster };
  }

  const data = await clFetch<CLCluster>(`${BASE}/clusters/${clusterId}/`);

  let citation = "";
  if (data.citations && data.citations.length > 0) {
    const c = data.citations[0];
    citation = `${c.volume} ${c.reporter} ${c.page}`;
  }
  const year = data.date_filed ? parseInt(data.date_filed.slice(0, 4)) : 0;

  let opinionId = 0;
  if (data.sub_opinions && data.sub_opinions.length > 0) {
    const opUrl = data.sub_opinions[0];
    const match = opUrl.match(/\/(\d+)\/?$/);
    if (match) opinionId = parseInt(match[1]);
  }

  const ref: CaseRef = {
    clusterId,
    opinionId,
    caseName: data.case_name,
    shortName: data.case_name.split(" v. ")[0]?.trim() ?? data.case_name,
    citation,
    year,
    dateFiled: data.date_filed,
    citeCount: data.citation_count ?? 0,
    syllabus: data.syllabus ?? data.summary ?? data.headnotes ?? undefined,
  };

  clusterCache.set(clusterId, ref);
  if (opinionId) opinionToClusterCache.set(opinionId, clusterId);

  return { ...ref, rawCluster: data };
}

export async function fetchOpinionId(clusterId: number): Promise<number> {
  const cached = clusterCache.get(clusterId);
  if (cached && cached.opinionId) return cached.opinionId;

  const data = await clFetch<CLCluster>(`${BASE}/clusters/${clusterId}/`);
  if (data.sub_opinions && data.sub_opinions.length > 0) {
    const opUrl = data.sub_opinions[0];
    const match = opUrl.match(/\/(\d+)\/?$/);
    if (match) return parseInt(match[1]);
  }
  return 0;
}

export async function fetchCitingOpinions(opinionId: number, pageSize = 100): Promise<CLOpinionsCited> {
  const url = `${BASE}/opinions-cited/?citing_opinion=${opinionId}&page_size=${pageSize}`;
  return clFetch<CLOpinionsCited>(url);
}

export async function fetchCitedByOpinions(opinionId: number, pageSize = 100): Promise<CLOpinionsCited> {
  const url = `${BASE}/opinions-cited/?cited_opinion=${opinionId}&page_size=${pageSize}`;
  return clFetch<CLOpinionsCited>(url);
}

export async function fetchOpinion(opinionId: number): Promise<CLOpinion> {
  return clFetch<CLOpinion>(`${BASE}/opinions/${opinionId}/`);
}

export async function resolveOpinionToCluster(opinionId: number): Promise<number> {
  const cached = opinionToClusterCache.get(opinionId);
  if (cached) return cached;

  const opinion = await fetchOpinion(opinionId);
  const match = opinion.cluster.match(/\/(\d+)\/?$/);
  const clusterId = match ? parseInt(match[1]) : 0;
  if (clusterId) opinionToClusterCache.set(opinionId, clusterId);
  return clusterId;
}

export async function fetchClustersParallel(clusterIds: number[]): Promise<CaseRef[]> {
  const CONCURRENCY = 20;
  const results: CaseRef[] = [];
  for (let i = 0; i < clusterIds.length; i += CONCURRENCY) {
    const batch = clusterIds.slice(i, i + CONCURRENCY);
    const settled = await Promise.allSettled(batch.map((id) => fetchCluster(id)));
    for (const r of settled) {
      if (r.status === "fulfilled") results.push(r.value);
    }
  }
  return results;
}
