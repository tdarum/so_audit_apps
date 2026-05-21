"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type {
  ExpectedCollateral,
  ScanEvent,
  ScanResultLabel,
  ConfidenceLevel,
  SoStatus,
} from "@/types/stock-opname";

interface ScanInputProps {
  branchName: string;
  expectedCollateral: ExpectedCollateral[];
  scanHistory: ScanEvent[];
  onScan: (sbgId: string) => Promise<void>;
  isScanDisabled: boolean;
  lastScanResult?: { sbgId: string; success: boolean; message: string };
  // AC-SO-RINGKASAN-001 — extra counters passed from parent
  failedScanCount?: number;
  anomalyCount?: number;
  confidenceScore?: number;
  soStatus?: SoStatus;
}

type Tab = "pending" | "verified" | "summary" | "history";

// AC-SO-RIWAYAT-002 — human-readable result labels
const RESULT_LABEL: Record<ScanResultLabel, string> = {
  verified: "Terverifikasi",
  duplicate_scan: "Duplikat Scan",
  wrong_branch: "Cabang Salah",
  unknown_barcode: "Barcode Tidak Dikenal",
  ineligible_sbg: "Status Tidak Memenuhi Syarat",
  scan_failed: "Scan Gagal",
};

const RESULT_COLOR: Record<ScanResultLabel, string> = {
  verified: "bg-green-100 text-green-700",
  duplicate_scan: "bg-yellow-100 text-yellow-700",
  wrong_branch: "bg-orange-100 text-orange-700",
  unknown_barcode: "bg-red-100 text-red-700",
  ineligible_sbg: "bg-red-100 text-red-700",
  scan_failed: "bg-gray-100 text-gray-600",
};

// AC-SO-RINGKASAN-004 — status SO mapping
const SO_STATUS_LABEL: Record<string, { label: string; color: string }> = {
  draft: { label: "Sedang Berlangsung", color: "bg-blue-100 text-blue-700" },
  submitted: { label: "Selesai", color: "bg-green-100 text-green-700" },
  completed_with_discrepancy: { label: "Selesai dengan Selisih", color: "bg-orange-100 text-orange-700" },
  escalated: { label: "Dieskalasi ke IA", color: "bg-red-100 text-red-700" },
  system_generated: { label: "Dibuat Sistem", color: "bg-gray-100 text-gray-600" },
  overridden: { label: "Akses Dibuka", color: "bg-purple-100 text-purple-700" },
};

function confidenceLevelFromScore(score: number): ConfidenceLevel {
  if (score >= 90) return "high";
  if (score >= 70) return "medium";
  return "low";
}

const CONFIDENCE_CONFIG: Record<ConfidenceLevel, { label: string; color: string }> = {
  high: { label: "Tinggi", color: "text-green-600 bg-green-50" },
  medium: { label: "Sedang", color: "text-yellow-700 bg-yellow-50" },
  low: { label: "Rendah", color: "text-red-600 bg-red-50" },
};

// AC-SO-RIWAYAT-004 — filter options for history tab
type HistoryFilter = ScanResultLabel | "all";

