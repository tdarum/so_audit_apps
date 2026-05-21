/**
 * /stock-opname/[id]
 * SO Detail Page — AC-LIHAT-001 to AC-LIHAT-008
 *
 * FL View  — progress, confidence label, missing list, resume scan
 * IA View  — + anomaly logs, confidence breakdown, branch risk indicator
 */

import Link from "next/link";
import type {
  SoDetailSummary,
  ExpectedCollateral,
  ScanEvent,
  AnomalyLog,
  UserRole,
  ConfidenceLevel,
} from "@/types/stock-opname";

// ─── Mock data — replace with real DB query ───────────────────────────────────

function getMockDetail(id: string): SoDetailSummary {
  return {
    id,
    sessionId: `SO-SCAN-${id}`,
    windowType: id === "SO-001" ? "opening" : "closing",
    branchName: "Fatmawati",
    createdBy: "Budi Santoso",
    createdAt: new Date("2026-05-22T14:10:00"),
    submittedAt: new Date("2026-05-22T15:45:00"),
    deadlineAt: new Date("2026-05-22T23:00:00"),
    status: "submitted",
    scanFlag: "confidence_rendah",
    mismatchFlag: "tidak_sesuai",
    confidence: {
      score: 41,
      level: "low",
      scanCompletionPct: 44,
      missingCount: 25,
      duplicateScanCount: 2,
      wrongBranchCount: 1,
      anomalyCount: 3,
      priorDiscrepancyHistory: true,
      escalationRecommended: true,
    },
    expectedCount: 45,
    scannedCount: 20,
    remainingCount: 25,
    missingCount: 25,
    completionPercentage: 44,
    incompleteReason: "Sebagian barang tidak ditemukan di rak penyimpanan",
  };
}

const MOCK_VERIFIED: ExpectedCollateral[] = [
  { sbgId: "SBG-001", branchId: "branch-1", category: "Handphone",  itemType: "barang_gadai", sbgStatus: "active", verified: true,  verifiedAt: new Date("2026-05-22T14:15:00"), verifiedBy: "user-1" },
  { sbgId: "SBG-002", branchId: "branch-1", category: "Laptop",     itemType: "barang_gadai", sbgStatus: "active", verified: true,  verifiedAt: new Date("2026-05-22T14:18:00"), verifiedBy: "user-1" },
  { sbgId: "SBG-003", branchId: "branch-1", category: "Smartwatch", itemType: "barang_titip", sbgStatus: "active", verified: true,  verifiedAt: new Date("2026-05-22T14:22:00"), verifiedBy: "user-1" },
];

const MOCK_MISSING: ExpectedCollateral[] = [
  { sbgId: "SBG-010", branchId: "branch-1", category: "Handphone",  itemType: "barang_gadai", sbgStatus: "active", verified: false },
  { sbgId: "SBG-011", branchId: "branch-1", category: "Camera",     itemType: "barang_gadai", sbgStatus: "active", verified: false },
  { sbgId: "SBG-012", branchId: "branch-1", category: "Laptop",     itemType: "barang_titip", sbgStatus: "active", verified: false },
];

const MOCK_SCAN_HISTORY: ScanEvent[] = [
  { id: "ev-1", sessionId: "SO-SCAN-SO-003", branchId: "branch-1", sbgId: "SBG-001", scannedBy: "Budi Santoso", scannedAt: new Date("2026-05-22T14:15:00"), actionType: "verified",  anomalyType: "none",           auditType: "branch_so", windowType: "closing", _immutable: true },
  { id: "ev-2", sessionId: "SO-SCAN-SO-003", branchId: "branch-1", sbgId: "SBG-002", scannedBy: "Budi Santoso", scannedAt: new Date("2026-05-22T14:18:00"), actionType: "verified",  anomalyType: "none",           auditType: "branch_so", windowType: "closing", _immutable: true },
  { id: "ev-3", sessionId: "SO-SCAN-SO-003", branchId: "branch-1", sbgId: "SBG-099", scannedBy: "Budi Santoso", scannedAt: new Date("2026-05-22T14:20:00"), actionType: "rejected",  anomalyType: "wrong_branch",   auditType: "branch_so", windowType: "closing", _immutable: true },
  { id: "ev-4", sessionId: "SO-SCAN-SO-003", branchId: "branch-1", sbgId: "SBG-001", scannedBy: "Budi Santoso", scannedAt: new Date("2026-05-22T14:21:00"), actionType: "rejected",  anomalyType: "duplicate_scan", auditType: "branch_so", windowType: "closing", _immutable: true },
  { id: "ev-5", sessionId: "SO-SCAN-SO-003", branchId: "branch-1", sbgId: "SBG-003", scannedBy: "Budi Santoso", scannedAt: new Date("2026-05-22T14:22:00"), actionType: "verified",  anomalyType: "none",           auditType: "branch_so", windowType: "closing", _immutable: true },
];

