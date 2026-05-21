/**
 * POST /api/ia-audit/create
 * Creates a new IA audit session (Sampling or End-to-End).
 * Only ia_officer and ia_management roles can call this.
 */

import { NextRequest, NextResponse } from "next/server";
import { buildIaAuditSession, generateSampleRecommendations } from "@/services/ia-audit.service";
import type {
  IaAuditType,
  UserRole,
  ExpectedCollateral,
  SampleRiskReason,
} from "@/types/stock-opname";

interface CreateIaAuditRequest {
  branchId: string;
  auditType: IaAuditType;
  linkedScanSOId?: string;
  sampleSize?: number;
  isSurprise?: boolean;
}

const IA_ROLES: UserRole[] = ["ia_officer", "ia_management"];

export async function POST(req: NextRequest) {
  try {
    const body: CreateIaAuditRequest = await req.json();
    const { branchId, auditType, linkedScanSOId, sampleSize, isSurprise } = body;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!IA_ROLES.includes(user.role)) {
      return NextResponse.json({ error: "IA Officer access required" }, { status: 403 });
    }

    const session = buildIaAuditSession({
      branchId,
      auditType,
      iaOfficerId: user.id,
      iaOfficerName: user.name,
      linkedScanSOId,
      sampleSize,
      isSurprise,
    });

    const allCollateral = await fetchBranchCollateral(branchId);
    const riskSignals = await fetchRiskSignals(branchId);

    // For sampling: generate recommended list (hidden if surprise)
    let recommendations = null;
    if (auditType === "sampling" && !isSurprise) {
      recommendations = generateSampleRecommendations(
        allCollateral,
        riskSignals,
        sampleSize ?? 10
      );
    }

    await saveIaAuditSession(session);

    return NextResponse.json({ session, recommendations, allCollateral }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "ia-1", name: "Ahmad IA", role: "ia_officer" as UserRole };
}

async function fetchBranchCollateral(_branchId: string): Promise<ExpectedCollateral[]> {
  return [];
}

async function fetchRiskSignals(_branchId: string): Promise<Map<string, SampleRiskReason[]>> {
  return new Map();
}

async function saveIaAuditSession(_session: ReturnType<typeof buildIaAuditSession>) {}
