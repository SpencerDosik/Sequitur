import { fetchOpinion } from "./courtlistener";
import { evidenceTextCache } from "./cache";

function extractHtmlText(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export async function extractTextEvidence(
  citingOpinionId: number,
  citedCaseName: string,
  windowChars = 300
): Promise<string | undefined> {
  const cacheKey = `${citingOpinionId}:${citedCaseName}`;
  const cached = evidenceTextCache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const opinion = await fetchOpinion(citingOpinionId);
    const rawText =
      (opinion.html_with_citations ? extractHtmlText(opinion.html_with_citations) : null) ??
      opinion.plain_text ??
      "";

    if (!rawText) {
      evidenceTextCache.set(cacheKey, "");
      return undefined;
    }

    const shortName = citedCaseName.split(" v. ")[0]?.trim() ?? citedCaseName;
    const patterns = [citedCaseName, shortName];

    for (const pattern of patterns) {
      const idx = rawText.indexOf(pattern);
      if (idx !== -1) {
        const half = Math.floor(windowChars / 2);
        const start = Math.max(0, idx - half);
        const end = Math.min(rawText.length, idx + pattern.length + half);
        const window = rawText.slice(start, end).trim();
        evidenceTextCache.set(cacheKey, window);
        return window;
      }
    }

    evidenceTextCache.set(cacheKey, "");
    return undefined;
  } catch {
    evidenceTextCache.set(cacheKey, "");
    return undefined;
  }
}

export async function getOpinionTextFallback(opinionId: number, maxChars = 2000): Promise<string> {
  try {
    const opinion = await fetchOpinion(opinionId);
    const text =
      (opinion.html_with_citations ? extractHtmlText(opinion.html_with_citations) : null) ??
      opinion.plain_text ??
      "";
    return text.slice(0, maxChars);
  } catch {
    return "";
  }
}
