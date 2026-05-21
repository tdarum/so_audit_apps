/**
 * Module 4 — Branch risk scoring and anomaly detection.
 * Scores drive IA audit prioritisation and End-to-End escalation.
 */

import type {
  BranchRiskScore,
  RiskFactor,
  AnomalyLog,
  AnomalyFullType,
  AnomalySeverity,
  GhostCollateral,
  ScanStockOpname,
  ScanEvent,
} from "@/types/stock-opname";

// ─── Risk factor weights ──────────────────────────────────────────────────────

const WEIGHTS: Record<RiskFactor["type"], number> = {
  so_mismatch_frequency: 0.25,
  missing_collateral_trend: 0.20,
  duplicate_scan_frequency: 0.15,
  ia_discrepancy_rate: 0.15,
  prior_fraud_findings: 0.12,
  unresolved_discrepancy_aging: 0.08,
  so_completion_sla: 0.05,
};

// ─── Compute branch risk score ────────────────────────────────────────────────

export function computeBranchRiskScore(params: {
  branchId: string;
  soMismatchRate: number;       // 0–1: fraction of SOs flagged tidak_sesuai
  missingCollateralRate: number; // 0–1
  duplicateScanRate: number;     // 0–1
  iaDiscrepancyRate: number;     // 0–1
  priorFraudCount: number;       // raw count — normalised below
  unresolvedDiscrepancyAgingDays: number;
  soCompletionSlaRate: number;   // 0–1: fraction submitted on time (inverted = penalty)
}): BranchRiskScore {
  const {
    branchId,
    soMismatchRate,
    missingCollateralRate,
    duplicateScanRate,
    iaDiscrepancyRate,
    priorFraudCount,
    unresolvedDiscrepancyAgingDays,
    soCompletionSlaRate,
  } = params;

  const factors: RiskFactor[] = [
    factor("so_mismatch_frequency", soMismatchRate),
    factor("missing_collateral_trend", missingCollateralRate),
    factor("duplicate_scan_frequency", duplicateScanRate),
    factor("ia_discrepancy_rate", iaDiscrepancyRate),
    factor("prior_fraud_findings", Math.min(priorFraudCount / 5, 1)),
    factor("unresolved_discrepancy_aging", Math.min(unresolvedDiscrepancyAgingDays / 90, 1)),
    factor("so_completion_sla", 1 - soCompletionSlaRate), // penalty for missed SLA
  ];

  const score = Math.round(factors.reduce((sum, f) => sum + f.contribution, 0) * 100);

  return {
    branchId,
    score,
    level: scoreToLevel(score),
    factors,
    computedAt: new Date(),
    recommendEndToEndAudit: shouldRecommendEndToEnd(params),
  };
}

function factor(type: RiskFactor["type"], value: number): RiskFactor {
  const weight = WEIGHTS[type];
  return { type, weight, value, contribution: weight * value };
}

function scoreToLevel(score: number): BranchRiskScore["level"] {
  if (score >= 70) return "critical";
  if (score >= 45) return "high";
  if (score >= 20) return "medium";
  return "low";
}

function shouldRecommendEndToEnd(params: Parameters<typeof computeBranchRiskScore>[0]): boolean {
  return (
    params.soMismatchRate > 0.5 ||
    params.duplicateScanRate > 0.1 ||
    params.missingCollateralRate > 0.3 ||
    params.priorFraudCount > 0 ||
    params.iaDiscrepancyRate > 0.2
  );
}

// ─── Anomaly detection ────────────────────────────────────────────────────────

export function detectAnomalies(
  session: ScanStockOpname,
  events: ScanEvent[]
): AnomalyLog[] {
  const anomalies: AnomalyLog[] = [];

  // Suspiciously fast completion: < 30 seconds per expected item
  if (session.status === "submitted" && session.submittedAt) {
    const durationSec =
      (session.submittedAt.getTime() - session.createdAt.getTime()) / 1000;
    const secPerItem = session.expectedCount > 0 ? durationSec / session.expectedCount : 0;
    if (secPerItem < 30 && session.scannedCount > 5) {
      anomalies.push(buildAnomalyLog({
        type: "suspiciously_fast_completion",
        severity: "high",
        branchId: session.branchId,
        userId: session.createdBy,
        sessionId: session.sessionId,
      }));
    }
  }

  // Repeated mismatch: more than 3 anomalous events in one session
  const flaggedCount = events.filter((e) => e.actionType !== "verified").length;
  if (flaggedCount > 3) {
    anomalies.push(buildAnomalyLog({
      type: "repeated_mismatch",
      severity: "medium",
      branchId: session.branchId,
      userId: session.createdBy,
      sessionId: session.sessionId,
    }));
  }

  return anomalies;
}

// ─── Ghost collateral detection ───────────────────────────────────────────────

export function detectGhostCollateral(params: {
  sbgId: string;
  branchId: string;
  category: import("@/types/stock-opname").ItemCategory;
  consecutiveMissedSessions: number;
  lastSeenAt?: Date;
  threshold?: number; // default 3 consecutive sessions
}): GhostCollateral | null {
  const threshold = params.threshold ?? 3;
  if (params.consecutiveMissedSessions < threshold) return null;

  return {
    sbgId: params.sbgId,
    branchId: params.branchId,
    category: params.category,
    missedSessionCount: params.consecutiveMissedSessions,
    lastSeenAt: params.lastSeenAt,
    flaggedAt: new Date(),
  };
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function buildAnomalyLog(params: {
  type: AnomalyFullType;
  severity: AnomalySeverity;
  branchId: string;
  userId: string;
  sessionId: string;
  sbgId?: string;
}): AnomalyLog {
  return {
    id: crypto.randomUUID(),
    anomalyType: params.type,
    severity: params.severity,
    branchId: params.branchId,
    userId: params.userId,
    sessionId: params.sessionId,
    sbgId: params.sbgId,
    detectedAt: new Date(),
  };
}
