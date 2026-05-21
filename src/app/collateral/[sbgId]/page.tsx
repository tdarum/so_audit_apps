/**
 * /collateral/[sbgId] — Collateral Lifecycle Timeline (AC-IA-TIMELINE-001)
 *
 * Displays full chronological lifecycle:
 *   loan_created → transfer_to_hub → so_verified/so_missing →
 *   ia_verified/ia_finding → offload + last known location
 */

import Link from "next/link";
import type { CollateralTimelineEvent, CollateralEventType } from "@/types/stock-opname";
import { TIMELINE_LABELS } from "@/services/investigation.service";

// ─── Collateral header info (separate from timeline events) ──────────────────

interface CollateralHeader {
  sbgId: string;
  customerName: string;
  category: string;
  description: string;
  loanAmount: number;
  loanDate: Date;
  currentBranchName: string;
  currentStatus: "active" | "redeemed" | "offloaded" | "transferred_out" | "missing";
  lastKnownLocation: string;
  lastKnownAt: Date;
  lastKnownBy: string;
}

// ─── Mock data — replace with real DB fetch ───────────────────────────────────

function getMockCollateral(sbgId: string): CollateralHeader {
  return {
    sbgId,
    customerName: "Budi Santoso",
    category: "Handphone",
    description: "Samsung Galaxy S23 Ultra 256GB Black",
    loanAmount: 4_500_000,
    loanDate: new Date("2026-01-10T09:15:00"),
    currentBranchName: "Klender",
    currentStatus: "active",
    lastKnownLocation: "Klender — Rak B-03",
    lastKnownAt: new Date("2026-05-10T10:30:00"),
    lastKnownBy: "FL-Dewi",
  };
}

function getMockTimeline(sbgId: string): CollateralTimelineEvent[] {
  return [
    // ── Loan creation ──────────────────────────────────────────────────────
    {
      id: "e1",
      sbgId,
      eventType: "loan_created",
      description: "Pinjaman gadai dibuat atas nama Budi Santoso. Nilai pinjaman Rp 4.500.000.",
      branchId: "branch-1",
      branchName: "Fatmawati",
      performedBy: "FL-Andi",
      occurredAt: new Date("2026-01-10T09:15:00"),
      referenceId: "LN-8801",
      metadata: { loanAmount: "4500000", customerKtp: "••••••••••••••••" },
    },
    // ── SO Opening verified ────────────────────────────────────────────────
    {
      id: "e2",
      sbgId,
      eventType: "so_verified",
      description: "Terverifikasi pada Stock Opname Opening. Kondisi barang sesuai catatan.",
      branchId: "branch-1",
      branchName: "Fatmawati",
      performedBy: "FL-Andi",
      occurredAt: new Date("2026-02-01T08:42:00"),
      referenceId: "SO-SCAN-4421",
      metadata: { windowType: "opening", confidenceScore: "95" },
    },
    // ── SO Closing verified ────────────────────────────────────────────────
    {
      id: "e3",
      sbgId,
      eventType: "so_verified",
      description: "Terverifikasi pada Stock Opname Closing.",
      branchId: "branch-1",
      branchName: "Fatmawati",
      performedBy: "FL-Rina",
      occurredAt: new Date("2026-02-01T20:05:00"),
      referenceId: "SO-SCAN-4422",
      metadata: { windowType: "closing", confidenceScore: "91" },
    },
    // ── Transfer to hub ────────────────────────────────────────────────────
    {
      id: "e4",
      sbgId,
      eventType: "transfer_to_hub",
      description: "Barang dikirim ke Hub Pusat untuk proses selanjutnya.",
      branchId: "branch-2",
      branchName: "Hub Pusat",
      performedBy: "AM-Rini",
      occurredAt: new Date("2026-02-14T11:00:00"),
      referenceId: "TRF-0291",
      metadata: { fromBranch: "Fatmawati", toHub: "Hub Pusat", rack: "H-07" },
    },
    // ── SO missing ────────────────────────────────────────────────────────
    {
      id: "e5",
      sbgId,
      eventType: "so_missing",
      description: "Tidak ditemukan saat Stock Opname Closing. Rak B-03 kosong.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "FL-Dewi",
      occurredAt: new Date("2026-03-01T22:58:00"),
      referenceId: "SO-SCAN-4890",
      metadata: { windowType: "closing", rack: "B-03" },
    },
    // ── Discrepancy / investigation opened ────────────────────────────────
    {
      id: "e6",
      sbgId,
      eventType: "discrepancy_opened",
      description: "Investigasi IA dibuka akibat SO missing pada Closing 1 Maret 2026.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "IA-Ahmad",
      occurredAt: new Date("2026-03-03T10:00:00"),
      referenceId: "IA-SMP-7001",
    },
    // ── IA sampling verification ──────────────────────────────────────────
    {
      id: "e7",
      sbgId,
      eventType: "ia_verified",
      description: "Ditemukan dan diverifikasi pada audit sampling IA. Barang ada di Rak C-01.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "IA-Ahmad",
      occurredAt: new Date("2026-03-05T14:20:00"),
      referenceId: "IA-SMP-7001",
      metadata: { rack: "C-01", condition: "good" },
    },
    // ── IA finding ────────────────────────────────────────────────────────
    {
      id: "e8",
      sbgId,
      eventType: "ia_finding",
      description: "Temuan IA: kondisi fisik layar retak, tidak sesuai kondisi gadai awal.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "IA-Ahmad",
      occurredAt: new Date("2026-03-05T14:35:00"),
      referenceId: "FIND-IA-0084",
      metadata: { severity: "medium", findingType: "damaged" },
    },
    // ── Discrepancy resolved ──────────────────────────────────────────────
    {
      id: "e9",
      sbgId,
      eventType: "discrepancy_resolved",
      description: "Investigasi ditutup. Barang ditemukan, kondisi terdokumentasi dan dilaporkan ke manajemen.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "IA-Manager-Sri",
      occurredAt: new Date("2026-03-10T09:00:00"),
      referenceId: "IA-SMP-7001",
    },
    // ── Latest SO verified ────────────────────────────────────────────────
    {
      id: "e10",
      sbgId,
      eventType: "so_verified",
      description: "Terverifikasi pada Stock Opname Opening pasca-investigasi. Posisi rak diperbarui.",
      branchId: "branch-2",
      branchName: "Klender",
      performedBy: "FL-Dewi",
      occurredAt: new Date("2026-05-10T10:30:00"),
      referenceId: "SO-SCAN-5201",
      metadata: { windowType: "opening", rack: "B-03", confidenceScore: "98" },
    },
  ];
}

