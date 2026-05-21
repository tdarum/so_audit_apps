/**
 * GET /api/risk/branch?branchId=...
 * Returns the current risk score and anomaly list for a branch.
 */

import { NextRequest, NextResponse } from "next/server";
import { computeBranchRiskScore, detectAnomalies } from "@/services/risk-scoring.service";
import type { UserRole } from "@/types/stock-opname";

export async function GET(req: NextRequest) {
  try {
    const branchId = req.nextUrl.searchParams.get("branchId");
    if (!branchId) {
      return NextResponse.json({ error: "branchId required" }, { status: 400 });
    }

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const metrics = await fetchBranchRiskMetrics(branchId);
    const riskScore = computeBranchRiskScore({ branchId, ...metrics });

    const recentSessions = await fetchRecentSessions(branchId);
    const recentEvents = await fetchRecentScanEvents(branchId);
    const anomalies = recentSessions.flatMap((s) => detectAnomalies(s, recentEvents));

    return NextResponse.json({ riskScore, anomalies }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "ho" as UserRole };
}

async function fetchBranchRiskMetrics(_branchId: string) {
  return {
    soMismatchRate: 0,
    missingCollateralRate: 0,
    duplicateScanRate: 0,
    iaDiscrepancyRate: 0,
    priorFraudCount: 0,
    unresolvedDiscrepancyAgingDays: 0,
    soCompletionSlaRate: 1,
  };
}

async function fetchRecentSessions(_branchId: string) {
  return [] as import("@/types/stock-opname").ScanStockOpname[];
}

async function fetchRecentScanEvents(_branchId: string) {
  return [] as import("@/types/stock-opname").ScanEvent[];
}
