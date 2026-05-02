import { NextRequest, NextResponse } from "next/server";
import { findLine } from "@/lib/pathFinder";

export async function POST(req: NextRequest) {
  let body: { fromCluster?: number; toCluster?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { fromCluster, toCluster } = body;

  if (!fromCluster || !toCluster) {
    return NextResponse.json(
      { error: "fromCluster and toCluster are required" },
      { status: 400 }
    );
  }

  if (fromCluster === toCluster) {
    return NextResponse.json(
      { error: "Origin and terminus are the same case" },
      { status: 400 }
    );
  }

  try {
    const line = await findLine(fromCluster, toCluster);

    if (!line) {
      return NextResponse.json(
        {
          error: "NO_PATH",
          message:
            "Sequitur could not find a citation path between these two cases through Supreme Court precedent.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(line);
  } catch (err: unknown) {
    const status = (err as { status?: number }).status ?? 500;
    if (status === 429) {
      return NextResponse.json(
        { error: "CourtListener rate limit reached. Wait 60s.", code: "RATE_LIMIT" },
        { status: 429 }
      );
    }
    console.error("Path-finding error:", err);
    return NextResponse.json(
      { error: "Failed to find path" },
      { status: 500 }
    );
  }
}
