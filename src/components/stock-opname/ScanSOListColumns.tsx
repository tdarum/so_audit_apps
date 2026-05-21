"use client";

import type {
  ScanSOListRow,
  SoScanFlag,
  SoMismatchFlag,
  SoStatus,
  ConfidenceLevel,
  UserRole,
} from "@/types/stock-opname";

// ─── Confidence helpers ───────────────────────────────────────────────────────

const CONFIDENCE_CONFIG: Record<ConfidenceLevel, { label: string; color: string; bg: string; border: string }> = {
  high:   { label: "Confidence Tinggi", color: "text-green-700",  bg: "bg-green-50",  border: "border-green-200" },
  medium: { label: "Confidence Sedang", color: "text-yellow-700", bg: "bg-yellow-50", border: "border-yellow-200" },
  low:    { label: "Confidence Rendah", color: "text-red-700",    bg: "bg-red-50",    border: "border-red-200" },
};

function scoreToLevel(score: number): ConfidenceLevel {
  if (score >= 90) return "high";
  if (score >= 70) return "medium";
  return "low";
}

// AC-CONFIDENCE-002/003 — FL sees label only, IA sees raw score
export function ConfidenceCell({
  score,
  viewerRole,
}: {
  score?: number;
  viewerRole: UserRole;
}) {
  if (score === undefined) {
    return <span className="text-xs text-gray-400">—</span>;
  }

  const level = scoreToLevel(score);
  const cfg = CONFIDENCE_CONFIG[level];
  const isIa = viewerRole === "ia_officer" || viewerRole === "ia_management";

  if (isIa) {
    // IA: show raw score + label
    return (
      <div className="space-y-0.5">
        <span className={`text-sm font-semibold tabular-nums ${cfg.color}`}>
          {score}
          <span className="text-xs font-normal text-gray-400">/100</span>
        </span>
        <p className={`text-xs ${cfg.color}`}>{cfg.label}</p>
      </div>
    );
  }

  // FL/Kanit: label only with tooltip (AC-CONFIDENCE-004)
  const tooltip =
    level === "low"
      ? "Masih terdapat scan yang belum lengkap atau discrepancy"
      : level === "medium"
      ? "Terdapat beberapa item yang perlu diperhatikan"
      : "Semua barang terverifikasi dengan baik";

  return (
    <span
      title={tooltip}
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap cursor-default
        ${cfg.color} ${cfg.bg} ${cfg.border}`}
    >
      {cfg.label}
    </span>
  );
}

// Keep the old export name for backward compat — wraps with default fl role
export function ConfidenceScoreCell({ score }: { score?: number }) {
  return <ConfidenceCell score={score} viewerRole="fl" />;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  mismatchFlag?: SoMismatchFlag;
  scanFlag?: SoScanFlag;
  soStatus?: SoStatus;
}

export function SoStatusBadge({ mismatchFlag, scanFlag, soStatus }: StatusBadgeProps) {
  if (soStatus === "draft") {
    return <Badge color="blue" label="Sedang Berlangsung" />;
  }
  if (soStatus === "system_generated") {
    return <Badge color="red" label="Dibuat Sistem" />;
  }
  if (mismatchFlag === "tidak_sesuai") {
    return <Badge color="red" label="Tidak Sesuai" />;
  }
  if (mismatchFlag === "akses_terbuka") {
    return <Badge color="yellow" label="Akses Terbuka" />;
  }
  if (scanFlag === "confidence_rendah") {
    return <Badge color="orange" label="Confidence Rendah" />;
  }
  if (scanFlag === "scan_tidak_lengkap") {
    return <Badge color="orange" label="Scan Tidak Lengkap" />;
  }
  if (scanFlag === "sesuai") {
    return <Badge color="green" label="Sesuai" />;
  }
  return null;
}

// ─── Scan progress cell ───────────────────────────────────────────────────────

export function ScanProgressCell({
  scannedCount,
  expectedCount,
  completionPercentage,
}: {
  scannedCount: number;
  expectedCount: number;
  completionPercentage: number;
}) {
  return (
    <div className="space-y-1 min-w-[100px]">
      <div className="text-sm font-medium text-gray-900">
        {scannedCount} / {expectedCount}
      </div>
      <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${completionPercentage === 100 ? "bg-green-500" : "bg-blue-500"}`}
          style={{ width: `${completionPercentage}%` }}
        />
      </div>
      <div className="text-xs text-gray-400">{completionPercentage}%</div>
    </div>
  );
}

// ─── Audit session status cell ────────────────────────────────────────────────

export function AuditSessionStatusCell({
  status,
}: {
  status: "none" | "sampling_scheduled" | "sampling_complete" | "end_to_end_complete";
}) {
  const labels: Record<typeof status, { label: string; color: string }> = {
    none:                 { label: "Belum Diaudit",           color: "text-gray-400" },
    sampling_scheduled:   { label: "Sampling Dijadwalkan",    color: "text-blue-600" },
    sampling_complete:    { label: "Sampling Selesai",        color: "text-green-600" },
    end_to_end_complete:  { label: "E2E Selesai",             color: "text-purple-600" },
  };
  const { label, color } = labels[status];
  return <span className={`text-xs font-medium ${color}`}>{label}</span>;
}

// ─── Full additive column definitions ────────────────────────────────────────

export interface ScanSOColumnDef {
  key: keyof ScanSOListRow | "auditStatus";
  header: string;
  render: (row: ScanSOListRow, viewerRole?: UserRole) => React.ReactNode;
  width?: string;
}

export const scanSOAdditiveColumns: ScanSOColumnDef[] = [
  {
    key: "scanProgress",
    header: "Scan Progress",
    width: "120px",
    render: (row) => (
      <ScanProgressCell
        scannedCount={Number(row.scanProgress.split("/")[0]?.trim()) || 0}
        expectedCount={Number(row.scanProgress.split("/")[1]?.trim()) || 0}
        completionPercentage={row.completionPercentage}
      />
    ),
  },
  {
    key: "confidenceScore",
    header: "Confidence",
    width: "140px",
    render: (row, viewerRole = "fl") => (
      <ConfidenceCell score={row.confidenceScore} viewerRole={viewerRole} />
    ),
  },
  {
    key: "scanFlag",
    header: "Status",
    width: "160px",
    render: (row) => (
      <SoStatusBadge mismatchFlag={row.mismatchFlag} scanFlag={row.scanFlag} soStatus={row.status} />
    ),
  },
  {
    key: "auditStatus",
    header: "Status Audit",
    width: "160px",
    render: (_row) => <AuditSessionStatusCell status="none" />,
  },
];

// ─── Badge helper ─────────────────────────────────────────────────────────────

function Badge({ color, label }: { color: string; label: string }) {
  const colorMap: Record<string, string> = {
    red:    "bg-red-50 text-red-700 border-red-200",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-200",
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    green:  "bg-green-50 text-green-700 border-green-200",
    blue:   "bg-blue-50 text-blue-700 border-blue-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${colorMap[color] ?? ""}`}
    >
      {label}
    </span>
  );
}
