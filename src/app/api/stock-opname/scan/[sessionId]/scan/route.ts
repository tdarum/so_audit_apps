/**
 * POST /api/stock-opname/scan/[sessionId]/scan
 * Processes a single SBG scan within an active scan SO session.
 * Validates: duplicate, wrong branch, invalid status, session state.
 * Writes an immutable ScanEvent on every attempt (verified or rejected).
 */

import { NextRequest, NextResponse } from "next/server";
import { processScan } from "@/services/scan-so-session.service";
import { buildScanAnomalyAlert, sendSlackAlert } from "@/services/slack-notification.service";
import type { ProcessScanRequest, ScanStockOpname } from "@/types/stock-opname";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const body: ProcessScanRequest = await req.json();
    const { sbgId, branchId } = body;
    const { sessionId } = await params;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ── Load session ──────────────────────────────────────────────────────────
    const session = await fetchScanSession(sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    // ── FL can only scan for own branch ───────────────────────────────────────
    if (user.role === "fl" && session.branchId !== user.branchId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // ── Load scan context ─────────────────────────────────────────────────────
    const [sbg, alreadyScannedIds, expectedIds] = await Promise.all([
      fetchSbg(sbgId),
      fetchScannedIdsForSession(sessionId),
      fetchExpectedIdsForSession(sessionId),
    ]);

    if (!sbg) return NextResponse.json({ error: "SBG not found" }, { status: 404 });

    // ── Process scan (all validation happens here) ────────────────────────────
    const result = processScan({
      session,
      sbgId,
      scannedBranchId: sbg.branchId,
      sbgStatus: sbg.status,
      alreadyScannedIds: new Set(alreadyScannedIds),
      expectedIds: new Set(expectedIds),
      userId: user.id,
    });

    // ── Persist scan event (always written — immutable) ───────────────────────
    await writeScanEvent(result.scanEvent);

    // ── Update session scan count ─────────────────────────────────────────────
    if (result.scanEvent.actionType === "verified") {
      await incrementSessionScanCount(sessionId);
      await markCollateralVerified(sessionId, sbgId, user.id);
    }

    // ── Persist anomaly if detected ───────────────────────────────────────────
    if (result.anomaly) {
      await writeAnomalyLog(result.anomaly);

      // Alert HO for high/critical anomalies
      if (result.anomaly.severity === "high" || result.anomaly.severity === "critical") {
        const branchName = await fetchBranchName(session.branchId);
        const alert = buildScanAnomalyAlert({
          branchName,
          anomalyType: result.anomaly.anomalyType as Parameters<typeof buildScanAnomalyAlert>[0]["anomalyType"],
          severity: result.anomaly.severity,
          sbgId,
          detectedBy: user.id,
          sessionId,
        });
        await sendSlackAlert(process.env.SLACK_WEBHOOK_URL!, alert).catch(() => {
          // Non-fatal: log but don't fail the scan
        });
      }
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    // Validation errors carry scan event + anomaly as properties
    const errObj = err as Record<string, unknown>;
    if (errObj.scanEvent) {
      await writeScanEvent(errObj.scanEvent as Parameters<typeof writeScanEvent>[0]).catch(() => {});
      if (errObj.anomaly) {
        await writeAnomalyLog(errObj.anomaly as Parameters<typeof writeAnomalyLog>[0]).catch(() => {});
      }
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "fl" as const, branchId: "branch-1" };
}

async function fetchScanSession(_sessionId: string): Promise<ScanStockOpname | null> {
  return null;
}

async function fetchSbg(_sbgId: string): Promise<{ branchId: string; status: string } | null> {
  return null;
}

async function fetchScannedIdsForSession(_sessionId: string): Promise<string[]> {
  return [];
}

async function fetchExpectedIdsForSession(_sessionId: string): Promise<string[]> {
  return [];
}

async function writeScanEvent(_event: unknown) {}

async function incrementSessionScanCount(_sessionId: string) {}

async function markCollateralVerified(_sessionId: string, _sbgId: string, _userId: string) {}

async function writeAnomalyLog(_anomaly: unknown) {}

async function fetchBranchName(_branchId: string): Promise<string> {
  return "Unknown Branch";
}
