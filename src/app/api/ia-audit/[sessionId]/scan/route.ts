/**
 * POST /api/ia-audit/[sessionId]/scan
 * Records a single SBG scan within an IA audit session.
 * Compares against the branch SO result and expected collateral.
 */

import { NextRequest, NextResponse } from "next/server";
import { buildIaFinding } from "@/services/ia-audit.service";
import {
  buildScanAnomalyAlert,
  sendSlackAlert,
} from "@/services/slack-notification.service";
import type {
  IaAuditSession,
  ScanEvent,
  UserRole,
} from "@/types/stock-opname";

interface IaScanRequest {
  sbgId: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sbgId }: IaScanRequest = await req.json();
    const { sessionId } = await params;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const session = await fetchIaSession(sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    if (session.status === "submitted") {
      return NextResponse.json({ error: "Session already submitted" }, { status: 409 });
    }

    const [sbg, branchSOResult] = await Promise.all([
      fetchSbg(sbgId),
      fetchBranchSOResult(session.branchId, session.linkedScanSOId),
    ]);

    if (!sbg) return NextResponse.json({ error: "SBG not found" }, { status: 404 });

    // Determine finding type by comparing IA scan against branch SO
    const wasVerifiedInBranchSO = branchSOResult?.verifiedIds.has(sbgId) ?? false;
    const isExpected = branchSOResult?.expectedIds.has(sbgId) ?? true;

    let findingType: ReturnType<typeof buildIaFinding>["findingType"] = "verified";
    if (!isExpected) findingType = "unexpected";
    else if (!wasVerifiedInBranchSO) findingType = "mismatch";

    const finding = buildIaFinding({
      auditSessionId: sessionId,
      sbgId,
      branchId: session.branchId,
      findingType,
      recordedBy: user.id,
    });

    await saveFinding(finding);
    await incrementIaSessionCount(sessionId, findingType);

    // Alert HO on mismatch vs branch SO
    if (findingType === "mismatch") {
      const branchName = await fetchBranchName(session.branchId);
      await sendSlackAlert(
        process.env.SLACK_WEBHOOK_URL!,
        buildScanAnomalyAlert({
          branchName,
          anomalyType: "wrong_branch",
          severity: "high",
          sbgId,
          detectedBy: user.name,
          sessionId,
        })
      ).catch(() => {});
    }

    // Build a ScanEvent for the immutable audit trail
    const scanEvent: ScanEvent = {
      id: crypto.randomUUID(),
      sessionId,
      branchId: session.branchId,
      sbgId,
      scannedBy: user.id,
      scannedAt: new Date(),
      actionType: findingType === "verified" ? "verified" : "flagged",
      anomalyType: findingType === "mismatch" ? "wrong_branch" : "none",
      auditType:
        session.auditType === "sampling" ? "ia_sampling" : "ia_end_to_end",
      windowType: "closing", // IA audits run against closing SO by default
      _immutable: true,
    };
    await writeScanEvent(scanEvent);

    return NextResponse.json({ finding, scanEvent }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "ia-1", name: "Ahmad IA", role: "ia_officer" as UserRole };
}

async function fetchIaSession(_sessionId: string): Promise<IaAuditSession | null> {
  return null;
}

async function fetchSbg(_sbgId: string) {
  return null as null | { branchId: string; status: string };
}

async function fetchBranchSOResult(_branchId: string, _scanSOId?: string) {
  return null as null | { verifiedIds: Set<string>; expectedIds: Set<string> };
}

async function saveFinding(_finding: ReturnType<typeof buildIaFinding>) {}

async function incrementIaSessionCount(
  _sessionId: string,
  _findingType: string
) {}

async function fetchBranchName(_branchId: string): Promise<string> {
  return "Unknown Branch";
}

async function writeScanEvent(_event: ScanEvent) {}

