/**
 * GET /api/risk/anomalies?branchId=...&severity=...
 * Returns anomaly logs filtered by branch and/or severity.
 */

import { NextRequest, NextResponse } from "next/server";
import type { AnomalySeverity, UserRole } from "@/types/stock-opname";

export async function GET(req: NextRequest) {
  try {
    const branchId = req.nextUrl.searchParams.get("branchId") ?? undefined;
    const severity = req.nextUrl.searchParams.get("severity") as AnomalySeverity | null;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const anomalies = await fetchAnomalies({ branchId, severity: severity ?? undefined });

    return NextResponse.json({ anomalies }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "ho" as UserRole };
}

async function fetchAnomalies(_filters: {
  branchId?: string;
  severity?: AnomalySeverity;
}) {
  return [] as import("@/types/stock-opname").AnomalyLog[];
}
