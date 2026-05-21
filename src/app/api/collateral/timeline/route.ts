/**
 * GET /api/collateral/timeline?sbgId=...
 * Returns the complete chronological lifecycle timeline for a collateral item.
 */

import { NextRequest, NextResponse } from "next/server";
import { sortTimeline } from "@/services/investigation.service";
import type { UserRole } from "@/types/stock-opname";

export async function GET(req: NextRequest) {
  try {
    const sbgId = req.nextUrl.searchParams.get("sbgId");
    if (!sbgId) {
      return NextResponse.json({ error: "sbgId required" }, { status: 400 });
    }

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const events = await fetchTimelineEvents(sbgId);
    const sorted = sortTimeline(events);

    return NextResponse.json({ sbgId, timeline: sorted }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "ia-1", role: "ia_officer" as UserRole };
}

async function fetchTimelineEvents(_sbgId: string) {
  return [] as import("@/types/stock-opname").CollateralTimelineEvent[];
}
