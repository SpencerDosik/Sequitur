export interface CaseRef {
  clusterId: number;
  opinionId: number;
  caseName: string;
  shortName: string;
  citation: string;
  year: number;
  dateFiled: string;
  citeCount: number;
  syllabus?: string;
}

export type Treatment =
  | "applied"
  | "extended"
  | "narrowed"
  | "distinguished"
  | "reframed"
  | "abrogated"
  | "overruled";

export interface Sequitur {
  from: CaseRef;
  to: CaseRef;
  citationDepth: number;
  treatment: Treatment;
  synthesis: string;
  newRule: string;
  textEvidence?: string;
  isPivot: boolean;
}

export interface Branch {
  divergesAfterIndex: number;
  rejoinsBeforeIndex?: number;
  cases: CaseRef[];
  sequiturs: Sequitur[];
}

export interface Line {
  origin: CaseRef;
  terminus: CaseRef;
  spine: CaseRef[];
  sequiturs: Sequitur[];
  branches: Branch[];
  velocityYears: number[];
  contextNeighborhood: {
    nodes: CaseRef[];
    edges: { source: number; target: number; depth: number }[];
  };
}

export interface SearchResult {
  clusterId: number;
  caseName: string;
  citation: string;
  year: number;
  citeCount: number;
  absoluteUrl: string;
}

export interface CLSearchResponse {
  count: number;
  results: {
    cluster_id: number;
    caseName: string;
    citation: string[];
    citeCount: number;
    court: string;
    dateFiled: string;
    absolute_url: string;
    snippet?: string;
  }[];
}

export interface CLCluster {
  id: number;
  case_name: string;
  date_filed: string;
  citations: { volume: number; reporter: string; page: number; type: number }[];
  sub_opinions: string[];
  syllabus?: string;
  summary?: string;
  headnotes?: string;
  judges?: string;
  precedential_status?: string;
  citation_count?: number;
}

export interface CLOpinionsCited {
  count: number;
  results: {
    id: number;
    citing_opinion: string;
    cited_opinion: string;
    depth: number;
  }[];
}

export interface CLOpinion {
  id: number;
  cluster: string;
  html_with_citations?: string;
  plain_text?: string;
}
