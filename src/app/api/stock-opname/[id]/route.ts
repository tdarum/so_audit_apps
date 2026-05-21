/**
 * GET /api/stock-opname/[id]
 * Returns full SO detail including confidence breakdown.
 * FL gets summary only; IA/HO gets full confidence breakdown + anomaly logs.
 * AC-LIHAT-001 to AC-LIHAT-008
 */

import { NextRequest, NextResponse } from "next/server";
import type { SoDetailSummary, UserRole } from "@/types/stock-opname";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const session = await fetchSoSession(id);
    if (!session) return NextResponse.json({ error: "SO not found" }, { status: 404 });

    // Role gate: FL can only view their own branch
    if (user.role === "fl" && session.branchId !== user.branchId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [scanEvents, anomalyLogs, missingCollateral, verifiedCollateral] = await Promise.all([
      fetchScanEvents(id),
      fetchAnomalyLogs(id),
      fetchMissingCollateral(id),
      fetchVerifiedCollateral(id),
    ]);

    const isIaOrHo = user.role === "ia_officer" || user.role === "ia_management" || user.role === "ho";

    const detail: SoDetailSummary = {
      id: session.id,
      sessionId: session.sessionId,
      windowType: session.windowType,
      branchName: await fetchBranchName(session.branchId),
      createdBy: session.createdBy,
      createdAt: session.createdAt,
      submittedAt: session.submittedAt,
      deadlineAt: getDeadline(session.windowType),
      status: session.status,
      scanFlag: session.scanFlag,
      confidence: {
        score: session.confidenceScore ?? 0,
        level: scoreToLevel(session.confidenceScore ?? 0),
        // Factors only visible to IA/HO — zeroed out for FL
        scanCompletionPct:         isIaOrHo ? Math.round((session.scannedCount / Math.max(session.expectedCount, 1)) * 100) : 0,
        missingCount:              isIaOrHo ? session.missingCount : 0,
        duplicateScanCount:        isIaOrHo ? anomalyLogs.filter((a) => a.anomalyType === "duplicate_scan").length : 0,
        wrongBranchCount:          isIaOrHo ? anomalyLogs.filter((a) => a.anomalyType === "wrong_branch").length : 0,
        anomalyCount:              isIaOrHo ? anomalyLogs.length : 0,
        priorDiscrepancyHistory:   isIaOrHo ? false : false, // resolve from branch history
        escalationRecommended:     (session.confidenceScore ?? 0) < 70,
      },
      expectedCount: session.expectedCount,
      scannedCount: session.scannedCount,
      remainingCount: Math.max(0, session.expectedCount - session.scannedCount),
      missingCount: session.missingCount,
      completionPercentage: session.expectedCount === 0 ? 0 : Math.round((session.scannedCount / session.expectedCount) * 100),
      incompleteReason: session.incompleteReason,
    };

    return NextResponse.json({
      detail,
      scanEvents,
      missingCollateral,
      verifiedCollateral,
      // Anomaly logs only for IA/HO (AC-LIHAT-008)
      anomalyLogs: isIaOrHo ? anomalyLogs : [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "fl" as UserRole, branchId: "branch-1" };
}

async function fetchSoSession(_id: string) {
  return null as null | {
    id: string; sessionId: string; branchId: string; windowType: import("@/types/stock-opname").SoWindowType;
    status: import("@/types/stock-opname").SoStatus; scanFlag?: import("@/types/stock-opname").SoScanFlag;
    expectedCount: number; scannedCount: number; missingCount: number;
    confidenceScore?: number; createdBy: string; createdAt: Date;
    submittedAt?: Date; incompleteReason?: string;
  };
}

async function fetchScanEvents(_id: string) { return []; }
async function fetchAnomalyLogs(_id: string) { return [] as import("@/types/stock-opname").AnomalyLog[]; }
async function fetchMissingCollateral(_id: string) { return []; }
async function fetchVerifiedCollateral(_id: string) { return []; }
async function fetchBranchName(_branchId: string): Promise<string> { return "Unknown Branch"; }

function getDeadline(windowType: import("@/types/stock-opname").SoWindowType): Date {
  const d = new Date();
  d.setHours(windowType === "opening" ? 11 : 23, 0, 0, 0);
  return d;
}

function scoreToLevel(score: number): import("@/types/stock-opname").ConfidenceLevel {
  if (score >= 90) return "high";
  if (score >= 70) return "medium";
  return "low";
}
