/**
 * IA Audit service — Modules 2 & 3.
 * Reuses the same override, role-access, and Slack patterns as volume SO.
 */

import type {
  IaAuditSession,
  IaAuditType,
  IaSampleRecommendation,
  IaFinding,
  IaAuditResult,
  SampleRiskReason,
  RiskLevel,
  ExpectedCollateral,
} from "@/types/stock-opname";

// ─── Session creation ─────────────────────────────────────────────────────────

export function buildIaAuditSession(params: {
  branchId: string;
  auditType: IaAuditType;
  iaOfficerId: string;
  iaOfficerName: string;
  linkedScanSOId?: string;
  sampleSize?: number;
  isSurprise?: boolean;
}): IaAuditSession {
  const { branchId, auditType, iaOfficerId, iaOfficerName, linkedScanSOId, sampleSize, isSurprise } =
    params;
  return {
    id: crypto.randomUUID(),
    sessionId: `IA-${auditType === "sampling" ? "SMP" : "E2E"}-${Date.now()}`,
    branchId,
    auditType,
    status: "draft",
    linkedScanSOId,
    iaOfficerId,
    iaOfficerName,
    startedAt: new Date(),
    sampleSize: auditType === "sampling" ? (sampleSize ?? 10) : undefined,
    sampleIds: undefined,
    isSurprise: isSurprise ?? false,
    totalVerified: 0,
    totalMismatch: 0,
    totalMissing: 0,
  };
}

// ─── Risk-based sample recommendation (US-06) ────────────────────────────────

export function generateSampleRecommendations(
  collateral: ExpectedCollateral[],
  riskSignals: Map<string, SampleRiskReason[]>,
  count: number
): IaSampleRecommendation[] {
  const scored = collateral.map((c) => {
    const reasons = riskSignals.get(c.sbgId) ?? ["random_baseline"];
    const score = computeItemRiskLevel(reasons);
    return { sbgId: c.sbgId, branchId: c.branchId, category: c.category, riskScore: score, riskReasons: reasons };
  });

  // Sort: high → medium → low, then take top `count`
  const order: Record<RiskLevel, number> = { high: 0, medium: 1, low: 2 };
  return scored
    .sort((a, b) => order[a.riskScore] - order[b.riskScore])
    .slice(0, count);
}

function computeItemRiskLevel(reasons: SampleRiskReason[]): RiskLevel {
  const highSignals: SampleRiskReason[] = [
    "prior_so_mismatch",
    "duplicate_imei_history",
    "fraud_flagged_customer",
  ];
  const mediumSignals: SampleRiskReason[] = [
    "high_loan_amount",
    "repeated_extension",
    "abnormal_transaction_pattern",
    "old_collateral_age",
  ];
  if (reasons.some((r) => highSignals.includes(r))) return "high";
  if (reasons.some((r) => mediumSignals.includes(r))) return "medium";
  return "low";
}

// ─── Surprise audit — sample hidden until session starts ─────────────────────

export function revealSurpriseSample(
  session: IaAuditSession,
  allCollateral: ExpectedCollateral[],
  riskSignals: Map<string, SampleRiskReason[]>
): IaSampleRecommendation[] {
  if (!session.isSurprise) {
    throw new Error("Not a surprise audit session");
  }
  const size = session.sampleSize ?? 10;
  return generateSampleRecommendations(allCollateral, riskSignals, size);
}

// ─── Record an IA finding ─────────────────────────────────────────────────────

export function buildIaFinding(params: {
  auditSessionId: string;
  sbgId: string;
  branchId: string;
  findingType: IaFinding["findingType"];
  notes?: string;
  recordedBy: string;
}): IaFinding {
  return {
    id: crypto.randomUUID(),
    auditSessionId: params.auditSessionId,
    sbgId: params.sbgId,
    branchId: params.branchId,
    findingType: params.findingType,
    notes: params.notes,
    photoUrls: [],
    recordedBy: params.recordedBy,
    recordedAt: new Date(),
  };
}

// ─── Submit IA audit ──────────────────────────────────────────────────────────

export function submitIaAudit(
  session: IaAuditSession,
  findings: IaFinding[]
): IaAuditResult {
  if (session.status === "submitted") {
    throw new Error("Audit session already submitted");
  }

  const mismatch = findings.filter((f) => f.findingType === "mismatch").length;
  const missing = findings.filter((f) => f.findingType === "missing").length;
  const verified = findings.filter((f) => f.findingType === "verified").length;
  const total = findings.length;
  const discrepancyRate = total > 0 ? Math.round(((mismatch + missing) / total) * 100) : 0;
  const escalationRecommended = discrepancyRate > 20 || missing > 3;

  // AC-IA-COMPLETE-002 — mark completed_with_finding when unresolved findings exist
  const finalStatus = escalationRecommended
    ? "escalated"
    : (mismatch + missing) > 0
    ? "completed_with_finding"
    : "submitted";

  const submitted: IaAuditSession = {
    ...session,
    status: finalStatus,
    totalVerified: verified,
    totalMismatch: mismatch,
    totalMissing: missing,
    discrepancyRate,
    escalationRecommended,
    submittedAt: new Date(),
  };

  return {
    session: submitted,
    totalSampled: total,
    mismatchCount: mismatch,
    discrepancyRate,
    anomalyFindings: findings.filter((f) => f.findingType !== "verified"),
    escalationRecommended,
  };
}