const MOCK_ANOMALIES: AnomalyLog[] = [
  { id: "an-1", anomalyType: "duplicate_scan",  severity: "high",   branchId: "branch-1", userId: "user-1", sessionId: "SO-SCAN-SO-003", sbgId: "SBG-001", detectedAt: new Date("2026-05-22T14:21:00") },
  { id: "an-2", anomalyType: "wrong_branch",    severity: "high",   branchId: "branch-1", userId: "user-1", sessionId: "SO-SCAN-SO-003", sbgId: "SBG-099", detectedAt: new Date("2026-05-22T14:20:00") },
  { id: "an-3", anomalyType: "repeated_mismatch", severity: "medium", branchId: "branch-1", userId: "user-1", sessionId: "SO-SCAN-SO-003", detectedAt: new Date("2026-05-22T15:45:00") },
];

// Simulate viewer role — replace with real auth context
const VIEWER_ROLE: UserRole = "fl";

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function SoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = getMockDetail(id);
  const isIa = VIEWER_ROLE === "ia_officer" || VIEWER_ROLE === "ia_management";
  const isActive = detail.status === "draft";
  const windowLabel = detail.windowType === "opening" ? "Opening" : "Closing";

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/stock-opname" className="hover:text-gray-600">Stock Opname</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium">{detail.id}</span>
      </nav>

      {/* AC-LIHAT-002 — SO Summary header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {windowLabel} Stock Opname — {detail.id}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{detail.branchName}</p>
        </div>

        {/* AC-LIHAT-006 — resume button for active SO */}
        {isActive && (
          <Link
            href={`/stock-opname/scan/create?resume=${detail.sessionId}`}
            className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            Lanjutkan Scan
          </Link>
        )}
        {/* AC-LIHAT-007 — read-only badge for completed SO */}
        {!isActive && (
          <span className="inline-flex items-center rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs font-medium text-gray-500">
            Read Only
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: info + progress */}
        <div className="lg:col-span-2 space-y-5">

          {/* AC-LIHAT-002 — summary card */}
          <SummaryCard detail={detail} windowLabel={windowLabel} />

          {/* AC-LIHAT-003 — verification progress */}
          <ProgressCard detail={detail} />

          {/* AC-LIHAT-004 — scan activity */}
          <ScanActivityCard events={MOCK_SCAN_HISTORY} isReadOnly={!isActive} />

          {/* AC-LIHAT-005 — missing collateral */}
          {MOCK_MISSING.length > 0 && (
            <MissingCollateralCard items={MOCK_MISSING} />
          )}

          {/* AC-LIHAT-008 — IA-only: anomaly logs */}
          {isIa && <AnomalyCard anomalies={MOCK_ANOMALIES} />}
        </div>

        {/* Right: confidence panel */}
        <div className="lg:col-span-1">
          <ConfidencePanel detail={detail} viewerRole={VIEWER_ROLE} />
        </div>
      </div>
    </div>
  );
}

// ─── Summary card ─────────────────────────────────────────────────────────────

