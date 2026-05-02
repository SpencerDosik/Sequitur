import { NextRequest, NextResponse } from "next/server";
import { callGroqStream, parseSequiturJson, deterministicStub } from "@/lib/groq";
import { buildSequiturPrompt } from "@/lib/prompts";
import { fetchCluster } from "@/lib/courtlistener";
import { extractTextEvidence } from "@/lib/opinionText";
import { llmSequiturCache } from "@/lib/cache";
import type { CaseRef } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: {
    fromOpinionId?: number;
    toOpinionId?: number;
    fromClusterId?: number;
    toClusterId?: number;
    depth?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { fromOpinionId, toOpinionId, fromClusterId, toClusterId, depth = 1 } = body;

  if (!fromClusterId || !toClusterId) {
    return NextResponse.json({ error: "fromClusterId and toClusterId required" }, { status: 400 });
  }

  const cacheKey = `${fromOpinionId ?? fromClusterId}:${toOpinionId ?? toClusterId}`;
  const cached = llmSequiturCache.get(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cached: true });
  }

  let fromRef: CaseRef, toRef: CaseRef;
  try {
    [fromRef, toRef] = await Promise.all([
      fetchCluster(fromClusterId),
      fetchCluster(toClusterId),
    ]);
  } catch {
    return NextResponse.json({ error: "Failed to fetch case metadata" }, { status: 500 });
  }

  let textEvidence = "";
  if (toOpinionId && fromRef.caseName) {
    const ev = await extractTextEvidence(toOpinionId, fromRef.caseName, 300);
    textEvidence = ev ?? "";
  }

  if (!process.env.GROQ_API_KEY) {
    const stub = deterministicStub(fromRef.caseName, toRef.caseName, depth, fromRef.syllabus);
    return NextResponse.json({ ...stub, stub: true, textEvidence });
  }

  const { system, user } = buildSequiturPrompt(fromRef, toRef, textEvidence, depth);

  try {
    const stream = await callGroqStream(system, user);

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    let accumulated = "";

    const outputStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const reader = stream.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const text = decoder.decode(value, { stream: true });
            accumulated += text;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: text })}\n\n`));
          }

          try {
            const parsed = parseSequiturJson(accumulated);
            llmSequiturCache.set(cacheKey, parsed);
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true, result: parsed, textEvidence })}\n\n`)
            );
          } catch {
            const retryPrompt = user + "\n\nONLY VALID JSON";
            const { callGroq } = await import("@/lib/groq");
            try {
              const retryRaw = await callGroq(system, retryPrompt);
              const parsed = parseSequiturJson(retryRaw);
              llmSequiturCache.set(cacheKey, parsed);
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ done: true, result: parsed, textEvidence })}\n\n`)
              );
            } catch {
              const stub = deterministicStub(fromRef.caseName, toRef.caseName, depth, fromRef.syllabus);
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ done: true, result: stub, stub: true, textEvidence })}\n\n`
                )
              );
            }
          }
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(outputStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch {
    const stub = deterministicStub(fromRef.caseName, toRef.caseName, depth, fromRef.syllabus);
    return NextResponse.json({ ...stub, stub: true, textEvidence });
  }
}
