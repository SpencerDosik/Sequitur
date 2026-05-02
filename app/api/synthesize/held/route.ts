import { NextRequest, NextResponse } from "next/server";
import { callGroq, deterministicStub } from "@/lib/groq";
import { buildHeldPrompt } from "@/lib/prompts";
import { fetchCluster } from "@/lib/courtlistener";
import { llmHeldCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  let body: { clusterId?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { clusterId } = body;
  if (!clusterId) {
    return NextResponse.json({ error: "clusterId required" }, { status: 400 });
  }

  const cached = llmHeldCache.get(clusterId);
  if (cached) return NextResponse.json({ held: cached });

  let caseRef;
  try {
    caseRef = await fetchCluster(clusterId);
  } catch {
    return NextResponse.json({ error: "Failed to fetch case" }, { status: 500 });
  }

  if (!process.env.GROQ_API_KEY) {
    const syllabus = caseRef.syllabus ?? "";
    const held = syllabus
      ? `Held: ${syllabus.slice(0, 120).replace(/\s+/g, " ").trim()}...`
      : `Held: [LLM unavailable; see CourtListener for this case's holding.]`;
    llmHeldCache.set(clusterId, held);
    return NextResponse.json({ held, stub: true });
  }

  const { system, user } = buildHeldPrompt(caseRef);

  try {
    const raw = await callGroq(system, user);
    const held = raw.trim().startsWith("Held:") ? raw.trim() : `Held: ${raw.trim()}`;
    llmHeldCache.set(clusterId, held);
    return NextResponse.json({ held });
  } catch {
    const stub = deterministicStub(caseRef.caseName, caseRef.caseName, 1, caseRef.syllabus);
    const held = `Held: ${stub.newRule}`;
    llmHeldCache.set(clusterId, held);
    return NextResponse.json({ held, stub: true });
  }
}
