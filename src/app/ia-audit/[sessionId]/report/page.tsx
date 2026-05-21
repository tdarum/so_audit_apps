/**
 * /ia-audit/[sessionId]/report
 * IA Audit Report — AC-IA-REPORT-001 to AC-IA-REPORT-003
 * Read-only summary. PDF/Excel export stubs included.
 */

import Link from "next/link";
import type { IaFinding, FindingSeverity } from "@/types/stock-opname";

// ─── Mock report data — replace with real DB fetch ───────────────────────────

interface AuditReport {
  auditId: string;
  sessionId: string;
  branchName: string;
  auditType: string;
  auditDate: Date;
  completedAt: Date;
  auditorName: string;
  sampleSize: number;
  verifiedCount: number;
  findingCount: number;
  discrepancyRate: number;
  escalationRecommended: boolean;
  findings: (IaFinding & { sbgId: string })[];
  recommendations: string[];
}

function getMockReport(sessionId: string): AuditReport {
  return {
    auditId: "IA-001",
    sessionId,
    branchName: "Fatmawati",
    auditType: "Sampling Visit",
    auditDate: new Date("2026-05-22T10:30:00"),
    completedAt: new Date("2026-05-22T12:15:00"),
    auditorName: "Ahmad IA",
    sampleSize: 15,
    verifiedCount: 12,
    findingCount: 3,
    discrepancyRate: 20,
    escalationRecommended: false,
    findings: [
      {
        id: "f1", auditSessionId: sessionId, sbgId: "SBG-010",
        branchId: "branch-1", findingType: "missing", severity: "high",
        description: "Barang tidak ditemukan di rak penyimpanan",
        recommendation: "Lakukan investigasi ke sistem pencatatan",
        dueDate: new Date("2026-06-01"),
        photoUrls: ["https://storage.example.com/photo1.jpg"],
        recordedBy: "Ahmad IA", recordedAt: new Date("2026-05-22T11:00:00"),
      },
      {
        id: "f2", auditSessionId: sessionId, sbgId: "SBG-022",
        branchId: "branch-1", findingType: "mismatch", severity: "medium",
        description: "IMEI tidak sesuai dengan catatan sistem",
        recommendation: "Verifikasi ulang dengan dokumen gadai",
        photoUrls: [],
        recordedBy: "Ahmad IA", recordedAt: new Date("2026-05-22T11:20:00"),
      },
      {
        id: "f3", auditSessionId: sessionId, sbgId: "SBG-031",
        branchId: "branch-1", findingType: "damaged", severity: "low",
        description: "Kondisi fisik barang tidak sesuai standar",
        recommendation: "Dokumentasi kondisi dan lapor ke manajemen",
        dueDate: new Date("2026-06-15"),
        photoUrls: ["https://storage.example.com/photo2.jpg"],
        recordedBy: "Ahmad IA", recordedAt: new Date("2026-05-22T11:45:00"),
      },
    ],
    recommendations: [
      "Tingkatkan pengawasan penyimpanan barang jaminan harian",
      "Lakukan re-verifikasi fisik untuk SBG yang tercatat mismatch",
      "Pertimbangkan audit sampling bulanan untuk cabang Fatmawati",
    ],
  };
}

const FINDING_LABELS: Record<IaFinding["findingType"], string> = {
  verified: "Terverifikasi", mismatch: "Tidak Sesuai", missing: "Tidak Ditemukan",
  unexpected: "Barang Tak Terdaftar", substituted: "Barang Diganti", damaged: "Rusak / Tidak Utuh",
};

const SEVERITY_COLOR: Record<FindingSeverity, string> = {
  low: "bg-gray-100 text-gray-600", medium: "bg-yellow-100 text-yellow-700",
  high: "bg-orange-100 text-orange-700", critical: "bg-red-100 text-red-700",
};

