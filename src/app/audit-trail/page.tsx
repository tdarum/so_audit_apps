/**
 * /audit-trail — Immutable Scan Audit Log viewer (Module 6)
 * Read-only. Every scan attempt is shown — verified, rejected, and flagged.
 * Filterable by session, branch, audit type, action type, and date range.
 */

import type { AuditTrailRow } from "@/types/stock-opname";

const MOCK_ROWS: AuditTrailRow[] = [
  {
    id: "ev1", sessionId: "SO-SCAN-001", sbgId: "SBG-10001",
    branchName: "Fatmawati", scannedBy: "FL-Andi",
    scannedAt: new Date("2026-05-18T08:31:00"),
    actionType: "verified", anomalyType: "none", auditType: "branch_so",
  },
  {
    id: "ev2", sessionId: "SO-SCAN-001", sbgId: "SBG-10002",
    branchName: "Fatmawati", scannedBy: "FL-Andi",
    scannedAt: new Date("2026-05-18T08:31:30"),
    actionType: "verified", anomalyType: "none", auditType: "branch_so",
  },
  {
    id: "ev3", sessionId: "SO-SCAN-001", sbgId: "SBG-10002",
    branchName: "Fatmawati", scannedBy: "FL-Andi",
    scannedAt: new Date("2026-05-18T08:32:00"),
    actionType: "rejected", anomalyType: "duplicate_scan", auditType: "branch_so",
  },
  {
    id: "ev4", sessionId: "SO-SCAN-001", sbgId: "SBG-99901",
    branchName: "Fatmawati", scannedBy: "FL-Andi",
    scannedAt: new Date("2026-05-18T08:33:00"),
    actionType: "flagged", anomalyType: "wrong_branch", auditType: "branch_so",
  },
  {
    id: "ev5", sessionId: "IA-SMP-7001", sbgId: "SBG-10005",
    branchName: "Klender", scannedBy: "IA-Ahmad",
    scannedAt: new Date("2026-05-18T14:10:00"),
    actionType: "flagged", anomalyType: "unexpected_collateral", auditType: "ia_sampling",
  },
];

const ACTION_COLOR: Record<AuditTrailRow["actionType"], string> = {
  verified: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
  flagged: "bg-orange-50 text-orange-700",
};

const AUDIT_TYPE_LABEL: Record<AuditTrailRow["auditType"], string> = {
  branch_so: "Branch SO",
  ia_sampling: "IA Sampling",
  ia_end_to_end: "IA E2E",
};

const ANOMALY_LABELS: Record<string, string> = {
  none: "—",
  duplicate_scan: "Scan Duplikat",
  wrong_branch: "SBG Cabang Lain",
  invalid_sbg_status: "Status Tidak Valid",
  scan_after_close: "Scan Setelah Tutup",
  unexpected_collateral: "Barang Tak Terdaftar",
};

export default function AuditTrailPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Audit Trail</h1>
          <p className="text-xs text-gray-400 mt-0.5">Log immutable — tidak dapat diubah atau dihapus</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="Session ID..." className="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-44 focus:outline-none" />
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Tipe Audit</option>
          <option value="branch_so">Branch SO</option>
          <option value="ia_sampling">IA Sampling</option>
          <option value="ia_end_to_end">IA End-to-End</option>
        </select>
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Action</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="flagged">Flagged</option>
        </select>
        <input type="date" className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none" />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3">SBG ID</th>
              <th className="px-4 py-3">Session</th>
              <th className="px-4 py-3">Cabang</th>
              <th className="px-4 py-3">Discan Oleh</th>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Tipe Audit</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Anomali</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {MOCK_ROWS.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">{row.sbgId}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.sessionId}</td>
                <td className="px-4 py-3">{row.branchName}</td>
                <td className="px-4 py-3 text-gray-600">{row.scannedBy}</td>
                <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                  {row.scannedAt.toLocaleString("id-ID", {
                    day: "2-digit", month: "short",
                    hour: "2-digit", minute: "2-digit", second: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">{AUDIT_TYPE_LABEL[row.auditType]}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ACTION_COLOR[row.actionType]}`}>
                    {row.actionType}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-600">
                  {ANOMALY_LABELS[row.anomalyType] ?? row.anomalyType}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-400">
          {MOCK_ROWS.length} entri · Semua data bersifat immutable
        </div>
      </div>
    </div>
  );
}
