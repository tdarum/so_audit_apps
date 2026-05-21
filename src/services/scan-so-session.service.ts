/**
 * Scan-based Stock Opname session service.
 * Enforces the same immutability, window gating, and deadline rules as the
 * existing volume-based SO — those rules are imported, never duplicated.
 */

import { getSubmissionWindow, getDeadlineFor, isDeadlinePassed } from "@/lib/submission-window";
import type {
  ScanStockOpname,
  ScanEvent,
  ScanResultLabel,
  ScanAnomalyType,
  ExpectedCollateral,
  ScanSessionProgress,
  SoScanFlag,
  ProcessScanResponse,
  SubmitScanSOResponse,
  SoWindowType,
  UserRole,
  AnomalyLog,
  AnomalySeverity,
} from "@/types/stock-opname";

// ─── Session creation ─────────────────────────────────────────────────────────

export function buildNewScanSession(params: {
  branchId: string;
  windowType: SoWindowType;
  userId: string;
  userRole: UserRole;
  expectedCollateralIds: string[];
}): ScanStockOpname {
  const { branchId, windowType, userId, userRole, expectedCollateralIds } = params;
  const now = new Date();

  return {
    id: crypto.randomUUID(),
    sessionId: `SO-SCAN-${Date.now()}`,
    branchId,
    windowType,
    status: "draft",
    scanFlag: undefined,
    expectedCollateralIds,
    expectedCount: expectedCollateralIds.length,
    scannedCount: 0,
    missingCount: 0,
    confidenceScore: undefined,
    incompleteReason: undefined,
    createdBy: userId,
    createdByRole: userRole,
    createdAt: now,
    submittedAt: undefined,
    updatedBy: undefined,
    updatedAt: undefined,
    accessOpenedBy: undefined,
    accessOpenedAt: undefined,
    linkedVolumeSOId: undefined,
  };
}

// ─── Duplicate active session guard ──────────────────────────────────────────

export function assertNoDuplicateSession(
  existingSessions: ScanStockOpname[],
  branchId: string,
  windowType: SoWindowType
): void {
  const active = existingSessions.find(
    (s) =>
      s.branchId === branchId &&
      s.windowType === windowType &&
      s.status === "draft"
  );
  if (active) {
    throw new Error("Active stock opname session already exists");
  }
}

// ─── Window gate ──────────────────────────────────────────────────────────────

export function assertWindowIsOpen(windowType: SoWindowType, ignoreTimeLimit = false): void {
  if (ignoreTimeLimit) return;
  const window = getSubmissionWindow();
  if (!window.isOpen || window.windowType !== windowType) {
    throw new Error(`Submission window for ${windowType} is not currently open`);
  }
}

// ─── Scan processing ──────────────────────────────────────────────────────────

