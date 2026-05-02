import OpenAI from "openai";
import type { Treatment } from "./types";

const VALID_TREATMENTS: Treatment[] = [
  "applied",
  "extended",
  "narrowed",
  "distinguished",
  "reframed",
  "abrogated",
  "overruled",
];

function makeClient() {
  if (!process.env.GROQ_API_KEY) return null;
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });
}

const PRIMARY_MODEL = "llama-3.3-70b-versatile";
const FALLBACK_MODEL = "llama-3.1-8b-instant";

export async function callGroq(
  system: string,
  user: string,
  temperature = 0.15
): Promise<string> {
  const client = makeClient();
  if (!client) throw new Error("GROQ_API_KEY not set");

  const doCall = async (model: string): Promise<string> => {
    const response = await client.chat.completions.create({
      model,
      temperature,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    return response.choices[0]?.message?.content ?? "";
  };

  try {
    return await doCall(PRIMARY_MODEL);
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    if (status === 429) {
      return await doCall(FALLBACK_MODEL);
    }
    throw err;
  }
}

export async function callGroqStream(
  system: string,
  user: string,
  temperature = 0.15
): Promise<ReadableStream<Uint8Array>> {
  const client = makeClient();
  if (!client) throw new Error("GROQ_API_KEY not set");

  const encoder = new TextEncoder();

  const doStream = async (model: string): Promise<ReadableStream<Uint8Array>> => {
    const stream = await client.chat.completions.create({
      model,
      temperature,
      stream: true,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    return new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? "";
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      },
    });
  };

  try {
    return await doStream(PRIMARY_MODEL);
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    if (status === 429) {
      return await doStream(FALLBACK_MODEL);
    }
    throw err;
  }
}

export function parseSequiturJson(raw: string): {
  treatment: Treatment;
  synthesis: string;
  newRule: string;
} {
  const text = raw.trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON found");

  const parsed = JSON.parse(jsonMatch[0]);
  const treatment = VALID_TREATMENTS.includes(parsed.treatment)
    ? parsed.treatment
    : "applied";

  return {
    treatment,
    synthesis: String(parsed.synthesis ?? ""),
    newRule: String(parsed.newRule ?? ""),
  };
}

export function deterministicStub(
  fromCaseName: string,
  toCaseName: string,
  depth: number,
  syllabus?: string
): { treatment: Treatment; synthesis: string; newRule: string } {
  const syllabusExcerpt = syllabus
    ? syllabus.slice(0, 300).replace(/\s+/g, " ").trim()
    : "";

  const synthesis = `${toCaseName} cited ${fromCaseName} ${depth > 1 ? `${depth} times` : "once"}, engaging with its precedent in the development of this area of law. ${syllabusExcerpt ? `The later case addressed: ${syllabusExcerpt}...` : ""} The doctrinal relationship between these cases reflects the Court's ongoing development of the underlying constitutional or statutory framework. LLM synthesis unavailable; this description is based on CourtListener case metadata only.`;

  return {
    treatment: "applied",
    synthesis,
    newRule: `The rule from ${fromCaseName} continues to apply as interpreted by ${toCaseName}.`,
  };
}
