/**
 * Slack notification service — extends the existing volume-based SO alert format.
 * New alert types for scan anomalies follow the same grouping pattern.
 * All alerts go to the same HO channel as existing SO alerts.
 */

import type { SoWindowType, ScanAnomalyType, AnomalySeverity } from "@/types/stock-opname";

interface SlackMessage {
  text: string;
  blocks?: SlackBlock[];
}

interface SlackBlock {
  type: string;
  text?: { type: string; text: string };
  fields?: Array<{ type: string; text: string }>;
}

// ─── Existing alert format — DO NOT CHANGE structure, only extend ─────────────

/** Mirrors the existing volume SO deadline alert — called by cron after deadline */
export function buildDeadlineAlert(params: {
  windowType: SoWindowType;
  sesuai: string[];
  tidakSesuai: string[];
  tidakAdaPelaporan: string[];
}): SlackMessage {
  const { windowType, sesuai, tidakSesuai, tidakAdaPelaporan } = params;
  const label = windowType === "opening" ? "Opening (07:00–11:00)" : "Closing (s/d 23:00)";

  return {
    text: `📋 Rekap Stock Opname — ${label}`,
    blocks: [
      header(`📋 Rekap Stock Opname — ${label}`),
      section(
        [
          `✅ *Sesuai (${sesuai.length}):*\n${listBranches(sesuai)}`,
          `🔴 *Tidak Sesuai (${tidakSesuai.length}):*\n${listBranches(tidakSesuai)}`,
          `⚠️ *Tidak Ada Pelaporan (${tidakAdaPelaporan.length}):*\n${listBranches(tidakAdaPelaporan)}`,
        ].join("\n\n")
      ),
    ],
  };
}

/** Per-branch mismatch alert — mirrors existing individual branch alerts */
export function buildMismatchAlert(params: {
  branchName: string;
  windowType: SoWindowType;
  systemStock: number;
  opnameStock: number;
}): SlackMessage {
  const { branchName, windowType, systemStock, opnameStock } = params;
  const label = windowType === "opening" ? "Opening" : "Closing";
  return {
    text: `🔴 Mismatch SO ${label} — ${branchName}`,
    blocks: [
      header(`🔴 Mismatch Stock Opname — ${label}`),
      fields([
        `*Cabang:* ${branchName}`,
        `*Waktu:* ${label}`,
        `*System Stock:* ${systemStock}`,
        `*Opname Stock:* ${opnameStock}`,
        `*Selisih:* ${Math.abs(systemStock - opnameStock)}`,
      ]),
    ],
  };
}

// ─── New scan-specific alerts — same format, extended types ──────────────────

/** Alert when scan-based SO deadline is missed (no session submitted) */
export function buildScanDeadlineMissedAlert(params: {
  branchName: string;
  windowType: SoWindowType;
  expectedCount: number;
  scannedCount: number;
}): SlackMessage {
  const { branchName, windowType, expectedCount, scannedCount } = params;
  const label = windowType === "opening" ? "Opening" : "Closing";
  return {
    text: `⚠️ Scan SO Tidak Selesai — ${branchName} (${label})`,
    blocks: [
      header(`⚠️ Scan Stock Opname Tidak Selesai — ${label}`),
      fields([
        `*Cabang:* ${branchName}`,
        `*Waktu:* ${label}`,
        `*Expected:* ${expectedCount} SBG`,
        `*Terverifikasi:* ${scannedCount} SBG`,
        `*Sisa:* ${expectedCount - scannedCount} SBG`,
        `*Status:* System auto-generated (0 scan)`,
      ]),
    ],
  };
}

/** Alert for scan anomaly detected during a session */
export function buildScanAnomalyAlert(params: {
  branchName: string;
  anomalyType: ScanAnomalyType | "ghost_collateral" | "suspiciously_fast_completion";
  severity: AnomalySeverity;
  sbgId?: string;
  detectedBy: string;
  sessionId: string;
}): SlackMessage {
  const { branchName, anomalyType, severity, sbgId, detectedBy, sessionId } = params;
  const icon = severity === "critical" || severity === "high" ? "🚨" : "⚠️";
  const label = formatAnomalyType(anomalyType);

  return {
    text: `${icon} Anomali Scan SO — ${branchName}: ${label}`,
    blocks: [
      header(`${icon} Anomali Scan SO Terdeteksi`),
      fields([
        `*Cabang:* ${branchName}`,
        `*Tipe Anomali:* ${label}`,
        `*Severity:* ${severity.toUpperCase()}`,
        ...(sbgId ? [`*SBG:* ${sbgId}`] : []),
        `*Ditemukan Oleh:* ${detectedBy}`,
        `*Session:* ${sessionId}`,
      ]),
    ],
  };
}

/** Alert when confidence score is low after submission */
export function buildLowConfidenceAlert(params: {
  branchName: string;
  windowType: SoWindowType;
  sessionId: string;
  confidenceScore: number;
  completionPercentage: number;
}): SlackMessage {
  const { branchName, windowType, sessionId, confidenceScore, completionPercentage } = params;
  const label = windowType === "opening" ? "Opening" : "Closing";
  return {
    text: `🟡 Confidence Rendah SO Scan — ${branchName} (${label})`,
    blocks: [
      header(`🟡 SO Scan Confidence Rendah — ${label}`),
      fields([
        `*Cabang:* ${branchName}`,
        `*Waktu:* ${label}`,
        `*Session:* ${sessionId}`,
        `*Confidence Score:* ${confidenceScore}/100`,
        `*Coverage:* ${completionPercentage}%`,
        `*Rekomendasi:* Review oleh IA`,
      ]),
    ],
  };
}

// ─── Dispatcher — single entry point for all SO alert types ─────────────────

export async function sendSlackAlert(
  webhookUrl: string,
  message: SlackMessage
): Promise<void> {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) {
    throw new Error(`Slack webhook failed: ${res.status} ${res.statusText}`);
  }
}

// ─── Block kit helpers ────────────────────────────────────────────────────────

function header(text: string): SlackBlock {
  return { type: "header", text: { type: "plain_text", text } };
}

function section(text: string): SlackBlock {
  return { type: "section", text: { type: "mrkdwn", text } };
}

function fields(items: string[]): SlackBlock {
  return {
    type: "section",
    fields: items.map((t) => ({ type: "mrkdwn", text: t })),
  };
}

function listBranches(branches: string[]): string {
  return branches.length ? branches.map((b) => `• ${b}`).join("\n") : "_Tidak ada_";
}

function formatAnomalyType(type: string): string {
  const labels: Record<string, string> = {
    duplicate_scan: "Scan Duplikat",
    wrong_branch: "SBG Cabang Berbeda",
    invalid_sbg_status: "Status SBG Tidak Valid",
    scan_after_close: "Scan Setelah Session Ditutup",
    unexpected_collateral: "Barang Tidak Terdaftar",
    ghost_collateral: "Potensi Ghost Collateral",
    suspiciously_fast_completion: "SO Selesai Terlalu Cepat",
  };
  return labels[type] ?? type;
}