export function processScan(params: {
  session: ScanStockOpname;
  sbgId: string;
  scannedBranchId: string;
  sbgStatus: string;
  alreadyScannedIds: Set<string>;
  expectedIds: Set<string>;
  userId: string;
}): ProcessScanResponse {
  const { session, sbgId, scannedBranchId, sbgStatus, alreadyScannedIds, expectedIds, userId } =
    params;

  // ── Immutability guard ──────────────────────────────────────────────────────
  if (session.status !== "draft") {
    throw new Error("Cannot scan into a submitted or closed SO session");
  }

  // ── Session must still be within window ────────────────────────────────────
  if (isDeadlinePassed(session.windowType)) {
    const anomaly = buildAnomalyLog({
      type: "scan_after_close",
      session,
      sbgId,
      userId,
    });
    throw Object.assign(new Error("Scan rejected: SO deadline has passed"), { anomaly });
  }

  // ── Wrong branch ───────────────────────────────────────────────────────────
  if (scannedBranchId !== session.branchId) {
    const anomaly = buildAnomalyLog({ type: "wrong_branch", session, sbgId, userId });
    const scanEvent = buildScanEvent({
      session, sbgId, userId,
      actionType: "flagged",
      anomalyType: "wrong_branch",
      resultLabel: "wrong_branch",
      errorReason: "Barang jaminan tidak terdaftar di cabang ini",
    });
    throw Object.assign(
      new Error("SBG not registered in this branch"),
      { anomaly, scanEvent }
    );
  }

  // ── Invalid SBG status (redeemed, offloaded, closed, transferred_out) ────────
  // AC-SO-CLOSING-009
  if (sbgStatus !== "active") {
    const scanEvent = buildScanEvent({
      session, sbgId, userId,
      actionType: "rejected",
      anomalyType: "invalid_sbg_status",
      resultLabel: "ineligible_sbg",
      errorReason: `Status barang "${sbgStatus}" tidak memenuhi syarat untuk stock opname`,
    });
    throw Object.assign(
      new Error(`SBG status "${sbgStatus}" is not eligible for stock opname`),
      { scanEvent }
    );
  }

  // ── Duplicate scan ─────────────────────────────────────────────────────────
  if (alreadyScannedIds.has(sbgId)) {
    const anomaly = buildAnomalyLog({ type: "duplicate_scan", session, sbgId, userId });
    const scanEvent = buildScanEvent({
      session, sbgId, userId,
      actionType: "rejected",
      anomalyType: "duplicate_scan",
      resultLabel: "duplicate_scan",
      errorReason: "SBG sudah discan sebelumnya dalam sesi ini",
    });
    throw Object.assign(
      new Error("SBG already scanned in this session"),
      { anomaly, scanEvent }
    );
  }

  // ── Unexpected collateral (not in expected list) ───────────────────────────
  const isUnexpected = !expectedIds.has(sbgId);
  const anomalyType: ScanAnomalyType = isUnexpected ? "unexpected_collateral" : "none";

  const scanEvent = buildScanEvent({
    session, sbgId, userId,
    actionType: "verified",
    anomalyType,
    resultLabel: "verified",
  });

  const updatedCollateral: ExpectedCollateral = {
    sbgId,
    branchId: session.branchId,
    category: "Handphone", // resolved from collateral lookup in API layer
    itemType: "barang_gadai",
    sbgStatus: "active",
    verified: true,
    verifiedAt: scanEvent.scannedAt,
    verifiedBy: userId,
  };

  const newScannedCount = session.scannedCount + 1;
  const progress = computeProgress(session, newScannedCount);

  const anomaly = isUnexpected
    ? buildAnomalyLog({ type: "unexpected_collateral", session, sbgId, userId })
    : undefined;

  return {
    scanEvent,
    updatedCollateral,
    progress,
    anomaly,
  };
}

// ─── Submit ───────────────────────────────────────────────────────────────────

export function submitScanSO(params: {
  session: ScanStockOpname;
  allScanEvents: ScanEvent[];
  missingCollateral: ExpectedCollateral[];
  incompleteReason?: string;
  sessionStartedAt: Date;
}): SubmitScanSOResponse {
  const { session, allScanEvents, missingCollateral, incompleteReason, sessionStartedAt } = params;

  if (session.status !== "draft") {
    throw new Error("Session has already been submitted");
  }

  const confidenceScore = computeConfidenceScore({
    session,
    allScanEvents,
    missingCount: missingCollateral.length,
    sessionStartedAt,
  });

  const scanFlag = resolveScanFlag(confidenceScore, missingCollateral.length);

  const submitted: ScanStockOpname = {
    ...session,
    status: "submitted",
    scannedCount: allScanEvents.filter((e) => e.actionType === "verified").length,
    missingCount: missingCollateral.length,
    confidenceScore,
    scanFlag,
    incompleteReason,
    submittedAt: new Date(),
  };

  return {
    session: submitted,
    missingCollateral,
    confidenceScore,
    scanFlag,
    auditTrail: allScanEvents,
  };
}

// ─── System auto-generation on missed deadline ────────────────────────────────

export function buildSystemGeneratedSession(params: {
  branchId: string;
  windowType: SoWindowType;
}): ScanStockOpname {
  const { branchId, windowType } = params;
  return {
    id: crypto.randomUUID(),
    sessionId: `SO-SCAN-SYS-${Date.now()}`,
    branchId,
    windowType,
    status: "system_generated",
    scanFlag: "scan_tidak_lengkap",
    expectedCollateralIds: [],
    expectedCount: 0,
    scannedCount: 0,
    missingCount: 0,
    confidenceScore: 0,
    createdBy: "System",
    createdByRole: "system",
    createdAt: new Date(),
  };
}

