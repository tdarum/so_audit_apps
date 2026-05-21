/**
 * /risk — Branch Risk Dashboard
 * AC-IA-RISK-001 to AC-IA-RISK-002
 * IA Manager view: high-risk branches, overdue findings,
 * unresolved investigations, confidence trend, anomaly log.
 */

import Link from "next/link";
import type { BranchRiskScore, AnomalyLog, FindingSeverity } from "@/types/stock-opname";

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_RISK: BranchRiskScore[] = [
  {
    branchId: "branch-1", score: 72, level: "critical",
    factors: [
      { type: "so_mismatch_frequency",        weight: 0.25, value: 0.8, contribution: 0.20 },
      { type: "missing_collateral_trend",      weight: 0.20, value: 0.6, contribution: 0.12 },
      { type: "duplicate_scan_frequency",      weight: 0.15, value: 0.3, contribution: 0.045 },
      { type: "ia_discrepancy_rate",           weight: 0.15, value: 0.5, contribution: 0.075 },
      { type: "prior_fraud_findings",          weight: 0.12, value: 0.4, contribution: 0.048 },
      { type: "unresolved_discrepancy_aging",  weight: 0.08, value: 0.9, contribution: 0.072 },
      { type: "so_completion_sla",             weight: 0.05, value: 0.6, contribution: 0.03 },
    ],
    computedAt: new Date("2026-05-22T10:00:00"),
    recommendEndToEndAudit: true,
  },
  {
    branchId: "branch-2", score: 38, level: "medium", factors: [],
    computedAt: new Date("2026-05-22T10:00:00"), recommendEndToEndAudit: false,
  },
  {
    branchId: "branch-3", score: 12, level: "low", factors: [],
    computedAt: new Date("2026-05-22T10:00:00"), recommendEndToEndAudit: false,
  },
  {
    branchId: "branch-4", score: 55, level: "high", factors: [],
    computedAt: new Date("2026-05-22T10:00:00"), recommendEndToEndAudit: true,
  },
];

// AC-IA-RISK-001 — overdue findings
interface OverdueFinding {
  id: string; branchName: string; sbgId: string;
  findingType: string; severity: FindingSeverity;
  dueDate: Date; auditId: string; sessionId: string;
}

const MOCK_OVERDUE: OverdueFinding[] = [
  { id: "f-1", branchName: "Fatmawati", sbgId: "SBG-010", findingType: "Tidak Ditemukan",
    severity: "high",     dueDate: new Date("2026-05-15"), auditId: "IA-001", sessionId: "IA-SMP-001" },
  { id: "f-2", branchName: "Klender",   sbgId: "SBG-044", findingType: "Barang Diganti",
    severity: "critical", dueDate: new Date("2026-05-10"), auditId: "IA-002", sessionId: "IA-E2E-002" },
];

// AC-IA-RISK-001 — unresolved investigations
interface UnresolvedInvestigation {
  id: string; branchName: string; type: string;
  openedAt: Date; daysSinceOpened: number; linkedAudit: string;
}

const MOCK_UNRESOLVED: UnresolvedInvestigation[] = [
  { id: "inv-1", branchName: "Fatmawati", type: "Ghost Collateral",
    openedAt: new Date("2026-05-01"), daysSinceOpened: 21, linkedAudit: "IA-001" },
  { id: "inv-2", branchName: "Klender",   type: "Selisih Berulang",
    openedAt: new Date("2026-05-05"), daysSinceOpened: 17, linkedAudit: "IA-002" },
];

const MOCK_ANOMALIES: AnomalyLog[] = [
  { id: "a1", anomalyType: "duplicate_scan",              severity: "high",
    branchId: "branch-1", userId: "user-2", sessionId: "SO-SCAN-001",
    sbgId: "SBG-12345", detectedAt: new Date("2026-05-22T08:45:00") },
  { id: "a2", anomalyType: "suspiciously_fast_completion", severity: "high",
    branchId: "branch-1", userId: "user-2", sessionId: "SO-SCAN-001",
    detectedAt: new Date("2026-05-22T09:02:00") },
  { id: "a3", anomalyType: "ghost_collateral",             severity: "critical",
    branchId: "branch-1", userId: "system", sessionId: "SO-SCAN-003",
    sbgId: "SBG-99901", detectedAt: new Date("2026-05-21T23:10:00") },
];

// ─── Display config ───────────────────────────────────────────────────────────

const BRANCH_NAMES: Record<string, string> = {
  "branch-1": "Fatmawati",
  "branch-2": "Klender",
  "branch-3": "Depok",
  "branch-4": "Kebayoran",
};

