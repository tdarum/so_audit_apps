# Daily Stock Opname — Feature Documentation

| | |
|---|---|
| **Target Release** | 22 July 2025 |
| **Document Status** | WIP |
| **PM** | Prisella Prima |
| **Product Designer** | Febriandri Tiharsyah |
| **Platform** | InTools (intools-v3.stg.pandaigadai.com) |

---

## What Is It?

The Daily Stock Opname feature integrates the daily stock count procedure directly into InTools, Pandai Gadai's internal platform. It ensures that Frontliners (Gudang staff) perform inventory checks within the system at two key times: **Opening** and **Closing**. This digital transformation replaces the previous informal WhatsApp-based process.

---

## Why Are We Doing This?

| For Frontliners | For Pandai Gadai |
|---|---|
| Provides a structured and enforced flow for daily inventory accountability, replacing the informal and error-prone WhatsApp-based process. | Enforces operational SOPs across branches, improves collateral tracking accuracy, and reduces fraud or negligence risks through automation and audit trails. |

---

## Success Metrics

- % decrease in mismatch incidents vs. inventory DB (early fraud signal)
- % of branches submitting SO reports on time (opening and closing)
- Number of fraud or escalation cases caught via SO alerts
- Reduction in manual override frequency (as process matures)

---

## Submission Windows

| Window | Open | Deadline |
|---|---|---|
| **Opening** | 07:00 | 11:00 |
| **Closing** | After opening submission | 23:00 |

Submissions are **mandatory twice daily** for every branch (Gudang).

---

## Item Categories

### Opname Barang Gadai (Pledged Goods)
- Handphone
- Laptop
- Smartwatch
- Game Console
- TV
- Camera
- Emas Batangan (Gold Bars)
- Emas Perhiasan (Gold Jewelry)
- BPKB Instant

### Opname Barang Titip (Consignment Goods)
- Handphone
- Laptop
- Smartwatch
- Game Console
- TV
- Camera
- *(and other applicable categories)*

> Totals are **auto-summed** per section.

---

## Enforcement Rules

### Missed Deadline
If a branch does not submit by 11:00 (Opening) or 23:00 (Closing):

- **Petty Cash submission** is disabled for that branch
- **Buku Gudang** (Closing Inventory Report) download/export is disabled
- System **auto-generates** a Stock Opname record with 0 values, logged as `Dibuat Oleh: System`
- A **warning message** is shown to the frontliner on the Stock Opname page

### Mismatch (Tidak Sesuai)
If Opname Stock ≠ System Stock:

- Record is flagged as **Tidak Sesuai** 🔴
- A **Slack alert** is sent to the HO team

---

## Override Mechanism

- Only **AM (Area Manager)** and **HO on-call** can override via layered approval
- Override re-opens access, shown as **Akses Terbuka** ⚠️ in the list
- An **"Ignore time limit"** checkbox is available for admin/HO use on the list page

---

## Slack Notifications (to HO)

Triggered after deadline passes when a branch:
- **Missed submission** (opening or closing)
- Has a **mismatch** between self-report and system data

**Alert format includes:**
- Total "Sesuai" (matched)
- Total "Tidak Sesuai" (mismatched)
- Total "Tidak Ada Pelaporan" (no report submitted)
- Branch names grouped by category
- **Separate alerts** for Opening and Closing windows
- **Separate alert** per non-compliant branch

---

## UI Structure

### List Page — `/stock-opname`

- **Tabs:** Hari Ini (Today) | Semua Riwayat (All History)
- **Search:** by ID Opname
- **Filters:** Branch (Semua Cabang) + date range

**Table Columns:**

| Column | Description |
|---|---|
| ID Opname | Unique record ID |
| System Stock | Stock count from system |
| Opname Stock | Manually reported count |
| Waktu | Opening or Closing |
| Cabang | Branch name |
| Dibuat Oleh | Created by (user or System) |
| Dibuat Pada | Created at timestamp |
| Diubah Oleh | Last modified by |
| Diubah Pada | Last modified at |
| Dibuka Akses Oleh | Override granted by |
| Dibuka Akses Pada | Override timestamp |
| Action | View / Edit |

**Status Indicators:**
- 🔴 **Tidak Sesuai** — Opname stock does not match system stock
- ⚠️ **Akses Terbuka** — Override access is currently open

> **Role restriction:** FL/Kanit can only search by ID Opname. No.SBG column is hidden for this role.

---

### Create Page — `/stock-opname/create`

**Left panel:** Two input sections — Opname Barang Gadai and Opname Barang Titip

**Right panel (Informasi Stock Opname):**
- Waktu Stock Opname (Opening / Closing)
- Batas Akhir (deadline, shown in red if approaching)
- Warning: "Kirim Stock Opname Sebelum Batas Waktu"
- Total Barang di Opname (auto-calculated)
- "Kirim Stock Opname" submit button

**Behavior:**
- Progress bar at bottom shows completion percentage
- Confirmation dialog appears before final submission: *"Pastikan data stock opname sudah sesuai dengan kondisi barang di cabang. Data yang sudah dikirim tidak dapat diubah."*
- Once submitted: **cannot be re-opened, re-edited, or resubmitted** for that period
- "Is Testing" checkbox available on staging only

---

## Product Requirements Summary

| Requirement | Detail |
|---|---|
| Mandatory submission | Twice daily — Opening & Closing — for all branches |
| Submission window (Opening) | 07:00–11:00 only |
| Submission window (Closing) | Before 23:00 |
| Auto-block on missed deadline | Petty Cash + Buku Gudang disabled |
| Auto-generated record | System creates 0-value record if deadline missed |
| Immutable after submit | No edits or resubmission allowed |
| Mismatch detection | Compared against system stock; flags Tidak Sesuai |
| Override | AM or HO on-call only, via layered approval |
| Slack alerts | To HO on missed submission or mismatch |
| Role-based visibility | FL/Kanit: ID Opname search only, No.SBG hidden |
