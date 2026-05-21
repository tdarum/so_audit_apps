"use client";

/**
 * /ia-audit/create — Buat Sesi Audit IA
 * AC-IA-CREATE-001 through AC-IA-CREATE-011
 *
 * Flow: Pilih Cabang → (auto-load branch info) → Pilih Tipe Audit
 *       → Generate Sample (if sampling) → Buat Sesi Audit
 */

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { IaAuditType, IaSampleRecommendation, RiskLevel } from "@/types/stock-opname";

// ─── Branch data types ────────────────────────────────────────────────────────

interface BranchOption {
  id: string;
  name: string;
}

interface BranchInfo {
  branchId: string;
  branchName: string;
  riskLevel: RiskLevel;
  lastConfidenceScore: number;
  openFindingsCount: number;
  lastAuditDate: Date | null;
  lastAuditResult: string | null;
  latestSoStatus: string;
  totalActiveCollateral: number;
  lastDiscrepancyCount: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_BRANCHES: BranchOption[] = [
  { id: "branch-1", name: "Fatmawati" },
  { id: "branch-2", name: "Klender" },
  { id: "branch-3", name: "Ciputat" },
  { id: "branch-4", name: "Depok Timur" },
  { id: "branch-5", name: "Bekasi Selatan" },
];

function getMockBranchInfo(branchId: string): BranchInfo {
  const map: Record<string, BranchInfo> = {
    "branch-1": {
      branchId: "branch-1",
      branchName: "Fatmawati",
      riskLevel: "medium",
      lastConfidenceScore: 72,
      openFindingsCount: 3,
      lastAuditDate: new Date("2026-05-12"),
      lastAuditResult: "Selesai dengan temuan",
      latestSoStatus: "Sesuai",
      totalActiveCollateral: 47,
      lastDiscrepancyCount: 2,
    },
    "branch-2": {
      branchId: "branch-2",
      branchName: "Klender",
      riskLevel: "high",
      lastConfidenceScore: 58,
      openFindingsCount: 7,
      lastAuditDate: new Date("2026-04-28"),
      lastAuditResult: "Dieskalasi",
      latestSoStatus: "Tidak Sesuai",
      totalActiveCollateral: 63,
      lastDiscrepancyCount: 5,
    },
    "branch-3": {
      branchId: "branch-3",
      branchName: "Ciputat",
      riskLevel: "low",
      lastConfidenceScore: 94,
      openFindingsCount: 0,
      lastAuditDate: new Date("2026-05-01"),
      lastAuditResult: "Selesai",
      latestSoStatus: "Sesuai",
      totalActiveCollateral: 31,
      lastDiscrepancyCount: 0,
    },
  };
  return (
    map[branchId] ?? {
      branchId,
      branchName: MOCK_BRANCHES.find((b) => b.id === branchId)?.name ?? branchId,
      riskLevel: "low",
      lastConfidenceScore: 88,
      openFindingsCount: 1,
      lastAuditDate: null,
      lastAuditResult: null,
      latestSoStatus: "Sesuai",
      totalActiveCollateral: 25,
      lastDiscrepancyCount: 0,
    }
  );
}

// ─── Visual config ────────────────────────────────────────────────────────────

const RISK_BADGE: Record<RiskLevel, { label: string; color: string; bar: string }> = {
  low: { label: "Rendah", color: "bg-green-100 text-green-700", bar: "bg-green-500" },
  medium: { label: "Sedang", color: "bg-yellow-100 text-yellow-700", bar: "bg-yellow-500" },
  high: { label: "Tinggi", color: "bg-red-100 text-red-700", bar: "bg-red-500" },
};

const RISK_REASON_LABELS: Record<string, string> = {
  high_loan_amount: "Nilai pinjaman tinggi",
  repeated_extension: "Perpanjangan berulang",
  prior_so_mismatch: "Mismatch SO sebelumnya",
  duplicate_imei_history: "IMEI duplikat",
  fraud_flagged_customer: "Nasabah bermasalah",
  high_risk_branch: "Cabang risiko tinggi",
  abnormal_transaction_pattern: "Pola transaksi tidak normal",
  random_baseline: "Sample acak",
  old_collateral_age: "Usia jaminan lama",
};

const SAMPLE_RISK_COLOR: Record<RiskLevel, string> = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-yellow-200 bg-yellow-50 text-yellow-700",
  low: "border-gray-200 bg-gray-50 text-gray-600",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function IaAuditCreatePage() {
  const router = useRouter();

  // Step 1 — branch selection
  const [branchQuery, setBranchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<BranchOption | null>(null);
  const [branchInfo, setBranchInfo] = useState<BranchInfo | null>(null);
  const [isLoadingBranch, setIsLoadingBranch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Step 2 — audit type
  const [auditType, setAuditType] = useState<IaAuditType | null>(null);

  // Step 3 — sample generation
  const [sampleSize, setSampleSize] = useState(10);
  const [recommendations, setRecommendations] = useState<IaSampleRecommendation[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Step 4 — create session
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchError, setBranchError] = useState(false);
  const [createdSessionId, setCreatedSessionId] = useState<string | null>(null);


  // AC-IA-CREATE-002 — searchable dropdown, close on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredBranches = branchQuery
    ? MOCK_BRANCHES.filter((b) =>
        b.name.toLowerCase().includes(branchQuery.toLowerCase())
      )
    : MOCK_BRANCHES;

  // AC-IA-CREATE-004 — auto-load branch info on selection
  function selectBranch(branch: BranchOption) {
    setSelectedBranch(branch);
    setBranchQuery(branch.name);
    setDropdownOpen(false);
    setBranchError(false);
    setAuditType(null);
    setRecommendations(null);
    setIsLoadingBranch(true);
    // Simulate async fetch
    setTimeout(() => {
      setBranchInfo(getMockBranchInfo(branch.id));
      setIsLoadingBranch(false);
    }, 400);
  }

  // AC-IA-CREATE-009 — generate risk-based sample
  async function handleGenerateSample() {
    if (!selectedBranch) return;
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/ia-audit/sample", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId: selectedBranch.id, sampleSize }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRecommendations(data.recommendations ?? []);
    } catch {
      // Fall back to inline mock if API not wired yet
      setRecommendations(getMockSampleRecommendations(selectedBranch.id, sampleSize));
    } finally {
      setIsGenerating(false);
    }
  }

  // AC-IA-CREATE-011 — create session
  async function handleCreate() {
    // AC-IA-CREATE-003 — branch required validation
    if (!selectedBranch) {
      setBranchError(true);
      return;
    }
    if (!auditType) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/ia-audit/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: selectedBranch.id,
          auditType,
          sampleSize: auditType === "sampling" ? sampleSize : undefined,
          isSurprise: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCreatedSessionId(data.session.sessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat sesi audit");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Success screen → redirect to execution page ────────────────────────────
  if (createdSessionId) {
    return (
      <div className="max-w-lg mx-auto py-10 px-4 space-y-5">
        <div className="rounded-lg border border-green-200 bg-green-50 p-5 space-y-1">
          <p className="font-semibold text-green-800">Sesi Audit Dibuat</p>
          <p className="text-sm font-mono text-green-600">{createdSessionId}</p>
          {selectedBranch && (
            <p className="text-sm text-green-700">Cabang: {selectedBranch.name}</p>
          )}
        </div>
        <button
          onClick={() => router.push(`/ia-audit/${createdSessionId}`)}
          className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Mulai Audit →
        </button>
      </div>
    );
  }

  const canCreate = !!selectedBranch && !!auditType &&
    (auditType === "end_to_end" || (auditType === "sampling" && sampleSize > 0));

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Buat Sesi Audit IA</h1>
        <p className="text-sm text-gray-500 mt-0.5">Isi semua kolom untuk memulai audit</p>
      </div>

      {/* ── Step 1: Pilih Cabang (AC-IA-CREATE-002) ───────────────────────── */}
      <FormSection step={1} title="Pilih Cabang">
        <div className="relative" ref={dropdownRef}>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Cabang <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={branchQuery}
            onChange={(e) => {
              setBranchQuery(e.target.value);
              setDropdownOpen(true);
              if (!e.target.value) {
                setSelectedBranch(null);
                setBranchInfo(null);
                setAuditType(null);
                setRecommendations(null);
              }
            }}
            onFocus={() => setDropdownOpen(true)}
            placeholder="Cari nama cabang..."
            className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              branchError ? "border-red-400 bg-red-50" : "border-gray-300"
            }`}
          />
          {/* Dropdown */}
          {dropdownOpen && filteredBranches.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg max-h-52 overflow-y-auto">
              {filteredBranches.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => selectBranch(b)}
                    className={`w-full px-3 py-2 text-left text-sm hover:bg-blue-50 hover:text-blue-700 transition-colors ${
                      selectedBranch?.id === b.id ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-700"
                    }`}
                  >
                    {b.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {/* AC-IA-CREATE-003 — validation message */}
          {branchError && (
            <p className="mt-1.5 text-xs text-red-600">Cabang wajib dipilih</p>
          )}
        </div>

        {/* AC-IA-CREATE-004 / 005 — branch info card */}
        {isLoadingBranch && (
          <div className="mt-3 rounded-md border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-sm text-gray-400">Memuat informasi cabang...</p>
          </div>
        )}
        {!isLoadingBranch && branchInfo && (
          <BranchInfoCard info={branchInfo} />
        )}
      </FormSection>

      {/* ── Step 2: Pilih Tipe Audit (AC-IA-CREATE-006) ───────────────────── */}
      {selectedBranch && !isLoadingBranch && (
        <FormSection step={2} title="Tipe Audit">
          <div className="space-y-2">
            {(["sampling", "end_to_end"] as IaAuditType[]).map((t) => (
              <label
                key={t}
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  auditType === t
                    ? "border-blue-400 bg-blue-50"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <input
                  type="radio"
                  name="auditType"
                  value={t}
                  checked={auditType === t}
                  onChange={() => {
                    setAuditType(t);
                    setRecommendations(null);
                  }}
                  className="mt-0.5 accent-blue-600"
                />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {t === "sampling" ? "Sampling Visit" : "End-to-End Verification"}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t === "sampling"
                      ? "Validasi berbasis risiko — pilih subset jaminan prioritas tinggi"
                      : "Verifikasi seluruh jaminan aktif cabang secara lengkap"}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </FormSection>
      )}

      {/* ── Step 3: Sample / Inventory (AC-IA-CREATE-007/008/009/010) ─────── */}
      {auditType === "sampling" && selectedBranch && (
        <FormSection step={3} title="Konfigurasi Sample">
          {/* AC-IA-CREATE-007 — sample size required */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Jumlah Sample <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                min={1}
                max={branchInfo?.totalActiveCollateral ?? 100}
                value={sampleSize}
                onChange={(e) => {
                  setSampleSize(Math.max(1, Number(e.target.value)));
                  setRecommendations(null);
                }}
                className="w-28 rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {branchInfo && (
                <span className="text-xs text-gray-400">
                  dari {branchInfo.totalActiveCollateral} jaminan aktif
                </span>
              )}
            </div>
          </div>

          {/* AC-IA-CREATE-009 — generate button */}
          <button
            type="button"
            onClick={handleGenerateSample}
            disabled={isGenerating || sampleSize < 1}
            className="w-full rounded-md border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700
              hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? "Menghasilkan sample..." : "Generate Sample"}
          </button>

          {/* AC-IA-CREATE-010 — sample preview */}
          {recommendations !== null && (
            <SamplePreview recommendations={recommendations} />
          )}
        </FormSection>
      )}

      {/* AC-IA-CREATE-008 — end-to-end: show inventory count instead */}
      {auditType === "end_to_end" && branchInfo && (
        <FormSection step={3} title="Inventaris Penuh">
          <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">Seluruh jaminan aktif akan diverifikasi</p>
              <p className="text-xs text-gray-500 mt-0.5">End-to-End tidak menggunakan sample</p>
            </div>
            <span className="text-2xl font-bold text-gray-800">{branchInfo.totalActiveCollateral}</span>
          </div>
        </FormSection>
      )}

      {/* ── Error ─────────────────────────────────────────────────────────── */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {error}
        </p>
      )}

      {/* ── AC-IA-CREATE-011 — Buat Sesi Audit ────────────────────────────── */}
      <button
        onClick={handleCreate}
        disabled={!canCreate || isSubmitting}
        className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-white
          hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {isSubmitting ? "Membuat sesi..." : "Buat Sesi Audit"}
      </button>

      {/* Hint when button is disabled */}
      {!canCreate && (
        <p className="text-xs text-center text-gray-400">
          {!selectedBranch
            ? "Pilih cabang terlebih dahulu"
            : !auditType
            ? "Pilih tipe audit"
            : "Isi jumlah sample"}
        </p>
      )}
    </div>
  );
}

// ─── Branch info card (AC-IA-CREATE-004/005) ──────────────────────────────────

function BranchInfoCard({ info }: { info: BranchInfo }) {
  const riskCfg = RISK_BADGE[info.riskLevel];
  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-white divide-y divide-gray-50 overflow-hidden">
      {/* Risk level header */}
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-900">{info.branchName}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${riskCfg.color}`}>
            {riskCfg.label}
          </span>
        </div>
        <span className="text-xs text-gray-400">{info.totalActiveCollateral} jaminan aktif</span>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 divide-x divide-gray-50">
        <InfoMetric
          label="Confidence Terakhir"
          value={`${info.lastConfidenceScore}`}
          sub="/ 100"
          alert={info.lastConfidenceScore < 70}
        />
        <InfoMetric
          label="Open Findings"
          value={`${info.openFindingsCount}`}
          alert={info.openFindingsCount > 0}
        />
        <InfoMetric
          label="Selisih Terakhir"
          value={`${info.lastDiscrepancyCount}`}
          alert={info.lastDiscrepancyCount > 0}
        />
      </div>

      {/* Last audit + SO status */}
      <div className="px-4 py-2.5 flex items-center justify-between text-xs text-gray-500">
        <span>
          Audit terakhir:{" "}
          {info.lastAuditDate
            ? info.lastAuditDate.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
            : "Belum pernah diaudit"}
          {info.lastAuditResult && ` — ${info.lastAuditResult}`}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
            info.latestSoStatus === "Sesuai"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          SO: {info.latestSoStatus}
        </span>
      </div>
    </div>
  );
}

// ─── Sample preview (AC-IA-CREATE-010) ───────────────────────────────────────

function SamplePreview({ recommendations }: { recommendations: IaSampleRecommendation[] }) {
  if (recommendations.length === 0) {
    return (
      <p className="text-sm text-center text-gray-400 py-3">Tidak ada sample yang dihasilkan</p>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        Preview Sample ({recommendations.length} SBG)
      </p>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {recommendations.map((r, idx) => (
          <div
            key={r.sbgId}
            className="rounded-lg border border-gray-200 bg-white px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-400">#{idx + 1}</span>
                <span className="font-mono text-xs font-medium text-gray-700">{r.sbgId}</span>
                <span className="text-xs text-gray-500">{r.category}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {r.riskReasons.map((reason) => (
                  <span
                    key={reason}
                    className="text-[10px] bg-gray-100 text-gray-500 rounded px-1.5 py-0.5"
                  >
                    {RISK_REASON_LABELS[reason] ?? reason}
                  </span>
                ))}
              </div>
            </div>
            <span
              className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${SAMPLE_RISK_COLOR[r.riskScore]}`}
            >
              {r.riskScore.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FormSection({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white flex-shrink-0">
          {step}
        </span>
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function InfoMetric({
  label,
  value,
  sub,
  alert = false,
}: {
  label: string;
  value: string;
  sub?: string;
  alert?: boolean;
}) {
  return (
    <div className="px-3 py-2.5 text-center">
      <div className={`text-xl font-bold ${alert ? "text-red-600" : "text-gray-800"}`}>
        {value}
        {sub && <span className="text-xs font-normal text-gray-400">{sub}</span>}
      </div>
      <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{label}</p>
    </div>
  );
}

// ─── Inline mock sample (fallback when API not wired) ─────────────────────────

function getMockSampleRecommendations(
  branchId: string,
  count: number
): IaSampleRecommendation[] {
  const pool: IaSampleRecommendation[] = [
    { sbgId: "SBG-FAT-010", branchId, category: "Handphone", riskScore: "high", riskReasons: ["prior_so_mismatch", "duplicate_imei_history"] },
    { sbgId: "SBG-FAT-022", branchId, category: "Laptop", riskScore: "high", riskReasons: ["fraud_flagged_customer"] },
    { sbgId: "SBG-FAT-031", branchId, category: "Handphone", riskScore: "medium", riskReasons: ["repeated_extension", "high_loan_amount"] },
    { sbgId: "SBG-FAT-045", branchId, category: "Smartwatch", riskScore: "medium", riskReasons: ["old_collateral_age"] },
    { sbgId: "SBG-FAT-057", branchId, category: "Game Console", riskScore: "medium", riskReasons: ["abnormal_transaction_pattern"] },
    { sbgId: "SBG-FAT-061", branchId, category: "Laptop", riskScore: "low", riskReasons: ["random_baseline"] },
    { sbgId: "SBG-FAT-078", branchId, category: "Handphone", riskScore: "low", riskReasons: ["random_baseline"] },
    { sbgId: "SBG-FAT-089", branchId, category: "TV", riskScore: "low", riskReasons: ["random_baseline"] },
  ];
  return pool.slice(0, Math.min(count, pool.length));
}