// ─── Visual config ────────────────────────────────────────────────────────────

const EVENT_DOT_COLOR: Record<CollateralEventType, string> = {
  loan_created: "bg-green-500",
  transfer_to_hub: "bg-blue-500",
  so_verified: "bg-green-500",
  so_missing: "bg-red-500",
  ia_verified: "bg-purple-500",
  ia_finding: "bg-orange-500",
  offload: "bg-gray-400",
  discrepancy_opened: "bg-red-600",
  discrepancy_resolved: "bg-green-600",
  approval: "bg-blue-400",
};

const EVENT_CARD_COLOR: Record<CollateralEventType, string> = {
  loan_created: "border-green-200 bg-green-50",
  transfer_to_hub: "border-blue-200 bg-blue-50",
  so_verified: "border-green-200 bg-green-50",
  so_missing: "border-red-200 bg-red-50",
  ia_verified: "border-purple-200 bg-purple-50",
  ia_finding: "border-orange-200 bg-orange-50",
  offload: "border-gray-200 bg-gray-50",
  discrepancy_opened: "border-red-300 bg-red-50",
  discrepancy_resolved: "border-green-200 bg-green-50",
  approval: "border-blue-200 bg-blue-50",
};

const EVENT_LABEL_COLOR: Record<CollateralEventType, string> = {
  loan_created: "bg-green-100 text-green-700",
  transfer_to_hub: "bg-blue-100 text-blue-700",
  so_verified: "bg-green-100 text-green-700",
  so_missing: "bg-red-100 text-red-700",
  ia_verified: "bg-purple-100 text-purple-700",
  ia_finding: "bg-orange-100 text-orange-700",
  offload: "bg-gray-100 text-gray-600",
  discrepancy_opened: "bg-red-100 text-red-800",
  discrepancy_resolved: "bg-green-100 text-green-700",
  approval: "bg-blue-100 text-blue-700",
};

