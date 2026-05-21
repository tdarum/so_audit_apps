// ─── Shared enums ────────────────────────────────────────────────────────────

export type SoWindowType = "opening" | "closing";

export type SoStatus =
  | "draft"
  | "submitted"
  | "system_generated" // auto-created when deadline missed
  | "overridden"; // AM/HO reopened access

/** Existing volume-based SO statuses — kept as-is */
export type SoMismatchFlag = "tidak_sesuai" | "akses_terbuka";

/** New statuses specific to scan-based SO */
export type SoScanFlag =
  | "scan_tidak_lengkap" // submitted with missing items
  | "confidence_rendah" // suspiciously fast or low coverage
  | "sesuai"; // all expected items scanned

export type SbgStatus =
  | "active" // eligible for SO scanning
  | "closed"
  | "offloaded"
  | "redeemed"
  | "transferred_out"; // AC-SO-CLOSING-009

export type ItemCategory =
  | "Handphone"
  | "Laptop"
  | "Smartwatch"
  | "Game Console"
  | "TV"
  | "Camera"
  | "Emas Batangan"
  | "Emas Perhiasan"
  | "BPKB Instant";

export type ItemType = "barang_gadai" | "barang_titip";

// ─── Roles ───────────────────────────────────────────────────────────────────

export type UserRole =
  | "fl" // frontliner / branch staff
  | "kanit" // supervises, cannot create
  | "am" // area manager — can override
  | "ho" // head office — full access
  | "ia_officer" // new: independent audit
  | "ia_management" // new: audit oversight
  | "system"; // auto-generated records

// ─── Existing volume-based SO (DO NOT MODIFY — extend only) ──────────────────

export interface VolumeStockOpname {
  id: string;
  sessionId: string;
  branchId: string;
  windowType: SoWindowType;
  status: SoStatus;
  systemStock: number;
  opnameStock: number;
  mismatchFlag?: SoMismatchFlag;
  createdBy: string; // user ID or "System"
  createdByRole: UserRole;
  createdAt: Date;
  updatedBy?: string;
  updatedAt?: Date;
  accessOpenedBy?: string;
  accessOpenedAt?: Date;
  /** Items per category — Barang Gadai */
  barangGadai: VolumeItemEntry[];
  /** Items per category — Barang Titip */
  barangTitip: VolumeItemEntry[];
}

export interface VolumeItemEntry {
  category: ItemCategory;
  itemType: ItemType;
  systemCount: number;
  opnameCount: number;
}

// ─── Scan-based SO session ────────────────────────────────────────────────────

export interface ScanStockOpname {
  id: string;
  sessionId: string;
  branchId: string;
  windowType: SoWindowType;
  status: SoStatus;
  scanFlag?: SoScanFlag;

  /** Expected collateral pulled from System Stock at session creation time */
  expectedCollateralIds: string[];
  expectedCount: number;

  /** Running tally — updated on each successful scan */
  scannedCount: number;
  missingCount: number; // expectedCount - scannedCount at submit time

  /** 0–100 score computed at submit; see confidenceScore service */
  confidenceScore?: number;

  /** Reason provided by staff when submitting with missing items */
  incompleteReason?: string;

  createdBy: string;
  createdByRole: UserRole;
  createdAt: Date;
  submittedAt?: Date;
  updatedBy?: string;
  updatedAt?: Date;
  accessOpenedBy?: string;
  accessOpenedAt?: Date;

  /** Linked volume SO id for the same window (if both types run in parallel) */
  linkedVolumeSOId?: string;
}

// ─── Individual scan event (immutable audit trail) ───────────────────────────

export type ScanActionType = "verified" | "rejected" | "flagged";

export type ScanAnomalyType =
  | "none"
  | "duplicate_scan"
  | "wrong_branch"
  | "invalid_sbg_status"
  | "scan_after_close"
  | "unexpected_collateral";

