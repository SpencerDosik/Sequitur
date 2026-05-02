import { NextRequest, NextResponse } from "next/server";
import { searchCases } from "@/lib/courtlistener";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json({ results: [] });

  try {
    const results = await searchCases(q, 5);
    return NextResponse.json({ results });
  } catch (err: unknown) {
    const status = (err as { status?: number }).status ?? 500;
    if (status === 429) {
      return NextResponse.json(
        { error: "CourtListener rate limit reached. Wait 60s.", code: "RATE_LIMIT" },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Search failed", results: [] }, { status: 500 });
  }
}
