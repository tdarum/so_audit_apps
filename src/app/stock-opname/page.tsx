import Link from "next/link";
import {
  ScanProgressCell,
  ConfidenceCell,
  SoStatusBadge,
} from "@/components/stock-opname/ScanSOListColumns";
import type { ScanSOListRow, UserRole } from "@/types/stock-opname";

// Mock data — replace with real DB query
const MOCK_ROWS: ScanSOListRow[] = [
  {
    id: "SO-001",
    sessionId: "SO-SCAN-001",
    windowType: "opening",
    branchName: "Fatmawati",
    createdBy: "Budi Santoso",
    createdAt: new Date("2026-05-22T08:30:00"),
    status: "submitted",
    scanProgress: "48 / 50",
    completionPercentage: 96,
    confidenceScore: 88,
    scanFlag: "sesuai",
    missingCount: 2,
  },
  {
    id: "SO-002",
    sessionId: "SO-SCAN-002",
    windowType: "opening",
    branchName: "Klender",
    createdBy: "System",
    createdAt: new Date("2026-05-22T11:00:00"),
    status: "system_generated",
    scanProgress: "0 / 32",
    completionPercentage: 0,
    confidenceScore: 0,
    scanFlag: "scan_tidak_lengkap",
    missingCount: 32,
  },
  {
    id: "SO-003",
    sessionId: "SO-SCAN-003",
    windowType: "closing",
    branchName: "Fatmawati",
    createdBy: "Siti Rahayu",
    createdAt: new Date("2026-05-22T14:10:00"),
    status: "submitted",
    scanProgress: "20 / 45",
    completionPercentage: 44,
    confidenceScore: 41,
    scanFlag: "confidence_rendah",
    mismatchFlag: "tidak_sesuai",
    missingCount: 25,
  },
  {
    id: "SO-004",
    sessionId: "SO-SCAN-004",
    windowType: "closing",
    branchName: "Depok",
    createdBy: "Ahmad Fauzi",
    createdAt: new Date("2026-05-22T16:15:00"),
    status: "submitted",
    scanProgress: "61 / 61",
    completionPercentage: 100,
    confidenceScore: 95,
    scanFlag: "sesuai",
    missingCount: 0,
  },
  {
    id: "SO-005",
    sessionId: "SO-SCAN-005",
    windowType: "closing",
    branchName: "Fatmawati",
    createdBy: "Budi Santoso",
    createdAt: new Date("2026-05-22T14:00:00"),
    status: "draft",
    scanProgress: "12 / 38",
    completionPercentage: 32,
    confidenceScore: undefined,
    scanFlag: undefined,
    missingCount: undefined,
  },
];

// Branches that missed closing SO deadline (AC-SO-CLOSING-015)
const BLOCKED_BRANCHES = ["Klender"];

// Simulate viewer role — replace with real auth context
const VIEWER_ROLE: UserRole = "fl";

export default function StockOpnameListPage() {
  const openingRows = MOCK_ROWS.filter((r) => r.windowType === "opening");
  const closingRows = MOCK_ROWS.filter((r) => r.windowType === "closing");
  const hasActiveDraftClosing = closingRows.some((r) => r.status === "draft");

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Stock Opname</h1>
        <div className="flex gap-2">
          <Link
            href="/stock-opname/scan/create?type=opening"
            className="rounded-md border border-blue-600 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
          >
            + Buat Opening SO
          </Link>
          <Link
            href="/stock-opname/scan/create?type=closing"
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Buat Closing SO
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200">
        <TabLink label="Hari Ini" active />
        <TabLink label="Semua Riwayat" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Cari ID Opname..."
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none">
          <option>Semua Cabang</option>
          <option>Fatmawati</option>
          <option>Klender</option>
          <option>Kebayoran</option>
          <option>Depok</option>
        </select>
        <input type="date" className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none" />
      </div>

      {/* AC-SO-CLOSING-015 — enforcement banner */}
      {BLOCKED_BRANCHES.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 space-y-2">
          <p className="text-sm font-semibold text-red-800">Closing SO Terlewat — Akses Cabang Diblokir</p>
          <p className="text-xs text-red-700">
            Cabang berikut belum menyelesaikan Closing Stock Opname sebelum pukul 23:00.
            Pengajuan Petty Cash dan unduh Buku Gudang telah <strong>dinonaktifkan</strong> secara otomatis:
          </p>
          <div className="flex flex-wrap gap-2">
            {BLOCKED_BRANCHES.map((b) => (
              <span key={b} className="rounded-full bg-red-100 border border-red-300 px-2.5 py-0.5 text-xs font-medium text-red-800">{b}</span>
            ))}
          </div>
          <div className="flex gap-3 flex-wrap pt-1">
            <BlockedChip label="Pengajuan Petty Cash" />
            <BlockedChip label="Unduh Buku Gudang" />
          </div>
        </div>
      )}

      {/* Opening section */}
      <section className="space-y-2">
        <SectionHeader title="Opening Stock Opname" subtitle="07:00 – 11:00" />
        <SoTable rows={openingRows} viewerRole={VIEWER_ROLE} />
      </section>

      {/* Closing section */}
      <section className="space-y-2">
        <SectionHeader title="Closing Stock Opname" subtitle="11:00 – 23:00" />
        {hasActiveDraftClosing && (
          <div className="rounded-md bg-blue-50 border border-blue-200 px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            Closing Stock Opname sedang berlangsung
          </div>
        )}
        {closingRows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 bg-white px-6 py-8 text-center">
            <p className="text-sm text-gray-500 mb-3">Belum ada Closing Stock Opname hari ini</p>
            <Link
              href="/stock-opname/scan/create?type=closing"
              className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Buat Closing SO
            </Link>
          </div>
        ) : (
          <SoTable rows={closingRows} viewerRole={VIEWER_ROLE} />
        )}
      </section>
    </div>
  );
}