export interface ScanEvent {
  id: string;
  sessionId: string; // references ScanStockOpname.sessionId
  branchId: string;
  branchName?: string; // AC-SO-RIWAYAT-001
  sbgId: string;
  barcode?: string; // AC-SO-RIWAYAT-001 — raw barcode scanned
  customerName?: string; // AC-SO-RIWAYAT-001
  scannedBy: string; // user ID
  scannedAt: Date;
  actionType: ScanActionType;
  anomalyType: ScanAnomalyType;
  auditType: "branch_so" | "ia_sampling" | "ia_end_to_end";
  /** Opening or Closing — stored on every event for AC-SO-CLOSING-006/018 */
  windowType: SoWindowType;
  /** Human-readable result label for Riwayat tab (AC-SO-RIWAYAT-002) */
  resultLabel?: ScanResultLabel;
  /** Why the scan was rejected / flagged (AC-SO-RIWAYAT-001) */
  errorReason?: string;
  /** Immutable — once written this record must never be mutated */
  readonly _immutable: true;
}

/** AC-SO-RIWAYAT-002 — all possible scan result types shown in history */
export type ScanResultLabel =
  | "verified"
  | "duplicate_scan"
  | "wrong_branch"
  | "unknown_barcode"
  | "ineligible_sbg"
  | "scan_failed";

// ─── Expected collateral item ─────────────────────────────────────────────────

export interface ExpectedCollateral {
  sbgId: string;
  branchId: string;
  category: ItemCategory;
  itemType: ItemType;
  sbgStatus: SbgStatus;
  /** True once a successful ScanEvent is written for this sbgId in the session */
  verified: boolean;
  verifiedAt?: Date;
  verifiedBy?: string;
  // AC-SO-BELUM-DISCAN-003 / AC-SO-TERVERIFIKASI-002
  customerName?: string;
  description?: string;
  barcode?: string;
}

// ─── Session progress snapshot (derived, not persisted) ──────────────────────

export interface ScanSessionProgress {
  sessionId: string;
  expectedCount: number;
  scannedCount: number;
  remainingCount: number;
  missingCount: number;
  completionPercentage: number; // 0–100
  deadlineAt: Date;
  windowType: SoWindowType;
  isDeadlinePassed: boolean;
  isSubmitted: boolean;
}

// ─── Deadline / window helpers ────────────────────────────────────────────────

export interface SubmissionWindow {
  windowType: SoWindowType;
  opensAt: Date;
  deadlineAt: Date;
  isOpen: boolean;
  isDeadlinePassed: boolean;
}

// ─── Override request ─────────────────────────────────────────────────────────

export interface SoOverrideRequest {
  soId: string;
  soType: "volume" | "scan";
  requestedBy: string;
  requestedByRole: UserRole;
  approvedBy?: string;
  approvedByRole?: UserRole;
  approvedAt?: Date;
  reason: string;
  ignoreTimeLimit: boolean; // admin/HO checkbox
}

// ─── Anomaly detection ────────────────────────────────────────────────────────

export type AnomalySeverity = "low" | "medium" | "high" | "critical";

export interface AnomalyLog {
  id: string;
  anomalyType: ScanAnomalyType | "ghost_collateral" | "suspiciously_fast_completion" | "repeated_mismatch";
  severity: AnomalySeverity;
  branchId: string;
  userId: string;
  sessionId: string;
  sbgId?: string;
  detectedAt: Date;
  resolvedAt?: Date;
  notes?: string;
}

// ─── Branch risk score ────────────────────────────────────────────────────────

export interface BranchRiskScore {
  branchId: string;
  score: number; // 0–100
  level: "low" | "medium" | "high" | "critical";
  factors: RiskFactor[];
  computedAt: Date;
  recommendEndToEndAudit: boolean;
}

export interface RiskFactor {
  type:
    | "so_mismatch_frequency"
    | "unresolved_discrepancy_aging"
    | "missing_collateral_trend"
    | "duplicate_scan_frequency"
    | "prior_fraud_findings"
    | "so_completion_sla"
    | "ia_discrepancy_rate";
  weight: number; // 0–1
  value: number; // normalised 0–1
  contribution: number; // weight × value
}