const RISK_LEVEL_COLOR: Record<BranchRiskScore["level"], string> = {
  low:      "bg-green-100 text-green-800 border-green-200",
  medium:   "bg-yellow-100 text-yellow-800 border-yellow-200",
  high:     "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

const SEVERITY_COLOR: Record<AnomalyLog["severity"], string> = {
  low:      "text-gray-500",
  medium:   "text-yellow-600",
  high:     "text-orange-600",
  critical: "text-red-600 font-bold",
};

const FINDING_SEVERITY_COLOR: Record<FindingSeverity, string> = {
  low:      "bg-gray-100 text-gray-600",
  medium:   "bg-yellow-100 text-yellow-700",
  high:     "bg-orange-100 text-orange-700",
  critical: "bg-red-100 text-red-700",
};

const ANOMALY_LABELS: Record<string, string> = {
  duplicate_scan: "Scan Duplikat", wrong_branch: "SBG Cabang Lain",
  invalid_sbg_status: "Status SBG Tidak Valid", scan_after_close: "Scan Setelah Tutup",
  unexpected_collateral: "Barang Tak Terdaftar", ghost_collateral: "Ghost Collateral",
  suspiciously_fast_completion: "SO Selesai Terlalu Cepat", repeated_mismatch: "Mismatch Berulang",
  none: "—",
};

const FACTOR_LABELS: Record<string, string> = {
  so_mismatch_frequency:       "Frekuensi Mismatch SO",
  missing_collateral_trend:    "Tren Barang Hilang",
  duplicate_scan_frequency:    "Frekuensi Scan Duplikat",
  ia_discrepancy_rate:         "Tingkat Selisih IA",
  prior_fraud_findings:        "Temuan Fraud Sebelumnya",
  unresolved_discrepancy_aging:"Aging Selisih Belum Resolved",
  so_completion_sla:           "SLA Kelengkapan SO",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RiskDashboardPage() {
  const highRiskBranches = MOCK_RISK.filter((r) => r.level === "high" || r.level === "critical");

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Dashboard Risiko Cabang</h1>
        <span className="text-xs text-gray-400">Hanya terlihat oleh IA Manager & HO</span>
      </div>

      {/* AC-IA-RISK-001 — high-risk summary chips */}
      {highRiskBranches.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 space-y-2">
          <p className="text-sm font-semibold text-red-800">
            {highRiskBranches.length} Cabang Risiko Tinggi Memerlukan Perhatian
          </p>
          <div className="flex flex-wrap gap-2">
            {highRiskBranches.map((r) => (
              <span key={r.branchId} className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${RISK_LEVEL_COLOR[r.level]}`}>
                {BRANCH_NAMES[r.branchId] ?? r.branchId} — {r.level.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* AC-IA-RISK-002 — risk score table */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-700">Skor Risiko per Cabang</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">Skor Risiko</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Faktor Dominan</th>
                <th className="px-4 py-3">Rekomendasi</th>
                <th className="px-4 py-3">Diperbarui</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {MOCK_RISK.map((r) => {
                const topFactor = [...r.factors].sort((a, b) => b.contribution - a.contribution)[0];
                return (
                  <tr key={r.branchId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{BRANCH_NAMES[r.branchId] ?? r.branchId}</td>
                    <td className="px-4 py-3">
                      {/* Score bar */}
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold tabular-nums">{r.score}</span>
                        <span className="text-xs text-gray-400">/100</span>
                        <div className="h-1.5 w-16 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${r.level === "critical" ? "bg-red-500" : r.level === "high" ? "bg-orange-400" : r.level === "medium" ? "bg-yellow-400" : "bg-green-400"}`}
                            style={{ width: `${r.score}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${RISK_LEVEL_COLOR[r.level]}`}>
                        {r.level.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {topFactor ? FACTOR_LABELS[topFactor.type] ?? topFactor.type.replace(/_/g, " ") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {r.recommendEndToEndAudit ? (
                        <span className="text-xs font-semibold text-red-600">End-to-End Audit</span>
                      ) : (
                        <span className="text-xs text-gray-400">Monitoring rutin</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {r.computedAt.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="px-4 py-3">
                      {r.recommendEndToEndAudit && (
                        <Link
                          href="/ia-audit/create"
                          className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
                        >
                          Buat Audit
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* AC-IA-RISK-001 — overdue findings */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-700 flex items-center gap-2">
          Temuan Overdue
          {MOCK_OVERDUE.length > 0 && (
            <span className="rounded-full bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5">{MOCK_OVERDUE.length}</span>
          )}
        </h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">SBG</th>
                <th className="px-4 py-3">Tipe Temuan</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {MOCK_OVERDUE.map((f) => {
                const daysOverdue = Math.floor((Date.now() - f.dueDate.getTime()) / 86_400_000);
                return (
                  <tr key={f.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{f.branchName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{f.sbgId}</td>
                    <td className="px-4 py-3 text-gray-600">{f.findingType}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${FINDING_SEVERITY_COLOR[f.severity]}`}>
                        {f.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-xs text-red-600 font-semibold">{f.dueDate.toLocaleDateString("id-ID")}</p>
                        <p className="text-xs text-red-400">{daysOverdue} hari terlewat</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/ia-audit/${f.sessionId}`} className="text-xs text-blue-600 hover:underline">
                        {f.auditId}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* AC-IA-RISK-001 — unresolved investigations */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-700 flex items-center gap-2">
          Investigasi Belum Selesai
          {MOCK_UNRESOLVED.length > 0 && (
            <span className="rounded-full bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5">{MOCK_UNRESOLVED.length}</span>
          )}
        </h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Dibuka Sejak</th>
                <th className="px-4 py-3">Durasi</th>
                <th className="px-4 py-3">Audit Terkait</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {MOCK_UNRESOLVED.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{inv.branchName}</td>
                  <td className="px-4 py-3 text-gray-600">{inv.type}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {inv.openedAt.toLocaleDateString("id-ID")}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold ${inv.daysSinceOpened > 14 ? "text-red-600" : "text-orange-600"}`}>
                      {inv.daysSinceOpened} hari
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/ia-audit/${inv.linkedAudit}`} className="text-xs text-blue-600 hover:underline">
                      {inv.linkedAudit}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Anomaly log */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-700">Log Anomali Terbaru</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-4 py-3">Tipe Anomali</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">SBG</th>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {MOCK_ANOMALIES.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{ANOMALY_LABELS[a.anomalyType] ?? a.anomalyType}</td>
                  <td className={`px-4 py-3 text-xs font-semibold uppercase ${SEVERITY_COLOR[a.severity]}`}>{a.severity}</td>
                  <td className="px-4 py-3">{BRANCH_NAMES[a.branchId] ?? a.branchId}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{a.sbgId ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{a.sessionId}</td>
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {a.detectedAt.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
