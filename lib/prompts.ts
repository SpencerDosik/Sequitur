import type { CaseRef } from "./types";

export function buildSequiturPrompt(
  from: CaseRef,
  to: CaseRef,
  textEvidence: string,
  depth: number
): { system: string; user: string } {
  const fromSyllabus = (from.syllabus ?? "No syllabus available.").slice(0, 2000);
  const toSyllabus = (to.syllabus ?? "No syllabus available.").slice(0, 2000);

  const system = `You analyze how Supreme Court doctrine changes between two cases. You will be given an earlier case and a later case that cites it, plus a window of text from the later opinion where the citation appears. Your job: classify the treatment, write a tight synthesis paragraph, and state the new rule.

Output exactly this JSON, no preamble, no code fence:
{
  "treatment": one of [applied, extended, narrowed, distinguished, reframed, abrogated, overruled],
  "synthesis": "3 to 5 sentences. Be concrete. Name the test. Name the standard of review if relevant. Identify what the later case added, removed, or replaced. Do not write 'this case is important.' Do not begin with 'In [year].' Do not hedge with 'arguably' or 'some scholars believe.'",
  "newRule": "one sentence stating the rule as it stood AFTER the later case decided. Present tense."
}`;

  const user = `Earlier case: ${from.caseName} (${from.year}), ${from.citation}
Earlier case syllabus excerpt:
"""${fromSyllabus}"""

Later case: ${to.caseName} (${to.year}), ${to.citation}
Later case syllabus excerpt:
"""${toSyllabus}"""

Citation context (text from the later opinion near the citation):
"""${textEvidence || "No direct citation context found. Use syllabi only."}"""

Citation depth: ${depth} (number of times the earlier case is cited in the later opinion)

Return the JSON.`;

  return { system, user };
}

export function buildHeldPrompt(
  caseRef: CaseRef
): { system: string; user: string } {
  const syllabus = (caseRef.syllabus ?? "No syllabus available.").slice(0, 2500);

  const system = `Write a single 'Held: ...' sentence stating the holding of this Supreme Court case in 35 words or fewer. No preamble. No 'in this case.' Just 'Held: [the holding].'`;

  const user = `${caseRef.caseName} (${caseRef.year}). Syllabus:\n\n${syllabus}`;

  return { system, user };
}

export function buildBranchPrompt(
  branchCase: CaseRef,
  fromCase: CaseRef,
  actualNextSpineCase: CaseRef
): { system: string; user: string } {
  const system = `Explain in one sentence why this case represents a doctrinal direction the Court did not ultimately follow. Be specific about what the case proposed and why later cases chose a different route.`;

  const user = `Branch case: ${branchCase.caseName} (${branchCase.year}). Syllabus: ${(branchCase.syllabus ?? "").slice(0, 500)}. The case it cited from the spine: ${fromCase.caseName}. The case the Court ultimately followed instead: ${actualNextSpineCase.caseName}.`;

  return { system, user };
}