// ─── API request / response shapes ───────────────────────────────────────────

export interface CreateScanSORequest {
  branchId: string;
  windowType: SoWindowType;
}

export interface CreateScanSOResponse {
  session: ScanStockOpname;
  expectedCollateral: ExpectedCollateral[];
  progress: ScanSessionProgress;
  window: SubmissionWindow;
}

export interface ProcessScanRequest {
  sessionId: string;
  sbgId: string;
  branchId: string;
}

export interface ProcessScanResponse {
  scanEvent: ScanEvent;
  updatedCollateral: ExpectedCollateral;
  progress: ScanSessionProgress;
  anomaly?: AnomalyLog;
}

export interface SubmitScanSORequest {
  sessionId: string;
  incompleteReason?: string;
}

export interface SubmitScanSOResponse {
  session: ScanStockOpname;
  missingCollateral: ExpectedCollateral[];
  confidenceScore: number;
  scanFlag: SoScanFlag;
  auditTrail: ScanEvent[];
}

// ─── Module 2 & 3 — IA Audit Session ─────────────────────────────────────────

export type IaAuditType = "sampling" | "end_to_end";

export type IaAuditStatus =
  | "draft"
  | "in_progress"
  | "submitted"
  | "completed_with_finding" // AC-IA-COMPLETE-002
  | "escalated";

export type RiskLevel = "low" | "medium" | "high";

export interface IaAuditSession {
  id: string;
  sessionId: string;
  branchId: string;
  auditType: IaAuditType;
  status: IaAuditStatus;
  linkedScanSOId?: string; // branch SO this audit is verifying
  iaOfficerId: string;
  iaOfficerName: string;
  startedAt: Date;
  submittedAt?: Date;
  // Sampling-specific
  sampleSize?: number;
  sampleIds?: string[]; // SBG IDs selected for sampling
  isSurprise?: boolean; // sample hidden until IA arrives
  // Results
  totalVerified: number;
  totalMismatch: number;
  totalMissing: number;
  discrepancyRate?: number; // 0–100
  escalationRecommended?: boolean;
  notes?: string;
}

export interface IaSampleRecommendation {
  sbgId: string;
  branchId: string;
  category: ItemCategory;
  riskScore: RiskLevel;
  riskReasons: SampleRiskReason[];
}

export type SampleRiskReason =
  | "high_loan_amount"
  | "repeated_extension"
  | "prior_so_mismatch"
  | "duplicate_imei_history"
  | "fraud_flagged_customer"
  | "high_risk_branch"
  | "abnormal_transaction_pattern"
  | "random_baseline"
  | "old_collateral_age";

export type FindingSeverity = "low" | "medium" | "high" | "critical";

export interface IaFinding {
  id: string;
  auditSessionId: string;
  sbgId: string;
  branchId: string;
  findingType: "verified" | "mismatch" | "missing" | "unexpected" | "substituted" | "damaged";
  // AC-IA-FINDING-002
  severity?: FindingSeverity;
  description?: string;
  recommendation?: string;
  dueDate?: Date;
  notes?: string;
  photoUrls: string[];
  recordedBy: string;
  recordedAt: Date;
}

export interface IaAuditResult {
  session: IaAuditSession;
  totalSampled: number;
  mismatchCount: number;
  discrepancyRate: number;
  anomalyFindings: IaFinding[];
  escalationRecommended: boolean;
}

// ─── Module 4 — Risk & Anomaly ────────────────────────────────────────────────

export type AnomalyFullType =
  | ScanAnomalyType
  | "ghost_collateral"
  | "suspiciously_fast_completion"
  | "repeated_mismatch";

export interface GhostCollateral {
  sbgId: string;
  branchId: string;
  category: ItemCategory;
  missedSessionCount: number; // consecutive SO sessions without scan
  lastSeenAt?: Date;
  flaggedAt: Date;
}

