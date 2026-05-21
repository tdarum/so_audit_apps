"use client";

/**
 * Submit confirmation dialog — mirrors the existing SO confirmation:
 * "Pastikan data stock opname sudah sesuai..."
 * Extended to show missing collateral list and require a reason if incomplete.
 */

import { useState } from "react";
import type { ExpectedCollateral, ScanSessionProgress } from "@/types/stock-opname";

interface SubmitConfirmationDialogProps {
  isOpen: boolean;
  progress: ScanSessionProgress;
  missingCollateral: ExpectedCollateral[];
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
}

export function SubmitConfirmationDialog({
  isOpen,
  progress,
  missingCollateral,
  onConfirm,
  onCancel,
}: SubmitConfirmationDialogProps) {
  const [reason, setReason] = useState("");

  if (!isOpen) return null;

  const isIncomplete = missingCollateral.length > 0;
  const canConfirm = !isIncomplete || reason.trim().length >= 10;

  function handleConfirm() {
    onConfirm(isIncomplete ? reason.trim() : undefined);
    setReason("");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900">Kirim Stock Opname?</h3>

        {/* Standard confirmation — same wording as existing SO */}
        <p className="text-sm text-gray-600">
          Pastikan data stock opname sudah sesuai dengan kondisi barang di cabang.{" "}
          <strong>Data yang sudah dikirim tidak dapat diubah.</strong>
        </p>

        {/* Progress summary */}
        <div className="rounded-md bg-gray-50 p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-500">Total Expected</span>
            <span className="font-medium">{progress.expectedCount} SBG</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Terverifikasi</span>
            <span className="font-medium text-green-600">{progress.scannedCount} SBG</span>
          </div>
          {isIncomplete && (
            <div className="flex justify-between">
              <span className="text-gray-500">Belum Discan</span>
              <span className="font-medium text-red-600">{missingCollateral.length} SBG</span>
            </div>
          )}
        </div>

        {/* Missing collateral warning + reason input */}
        {isIncomplete && (
          <div className="space-y-3">
            <div className="rounded-md border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-medium text-red-700 mb-2">
                ⚠ {missingCollateral.length} barang jaminan belum discan:
              </p>
              <ul className="text-xs text-red-600 space-y-0.5 max-h-24 overflow-y-auto">
                {missingCollateral.slice(0, 10).map((c) => (
                  <li key={c.sbgId}>• {c.category} — {c.itemType.replace("_", " ")}</li>
                ))}
                {missingCollateral.length > 10 && (
                  <li className="text-red-400">... dan {missingCollateral.length - 10} lainnya</li>
                )}
              </ul>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alasan pengiriman tidak lengkap <span className="text-red-500">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan alasan barang tidak dapat discan..."
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              {reason.trim().length > 0 && reason.trim().length < 10 && (
                <p className="text-xs text-red-500 mt-1">Minimal 10 karakter</p>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm
              font-medium text-gray-700 hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold
              text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Ya, Kirim
          </button>
        </div>
      </div>
    </div>
  );
}
