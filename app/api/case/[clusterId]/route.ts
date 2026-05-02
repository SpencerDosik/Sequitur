import { NextRequest, NextResponse } from "next/server";
import { fetchCluster } from "@/lib/courtlistener";

export async function GET(
  _req: NextRequest,
  { params }: { params: { clusterId: string } }
) {
  const clusterId = parseInt(params.clusterId);
  if (isNaN(clusterId)) {
    return NextResponse.json({ error: "Invalid cluster ID" }, { status: 400 });
  }

  try {
    const ref = await fetchCluster(clusterId);
    return NextResponse.json(ref);
  } catch (err: unknown) {
    const status = (err as { status?: number }).status ?? 500;
    if (status === 429) {
      return NextResponse.json(
        { error: "CourtListener rate limit reached. Wait 60s.", code: "RATE_LIMIT" },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Failed to fetch case" }, { status: 500 });
  }
}
