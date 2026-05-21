"use client";

import { useState, useEffect } from "react";
import type { ScanSessionProgress, SubmissionWindow } from "@/types/stock-opname";

interface ScanProgressPanelProps {
  branchName: string;
  progress: ScanSessionProgress;
  window: SubmissionWindow;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export function ScanProgressPanel({
  branchName,
  progress,
  window,
  onSubmit,
  isSubmitting,
}: ScanProgressPanelProps) {
  // US11 — live countdown
  const [minutesLeft, setMinutesLeft] = useState(() => timeUntilDeadlineMinutes(window.deadlineAt));

  useEffect(() => {
    const id = setInterval(() => {
      setMinutesLeft(timeUntilDeadlineMinutes(window.deadlineAt));
    }, 10_000);
    return () => clearInterval(id);
  }, [window.deadlineAt]);

  const windowLabel = window.windowType === "opening" ? "Opening" : "Closing";
  const deadlineLabel = window.windowType === "opening" ? "11:00" : "23:00";
  const isNearDeadline = minutesLeft <= 30 && !progress.isDeadlinePassed;
  const isCritical = minutesLeft <= 10 && !progress.isDeadlinePassed;

  const submitDisabled = isSubmitting || progress.isSubmitted || progress.isDeadlinePassed;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-gray-900">Informasi Stock Opname</h2>

      {/* US3 — required fields */}
      <InfoRow label="Tipe SO" value={windowLabel} />
      <InfoRow label="Cabang" value={branchName} />
      <InfoRow
        label="Batas Akhir"
        value={deadlineLabel}
        valueClassName={isNearDeadline ? (isCritical ? "text-red-600 font-bold" : "text-red-600 font-semibold") : ""}
      />

      {/* US11 — countdown */}
      {!progress.isDeadlinePassed && !progress.isSubmitted && (
        <div
          className={`rounded-md px-3 py-2 text-sm text-center ${
            isCritical
              ? "bg-red-100 text-red-700 font-bold"
              : isNearDeadline
              ? "bg-orange-50 text-orange-700 font-semibold"
              : "bg-gray-50 text-gray-600"
          }`}
        >
          {isCritical || isNearDeadline ? (
            <>Deadline SO dalam {Math.ceil(minutesLeft)} menit!</>
          ) : (
            <>Sisa waktu: {Math.ceil(minutesLeft)} menit</>
          )}
        </div>
      )}

      {/* US11/scenario — near deadline warning */}
      {isNearDeadline && (
        <p className="text-xs text-red-600 font-medium">
          ⚠ Kirim Stock Opname Sebelum Batas Waktu
        </p>
      )}

      {/* US3 — progress counts */}
      <div className="space-y-2 border-t pt-4">
        <ProgressRow label="Total Expected" value={`${progress.expectedCount} SBG`} />
        <ProgressRow label="Terverifikasi" value={`${progress.scannedCount} SBG`} valueColor="text-green-600" />
        <ProgressRow label="Sisa" value={`${progress.remainingCount} SBG`} valueColor="text-orange-500" />
        <ProgressRow
          label="Persentase"
          value={`${progress.completionPercentage}%`}
          valueColor={progress.completionPercentage === 100 ? "text-green-600" : ""}
        />
      </div>

      {/* US3 — progress bar */}
      <div className="space-y-1">
        <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              progress.completionPercentage === 100 ? "bg-green-500" : "bg-blue-500"
            }`}
            style={{ width: `${progress.completionPercentage}%` }}
          />
        </div>
      </div>

      {/* US3 — SO status */}
      <SOStatusBadge progress={progress} />

      {/* US7 — submit button */}
      <button
        onClick={onSubmit}
        disabled={submitDisabled}
        className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white
          hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isSubmitting
          ? "Mengirim..."
          : progress.isSubmitted
          ? "SO Sudah Dikirim"
          : "Kirim Stock Opname"}
      </button>

      {progress.isDeadlinePassed && !progress.isSubmitted && (
        <p className="text-xs text-red-500 text-center">Batas waktu telah terlewat</p>
      )}
    </div>
  );
}

function SOStatusBadge({ progress }: { progress: ScanSessionProgress }) {
  if (progress.isSubmitted && progress.remainingCount === 0) {
    return (
      <div className="rounded-md bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-700 font-medium text-center">
        Selesai — Semua Terverifikasi
      </div>
    );
  }
  if (progress.isSubmitted && progress.remainingCount > 0) {
    return (
      <div className="rounded-md bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-700 font-medium text-center">
        Selesai dengan Selisih ({progress.remainingCount} SBG tidak terverifikasi)
      </div>
    );
  }
  if (progress.isDeadlinePassed) {
    return (
      <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium text-center">
        Batas Waktu Terlewat
      </div>
    );
  }
  return (
    <div className="rounded-md bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-700 font-medium text-center">
      Sedang Berlangsung
    </div>
  );
}

function InfoRow({
  label,
  value,
  valueClassName = "",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${valueClassName}`}>{value}</span>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  valueColor = "text-gray-900",
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${valueColor}`}>{value}</span>
    </div>
  );
}

function timeUntilDeadlineMinutes(deadline: Date | string): number {
  return Math.max(0, (new Date(deadline).getTime() - Date.now()) / 60_000);
}
