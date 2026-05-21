"use client";

/**
 * /ia-audit/[sessionId]
 * IA Audit Execution Page — AC-IA-EXEC-001 to AC-IA-ESCALATE-002
 */

import { useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { IaFinding, FindingSeverity } from "@/types/stock-opname";

// ─── Config ───────────────────────────────────────────────────────────────────

const FINDING_LABELS: Record<IaFinding["findingType"], string> = {
  verified:    "Terverifikasi",
  mismatch:    "Tidak Sesuai",
  missing:     "Tidak Ditemukan",
  unexpected:  "Barang Tak Terdaftar",
  substituted: "Barang Diganti",
  damaged:     "Rusak / Tidak Utuh",
};

const FINDING_COLOR: Record<IaFinding["findingType"], string> = {
  verified:    "bg-green-50 border-green-200 text-green-800",
  mismatch:    "bg-red-50 border-red-200 text-red-800",
  missing:     "bg-red-50 border-red-200 text-red-800",
  unexpected:  "bg-yellow-50 border-yellow-200 text-yellow-800",
  substituted: "bg-orange-50 border-orange-200 text-orange-800",
  damaged:     "bg-orange-50 border-orange-200 text-orange-800",
};

const SEVERITY_COLOR: Record<FindingSeverity, string> = {
  low:      "bg-gray-100 text-gray-600 border-gray-200",
  medium:   "bg-yellow-100 text-yellow-700 border-yellow-200",
  high:     "bg-orange-100 text-orange-700 border-orange-200",
  critical: "bg-red-100 text-red-700 border-red-200",
};

// Evidence required for these finding types (AC-IA-EVIDENCE-002)
const EVIDENCE_REQUIRED: IaFinding["findingType"][] = ["missing", "substituted", "damaged", "mismatch"];

// ─── Types ────────────────────────────────────────────────────────────────────

type FindingWithMeta = IaFinding & {
  photoUploaded?: boolean;
};

interface NewFindingForm {
  findingType: IaFinding["findingType"];
  severity: FindingSeverity;
  description: string;
  recommendation: string;
  dueDate: string;
}

const DEFAULT_FORM: NewFindingForm = {
  findingType: "mismatch",
  severity: "medium",
  description: "",
  recommendation: "",
  dueDate: "",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IaAuditSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [sbgInput, setSbgInput] = useState("");
  const [findings, setFindings] = useState<FindingWithMeta[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [lastResult, setLastResult] = useState<{ sbgId: string; findingType: IaFinding["findingType"] } | null>(null);

  // Finding form state (AC-IA-FINDING-001)
  const [showFindingForm, setShowFindingForm] = useState(false);
  const [selectedSbgId, setSelectedSbgId] = useState("");
  const [findingForm, setFindingForm] = useState<NewFindingForm>(DEFAULT_FORM);

  // Photo upload state (AC-IA-EVIDENCE-001)
  const [uploadingFindingId, setUploadingFindingId] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [auditResult, setAuditResult] = useState<{ total: number; findings: number; discrepancyRate: number; escalated: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── AC-IA-EXEC-003 — Scan collateral ────────────────────────────────────────
  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    const sbgId = sbgInput.trim().toUpperCase();
    if (!sbgId || isScanning) return;
    setIsScanning(true);
    setError(null);
    try {
      const res = await fetch(`/api/ia-audit/${sessionId}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sbgId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFindings((prev) => [...prev, { ...data.finding, sbgId }]);
      setLastResult({ sbgId, findingType: data.finding.findingType });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan gagal, coba lagi");
    } finally {
      setSbgInput("");
      setIsScanning(false);
      inputRef.current?.focus();
    }
  }

  // ── AC-IA-FINDING-001 — Add finding manually ─────────────────────────────────
  async function handleAddFinding() {
    const finding: IaFinding = {
      id: crypto.randomUUID(),
      auditSessionId: sessionId,
      sbgId: selectedSbgId.trim().toUpperCase(),
      branchId: "branch-1",
      findingType: findingForm.findingType,
      severity: findingForm.severity,
      description: findingForm.description,
      recommendation: findingForm.recommendation,
      dueDate: findingForm.dueDate ? new Date(findingForm.dueDate) : undefined,
      notes: undefined,
      photoUrls: [],
      recordedBy: "user-1",
      recordedAt: new Date(),
    };
    setFindings((prev) => [...prev, finding]);
    setShowFindingForm(false);
    setFindingForm(DEFAULT_FORM);
    setSelectedSbgId("");
  }

  // ── AC-IA-EVIDENCE-001 — Upload photo ────────────────────────────────────────
  async function handlePhotoUpload(findingId: string) {
    if (!photoFile) return;
    const form = new FormData();
    form.append("findingId", findingId);
    form.append("file", photoFile);
    await fetch(`/api/ia-audit/${sessionId}/photo`, { method: "POST", body: form });
    setFindings((prev) => prev.map((f) => f.id === findingId ? { ...f, photoUploaded: true } : f));
    setPhotoFile(null);
    setUploadingFindingId(null);
  }

  // ── AC-IA-COMPLETE-001 — Submit audit ────────────────────────────────────────
  async function handleSubmit() {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/ia-audit/${sessionId}/submit`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const nonVerified = findings.filter((f) => f.findingType !== "verified").length;
      const total = findings.length;
      setAuditResult({
        total,
        findings: nonVerified,
        discrepancyRate: total > 0 ? Math.round((nonVerified / total) * 100) : 0,
        escalated: data.result?.escalationRecommended ?? false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submit gagal");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Derived state ─────────────────────────────────────────────────────────────
  const nonVerified = findings.filter((f) => f.findingType !== "verified");
  const discrepancyRate = findings.length > 0
    ? Math.round((nonVerified.length / findings.length) * 100) : 0;
  // AC-IA-ESCALATE-001 — escalation trigger
  const shouldEscalate = discrepancyRate > 20 || nonVerified.some((f) => f.severity === "critical");

  // ── Completed view ────────────────────────────────────────────────────────────
  if (auditResult) {
    return (
      <div className="max-w-lg mx-auto py-10 space-y-5 px-4">
        <div className={`rounded-lg border p-5 text-center space-y-2 ${auditResult.escalated ? "border-red-200 bg-red-50" : auditResult.findings > 0 ? "border-orange-200 bg-orange-50" : "border-green-200 bg-green-50"}`}>
          <p className="text-3xl">{auditResult.escalated ? "🚨" : auditResult.findings > 0 ? "⚠️" : "✅"}</p>
          {/* AC-IA-COMPLETE-002 */}
          <h2 className="text-lg font-semibold text-gray-900">
            {auditResult.escalated
              ? "Audit Dieskalasi"
              : auditResult.findings > 0
              ? "Selesai dengan Temuan"
              : "Audit Selesai"}
          </h2>
          <p className="text-sm text-gray-600">
            {auditResult.total} item diperiksa · {auditResult.findings} temuan · {auditResult.discrepancyRate}% selisih
          </p>
          {/* AC-IA-ESCALATE-001 */}
          {auditResult.escalated && (
            <div className="rounded-md bg-red-100 border border-red-300 px-4 py-3 text-sm text-red-800 mt-3">
              <p className="font-semibold">Eskalasi ke End-to-End Audit</p>
              <p className="text-xs mt-1">Tingkat discrepancy melebihi threshold. Direkomendasikan audit menyeluruh.</p>
              <Link
                href="/ia-audit/create"
                className="inline-block mt-2 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Buat End-to-End Audit
              </Link>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <Link
            href={`/ia-audit/${sessionId}/report`}
            className="flex-1 text-center rounded-md bg-gray-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-900"
          >
            Generate Laporan
          </Link>
          <Link
            href="/ia-audit"
            className="flex-1 text-center rounded-md border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Kembali ke Daftar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-5">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 flex items-center gap-1.5">
        <Link href="/ia-audit" className="hover:text-gray-600">Audit IA</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium font-mono">{sessionId}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: scan + findings */}
        <div className="lg:col-span-2 space-y-4">

          {/* AC-IA-EXEC-003 — scan input */}
          <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-900">Scan Jaminan</h2>
            <form onSubmit={handleScan} className="flex gap-2">
              <input
                ref={inputRef}
                value={sbgInput}
                onChange={(e) => setSbgInput(e.target.value)}
                placeholder="Scan atau ketik No. SBG..."
                disabled={isScanning}
                autoFocus
                className="flex-1 rounded-md border border-gray-300 px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
              />
              <button
                type="submit"
                disabled={isScanning || !sbgInput.trim()}
                className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 min-w-[72px]"
              >
                {isScanning ? "..." : "Scan"}
              </button>
            </form>

            {lastResult && (
              <div className={`rounded-md border px-3 py-2 text-sm font-medium ${FINDING_COLOR[lastResult.findingType]}`}>
                <span className="font-mono mr-2">{lastResult.sbgId}</span>
                {FINDING_LABELS[lastResult.findingType]}
              </div>
            )}

            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded px-3 py-2">{error}</p>}
          </div>

          {/* AC-IA-ESCALATE-001 — escalation warning */}
          {shouldEscalate && findings.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-red-800">Eskalasi ke End-to-End Audit</p>
                <p className="text-xs text-red-700 mt-0.5">
                  Discrepancy {discrepancyRate}% melebihi threshold atau terdapat temuan critical.
                </p>
              </div>
              <Link
                href="/ia-audit/create"
                className="whitespace-nowrap rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Eskalasi
              </Link>
            </div>
          )}

          {/* AC-IA-FINDING-001 — manual finding button */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">
              Temuan ({nonVerified.length})
            </h3>
            <button
              onClick={() => setShowFindingForm(true)}
              className="rounded-md border border-blue-500 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >
              + Tambah Finding
            </button>
          </div>

          {/* AC-IA-FINDING-001 — finding form */}
          {showFindingForm && (
            <FindingForm
              sbgId={selectedSbgId}
              onSbgIdChange={setSelectedSbgId}
              form={findingForm}
              onChange={(updates) => setFindingForm((prev) => ({ ...prev, ...updates }))}
              onSubmit={handleAddFinding}
              onCancel={() => { setShowFindingForm(false); setFindingForm(DEFAULT_FORM); setSelectedSbgId(""); }}
            />
          )}

          {/* Findings list */}
          {findings.length > 0 && (
            <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 text-sm font-semibold text-gray-700">
                Semua Scan ({findings.length})
              </div>
              <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
                {[...findings].reverse().map((f) => (
                  <FindingRow
                    key={f.id}
                    finding={f}
                    isUploading={uploadingFindingId === f.id}
                    photoFile={photoFile}
                    onPhotoFileChange={setPhotoFile}
                    onStartUpload={() => setUploadingFindingId(f.id)}
                    onCancelUpload={() => { setUploadingFindingId(null); setPhotoFile(null); }}
                    onUpload={() => handlePhotoUpload(f.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: audit summary panel */}
        <div className="lg:col-span-1">
          <AuditSummaryPanel
            sessionId={sessionId}
            totalScanned={findings.length}
            verifiedCount={findings.filter((f) => f.findingType === "verified").length}
            findingCount={nonVerified.length}
            discrepancyRate={discrepancyRate}
            isSubmitting={isSubmitting}
            canSubmit={findings.length > 0}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Finding form (AC-IA-FINDING-002) ────────────────────────────────────────

function FindingForm({
  sbgId, onSbgIdChange, form, onChange, onSubmit, onCancel,
}: {
  sbgId: string;
  onSbgIdChange: (v: string) => void;
  form: NewFindingForm;
  onChange: (updates: Partial<NewFindingForm>) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 space-y-3">
      <h4 className="text-sm font-semibold text-blue-900">Tambah Finding Manual</h4>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-700 block mb-1">No. SBG</label>
          <input
            type="text"
            value={sbgId}
            onChange={(e) => onSbgIdChange(e.target.value.toUpperCase())}
            placeholder="SBG-XXXXX"
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-700 block mb-1">Tipe Temuan</label>
          <select
            value={form.findingType}
            onChange={(e) => onChange({ findingType: e.target.value as IaFinding["findingType"] })}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none"
          >
            {(["mismatch","missing","unexpected","substituted","damaged"] as IaFinding["findingType"][]).map((t) => (
              <option key={t} value={t}>{FINDING_LABELS[t]}</option>
            ))}
          </select>
        </div>
        {/* AC-IA-FINDING-003 — severity */}
        <div>
          <label className="text-xs font-medium text-gray-700 block mb-1">Severity</label>
          <select
            value={form.severity}
            onChange={(e) => onChange({ severity: e.target.value as FindingSeverity })}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none"
          >
            {(["low","medium","high","critical"] as FindingSeverity[]).map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-700 block mb-1">Due Date</label>
          <input
            type="date"
            value={form.dueDate}
            onChange={(e) => onChange({ dueDate: e.target.value })}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Deskripsi</label>
        <textarea
          value={form.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Jelaskan temuan..."
          rows={2}
          className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none resize-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Rekomendasi</label>
        <textarea
          value={form.recommendation}
          onChange={(e) => onChange({ recommendation: e.target.value })}
          placeholder="Tindakan yang disarankan..."
          rows={2}
          className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none resize-none"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={onCancel} className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">
          Batal
        </button>
        <button
          onClick={onSubmit}
          disabled={!sbgId.trim()}
          className="flex-1 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Simpan Finding
        </button>
      </div>
    </div>
  );
}

// ─── Finding row ──────────────────────────────────────────────────────────────

function FindingRow({
  finding, isUploading, photoFile, onPhotoFileChange,
  onStartUpload, onCancelUpload, onUpload,
}: {
  finding: IaFinding & { photoUploaded?: boolean };
  isUploading: boolean;
  photoFile: File | null;
  onPhotoFileChange: (f: File | null) => void;
  onStartUpload: () => void;
  onCancelUpload: () => void;
  onUpload: () => void;
}) {
  const needsEvidence = EVIDENCE_REQUIRED.includes(finding.findingType);
  const severityColor = finding.severity ? SEVERITY_COLOR[finding.severity] : "";

  return (
    <div className="px-4 py-3 space-y-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-xs font-medium border ${FINDING_COLOR[finding.findingType].split(" ").slice(0,3).join(" ")}`}>
            {FINDING_LABELS[finding.findingType]}
          </span>
          <div>
            <p className="text-sm font-mono font-medium text-gray-900">{finding.sbgId}</p>
            {finding.description && (
              <p className="text-xs text-gray-500 mt-0.5">{finding.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {finding.severity && (
            <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${severityColor}`}>
              {finding.severity.toUpperCase()}
            </span>
          )}
          {/* AC-IA-EVIDENCE-001 — photo upload for required finding types */}
          {needsEvidence && !finding.photoUploaded && (
            isUploading ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => onPhotoFileChange(e.target.files?.[0] ?? null)}
                  className="text-xs w-28"
                />
                <button onClick={onUpload} disabled={!photoFile} className="text-xs bg-blue-600 text-white px-2 py-1 rounded disabled:opacity-50">Upload</button>
                <button onClick={onCancelUpload} className="text-xs text-gray-500 hover:text-gray-700">✕</button>
              </div>
            ) : (
              <button onClick={onStartUpload} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                + Foto Bukti {finding.findingType !== "mismatch" && <span className="text-red-500">*</span>}
              </button>
            )
          )}
          {finding.photoUploaded && (
            <span className="text-xs text-green-600 font-medium">✓ Foto</span>
          )}
        </div>
      </div>
      {finding.recommendation && (
        <p className="text-xs text-blue-700 bg-blue-50 rounded px-2 py-1">
          Rekomendasi: {finding.recommendation}
        </p>
      )}
      {finding.dueDate && (
        <p className="text-xs text-gray-400">
          Due: {new Date(finding.dueDate).toLocaleDateString("id-ID")}
        </p>
      )}
    </div>
  );
}

// ─── Audit summary panel (AC-IA-EXEC-002) ────────────────────────────────────

function AuditSummaryPanel({
  sessionId, totalScanned, verifiedCount, findingCount,
  discrepancyRate, isSubmitting, canSubmit, onSubmit,
}: {
  sessionId: string;
  totalScanned: number;
  verifiedCount: number;
  findingCount: number;
  discrepancyRate: number;
  isSubmitting: boolean;
  canSubmit: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4 sticky top-4">
      <h2 className="text-sm font-semibold text-gray-900">Ringkasan Audit</h2>

      <div className="text-xs text-gray-400 font-mono">{sessionId}</div>

      <div className="space-y-2 border-t pt-4">
        <SummaryRow label="Total Discan"   value={`${totalScanned}`} />
        <SummaryRow label="Terverifikasi"  value={`${verifiedCount}`} color="text-green-600" />
        <SummaryRow label="Temuan"         value={`${findingCount}`}  color={findingCount > 0 ? "text-red-600" : "text-gray-900"} />
        <SummaryRow label="% Selisih"      value={`${discrepancyRate}%`} color={discrepancyRate > 10 ? "text-red-600" : "text-gray-900"} />
      </div>

      {/* AC-IA-EXEC-006 — realtime progress */}
      {totalScanned > 0 && (
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-300"
              style={{ width: `${Math.round((verifiedCount / Math.max(totalScanned, 1)) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-400">
            {Math.round((verifiedCount / Math.max(totalScanned, 1)) * 100)}% terverifikasi
          </p>
        </div>
      )}

      {/* AC-IA-COMPLETE-001 — complete audit button */}
      <button
        onClick={onSubmit}
        disabled={isSubmitting || !canSubmit}
        className="w-full rounded-md bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? "Mengirim..." : "Selesaikan Audit"}
      </button>

      {!canSubmit && (
        <p className="text-xs text-gray-400 text-center">Scan minimal 1 SBG untuk menyelesaikan audit</p>
      )}
    </div>
  );
}

function SummaryRow({ label, value, color = "text-gray-900" }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold ${color}`}>{value}</span>
    </div>
  );
}