// ─── Module 5 — Investigation Tools ──────────────────────────────────────────

export type CollateralEventType =
  | "loan_created"
  | "transfer_to_hub"
  | "so_verified"
  | "so_missing"
  | "ia_verified"
  | "ia_finding"
  | "offload"
  | "discrepancy_opened"
  | "discrepancy_resolved"
  | "approval";

export interface CollateralTimelineEvent {
  id: string;
  sbgId: string;
  eventType: CollateralEventType;
  description: string;
  branchId: string;
  branchName: string;
  performedBy: string;
  occurredAt: Date;
  referenceId?: string; // SO session ID, IA session ID, etc.
  metadata?: Record<string, string>;
}

export interface PhotoEvidence {
  id: string;
  auditSessionId: string;
  findingId: string;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: Date;
  deviceInfo?: string;
  gpsCoordinates?: string;
}

// ─── Module 6 — Audit Trail query shapes ─────────────────────────────────────

export interface AuditTrailFilter {
  sessionId?: string;
  branchId?: string;
  userId?: string;
  auditType?: ScanEvent["auditType"];
  actionType?: ScanActionType;
  anomalyType?: ScanAnomalyType;
  from?: Date;
  to?: Date;
}

export interface AuditTrailRow {
  id: string;
  sessionId: string;
  sbgId: string;
  branchName: string;
  scannedBy: string;
  scannedAt: Date;
  actionType: ScanActionType;
  anomalyType: ScanAnomalyType;
  auditType: ScanEvent["auditType"];
}

// ─── Confidence level — derived from score, displayed role-aware ─────────────

export type ConfidenceLevel = "high" | "medium" | "low";

export interface ConfidenceBreakdown {
  score: number; // 0–100 final score
  level: ConfidenceLevel;
  // AC-CONFIDENCE-001 factors (IA-visible only)
  scanCompletionPct: number;
  missingCount: number;
  duplicateScanCount: number;
  wrongBranchCount: number;
  anomalyCount: number;
  priorDiscrepancyHistory: boolean;
  escalationRecommended: boolean; // AC-CONFIDENCE-005
}

export function scoreToConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= 90) return "high";
  if (score >= 70) return "medium";
  return "low";
}

// ─── SO Detail page shapes (AC-LIHAT-001 to 008) ─────────────────────────────

export interface SoDetailSummary {
  id: string;
  sessionId: string;
  windowType: SoWindowType;
  branchName: string;
  createdBy: string;
  createdAt: Date;
  submittedAt?: Date;
  deadlineAt: Date;
  status: SoStatus;
  scanFlag?: SoScanFlag;
  mismatchFlag?: SoMismatchFlag;
  confidence: ConfidenceBreakdown;
  // Progress
  expectedCount: number;
  scannedCount: number;
  remainingCount: number;
  missingCount: number;
  completionPercentage: number;
  incompleteReason?: string;
}

// ─── IA Audit list row ────────────────────────────────────────────────────────

export interface IaAuditListRow {
  id: string;
  sessionId: string;
  branchName: string;
  auditType: IaAuditType;
  status: IaAuditStatus;
  sampleSize?: number;
  verifiedCount: number;
  findingCount: number;
  discrepancyRate?: number;
  confidenceResult?: ConfidenceLevel;
  createdBy: string;
  auditDate: Date;
}

// ─── List page row (extends existing volume SO columns) ──────────────────────

export interface ScanSOListRow {
  id: string;
  sessionId: string;
  windowType: SoWindowType;
  branchName: string;
  createdBy: string;
  createdAt: Date;
  updatedBy?: string;
  updatedAt?: Date;
  accessOpenedBy?: string;
  accessOpenedAt?: Date;
  status: SoStatus;
  mismatchFlag?: SoMismatchFlag;
  // ── New scan-specific columns (additive) ──
  scanProgress: string; // e.g. "42 / 50"
  completionPercentage: number;
  confidenceScore?: number;
  scanFlag?: SoScanFlag;
  missingCount?: number;
}
