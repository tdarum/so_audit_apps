"use client";

/**
 * /stock-opname/scan/create
 * Scan-based SO create/resume page — two-panel layout:
 *   Left:  ScanInput (scan interface + collateral list tabs)
 *   Right: ScanProgressPanel (SO info + submit)
 *
 * ?type=opening|closing — pre-selects window type from list page buttons
 * ?resume=<sessionId>   — future: load existing draft session
 */

import { useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ScanInput } from "@/components/stock-opname/ScanInput";
import { ScanProgressPanel } from "@/components/stock-opname/ScanProgressPanel";
import { SubmitConfirmationDialog } from "@/components/stock-opname/SubmitConfirmationDialog";
import type {
  CreateScanSOResponse,
  ProcessScanResponse,
  ScanSessionProgress,
  SubmissionWindow,
  ExpectedCollateral,
  ScanEvent,
  SoWindowType,
} from "@/types/stock-opname";

// useSearchParams requires Suspense boundary in Next.js App Router
export default function ScanStockOpnameCreatePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-64"><p className="text-sm text-gray-500">Memuat...</p></div>}>
      <CreatePageInner />
    </Suspense>
  );
}

function CreatePageInner() {
  const searchParams = useSearchParams();
  // ?type=opening|closing from the list page buttons; fall back to time-based detection
  const typeParam = searchParams.get("type") as SoWindowType | null;

  const [session, setSession] = useState<CreateScanSOResponse | null>(null);
  const [collateral, setCollateral] = useState<ExpectedCollateral[]>([]);
  const [scanHistory, setScanHistory] = useState<ScanEvent[]>([]);
  const [progress, setProgress] = useState<ScanSessionProgress | null>(null);
  const [window, setWindow] = useState<SubmissionWindow | null>(null);
  const [lastScanResult, setLastScanResult] = useState<{
    sbgId: string;
    success: boolean;
    message: string;
  }>();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  // AC-SO-RINGKASAN-001 — count rejected/failed scans separately
  const [failedScanCount, setFailedScanCount] = useState(0);

  // Pre-flight: default isTesting=true in dev so window gate never blocks
  const [isTesting, setIsTesting] = useState(process.env.NODE_ENV !== "production");
  const [windowType, setWindowType] = useState<SoWindowType>(
    typeParam === "opening" || typeParam === "closing" ? typeParam : detectWindowType()
  );

  const branchName = getCurrentBranchName();

  // ── US2/S1 — Create SO session ────────────────────────────────────────────
  async function createSession() {
    setIsCreating(true);
    setError(null);
    setDuplicateError(null);
    try {
      const res = await fetch("/api/stock-opname/scan/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: getCurrentBranchId(),
          windowType,
          isTesting,
        }),
      });
      if (!res.ok) {
        const body = await res.json();
        // US2/S2, AC-SO-CLOSING-003 — active SO already exists: window-specific message
        if (res.status === 409 || body.error?.includes("already exists")) {
          const label = windowType === "closing" ? "Closing" : "Opening";
          setDuplicateError(`${label} Stock Opname masih aktif. Lanjutkan sesi yang sudah ada.`);
        } else {
          setError(body.error ?? "Gagal membuat sesi stock opname");
        }
        return;
      }
      const data: CreateScanSOResponse = await res.json();
      setSession(data);
      setCollateral(data.expectedCollateral);
      setProgress({
        ...data.progress,
        deadlineAt: new Date(data.progress.deadlineAt),
      });
      setWindow({
        ...data.window,
        opensAt: new Date(data.window.opensAt),
        deadlineAt: new Date(data.window.deadlineAt),
      });
    } catch {
      setError("Koneksi gagal. Periksa jaringan dan coba lagi.");
    } finally {
      setIsCreating(false);
    }
  }

  // ── US4 — Process scan ────────────────────────────────────────────────────
  const handleScan = useCallback(
    async (sbgId: string) => {
      if (!session) return;
      try {
        const res = await fetch(
          `/api/stock-opname/scan/${session.session.sessionId}/scan`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: session.session.sessionId,
              sbgId,
              branchId: session.session.branchId,
            }),
          }
        );

        // US9/S1 — network failure
        if (!res.ok && !res.headers.get("content-type")?.includes("json")) {
          setLastScanResult({ sbgId, success: false, message: "Scan gagal, coba lagi" });
          return;
        }

        const data: ProcessScanResponse & { error?: string } = await res.json();

        if (!res.ok) {
          // Map API error messages to user-friendly Indonesian (US4 scenarios)
          const msg = mapScanError(data.error ?? "Scan ditolak");
          setLastScanResult({ sbgId, success: false, message: msg });
          // AC-SO-RINGKASAN-001 — count every rejected scan
          setFailedScanCount((n) => n + 1);
          return;
        }

        // US3/scenario — realtime update without page refresh
        setCollateral((prev) =>
          prev.map((c) => (c.sbgId === sbgId ? data.updatedCollateral : c))
        );
        setProgress({ ...data.progress, deadlineAt: new Date(data.progress.deadlineAt) });

        // US10 — append to scan history
        if (data.scanEvent) {
          setScanHistory((prev) => [...prev, data.scanEvent]);
        }

        setLastScanResult({ sbgId, success: true, message: "Berhasil diverifikasi" });
      } catch {
        // US9/S1 — unstable connection
        setLastScanResult({ sbgId, success: false, message: "Scan gagal, coba lagi" });
      }
    },
    [session]
  );

  // ── US7 — Submit SO ───────────────────────────────────────────────────────
  async function handleConfirmSubmit(reason?: string) {
    if (!session) return;
    setShowConfirmDialog(false);
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/stock-opname/scan/${session.session.sessionId}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: session.session.sessionId,
            incompleteReason: reason,
          }),
        }
      );
      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? "Gagal mengirim stock opname");
        return;
      }
      const result = await res.json();
      setProgress((prev) => (prev ? { ...prev, isSubmitted: true } : prev));
      setSession((prev) => (prev ? { ...prev, session: result.session } : prev));
    } catch {
      setError("Koneksi gagal saat mengirim. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Loading state ─────────────────────────────────────────────────────────
  if (isCreating) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <p className="text-sm text-gray-500">Memuat sesi stock opname...</p>
      </div>
    );
  }

  // ── Pre-flight form — US2/S1 (shown before session is created) ───────────
  if (!session) {
    return (
      <div className="max-w-md mx-auto py-10 space-y-5 px-4">
        <h1 className="text-xl font-semibold text-gray-900">
          Buat {windowType === "closing" ? "Closing" : "Opening"} Stock Opname
        </h1>
        <p className="text-sm text-gray-500">{branchName}</p>

        <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
          {/* Window type selector */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Waktu Stock Opname</p>
            {(["opening", "closing"] as const).map((w) => (
              <label key={w} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="windowType"
                  value={w}
                  checked={windowType === w}
                  onChange={() => setWindowType(w)}
                />
                <div>
                  <p className="text-sm font-medium text-gray-900 capitalize">
                    {w === "opening" ? "Opening (07:00 – 11:00)" : "Closing (s/d 23:00)"}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer border-t pt-4">
            <input
              type="checkbox"
              checked={isTesting}
              onChange={(e) => setIsTesting(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm text-gray-500">Is Testing (bypass batas waktu)</span>
          </label>
        </div>

        {/* US2/S2 — duplicate session error */}
        {duplicateError && (
          <div className="rounded-md bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            <p className="font-semibold mb-1">Sesi Aktif Ditemukan</p>
            <p>{duplicateError}</p>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <button
          onClick={createSession}
          disabled={isCreating}
          className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isCreating ? "Memuat..." : `Buat ${windowType === "closing" ? "Closing" : "Opening"} SO`}
        </button>
      </div>
    );
  }

  const missingCollateral = collateral.filter((c) => !c.verified);
  const isScanDisabled = !session || progress?.isSubmitted || progress?.isDeadlinePassed;

  return (
    <>
      {/* US12 — responsive layout, mobile-first */}
      <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6">
        {/* Page header — US1 */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-lg sm:text-xl font-semibold text-gray-900">
            {session.session.windowType === "closing" ? "Closing" : "Opening"} Stock Opname — Scan SBG
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {branchName}
            {progress && (
              <span className="ml-2 font-mono text-xs text-gray-400">
                #{session?.session.sessionId}
              </span>
            )}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* US12 — two-panel: stacks on mobile, side-by-side on lg */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left: scan interface */}
          <div className="lg:col-span-2 order-2 lg:order-1">
            {session && progress && (
              <ScanInput
                branchName={branchName}
                expectedCollateral={collateral}
                scanHistory={scanHistory}
                onScan={handleScan}
                isScanDisabled={!!isScanDisabled}
                lastScanResult={lastScanResult}
                failedScanCount={failedScanCount}
                soStatus={session.session.status}
              />
            )}
          </div>

          {/* Right: SO info + submit (top on mobile) */}
          <div className="lg:col-span-1 order-1 lg:order-2">
            {progress && window && (
              <ScanProgressPanel
                branchName={branchName}
                progress={progress}
                window={window}
                onSubmit={() => setShowConfirmDialog(true)}
                isSubmitting={isSubmitting}
              />
            )}
          </div>
        </div>

        {/* Bottom progress bar */}
        {progress && (
          <div className="mt-4 sm:mt-6 space-y-1">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Progress Keseluruhan</span>
              <span>
                {progress.scannedCount}/{progress.expectedCount} SBG ({progress.completionPercentage}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progress.completionPercentage === 100 ? "bg-green-500" : "bg-blue-500"
                }`}
                style={{ width: `${progress.completionPercentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* US7 — confirmation dialog */}
      {progress && (
        <SubmitConfirmationDialog
          isOpen={showConfirmDialog}
          progress={progress}
          missingCollateral={missingCollateral}
          onConfirm={handleConfirmSubmit}
          onCancel={() => setShowConfirmDialog(false)}
        />
      )}
    </>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCurrentBranchId(): string {
  return "branch-1";
}

function getCurrentBranchName(): string {
  return "Fatmawati";
}

function detectWindowType(): "opening" | "closing" {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 11 ? "opening" : "closing";
}

// US4 — map server error messages to user-friendly Indonesian
function mapScanError(serverMessage: string): string {
  if (serverMessage.includes("already scanned")) return "SBG sudah discan sebelumnya";
  if (serverMessage.includes("not registered in this branch")) return "Barang jaminan tidak terdaftar di cabang ini";
  if (serverMessage.includes("not recognized") || serverMessage.includes("not found")) return "Barcode tidak dikenali";
  if (serverMessage.includes("status") && serverMessage.includes("eligible")) return "Status barang tidak memenuhi syarat untuk scan";
  if (serverMessage.includes("deadline")) return "Batas waktu SO telah terlewat";
  return serverMessage;
}