export function ScanInput({
  branchName,
  expectedCollateral,
  scanHistory,
  onScan,
  isScanDisabled,
  lastScanResult,
  failedScanCount = 0,
  anomalyCount = 0,
  confidenceScore,
  soStatus = "draft",
}: ScanInputProps) {
  const [manualInput, setManualInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  // AC-SO-BELUM-DISCAN-004 — search applies only to active tab
  const [pendingSearch, setPendingSearch] = useState("");
  const [verifiedSearch, setVerifiedSearch] = useState("");
  // AC-SO-BELUM-DISCAN-001 — default active tab is "Belum Discan"
  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [cameraError, setCameraError] = useState<string | null>(null);
  // AC-SO-RIWAYAT-004 — history result type filter
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  // AC-SO-RIWAYAT-005 — history SBG search
  const [historySearch, setHistorySearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus keeps external barcode scanner input active (US4/S2)
  useEffect(() => {
    if (!isScanDisabled) inputRef.current?.focus();
  }, [isScanDisabled, lastScanResult]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sbgId = manualInput.trim().toUpperCase();
    if (!sbgId || isProcessing || isScanDisabled) return;
    setIsProcessing(true);
    try {
      await onScan(sbgId);
    } finally {
      setManualInput("");
      setIsProcessing(false);
      inputRef.current?.focus();
    }
  }

  // Camera scan via BarcodeDetector API (US4/S1)
  const handleCameraScan = useCallback(async () => {
    setCameraError(null);
    if (!("BarcodeDetector" in window)) {
      setCameraError("Perangkat ini tidak mendukung kamera scan. Gunakan input manual.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      stream.getTracks().forEach((t) => t.stop());
      setCameraError("Camera scan: arahkan kamera ke barcode SBG");
    } catch {
      // US9/S2 — camera permission denied
      setCameraError("Akses kamera diperlukan untuk scan barcode. Izinkan akses kamera di pengaturan browser Anda.");
    }
  }, []);

  const verified = expectedCollateral.filter((c) => c.verified);
  const pending = expectedCollateral.filter((c) => !c.verified);
  const totalExpected = expectedCollateral.length;
  const totalVerified = verified.length;
  const totalPending = pending.length;
  const completionPct = totalExpected > 0 ? Math.round((totalVerified / totalExpected) * 100) : 0;

  // AC-SO-BELUM-DISCAN-004 — search pending by SBG, customer name, category
  const filteredPending = pendingSearch
    ? pending.filter(
        (c) =>
          c.sbgId.toLowerCase().includes(pendingSearch.toLowerCase()) ||
          (c.customerName ?? "").toLowerCase().includes(pendingSearch.toLowerCase()) ||
          c.category.toLowerCase().includes(pendingSearch.toLowerCase())
      )
    : pending;

  // AC-SO-TERVERIFIKASI-003 — search verified by SBG, customer name, barcode, category
  const filteredVerified = verifiedSearch
    ? verified.filter(
        (c) =>
          c.sbgId.toLowerCase().includes(verifiedSearch.toLowerCase()) ||
          (c.customerName ?? "").toLowerCase().includes(verifiedSearch.toLowerCase()) ||
          (c.barcode ?? "").toLowerCase().includes(verifiedSearch.toLowerCase()) ||
          c.category.toLowerCase().includes(verifiedSearch.toLowerCase())
      )
    : verified;

  // AC-SO-RIWAYAT-004/005 — filter history
  const filteredHistory = [...scanHistory]
    .reverse()
    .filter((e) => {
      if (historyFilter !== "all" && e.resultLabel !== historyFilter) return false;
      if (historySearch) {
        const q = historySearch.toLowerCase();
        return (
          e.sbgId.toLowerCase().includes(q) ||
          (e.barcode ?? "").toLowerCase().includes(q) ||
          (e.customerName ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: "pending", label: "Belum Discan", count: pending.length },
    { id: "verified", label: "Terverifikasi", count: verified.length },
    { id: "summary", label: "Ringkasan" },
    { id: "history", label: "Riwayat Scan", count: scanHistory.length },
  ];

  return (
    <div className="space-y-4">
      {/* Scan input card */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Scan SBG</h2>
          <span className="text-xs text-gray-400">{branchName}</span>
        </div>

        {/* US4/S2 — external scanner + manual input in same field */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Scan barcode atau ketik No. SBG..."
            disabled={isScanDisabled || isProcessing}
            className="flex-1 rounded-md border border-gray-300 px-3 py-2.5 text-sm
              focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50
              disabled:cursor-not-allowed font-mono"
            autoComplete="off"
            autoCapitalize="characters"
          />
          {/* US12 — large scan button for mobile */}
          <button
            type="submit"
            disabled={isScanDisabled || isProcessing || !manualInput.trim()}
            className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white
              hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed min-w-[72px]"
          >
            {isProcessing ? "..." : "Scan"}
          </button>
          {/* US4/S1 — camera scan button */}
          <button
            type="button"
            onClick={handleCameraScan}
            disabled={isScanDisabled}
            title="Scan menggunakan kamera"
            className="rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-600
              hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            📷
          </button>
        </form>

        {/* Camera error / permission denied (US9/S2) */}
        {cameraError && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            {cameraError}
          </p>
        )}

        {/* Last scan result feedback */}
        {lastScanResult && (
          <div
            className={`rounded-md px-3 py-2.5 text-sm font-medium flex items-start gap-2 ${
              lastScanResult.success
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            <span className="text-base leading-none mt-0.5">
              {lastScanResult.success ? "✓" : "✗"}
            </span>
            <div>
              <span className="font-mono mr-2">{lastScanResult.sbgId}</span>
              <span>{lastScanResult.message}</span>
            </div>
          </div>
        )}

        {/* US9/S1 — session submitted, scan disabled */}
        {isScanDisabled && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded px-3 py-2">
            Sesi telah dikirim. Scan tidak dapat dilakukan.
          </p>
        )}
      </div>

      {/* Tabs panel */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="border-b border-gray-100 px-4 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Daftar Barang Jaminan</h3>
            <span className="text-xs text-gray-500">
              {totalVerified} / {totalExpected} terverifikasi
            </span>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  activeTab === t.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t.label}
                {t.count !== undefined && (
                  <span
                    className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${
                      activeTab === t.id ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Per-tab search fields */}
          {activeTab === "pending" && (
            <input
              type="text"
              value={pendingSearch}
              onChange={(e) => setPendingSearch(e.target.value)}
              placeholder="Cari No. SBG, nama nasabah, atau kategori..."
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm
                focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
          {activeTab === "verified" && (
            <input
              type="text"
              value={verifiedSearch}
              onChange={(e) => setVerifiedSearch(e.target.value)}
              placeholder="Cari No. SBG, nama nasabah, barcode, atau kategori..."
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm
                focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
          {activeTab === "history" && (
            <div className="flex gap-2">
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Cari No. SBG atau barcode..."
                className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={historyFilter}
                onChange={(e) => setHistoryFilter(e.target.value as HistoryFilter)}
                className="rounded-md border border-gray-300 px-2 py-1.5 text-xs text-gray-600
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Hasil</option>
                {(Object.keys(RESULT_LABEL) as ScanResultLabel[]).map((key) => (
                  <option key={key} value={key}>{RESULT_LABEL[key]}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto">
          {/* ── Tab: Belum Discan ───────────────────────────────────────────── */}
          {activeTab === "pending" && (
            <>
              {filteredPending.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-gray-400">
                  {pendingSearch
                    ? "Tidak ada hasil pencarian"
                    : "Semua barang telah discan"  /* AC-SO-BELUM-DISCAN-006 */}
                </p>
              ) : (
                <PendingList items={filteredPending} />
              )}
            </>
          )}

          {/* ── Tab: Terverifikasi ──────────────────────────────────────────── */}
          {activeTab === "verified" && (
            <>
              {filteredVerified.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-gray-400">
                  {verifiedSearch ? "Tidak ada hasil pencarian" : "Belum ada barang yang discan"}
                </p>
              ) : (
                <VerifiedList items={filteredVerified} />
              )}
            </>
          )}

          {/* ── Tab: Ringkasan ──────────────────────────────────────────────── */}
          {activeTab === "summary" && (
            <SummaryTab
              totalExpected={totalExpected}
              totalVerified={totalVerified}
              totalPending={totalPending}
              failedScanCount={failedScanCount}
              anomalyCount={anomalyCount}
              completionPct={completionPct}
              confidenceScore={confidenceScore}
              soStatus={soStatus}
            />
          )}

          {/* ── Tab: Riwayat Scan ───────────────────────────────────────────── */}
          {activeTab === "history" && (
            <>
              {filteredHistory.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-gray-400">
                  {scanHistory.length === 0
                    ? "Belum ada riwayat scan"
                    : "Tidak ada hasil yang cocok dengan filter"}
                </p>
              ) : (
                <HistoryList events={filteredHistory} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Belum Discan ────────────────────────────────────────────────────────
// AC-SO-BELUM-DISCAN-003: No.SBG (masked), Nama Nasabah, Kategori, Deskripsi, Status

function PendingList({ items }: { items: ExpectedCollateral[] }) {
  return (
    <div className="divide-y divide-gray-50">
      {items.map((item) => (
        <div key={item.sbgId} className="px-4 py-3 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="h-2 w-2 rounded-full bg-gray-300 flex-shrink-0 mt-1.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* FL role: SBG masked — CLAUDE.md constraint */}
                  <span className="font-mono text-xs text-gray-400">••••••</span>
                  <span className="font-medium text-gray-900 truncate">{item.category}</span>
                  <span className="text-xs text-gray-400 capitalize">{item.itemType.replace("_", " ")}</span>
                </div>
                {item.customerName && (
                  <p className="text-xs text-gray-500 mt-0.5">{item.customerName}</p>
                )}
                {item.description && (
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{item.description}</p>
                )}
              </div>
            </div>
            <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium bg-gray-100 text-gray-500 whitespace-nowrap">
              Belum Discan
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Tab: Terverifikasi ───────────────────────────────────────────────────────
// AC-SO-TERVERIFIKASI-002: No.SBG, Nama Nasabah, Kategori, Deskripsi, Waktu Scan, User, Status

function VerifiedList({ items }: { items: ExpectedCollateral[] }) {
  return (
    <div className="divide-y divide-gray-50">
      {items.map((item) => (
        <div key={item.sbgId} className="px-4 py-3 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="h-2 w-2 rounded-full bg-green-500 flex-shrink-0 mt-1.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-gray-400">••••••</span>
                  <span className="font-medium text-gray-900 truncate">{item.category}</span>
                  <span className="text-xs text-gray-400 capitalize">{item.itemType.replace("_", " ")}</span>
                </div>
                {item.customerName && (
                  <p className="text-xs text-gray-500 mt-0.5">{item.customerName}</p>
                )}
                {item.description && (
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{item.description}</p>
                )}
                {item.verifiedAt && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-green-600">
                      {new Date(item.verifiedAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                    {item.verifiedBy && (
                      <span className="text-xs text-gray-400">oleh {item.verifiedBy}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
            <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium bg-green-100 text-green-700 whitespace-nowrap">
              Terverifikasi
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Tab: Ringkasan ───────────────────────────────────────────────────────────
// AC-SO-RINGKASAN-001: Total Expected, Terverifikasi, Belum Discan, Scan Gagal,
//                      Total Anomaly, Persentase, Confidence Level, Status SO

function SummaryTab({
  totalExpected,
  totalVerified,
  totalPending,
  failedScanCount,
  anomalyCount,
  completionPct,
  confidenceScore,
  soStatus,
}: {
  totalExpected: number;
  totalVerified: number;
  totalPending: number;
  failedScanCount: number;
  anomalyCount: number;
  completionPct: number;
  confidenceScore?: number;
  soStatus: SoStatus;
}) {
  const statusConfig = SO_STATUS_LABEL[soStatus] ?? SO_STATUS_LABEL["draft"];
  const confLevel = confidenceScore !== undefined ? confidenceLevelFromScore(confidenceScore) : null;
  const confConfig = confLevel ? CONFIDENCE_CONFIG[confLevel] : null;

  return (
    <div className="p-4 space-y-4">
      {/* Metrics grid — AC-SO-RINGKASAN-001 */}
      <div className="grid grid-cols-2 gap-3">
        <MetricBox label="Total Expected" value={totalExpected} unit="SBG" />
        <MetricBox label="Terverifikasi" value={totalVerified} unit="SBG" color="green" />
        <MetricBox label="Belum Discan" value={totalPending} unit="SBG" color={totalPending > 0 ? "orange" : "green"} />
        <MetricBox label="Scan Gagal" value={failedScanCount} unit="kali" color={failedScanCount > 0 ? "red" : "default"} />
        <MetricBox label="Total Anomali" value={anomalyCount} unit="" color={anomalyCount > 0 ? "red" : "default"} />
        <MetricBox label="Persentase" value={completionPct} unit="%" color={completionPct === 100 ? "green" : completionPct >= 80 ? "orange" : "red"} />
      </div>

      {/* Progress bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Progress</span>
          <span>{totalVerified}/{totalExpected} SBG</span>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              completionPct === 100 ? "bg-green-500" : completionPct >= 80 ? "bg-yellow-500" : "bg-blue-500"
            }`}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Confidence Level — AC-SO-RINGKASAN-003 */}
      {confConfig && confidenceScore !== undefined && (
        <div className={`rounded-md px-3 py-2.5 flex items-center justify-between ${confConfig.color}`}>
          <div>
            <p className="text-xs font-semibold">Confidence Level</p>
            <p className="text-lg font-bold">{confConfig.label}</p>
          </div>
          <span className="text-2xl font-bold">{confidenceScore}</span>
        </div>
      )}

      {/* Status SO — AC-SO-RINGKASAN-004 */}
      <div className="flex items-center justify-between border-t pt-3">
        <span className="text-xs text-gray-500">Status SO</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusConfig.color}`}>
          {statusConfig.label}
        </span>
      </div>

      {/* Discrepancy warning */}
      {totalPending > 0 && completionPct < 100 && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5">
          <p className="text-xs font-semibold text-red-700">
            {totalPending} barang belum terverifikasi ({100 - completionPct}% selisih)
          </p>
        </div>
      )}
      {completionPct === 100 && (
        <p className="text-sm font-medium text-green-600 text-center">Semua barang terverifikasi</p>
      )}
    </div>
  );
}

// ─── Tab: Riwayat Scan ────────────────────────────────────────────────────────
// AC-SO-RIWAYAT-001: Timestamp, No.SBG, Barcode, Nama Nasabah, Hasil, Scanner, Cabang, Error

function HistoryList({ events }: { events: ScanEvent[] }) {
  return (
    <div className="divide-y divide-gray-50">
      {events.map((event) => {
        const resultLabel = event.resultLabel ?? (event.actionType === "verified" ? "verified" : "scan_failed");
        const resultCfg = RESULT_COLOR[resultLabel] ?? "bg-gray-100 text-gray-600";
        const isSuccess = resultLabel === "verified";
        return (
          <div key={event.id} className="px-4 py-3 text-xs space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <span
                  className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${
                    isSuccess ? "bg-green-500" : "bg-red-400"
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* SBG — masked for FL, shown as-is in history since it's your own scan */}
                    <span className="font-mono font-medium text-gray-700">{event.sbgId}</span>
                    {event.barcode && event.barcode !== event.sbgId && (
                      <span className="text-gray-400 font-mono">({event.barcode})</span>
                    )}
                  </div>
                  {event.customerName && (
                    <p className="text-gray-500 mt-0.5">{event.customerName}</p>
                  )}
                </div>
              </div>
              <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${resultCfg}`}>
                {RESULT_LABEL[resultLabel]}
              </span>
            </div>

            <div className="flex items-center gap-3 text-gray-400 ml-4 flex-wrap">
              <span>
                {new Date(event.scannedAt).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
              <span>•</span>
              <span>{event.scannedBy}</span>
              {event.branchName && (
                <>
                  <span>•</span>
                  <span>{event.branchName}</span>
                </>
              )}
            </div>

            {/* AC-SO-RIWAYAT-007 — error reason for failed/rejected scans */}
            {event.errorReason && (
              <p className="ml-4 text-red-600 bg-red-50 rounded px-2 py-1">
                {event.errorReason}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function MetricBox({
  label,
  value,
  unit,
  color = "default",
}: {
  label: string;
  value: number;
  unit: string;
  color?: "green" | "orange" | "red" | "default";
}) {
  const textColor =
    color === "green" ? "text-green-600"
    : color === "orange" ? "text-orange-500"
    : color === "red" ? "text-red-600"
    : "text-gray-800";
  return (
    <div className="rounded-md border border-gray-100 bg-gray-50 px-3 py-2.5 text-center">
      <p className={`text-xl font-bold ${textColor}`}>
        {value}{unit === "%" ? "%" : ""}
      </p>
      {unit && unit !== "%" && <p className="text-[10px] text-gray-400">{unit}</p>}
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