const CURRENT_STATUS_CONFIG: Record<CollateralHeader["currentStatus"], { label: string; color: string }> = {
  active: { label: "Aktif", color: "bg-green-100 text-green-700" },
  redeemed: { label: "Ditebus", color: "bg-gray-100 text-gray-600" },
  offloaded: { label: "Di-offload", color: "bg-blue-100 text-blue-700" },
  transferred_out: { label: "Transfer ke Hub", color: "bg-yellow-100 text-yellow-700" },
  missing: { label: "Tidak Ditemukan", color: "bg-red-100 text-red-700" },
};

// ─── Group labels — used in section dividers ──────────────────────────────────

type EventGroup = "loan" | "so" | "ia" | "offload" | "other";

function getEventGroup(type: CollateralEventType): EventGroup {
  if (type === "loan_created") return "loan";
  if (type === "so_verified" || type === "so_missing") return "so";
  if (type === "ia_verified" || type === "ia_finding" || type === "discrepancy_opened" || type === "discrepancy_resolved") return "ia";
  if (type === "offload") return "offload";
  return "other";
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface PageProps {
  params: Promise<{ sbgId: string }>;
}

export default async function CollateralTimelinePage({ params }: PageProps) {
  const { sbgId } = await params;
  const collateral = getMockCollateral(sbgId);
  const timeline = getMockTimeline(sbgId).sort(
    (a, b) => a.occurredAt.getTime() - b.occurredAt.getTime()
  );

  const statusCfg = CURRENT_STATUS_CONFIG[collateral.currentStatus];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/ia-audit" className="hover:text-gray-600">Audit IA</Link>
        <span>/</span>
        <span className="text-gray-700">Timeline Jaminan</span>
        <span>/</span>
        <span className="font-mono text-gray-700">{sbgId}</span>
      </nav>

      {/* ── Collateral header card ─────────────────────────────────────────── */}
      <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-lg font-semibold text-gray-900 font-mono">{collateral.sbgId}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusCfg.color}`}>
                {statusCfg.label}
              </span>
            </div>
            <p className="text-sm text-gray-700">{collateral.description}</p>
            <p className="text-xs text-gray-400 mt-0.5">{collateral.category}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm border-t pt-4">
          <HeaderField label="Nasabah" value={collateral.customerName} />
          <HeaderField label="Nilai Pinjaman" value={`Rp ${collateral.loanAmount.toLocaleString("id-ID")}`} />
          <HeaderField label="Tanggal Pinjaman" value={collateral.loanDate.toLocaleDateString("id-ID")} />
          <HeaderField label="Cabang Saat Ini" value={collateral.currentBranchName} />
        </div>

        {/* AC-IA-TIMELINE-001 — Last known location */}
        <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3">
          <p className="text-xs font-semibold text-blue-700 mb-1">Lokasi Terakhir Diketahui</p>
          <p className="text-sm font-medium text-blue-900">{collateral.lastKnownLocation}</p>
          <p className="text-xs text-blue-600 mt-0.5">
            {collateral.lastKnownAt.toLocaleString("id-ID", {
              day: "2-digit", month: "short", year: "numeric",
              hour: "2-digit", minute: "2-digit",
            })} · oleh {collateral.lastKnownBy}
          </p>
        </div>
      </div>

      {/* ── Timeline ──────────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-semibold text-gray-900 mb-4">
          Riwayat Lengkap
          <span className="ml-2 text-xs font-normal text-gray-400">({timeline.length} kejadian)</span>
        </h2>

        <div className="relative pl-6">
          {/* Vertical connector line */}
          <div className="absolute left-2.5 top-3 bottom-3 w-px bg-gray-200" />

          <div className="space-y-3">
            {timeline.map((event, idx) => {
              const prevGroup = idx > 0 ? getEventGroup(timeline[idx - 1].eventType) : null;
              const thisGroup = getEventGroup(event.eventType);
              const showDivider = idx > 0 && prevGroup !== thisGroup;

              return (
                <div key={event.id}>
                  {/* Group section divider */}
                  {showDivider && (
                    <div className="relative my-4 flex items-center gap-2">
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>
                  )}

                  <div className="relative">
                    {/* Timeline dot */}
                    <div
                      className={`absolute -left-4 top-3.5 h-3 w-3 rounded-full border-2 border-white shadow-sm ${EVENT_DOT_COLOR[event.eventType]}`}
                    />

                    {/* Event card */}
                    <div className={`rounded-lg border p-4 ${EVENT_CARD_COLOR[event.eventType]}`}>
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 min-w-0">
                          <span
                            className={`mt-0.5 flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${EVENT_LABEL_COLOR[event.eventType]}`}
                          >
                            {TIMELINE_LABELS[event.eventType]}
                          </span>
                        </div>
                        <time className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                          {event.occurredAt.toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>

                      {/* Description */}
                      <p className="mt-2 text-sm text-gray-800">{event.description}</p>

                      {/* Meta row: branch + performer + reference */}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span>📍 {event.branchName}</span>
                        <span>👤 {event.performedBy}</span>
                        {event.referenceId && (
                          <span className="font-mono text-gray-400">#{event.referenceId}</span>
                        )}
                      </div>

                      {/* Metadata tags — render significant keys */}
                      {event.metadata && Object.keys(event.metadata).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {event.metadata.windowType && (
                            <MetaTag
                              label={event.metadata.windowType === "opening" ? "Opening SO" : "Closing SO"}
                            />
                          )}
                          {event.metadata.confidenceScore && (
                            <MetaTag label={`Confidence: ${event.metadata.confidenceScore}`} />
                          )}
                          {event.metadata.rack && (
                            <MetaTag label={`Rak: ${event.metadata.rack}`} />
                          )}
                          {event.metadata.severity && (
                            <MetaTag
                              label={`Severity: ${event.metadata.severity}`}
                              highlight={event.metadata.severity === "high" || event.metadata.severity === "critical"}
                            />
                          )}
                          {event.metadata.fromBranch && event.metadata.toHub && (
                            <MetaTag label={`${event.metadata.fromBranch} → ${event.metadata.toHub}`} />
                          )}
                          {event.metadata.condition && (
                            <MetaTag label={`Kondisi: ${event.metadata.condition}`} />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Terminal dot — "now" */}
            <div className="relative pl-0">
              <div className="absolute -left-4 top-2 h-3 w-3 rounded-full border-2 border-white bg-gray-300 shadow-sm" />
              <p className="text-xs text-gray-400 pt-1">Sekarang</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Summary by section ────────────────────────────────────────────── */}
      <TimelineSummary timeline={timeline} />
    </div>
  );
}

// ─── Summary section counts ───────────────────────────────────────────────────

function TimelineSummary({ timeline }: { timeline: CollateralTimelineEvent[] }) {
  const soVerified = timeline.filter((e) => e.eventType === "so_verified").length;
  const soMissing = timeline.filter((e) => e.eventType === "so_missing").length;
  const iaVerified = timeline.filter((e) => e.eventType === "ia_verified").length;
  const iaFindings = timeline.filter((e) => e.eventType === "ia_finding").length;
  const transfers = timeline.filter((e) => e.eventType === "transfer_to_hub").length;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-3">Ringkasan Riwayat</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <SummaryChip label="SO Terverifikasi" count={soVerified} color="green" />
        <SummaryChip label="SO Tidak Ditemukan" count={soMissing} color={soMissing > 0 ? "red" : "default"} />
        <SummaryChip label="IA Terverifikasi" count={iaVerified} color="purple" />
        <SummaryChip label="Temuan IA" count={iaFindings} color={iaFindings > 0 ? "orange" : "default"} />
        <SummaryChip label="Transfer ke Hub" count={transfers} color="blue" />
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeaderField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  );
}

function MetaTag({ label, highlight = false }: { label: string; highlight?: boolean }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
        highlight ? "bg-red-100 text-red-700" : "bg-white/60 text-gray-500 border border-gray-200"
      }`}
    >
      {label}
    </span>
  );
}

function SummaryChip({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: "green" | "red" | "orange" | "blue" | "purple" | "default";
}) {
  const colorMap = {
    green: "text-green-600",
    red: "text-red-600",
    orange: "text-orange-500",
    blue: "text-blue-600",
    purple: "text-purple-600",
    default: "text-gray-500",
  };
  return (
    <div className="rounded-md border border-gray-100 bg-gray-50 px-3 py-2.5 text-center">
      <p className={`text-xl font-bold ${colorMap[color]}`}>{count}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
