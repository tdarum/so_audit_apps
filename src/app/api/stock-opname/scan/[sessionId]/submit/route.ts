/**
 * POST /api/stock-opname/scan/[sessionId]/submit
 * Finalises a scan SO session. After this call the session is immutable.
 * Requires confirmation + optional reason when items are missing.
 */

import { NextRequest, NextResponse } from "next/server";
import { submitScanSO, computeProgress } from "@/services/scan-so-session.service";
import {
  buildLowConfidenceAlert,
  buildScanDeadlineMissedAlert,
  sendSlackAlert,
} from "@/services/slack-notification.service";
import type {
  ScanStockOpname,
  ScanEvent,
  ExpectedCollateral,
  SubmitScanSORequest,
} from "@/types/stock-opname";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const body: SubmitScanSORequest = await req.json();
    const { incompleteReason } = body;
    const { sessionId } = await params;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ── Load session ──────────────────────────────────────────────────────────
    const session = await fetchScanSession(sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    if (session.status !== "draft") {
      return NextResponse.json(
        { error: "Session has already been submitted" },
        { status: 409 }
      );
    }

    // ── Require reason when submitting with missing items ─────────────────────
    const missingCollateral = await fetchMissingCollateral(sessionId);
    if (missingCollateral.length > 0 && !incompleteReason?.trim()) {
      return NextResponse.json(
        { error: "Reason required when submitting with missing collateral" },
        { status: 422 }
      );
    }

    // ── Load all scan events for audit trail + confidence score ───────────────
    const [allScanEvents, sessionStartedAt] = await Promise.all([
      fetchScanEvents(sessionId),
      fetchSessionStartTime(sessionId),
    ]);

    // ── Finalise ──────────────────────────────────────────────────────────────
    const result = submitScanSO({
      session,
      allScanEvents,
      missingCollateral,
      incompleteReason,
      sessionStartedAt,
    });

    // ── Persist updated session (immutable from this point) ───────────────────
    await persistSubmittedSession(result.session);

    // ── Post-submit Slack alerts ──────────────────────────────────────────────
    const branchName = await fetchBranchName(session.branchId);

    if (result.confidenceScore < 60) {
      const progress = computeProgress(result.session);
      await sendSlackAlert(
        process.env.SLACK_WEBHOOK_URL!,
        buildLowConfidenceAlert({
          branchName,
          windowType: session.windowType,
          sessionId,
          confidenceScore: result.confidenceScore,
          completionPercentage: progress.completionPercentage,
        })
      ).catch(() => {});
    }

    if (missingCollateral.length > 0) {
      await sendSlackAlert(
        process.env.SLACK_WEBHOOK_URL!,
        buildScanDeadlineMissedAlert({
          branchName,
          windowType: session.windowType,
          expectedCount: session.expectedCount,
          scannedCount: result.session.scannedCount,
        })
      ).catch(() => {});
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "fl" as const, branchId: "branch-1" };
}

async function fetchScanSession(_sessionId: string): Promise<ScanStockOpname | null> {
  return null;
}

async function fetchMissingCollateral(_sessionId: string): Promise<ExpectedCollateral[]> {
  return [];
}

async function fetchScanEvents(_sessionId: string): Promise<ScanEvent[]> {
  return [];
}

async function fetchSessionStartTime(_sessionId: string): Promise<Date> {
  return new Date();
}

async function persistSubmittedSession(_session: ScanStockOpname) {}

async function fetchBranchName(_branchId: string): Promise<string> {
  return "Unknown Branch";
}
