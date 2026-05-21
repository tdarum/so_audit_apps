/**
 * Module 5 — Investigation tools.
 * Builds collateral lifecycle timelines and manages photo evidence.
 */

import type {
  CollateralTimelineEvent,
  CollateralEventType,
  PhotoEvidence,
  IaFinding,
} from "@/types/stock-opname";

// ─── Timeline builder ─────────────────────────────────────────────────────────

export function sortTimeline(
  events: CollateralTimelineEvent[]
): CollateralTimelineEvent[] {
  return [...events].sort(
    (a, b) => a.occurredAt.getTime() - b.occurredAt.getTime()
  );
}

export function buildTimelineEvent(params: {
  sbgId: string;
  eventType: CollateralEventType;
  description: string;
  branchId: string;
  branchName: string;
  performedBy: string;
  occurredAt: Date;
  referenceId?: string;
  metadata?: Record<string, string>;
}): CollateralTimelineEvent {
  return {
    id: crypto.randomUUID(),
    ...params,
  };
}

// ─── Photo evidence ───────────────────────────────────────────────────────────

export function buildPhotoEvidence(params: {
  auditSessionId: string;
  findingId: string;
  fileUrl: string;
  uploadedBy: string;
  deviceInfo?: string;
  gpsCoordinates?: string;
}): PhotoEvidence {
  return {
    id: crypto.randomUUID(),
    auditSessionId: params.auditSessionId,
    findingId: params.findingId,
    fileUrl: params.fileUrl,
    uploadedBy: params.uploadedBy,
    uploadedAt: new Date(),
    deviceInfo: params.deviceInfo,
    gpsCoordinates: params.gpsCoordinates,
  };
}

export const PHOTO_REQUIRED_FINDING_TYPES: IaFinding["findingType"][] = [
  "missing",
  "substituted",
  "damaged",
  "unexpected",
];

export function requiresPhoto(findingType: IaFinding["findingType"]): boolean {
  return PHOTO_REQUIRED_FINDING_TYPES.includes(findingType);
}

// ─── Timeline event labels ────────────────────────────────────────────────────

export const TIMELINE_LABELS: Record<CollateralEventType, string> = {
  loan_created: "Pinjaman Dibuat",
  transfer_to_hub: "Transfer ke Hub",
  so_verified: "SO Terverifikasi",
  so_missing: "Tidak Ditemukan Saat SO",
  ia_verified: "IA Terverifikasi",
  ia_finding: "Temuan IA",
  offload: "Offload",
  discrepancy_opened: "Investigasi Dibuka",
  discrepancy_resolved: "Investigasi Ditutup",
  approval: "Persetujuan",
};