function SummaryCard({ detail, windowLabel }: { detail: SoDetailSummary; windowLabel: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
      <h2 className="text-sm font-semibold text-gray-900">Informasi SO</h2>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <InfoRow label="ID Opname" value={detail.id} mono />
        <InfoRow label="Session ID" value={detail.sessionId} mono />
        <InfoRow label="Tipe SO" value={windowLabel} />
        <InfoRow label="Cabang" value={detail.branchName} />
        <InfoRow label="Dibuat Oleh" value={detail.createdBy} />
        <InfoRow label="Dibuat Pada" value={detail.createdAt.toLocaleString("id-ID")} />
        <InfoRow
          label="Batas Akhir"
          value={detail.deadlineAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
        />
        {detail.submittedAt && (
          <InfoRow label="Dikirim Pada" value={detail.submittedAt.toLocaleString("id-ID")} />
        )}
      </div>
      {detail.incompleteReason && (
        <div className="rounded-md bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-700 mt-2">
          <span className="font-semibold">Alasan tidak lengkap:</span> {detail.incompleteReason}
        </div>
      )}
    </div>
  );
}

// ─── Progress card (AC-LIHAT-003) ────────────────────────────────────────────

function ProgressCard({ detail }: { detail: SoDetailSummary }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900">Progress Verifikasi</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox label="Total Expected" value={detail.expectedCount} unit="SBG" />
        <StatBox label="Terverifikasi"  value={detail.scannedCount}  unit="SBG" color="green" />
        <StatBox label="Belum Discan"   value={detail.remainingCount} unit="SBG" color="orange" />
        <StatBox label="Selisih"        value={detail.missingCount}   unit="SBG" color={detail.missingCount > 0 ? "red" : "green"} />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Kelengkapan</span>
          <span>{detail.completionPercentage}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              detail.completionPercentage === 100 ? "bg-green-500" : "bg-blue-500"
            }`}
            style={{ width: `${detail.completionPercentage}%` }}
          />
        </div>
      </div>
      {/* Verified list header */}
      {MOCK_VERIFIED.length > 0 && (
        <div className="border-t pt-3">
          <p className="text-xs font-semibold text-gray-500 mb-2">Terverifikasi ({MOCK_VERIFIED.length})</p>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {MOCK_VERIFIED.map((c) => (
              <div key={c.sbgId} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 flex-shrink-0" />
                  <span className="font-medium text-gray-800">{c.category}</span>
                  <span className="text-gray-400 capitalize">{c.itemType.replace("_", " ")}</span>
                </div>
                {c.verifiedAt && (
                  <span className="text-green-600">
                    {new Date(c.verifiedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Scan activity (AC-LIHAT-004) ────────────────────────────────────────────

function ScanActivityCard({ events, isReadOnly }: { events: ScanEvent[]; isReadOnly: boolean }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">Riwayat Scan</h2>
        {isReadOnly && (
          <span className="text-xs text-gray-400">Read Only</span>
        )}
      </div>
      <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
        {events.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-gray-400">Belum ada riwayat scan</p>
        ) : (
          [...events].reverse().map((ev) => (
            <div key={ev.id} className="flex items-center justify-between px-5 py-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className={`h-2 w-2 rounded-full flex-shrink-0 ${
                  ev.actionType === "verified" ? "bg-green-500"
                  : ev.actionType === "flagged"   ? "bg-yellow-500"
                  : "bg-red-400"
                }`} />
                <div>
                  <p className="font-mono font-medium text-gray-700">{ev.sbgId}</p>
                  <p className="text-gray-400">{ev.scannedBy}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={
                  ev.actionType === "verified" ? "text-green-600 font-medium"
                  : ev.actionType === "flagged"  ? "text-yellow-600 font-medium"
                  : "text-red-500 font-medium"
                }>
                  {ev.actionType === "verified" ? "Berhasil"
                   : ev.actionType === "flagged" ? "Ditandai"
                   : anomalyLabel(ev.anomalyType)}
                </p>
                <p className="text-gray-400">
                  {new Date(ev.scannedAt).toLocaleTimeString("id-ID", {
                    hour: "2-digit", minute: "2-digit", second: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Missing collateral (AC-LIHAT-005) ───────────────────────────────────────

function MissingCollateralCard({ items }: { items: ExpectedCollateral[] }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 overflow-hidden">
      <div className="px-5 py-3 border-b border-red-100">
        <h2 className="text-sm font-semibold text-red-800">
          Barang Tidak Ditemukan ({items.length} SBG)
        </h2>
      </div>
      <div className="divide-y divide-red-100 max-h-48 overflow-y-auto">
        {items.map((c) => (
          <div key={c.sbgId} className="flex items-center justify-between px-5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400 flex-shrink-0" />
              <span className="font-medium text-red-900">{c.category}</span>
              <span className="text-red-500 capitalize">{c.itemType.replace("_", " ")}</span>
            </div>
            <span className="font-mono text-red-400">{c.sbgId}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Anomaly card — IA only (AC-LIHAT-008) ───────────────────────────────────

function AnomalyCard({ anomalies }: { anomalies: AnomalyLog[] }) {
  if (anomalies.length === 0) return null;
  return (
    <div className="rounded-lg border border-orange-200 bg-orange-50 overflow-hidden">
      <div className="px-5 py-3 border-b border-orange-100">
        <h2 className="text-sm font-semibold text-orange-800">
          Log Anomali ({anomalies.length})
        </h2>
        <p className="text-xs text-orange-600 mt-0.5">Hanya terlihat oleh IA</p>
      </div>
      <div className="divide-y divide-orange-100 max-h-56 overflow-y-auto">
        {anomalies.map((a) => (
          <div key={a.id} className="flex items-start justify-between px-5 py-2.5 text-xs">
            <div className="flex items-start gap-2.5">
              <SeverityDot severity={a.severity} />
              <div>
                <p className="font-medium text-orange-900">{anomalyLabel(a.anomalyType as string)}</p>
                {a.sbgId && <p className="font-mono text-orange-500">{a.sbgId}</p>}
              </div>
            </div>
            <div className="text-right text-orange-400">
              <p className="capitalize font-semibold">{a.severity}</p>
              <p>{new Date(a.detectedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Confidence panel (AC-CONFIDENCE-002 to 005) ─────────────────────────────

function ConfidencePanel({ detail, viewerRole }: { detail: SoDetailSummary; viewerRole: UserRole }) {
  const { confidence } = detail;
  const isIa = viewerRole === "ia_officer" || viewerRole === "ia_management";
  const cfg = CONFIDENCE_DISPLAY[confidence.level];

  return (
    <div className="space-y-4">
      {/* AC-CONFIDENCE-002 — confidence level display */}
      <div className={`rounded-lg border p-5 space-y-3 ${cfg.border} ${cfg.bg}`}>
        <h2 className="text-sm font-semibold text-gray-900">Confidence Level</h2>

        <div className={`text-center py-3 rounded-md ${cfg.bg}`}>
          <p className={`text-2xl font-bold ${cfg.color}`}>
            {isIa ? `${confidence.score}/100` : cfg.label}
          </p>
          {!isIa && (
            <p className={`text-xs mt-1 ${cfg.color}`}>{cfg.tooltip}</p>
          )}
        </div>

        {/* Progress bar */}
        <div className="h-2 w-full rounded-full bg-white/60 overflow-hidden">
          <div
            className={`h-full rounded-full ${cfg.bar}`}
            style={{ width: `${confidence.score}%` }}
          />
        </div>

        {/* AC-CONFIDENCE-005 — escalation trigger */}
        {confidence.escalationRecommended && (
          <div className="rounded-md bg-red-100 border border-red-300 px-3 py-2 text-xs text-red-800">
            <p className="font-semibold mb-1">Eskalasi ke IA Review</p>
            <p>Confidence rendah. Direkomendasikan untuk audit IA.</p>
            {isIa && (
              <Link
                href="/ia-audit/create"
                className="mt-2 inline-block rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Buat Sesi Audit IA
              </Link>
            )}
          </div>
        )}

        {/* AC-LIHAT-008 + IA-only breakdown */}
        {isIa && (
          <div className="border-t border-current/10 pt-3 space-y-2 text-xs">
            <p className="font-semibold text-gray-700">Breakdown Faktor</p>
            <BreakdownRow label="Kelengkapan Scan"    value={`${confidence.scanCompletionPct}%`} warn={confidence.scanCompletionPct < 80} />
            <BreakdownRow label="Barang Tidak Ditemukan" value={`${confidence.missingCount} SBG`}    warn={confidence.missingCount > 0} />
            <BreakdownRow label="Scan Duplikat"       value={`${confidence.duplicateScanCount}x`}  warn={confidence.duplicateScanCount > 0} />
            <BreakdownRow label="Scan Cabang Salah"   value={`${confidence.wrongBranchCount}x`}    warn={confidence.wrongBranchCount > 0} />
            <BreakdownRow label="Total Anomali"       value={`${confidence.anomalyCount}`}          warn={confidence.anomalyCount > 0} />
            <BreakdownRow label="Riwayat Selisih"     value={confidence.priorDiscrepancyHistory ? "Ada" : "Tidak Ada"} warn={confidence.priorDiscrepancyHistory} />
          </div>
        )}
      </div>

      {/* SO status summary */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-2 text-sm">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status SO</h3>
        <StatusSummaryRow
          label="Status"
          value={detail.status === "submitted" ? "Selesai" : detail.status === "draft" ? "Berlangsung" : "Dibuat Sistem"}
          color={detail.status === "submitted" ? "text-green-600" : detail.status === "draft" ? "text-blue-600" : "text-red-600"}
        />
        {detail.mismatchFlag === "tidak_sesuai" && (
          <StatusSummaryRow label="Selisih" value="Tidak Sesuai" color="text-red-600" />
        )}
        {detail.scanFlag && (
          <StatusSummaryRow
            label="Scan Flag"
            value={detail.scanFlag === "sesuai" ? "Sesuai" : detail.scanFlag === "scan_tidak_lengkap" ? "Scan Tidak Lengkap" : "Confidence Rendah"}
            color={detail.scanFlag === "sesuai" ? "text-green-600" : "text-orange-600"}
          />
        )}
      </div>
    </div>
  );
}

// ─── Helpers & sub-components ─────────────────────────────────────────────────

const CONFIDENCE_DISPLAY: Record<ConfidenceLevel, {
  label: string; tooltip: string; color: string; bg: string; border: string; bar: string;
}> = {
  high:   { label: "Confidence Tinggi", tooltip: "Semua barang terverifikasi dengan baik",                   color: "text-green-700",  bg: "bg-green-50",  border: "border-green-200",  bar: "bg-green-500" },
  medium: { label: "Confidence Sedang", tooltip: "Terdapat beberapa item yang perlu diperhatikan",           color: "text-yellow-700", bg: "bg-yellow-50", border: "border-yellow-200", bar: "bg-yellow-500" },
  low:    { label: "Confidence Rendah", tooltip: "Masih terdapat scan yang belum lengkap atau discrepancy",  color: "text-red-700",    bg: "bg-red-50",    border: "border-red-200",    bar: "bg-red-500" },
};

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`font-medium text-gray-900 ${mono ? "font-mono text-xs" : "text-sm"}`}>{value}</p>
    </div>
  );
}

function StatBox({ label, value, unit, color = "default" }: {
  label: string; value: number; unit: string; color?: "green" | "orange" | "red" | "default";
}) {
  const colorClass = color === "green" ? "text-green-600" : color === "orange" ? "text-orange-500" : color === "red" ? "text-red-600" : "text-gray-900";
  return (
    <div className="rounded-md bg-gray-50 border border-gray-100 px-3 py-2.5 text-center">
      <p className={`text-xl font-bold ${colorClass}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{unit}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function BreakdownRow({ label, value, warn }: { label: string; value: string; warn: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={warn ? "text-red-600 font-semibold" : "text-green-600 font-medium"}>{value}</span>
    </div>
  );
}

function StatusSummaryRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${color}`}>{value}</span>
    </div>
  );
}

function SeverityDot({ severity }: { severity: string }) {
  const color = severity === "critical" ? "bg-red-600" : severity === "high" ? "bg-red-400" : severity === "medium" ? "bg-orange-400" : "bg-yellow-400";
  return <span className={`h-2 w-2 rounded-full flex-shrink-0 mt-0.5 ${color}`} />;
}

function anomalyLabel(type: string): string {
  const map: Record<string, string> = {
    duplicate_scan:     "Scan Duplikat",
    wrong_branch:       "Cabang Salah",
    invalid_sbg_status: "Status Tidak Valid",
    scan_after_close:   "Scan Setelah Tutup",
    repeated_mismatch:  "Selisih Berulang",
    unexpected_collateral: "Barang Tak Terduga",
    none:               "—",
  };
  return map[type] ?? type;
}
