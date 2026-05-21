# CLAUDE.md — InTools Stock Opname Feature Context

This file gives Claude Code the context it needs to build the new scan-based Stock Opname and IA Verification features correctly — by reusing existing patterns from the volume-based SO that is already live in production.

---

## Platform Overview

**InTools** is Pandai Gadai's internal web platform used by branch frontliners (FL/Kanit), Area Managers (AM), and Head Office (HO) staff to manage daily branch operations including loans, cash, offload, and inventory.

**Base URL (staging):** `intools-v3.stg.pandaigadai.com`

---

## What Already Exists — DO NOT REBUILD

The volume-based Stock Opname feature is already live. Before writing any new code, understand and reuse these existing patterns:

### 1. Submission Window Logic
- **Opening window:** 07:00–11:00 (deadline = 11:00)
- **Closing window:** before 23:00 (deadline = 23:00)
- Every branch must submit twice daily
- The system already knows which window is active based on current time
- **Reuse:** The time-window detection logic for the new scan-based SO session gating

### 2. Session Immutability
- Once a SO is submitted, it cannot be re-opened, re-edited, or resubmitted for that period
- This is enforced at both UI and API level
- **Reuse:** Apply the same immutability rule to scan-based SO sessions

### 3. Enforcement on Missed Deadline
When a branch misses the deadline, the system already:
- Disables **Petty Cash** submission for that branch
- Disables **Buku Gudang** (Closing Inventory Report) download/export
- Auto-generates a SO record with 0 values, logged as `Dibuat Oleh: System`
- Shows a warning on the SO page
- **Reuse:** Extend this enforcement to also apply when scan-based SO is incomplete or missing

### 4. Mismatch Detection & Status Flags
- `Tidak Sesuai` 🔴 — Opname Stock ≠ System Stock (already rendered in list)
- `Akses Terbuka` ⚠️ — Override access granted (already rendered in list)
- **Reuse:** Use the same status flag system; add new statuses for scan-specific states (e.g. `Scan Tidak Lengkap`, `Confidence Rendah`)

### 5. Override Mechanism
- Only AM (Area Manager) and HO on-call can override via layered approval
- `Ignore time limit` checkbox exists for admin/HO users on the list page
- **Reuse:** Extend the same override flow for scan-based SO access recovery

### 6. Slack Notification Pattern
- Triggered after deadline passes
- Alerts HO when: branch missed submission OR mismatch detected
- Format: groups branches as `Sesuai` / `Tidak Sesuai` / `Tidak Ada Pelaporan`
- Separate alerts for Opening and Closing windows
- **Reuse:** Use the same Slack service and alert format; add new alert types for scan anomalies and IA findings

### 7. Role-Based Access
| Role | Access Level |
|---|---|
| FL / Branch Staff | Can create and submit SO for their own branch |
| Kanit | Monitors branch SO, cannot create |
| AM | Can override and view all branches |
| HO / Admin | Full access including `Ignore time limit` |
- **Reuse:** Extend with new IA Officer role for the new audit features

### 8. List Page UI Pattern
Route: `/stock-opname`
- Tabs: `Hari Ini` / `Semua Riwayat`
- Filters: Branch dropdown + date range
- Search: by ID Opname
- Table with: ID, System Stock, Opname Stock, Waktu, Cabang, Dibuat Oleh, Dibuat Pada, Diubah Oleh, Diubah Pada, Dibuka Akses Oleh, Dibuka Akses Pada, Action
- **Reuse:** Keep this structure; add new columns for scan progress, confidence score, audit session status as needed

### 9. Create Page UI Pattern
Route: `/stock-opname/create`
- Left panel: Input form (two sections: Barang Gadai + Barang Titip)
- Right panel: Informasi Stock Opname (Waktu, Batas Akhir, Total, Submit button)
- Confirmation dialog before final submit
- Progress bar at bottom
- **Reuse:** Mirror this two-panel layout for the scan-based SO create page; replace quantity inputs with scan interface

### 10. Item Categories
Already defined in both Barang Gadai and Barang Titip sections:
`Handphone, Laptop, Smartwatch, Game Console, TV, Camera, Emas Batangan, Emas Perhiasan, BPKB Instant`
- **Reuse:** Same categories apply to scan-based SO; expected collateral list is filtered by these categories

---

## What Is New — BUILD THESE AS EXTENSIONS

The following features do not exist yet. Build them as extensions of the existing SO system above.

### New Feature 1 — Scan-Based SO Session
Instead of entering quantities per category, the new SO flow:
- Generates an **expected collateral list** from System Stock per SBG
- Lets staff **scan individual SBGs** (barcode/QR) to mark each as verified
- Tracks progress: total expected vs scanned vs remaining
- Detects: duplicate scans, wrong-branch scans, invalid SBG status
- On submit: stores immutable scan-level audit trail

> Session rules (window, deadline, immutability, enforcement) are **identical** to volume-based SO — reuse them.

### New Feature 2 — IA Audit Mode (Sampling + End-to-End)
A new IA Officer role can initiate independent audit sessions linked to a branch's SO:
- **Sampling Visit:** scans a subset of collateral; system can recommend high-risk samples
- **End-to-End Verification:** scans all collateral; full discrepancy report

> Override, Slack alerts, and role-based access patterns are **identical** — extend them for IA.

### New Feature 3 — Anomaly Detection & Risk Scoring
The system should automatically detect:
- Duplicate scans, wrong-branch scans, scan-after-close
- Collateral never verified across multiple SO cycles (ghost collateral)
- Suspiciously fast SO completion (low confidence)

Branch risk scores are computed from anomaly history and drive IA audit prioritization.

### New Feature 4 — Investigation Tools
- Collateral lifecycle timeline (loan → transfer → SO → IA → offload)
- Photo evidence attachment for IA findings
- Surprise audit mode (hidden sample generation)

---

## Key Constraints for Claude Code

1. **Never recreate** the submission window logic, enforcement rules, or override mechanism — find and extend the existing implementation
2. **Match the existing list page structure** — new columns should be additive, not replacing
3. **Use the existing Slack service** — new alert types should follow the same message format
4. **Session immutability is non-negotiable** — scan-based SO must be equally immutable once submitted
5. **FL/Kanit cannot see No.SBG** — this role restriction already exists, maintain it
6. **System auto-generation** — if scan-based SO deadline is missed, system must still auto-generate a 0-scan record as `Dibuat Oleh: System`

---

## Reference Files (explore before building)

Before writing new code, explore and read:
- Existing SO list page component and its data fetching logic
- Existing SO create page component and form submission handler
- Deadline enforcement service/middleware
- Slack notification service
- Role/permission middleware
- The SO data model (especially session ID, status, Dibuat Oleh, window type fields)

Understanding these will tell you exactly where to plug in the new scan logic.

---

## PRD Reference

Full user stories and acceptance criteria for the new scan-based SO and IA features:
`PRD-Scan-Based-Stock-Opname-IA-Verification.md`
