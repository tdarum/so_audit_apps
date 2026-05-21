/**
 * /ia-audit — IA Audit Session List
 * AC-IA-LIST-001 to AC-IA-LIST-004
 * Only visible to ia_officer and ia_management roles (AC-IA-RBAC-001).
 */

import Link from "next/link";
import type { IaAuditListRow, IaAuditStatus, IaAuditType, ConfidenceLevel } from "@/types/stock-opname";

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ROWS: IaAuditListRow[] = [
  {
    id: "IA-001",
    sessionId: "IA-SMP-001",
    branchName: "Fatmawati",
    auditType: "sampling",
    status: "completed_with_finding",
    sampleSize: 15,
    verifiedCount: 12,
    findingCount: 3,
    discrepancyRate: 20,
    confidenceResult: "low",
    createdBy: "Ahmad IA",
    auditDate: new Date("2026-05-22T10:30:00"),
  },
  {
    id: "IA-002",
    sessionId: "IA-E2E-002",
    branchName: "Klender",
    auditType: "end_to_end",
    status: "escalated",
    sampleSize: undefined,
    verifiedCount: 18,
    findingCount: 7,
    discrepancyRate: 39,
    confidenceResult: "low",
    createdBy: "Ahmad IA",
    auditDate: new Date("2026-05-21T14:00:00"),
  },
  {
    id: "IA-003",
    sessionId: "IA-SMP-003",
    branchName: "Depok",
    auditType: "sampling",
    status: "submitted",
    sampleSize: 10,
    verifiedCount: 10,
    findingCount: 0,
    discrepancyRate: 0,
    confidenceResult: "high",
    createdBy: "Sari IA",
    auditDate: new Date("2026-05-20T09:15:00"),
  },
  {
    id: "IA-004",
    sessionId: "IA-SMP-004",
    branchName: "Kebayoran",
    auditType: "sampling",
    status: "in_progress",
    sampleSize: 12,
    verifiedCount: 5,
    findingCount: 1,
    discrepancyRate: undefined,
    confidenceResult: undefined,
    createdBy: "Ahmad IA",
    auditDate: new Date("2026-05-22T08:00:00"),
  },
];

// AC-IA-LIST-004 — status display config
const STATUS_CONFIG: Record<IaAuditStatus, { label: string; color: string }> = {
  draft:                 { label: "Draft",                color: "bg-gray-100 text-gray-600" },
  in_progress:           { label: "In Progress",          color: "bg-blue-100 text-blue-700" },
  submitted:             { label: "Selesai",              color: "bg-green-100 text-green-700" },
  completed_with_finding:{ label: "Selesai dg Temuan",   color: "bg-orange-100 text-orange-700" },
  escalated:             { label: "Dieskalasi",           color: "bg-red-100 text-red-700" },
};

const AUDIT_TYPE_LABEL: Record<IaAuditType, string> = {
  sampling:    "Sampling Visit",
  end_to_end:  "End-to-End",
};

const CONFIDENCE_CONFIG: Record<ConfidenceLevel, { label: string; color: string }> = {
  high:   { label: "Tinggi",  color: "text-green-600" },
  medium: { label: "Sedang",  color: "text-yellow-600" },
  low:    { label: "Rendah",  color: "text-red-600" },
};

export default function IaAuditListPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* AC-IA-LIST-001 — header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Audit IA</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manajemen sesi audit internal</p>
        </div>
        {/* AC-IA-CREATE-001 */}
        <Link
          href="/ia-audit/create"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Buat Sesi Audit
        </Link>
      </div>

      {/* AC-IA-LIST-003 — filters */}
      <div className="flex flex-wrap gap-3">
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option>Semua Cabang</option>
          <option>Fatmawati</option>
          <option>Klender</option>
          <option>Depok</option>
          <option>Kebayoran</option>
        </select>
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Tipe</option>
          <option>Sampling Visit</option>
          <option>End-to-End Verification</option>
        </select>
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Status</option>
          <option>Draft</option>
          <option>In Progress</option>
          <option>Selesai</option>
          <option>Selesai dg Temuan</option>
          <option>Dieskalasi</option>
        </select>
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Severity</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <input type="date" className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none" />
        <input type="date" className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none" />
      </div>

      {/* AC-IA-LIST-002 — audit table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3 whitespace-nowrap">Audit ID</th>
              <th className="px-4 py-3 whitespace-nowrap">Cabang</th>
              <th className="px-4 py-3 whitespace-nowrap">Tipe Audit</th>
              <th className="px-4 py-3 whitespace-nowrap">Status</th>
              <th className="px-4 py-3 whitespace-nowrap">Sample</th>
              <th className="px-4 py-3 whitespace-nowrap">Terverifikasi</th>
              <th className="px-4 py-3 whitespace-nowrap">Temuan</th>
              <th className="px-4 py-3 whitespace-nowrap">Selisih</th>
              <th className="px-4 py-3 whitespace-nowrap">Confidence</th>
              <th className="px-4 py-3 whitespace-nowrap">Dibuat Oleh</th>
              <th className="px-4 py-3 whitespace-nowrap">Tanggal Audit</th>
              <th className="px-4 py-3 whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {MOCK_ROWS.map((row) => {
              const statusCfg = STATUS_CONFIG[row.status];
              const confCfg = row.confidenceResult ? CONFIDENCE_CONFIG[row.confidenceResult] : null;
              return (
                <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{row.id}</td>
                  <td className="px-4 py-3 font-medium">{row.branchName}</td>
                  <td className="px-4 py-3 text-gray-600">{AUDIT_TYPE_LABEL[row.auditType]}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${statusCfg.color}`}>
                      {statusCfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {row.sampleSize !== undefined ? `${row.sampleSize} SBG` : "Semua"}
                  </td>
                  <td className="px-4 py-3 font-medium text-green-600">{row.verifiedCount} SBG</td>
                  <td className="px-4 py-3">
                    {row.findingCount > 0 ? (
                      <span className="font-semibold text-red-600">{row.findingCount}</span>
                    ) : (
                      <span className="text-green-600 font-medium">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.discrepancyRate !== undefined ? (
                      <span className={row.discrepancyRate > 10 ? "text-red-600 font-semibold" : "text-gray-600"}>
                        {row.discrepancyRate}%
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {confCfg ? (
                      <span className={`text-xs font-semibold ${confCfg.color}`}>{confCfg.label}</span>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{row.createdBy}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {row.auditDate.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex gap-2">
                      <Link
                        href={`/ia-audit/${row.sessionId}`}
                        className="inline-block rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Lihat
                      </Link>
                      {(row.status === "submitted" || row.status === "completed_with_finding") && (
                        <Link
                          href={`/ia-audit/${row.sessionId}/report`}
                          className="inline-block rounded bg-gray-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-800"
                        >
                          Laporan
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
