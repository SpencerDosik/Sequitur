import { NextRequest, NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";
import { buildBranchPrompt } from "@/lib/prompts";
import { fetchCluster } from "@/lib/courtlistener";
import { llmBranchCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  let body: {
    branchClusterId?: number;
    fromClusterId?: number;
    actualNextSpineClusterId?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { branchClusterId, fromClusterId, actualNextSpineClusterId } = body;
  if (!branchClusterId || !fromClusterId || !actualNextSpineClusterId) {
    return NextResponse.json({ error: "All cluster IDs required" }, { status: 400 });
  }

  const cacheKey = `${branchClusterId}:${fromClusterId}:${actualNextSpineClusterId}`;
  const cached = llmBranchCache.get(cacheKey);
  if (cached) return NextResponse.json({ explanation: cached });

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json({
      explanation: "This case represents an alternative doctrinal path not ultimately followed by the Court.",
      stub: true,
    });
  }

  try {
    const [branchCase, fromCase, actualCase] = await Promise.all([
      fetchCluster(branchClusterId),
      fetchCluster(fromClusterId),
      fetchCluster(actualNextSpineClusterId),
    ]);

    const { system, user } = buildBranchPrompt(branchCase, fromCase, actualCase);
    const raw = await callGroq(system, user);
    const explanation = raw.trim();
    llmBranchCache.set(cacheKey, explanation);
    return NextResponse.json({ explanation });
  } catch {
    return NextResponse.json({
      explanation: "This case represents an alternative doctrinal path not ultimately followed by the Court.",
      stub: true,
    });
  }
}
