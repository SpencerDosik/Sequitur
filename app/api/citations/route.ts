import { NextRequest, NextResponse } from "next/server";
import { fetchCitingOpinions, fetchCitedByOpinions } from "@/lib/courtlistener";

export async function GET(req: NextRequest) {
  const opinionId = parseInt(req.nextUrl.searchParams.get("opinion") ?? "0");
  const direction = req.nextUrl.searchParams.get("direction") ?? "upstream";
  const pageSize = parseInt(req.nextUrl.searchParams.get("page_size") ?? "100");

  if (!opinionId) {
    return NextResponse.json({ error: "Missing opinion param" }, { status: 400 });
  }

  try {
    const data =
      direction === "downstream"
        ? await fetchCitedByOpinions(opinionId, pageSize)
        : await fetchCitingOpinions(opinionId, pageSize);
    return NextResponse.json(data);
  } catch (err: unknown) {
    const status = (err as { status?: number }).status ?? 500;
    if (status === 429) {
      return NextResponse.json(
        { error: "CourtListener rate limit reached. Wait 60s.", code: "RATE_LIMIT" },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Failed to fetch citations" }, { status: 500 });
  }
}