// ─── Confidence score ─────────────────────────────────────────────────────────

function computeConfidenceScore(params: {
  session: ScanStockOpname;
  allScanEvents: ScanEvent[];
  missingCount: number;
  sessionStartedAt: Date;
}): number {
  const { session, allScanEvents, missingCount, sessionStartedAt } = params;

  const totalExpected = session.expectedCount;
  if (totalExpected === 0) return 0;

  const verified = allScanEvents.filter((e) => e.actionType === "verified").length;
  const duplicates = allScanEvents.filter((e) => e.anomalyType === "duplicate_scan").length;
  const scanCoverage = verified / totalExpected; // 0–1

  const durationMs = Date.now() - sessionStartedAt.getTime();
  const durationMinutes = durationMs / 60_000;
  // Flag suspiciously fast: < 1 min per 10 items expected
  const minExpectedMinutes = totalExpected / 10;
  const speedPenalty = durationMinutes < minExpectedMinutes ? 0.2 : 0;

  const duplicatePenalty = Math.min(duplicates / totalExpected, 0.2);
  const missingPenalty = Math.min(missingCount / totalExpected, 0.3);

  const raw = scanCoverage - speedPenalty - duplicatePenalty - missingPenalty;
  return Math.round(Math.max(0, Math.min(1, raw)) * 100);
}

function resolveScanFlag(
  confidenceScore: number,
  missingCount: number
): SoScanFlag {
  if (confidenceScore < 60) return "confidence_rendah";
  if (missingCount > 0) return "scan_tidak_lengkap";
  return "sesuai";
}

// ─── Progress snapshot ────────────────────────────────────────────────────────

export function computeProgress(
  session: ScanStockOpname,
  overrideScannedCount?: number
): ScanSessionProgress {
  const scannedCount = overrideScannedCount ?? session.scannedCount;
  const remaining = Math.max(0, session.expectedCount - scannedCount);
  const deadlineAt = getDeadlineFor(session.windowType);

  return {
    sessionId: session.sessionId,
    expectedCount: session.expectedCount,
    scannedCount,
    remainingCount: remaining,
    missingCount: session.status === "submitted" ? session.missingCount : remaining,
    completionPercentage:
      session.expectedCount === 0
        ? 0
        : Math.round((scannedCount / session.expectedCount) * 100),
    deadlineAt,
    windowType: session.windowType,
    isDeadlinePassed: isDeadlinePassed(session.windowType),
    isSubmitted: session.status === "submitted",
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildScanEvent(params: {
  session: ScanStockOpname;
  sbgId: string;
  userId: string;
  actionType: ScanEvent["actionType"];
  anomalyType: ScanAnomalyType;
  resultLabel: ScanResultLabel;
  errorReason?: string;
  barcode?: string;
  customerName?: string;
  branchName?: string;
}): ScanEvent {
  return {
    id: crypto.randomUUID(),
    sessionId: params.session.sessionId,
    branchId: params.session.branchId,
    branchName: params.branchName,
    sbgId: params.sbgId,
    barcode: params.barcode,
    customerName: params.customerName,
    scannedBy: params.userId,
    scannedAt: new Date(),
    actionType: params.actionType,
    anomalyType: params.anomalyType,
    auditType: "branch_so",
    windowType: params.session.windowType,
    resultLabel: params.resultLabel,
    errorReason: params.errorReason,
    _immutable: true,
  };
}

function buildAnomalyLog(params: {
  type: AnomalyLog["anomalyType"];
  session: ScanStockOpname;
  sbgId: string;
  userId: string;
}): AnomalyLog {
  const anomalyType: AnomalyLog["anomalyType"] = params.type;
  const severity: AnomalySeverity =
    params.type === "wrong_branch" || params.type === "duplicate_scan" ? "high" : "medium";
  return {
    id: crypto.randomUUID(),
    anomalyType,
    severity,
    branchId: params.session.branchId,
    userId: params.userId,
    sessionId: params.session.sessionId,
    sbgId: params.sbgId,
    detectedAt: new Date(),
  };
}