// ─── Shared SO table ──────────────────────────────────────────────────────────

function SoTable({ rows, viewerRole }: { rows: ScanSOListRow[]; viewerRole: UserRole }) {
  const isIa = viewerRole === "ia_officer" || viewerRole === "ia_management";

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
            <Th>ID Opname</Th>
            <Th>Cabang</Th>
            <Th>Dibuat Oleh</Th>
            <Th>Dibuat Pada</Th>
            <Th>Progress</Th>
            {/* FL: missing count; IA: + confidence score */}
            <Th>Selisih</Th>
            <Th>Confidence</Th>
            <Th>Status</Th>
            {/* IA extra column */}
            {isIa && <Th>Anomali</Th>}
            <Th>Aksi</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 font-mono text-xs text-gray-600">{row.id}</td>
              <td className="px-4 py-3 font-medium">{row.branchName}</td>
              <td className="px-4 py-3 text-gray-600">{row.createdBy}</td>
              <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                {row.createdAt.toLocaleString("id-ID", {
                  day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                })}
              </td>
              <td className="px-4 py-3">
                <ScanProgressCell
                  scannedCount={parseInt(row.scanProgress)}
                  expectedCount={parseInt(row.scanProgress.split("/")[1] ?? "0")}
                  completionPercentage={row.completionPercentage}
                />
              </td>
              {/* Selisih — simple missing count for FL, same for IA */}
              <td className="px-4 py-3">
                {row.missingCount !== undefined ? (
                  row.missingCount === 0 ? (
                    <span className="text-xs text-green-600 font-medium">Lengkap</span>
                  ) : (
                    <span className="text-xs text-red-600 font-semibold">{row.missingCount} SBG</span>
                  )
                ) : (
                  <span className="text-xs text-gray-400">—</span>
                )}
              </td>
              {/* Confidence — role-aware (AC-CONFIDENCE-002) */}
              <td className="px-4 py-3">
                <ConfidenceCell score={row.confidenceScore} viewerRole={viewerRole} />
              </td>
              <td className="px-4 py-3">
                <SoStatusBadge mismatchFlag={row.mismatchFlag} scanFlag={row.scanFlag} soStatus={row.status} />
              </td>
              {/* IA-only anomaly indicator */}
              {isIa && (
                <td className="px-4 py-3">
                  {row.scanFlag === "confidence_rendah" || row.mismatchFlag === "tidak_sesuai" ? (
                    <span className="text-xs text-red-600 font-medium">Perlu Review</span>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>
              )}
              <td className="px-4 py-3 whitespace-nowrap">
                {row.status === "draft" ? (
                  <Link
                    href={`/stock-opname/scan/create?resume=${row.sessionId}`}
                    className="inline-block rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Lanjutkan
                  </Link>
                ) : (
                  // AC-LIHAT-001 — navigate to detail page
                  <Link
                    href={`/stock-opname/${row.id}`}
                    className="inline-block rounded border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Lihat
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{title}</h2>
      <span className="text-xs text-gray-400">{subtitle}</span>
    </div>
  );
}

function BlockedChip({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-md bg-white border border-red-200 px-3 py-1.5 text-xs text-red-700">
      <span>🚫</span>
      <span className="font-medium">{label}</span>
      <span className="text-red-400">— Dinonaktifkan</span>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 whitespace-nowrap">{children}</th>;
}

function TabLink({ label, active = false }: { label: string; active?: boolean }) {
  return (
    <button
      className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
        active ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
      }`}
    >
      {label}
    </button>
  );
}