export default async function AuditReportPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const report = getMockReport(sessionId);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header + export actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-gray-400 flex items-center gap-1.5 mb-2">
            <Link href="/ia-audit" className="hover:text-gray-600">Audit IA</Link>
            <span>/</span>
            <Link href={`/ia-audit/${sessionId}`} className="hover:text-gray-600 font-mono">{sessionId}</Link>
            <span>/</span>
            <span className="text-gray-700">Laporan</span>
          </nav>
          <h1 className="text-xl font-semibold text-gray-900">Laporan Audit IA</h1>
          <p className="text-sm text-gray-500">{report.auditId} — {report.branchName}</p>
        </div>
        {/* AC-IA-REPORT-003 — export buttons */}
        <div className="flex gap-2">
          <button className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-1.5">
            <span>📄</span> Export PDF
          </button>
          <button className="rounded-md border border-green-300 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 flex items-center gap-1.5">
            <span>📊</span> Export Excel
          </button>
        </div>
      </div>

      {/* AC-IA-REPORT-002 — report content */}

      {/* Audit summary */}
      <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-900 border-b pb-2">Ringkasan Audit</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
          <InfoPair label="Audit ID"      value={report.auditId} mono />
          <InfoPair label="Cabang"        value={report.branchName} />
          <InfoPair label="Tipe Audit"    value={report.auditType} />
          <InfoPair label="Tanggal Audit" value={report.auditDate.toLocaleString("id-ID")} />
          <InfoPair label="Selesai Pada"  value={report.completedAt.toLocaleString("id-ID")} />
          <InfoPair label="Auditor"       value={report.auditorName} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Sample Size"    value={report.sampleSize}     unit="SBG" />
        <StatCard label="Terverifikasi"  value={report.verifiedCount}  unit="SBG"  color="green" />
        <StatCard label="Temuan"         value={report.findingCount}    unit=""     color={report.findingCount > 0 ? "red" : "green"} />
        <StatCard label="% Selisih"      value={report.discrepancyRate} unit="%"    color={report.discrepancyRate > 10 ? "red" : "green"} />
      </div>

      {/* Escalation notice */}
      {report.escalationRecommended && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Eskalasi Direkomendasikan</p>
          <p className="text-xs mt-0.5">Tingkat discrepancy melebihi threshold. Audit End-to-End disarankan.</p>
        </div>
      )}

      {/* Findings detail */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Detail Temuan ({report.findings.length})</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {report.findings.map((f, i) => (
            <div key={f.id} className="px-5 py-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-gray-400">#{i + 1}</span>
                  <span className="font-mono text-sm font-medium text-gray-900">{f.sbgId}</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${
                    f.findingType === "verified" ? "bg-green-100 text-green-700"
                    : f.findingType === "missing" ? "bg-red-100 text-red-700"
                    : "bg-orange-100 text-orange-700"
                  }`}>
                    {FINDING_LABELS[f.findingType]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {f.severity && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SEVERITY_COLOR[f.severity]}`}>
                      {f.severity.toUpperCase()}
                    </span>
                  )}
                  {f.dueDate && (
                    <span className="text-xs text-gray-400">
                      Due: {new Date(f.dueDate).toLocaleDateString("id-ID")}
                    </span>
                  )}
                </div>
              </div>
              {f.description && (
                <p className="text-xs text-gray-600 ml-8">{f.description}</p>
              )}
              {f.recommendation && (
                <p className="text-xs text-blue-700 bg-blue-50 rounded px-2.5 py-1.5 ml-8">
                  <span className="font-semibold">Rekomendasi:</span> {f.recommendation}
                </p>
              )}
              {f.photoUrls.length > 0 && (
                <p className="text-xs text-green-600 ml-8">✓ {f.photoUrls.length} foto bukti terlampir</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-blue-900">Rekomendasi Tindak Lanjut</h2>
        <ol className="space-y-2">
          {report.recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-blue-800">
              <span className="flex-shrink-0 h-5 w-5 rounded-full bg-blue-200 text-blue-800 text-xs font-bold flex items-center justify-center">{i + 1}</span>
              {rec}
            </li>
          ))}
        </ol>
      </div>

      {/* Footer */}
      <div className="border-t pt-4 flex items-center justify-between text-xs text-gray-400">
        <span>Laporan dibuat: {new Date().toLocaleString("id-ID")}</span>
        <span>Auditor: {report.auditorName}</span>
      </div>
    </div>
  );
}

function InfoPair({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`font-medium text-gray-900 ${mono ? "font-mono text-xs" : "text-sm"}`}>{value}</p>
    </div>
  );
}

function StatCard({ label, value, unit, color = "default" }: {
  label: string; value: number; unit: string; color?: "green" | "red" | "default";
}) {
  const textColor = color === "green" ? "text-green-600" : color === "red" ? "text-red-600" : "text-gray-900";
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-center">
      <p className={`text-2xl font-bold ${textColor}`}>{value}{unit === "%" ? "%" : ""}</p>
      {unit !== "%" && <p className="text-xs text-gray-400 mt-0.5">{unit}</p>}
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
