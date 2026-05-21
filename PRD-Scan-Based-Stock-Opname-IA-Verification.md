# PRD — Scan-Based Stock Opname & IA Verification System

## Document Overview

| Field | Detail |
|---|---|
| **Feature** | Scan-Based Stock Opname & Internal Audit Verification |
| **Platform** | InTools (Pandai Gadai) |
| **Status** | Draft |

---

## Background

The current stock opname (SO) process relies on manual quantity counting by collateral category. This creates several problems:

- Low trust in stock opname results
- No exact collateral-level verification
- IA performs manual reconciliation and sampling
- Difficult to identify missing or substituted collateral
- Weak fraud traceability
- No centralized collateral verification history

Although SBG scanning already exists, the current SO process uses quantity-based verification instead of scan-based collateral verification.

**This system transforms stock opname from:**
> quantity counting → collateral-level verification and auditability

---

## Objectives

| Stakeholder | Objective |
|---|---|
| Branch Staff | Simplify SO using scan, reduce manual counting, improve accountability |
| IA | Enable scalable audit, support sampling and end-to-end audit, detect anomalies faster |
| Business | Increase trust in collateral existence, reduce fraud risk, build collateral observability infrastructure |

---

## User Roles

| Role | Description |
|---|---|
| Branch Staff / FL | Performs stock opname |
| Kanit | Supervises branch SO completion |
| IA Officer | Performs independent audit verification |
| IA Management | Monitors branch audit risk and prioritization |
| System | Performs validation and anomaly detection |

---

## IA Audit Modes

When an IA officer starts a session, the system must ask:

```
Pilih Tipe Audit:
( ) Sampling Visit
( ) End-to-End Verification
```

| Mode | Objective | When Used |
|---|---|---|
| Sampling Visit | Quick risk-based validation, spot checking | Routine visits, fraud indication, operational discipline monitoring |
| End-to-End Verification | Full branch verification and investigation | Triggered by anomaly, risk escalation, or mismatch threshold breach |

---

## MVP Scope

### Include
- Scan SBG (barcode/QR)
- Expected collateral list generation
- Missing item detection
- Duplicate scan detection
- IA verification mode (sampling + end-to-end)
- Realtime progress dashboard
- Immutable audit trail

### Exclude (Phase 2+)
- AI image recognition
- OCR item verification
- Auto visual counting
- BLE/RFID tracking
- Facial verification

---

## Module 1 — Branch Stock Opname

### US-01 — Create SO Session

**As a** branch staff,
**I want to** create a stock opname session,
**So that** I can verify all active collateral in branch.

#### Scenario 1 — Successful SO Creation

**Given**
- User has branch SO access
- Branch has active collateral

**When** user clicks "Create Stock Opname"

**Then**
- System creates SO session
- System generates expected collateral list
- System displays:
  - Total expected collateral
  - Total verified collateral
  - Remaining collateral
  - Completion percentage
  - SO session status and deadline

---

#### Scenario 2 — Prevent Duplicate Active Session

**Given** branch already has an active SO session

**When** user attempts to create another session of the same type

**Then**
- System blocks creation
- System shows: `"Active stock opname session already exists"`

---

### US-02 — Scan Collateral During SO

**As a** branch staff,
**I want to** scan SBG during stock opname,
**So that** collateral can be individually verified.

#### Scenario 1 — Successful Scan

**Given**
- SO session is active
- Collateral belongs to this branch
- Collateral status is eligible for SO

**When** user scans SBG barcode/QR

**Then**
- System marks collateral as verified
- System stores: SBG ID, branch ID, scanned by, timestamp, session ID
- Progress updates in realtime

---

#### Scenario 2 — Duplicate Scan

**Given** collateral already scanned in same SO session

**When** user scans same SBG again

**Then**
- System rejects scan
- System shows: `"SBG already scanned in this session"`

---

#### Scenario 3 — Wrong Branch Scan

**Given** scanned SBG belongs to a different branch

**When** user scans SBG

**Then**
- System blocks verification
- System flags anomaly
- System shows: `"SBG not registered in this branch"`

---

#### Scenario 4 — Invalid SBG Status

**Given** SBG status is closed, offloaded, or redeemed

**When** user scans SBG

**Then**
- System rejects scan
- System displays appropriate validation error

---

### US-03 — SO Progress Monitoring

**As a** branch staff,
**I want** realtime SO progress visibility,
**So that** I know which collateral has not yet been verified.

**System Always Displays:**
- Total expected collateral
- Total scanned (verified)
- Remaining collateral
- Missing collateral count
- Completion percentage

#### Scenario — Realtime Update

**When** a scan is completed

**Then** dashboard updates automatically without page refresh

---

### US-04 — Submit SO

**As a** branch staff,
**I want to** finalize stock opname result,
**So that** branch verification can be completed.

#### Scenario 1 — Complete Verification

**Given** all collateral has been verified

**When** user submits SO

**Then**
- System marks session as Completed
- System locks further scans
- System stores immutable audit trail

---

#### Scenario 2 — Incomplete Verification

**Given** some collateral has not been scanned

**When** user submits SO

**Then**
- System shows: missing collateral list and discrepancy count
- System requires user confirmation + reason before finalizing

---

## Module 2 — IA Sampling Audit

### US-05 — Create Sampling Audit Session

**As an** IA officer,
**I want to** perform sampling-based audit verification,
**So that** I can validate branch collateral efficiently without checking all items.

#### Scenario — Start Sampling Audit

**Given** IA user has audit access

**When** IA selects "Sampling Visit"

**Then**
- System creates audit session
- System records: branch, IA officer, timestamp, audit type = Sampling

---

### US-06 — Risk-Based Sample Recommendation

**As an** IA officer,
**I want** the system to recommend high-risk samples automatically,
**So that** audit effort focuses on the most suspicious collateral.

**System Can Prioritize Samples Based On:**
- High loan amount
- Repeated extension
- Prior SO mismatch
- Duplicate IMEI history
- Fraud-flagged customer
- High-risk branch score
- Abnormal transaction pattern
- Random sampling (baseline)

#### Scenario — Generate Recommendation

**When** IA opens sampling audit

**Then** system displays:
- Recommended SBG list
- Risk reason per item
- Risk score (Low / Medium / High)

**Example output:**
```
SBG-12345 | Risk: Prior mismatch + repeated extension | Score: High
SBG-67890 | Risk: Old collateral age + fraud-flagged customer | Score: High
```

---

### US-07 — IA Sampling Verification

**As an** IA officer,
**I want to** scan sampled collateral,
**So that** branch verification accuracy can be independently validated.

#### Scenario 1 — Successful Verification

**Given** sampling audit session is active

**When** IA scans SBG

**Then**
- System compares against: expected collateral list and branch SO result
- System records: verified / mismatch / unexpected collateral, timestamp, IA officer

---

#### Scenario 2 — Discrepancy Found vs Branch SO

**Given** IA scan result differs from branch SO

**When** IA submits finding

**Then**
- System flags branch anomaly
- System increases branch risk score
- System recommends escalation if threshold exceeded:
  `"Consider escalating to End-to-End Audit"`

---

#### Scenario 3 — Sampling Completion

**Given** IA has completed required sample size

**When** IA submits audit

**Then** system generates sampling result:
- Total sampled
- Mismatch count
- Discrepancy rate
- Anomaly findings list

---

## Module 3 — IA End-to-End Audit

### US-08 — Create End-to-End Audit Session

**As an** IA officer,
**I want to** perform full collateral verification,
**So that** all branch collateral can be comprehensively validated.

#### Scenario — Start End-to-End Audit

**When** IA selects "End-to-End Verification"

**Then**
- System loads all expected collateral for the branch
- System creates full audit session linked to branch SO

---

### US-09 — Full Inventory Verification

**As an** IA officer,
**I want to** verify all branch collateral,
**So that** missing or substituted collateral can be identified.

**System Tracks:**
- Verified collateral
- Missing collateral
- Duplicate scans
- Unexpected collateral
- Substituted collateral

#### Scenario — Missing Collateral Detected

**Given** expected collateral was never scanned

**When** audit is completed

**Then** system marks collateral as: `"Missing / Not Found During Audit"`

---

#### Scenario — Full Audit Result

**Then** system generates comprehensive audit report:
- Expected count
- Verified count
- Missing count
- Anomaly list
- Discrepancy percentage
- Branch risk score

---

## Module 4 — Risk & Anomaly Detection

### US-10 — Automatic Anomaly Detection

**As** IA and Risk Team,
**I want** automatic anomaly detection,
**So that** suspicious behaviour can be escalated quickly.

**System Detects:**
- Duplicate scans within a session
- Wrong-branch scans
- Collateral never verified across multiple SO cycles
- Abnormal scan timing (outside working hours)
- Suspiciously fast SO completion
- Repeated mismatch on same branch
- Unexpected collateral found
- Scan after session closed

**System Stores Per Anomaly:**
- Anomaly type
- Severity level (Low / Medium / High / Critical)
- Branch
- User
- Timestamp

---

### US-11 — Branch Risk Scoring

**As** IA management,
**I want** dynamic branch risk scores,
**So that** audit frequency and depth can be risk-based.

**Risk Score Factors:**
- SO mismatch frequency
- Unresolved discrepancy aging
- Missing collateral trend
- Duplicate scan frequency
- Prior fraud findings
- SO completion SLA performance
- IA discrepancy rate

#### Scenario — Automatic Risk Escalation

**Given** branch risk score exceeds defined threshold

**Then** system recommends:
- End-to-End Audit
- Increased sampling size
- Escalation review by IA Management

**Auto-escalate to End-to-End if:**
- Repeated SO mismatch
- Duplicate SBG detected
- High missing collateral rate
- Suspicious transaction pattern
- High-risk customer linkage
- Prior fraud case history
- IA sampling discrepancy > threshold

---

### US-12 — SO Confidence Score

**As** IA,
**I want** each SO session to have a confidence score,
**So that** I can quickly identify suspicious stock opname results.

**Confidence Score Factors:**
- % scanned vs manual-input collateral
- Duplicate scans detected
- Missing collateral count
- Scan timing abnormality
- Suspiciously fast completion
- Repeated rescans
- Prior discrepancy history
- IA validation result

#### Scenario — Low Confidence Detection

**Given** branch completed SO unusually fast with low scan coverage

**Then**
- System marks: `SO Confidence: Low`
- System recommends IA review

---

## Module 5 — Investigation & Auditability

### US-13 — Collateral Timeline Investigation

**As an** IA officer,
**I want** a collateral lifecycle timeline,
**So that** investigations can be performed without manual reconstruction.

**Timeline Includes:**
- Loan creation
- Branch transfer
- SO verification events
- IA verification events
- Offload movement
- Discrepancy findings
- Approval history
- User activity log

#### Scenario — Open Timeline

**When** IA opens collateral detail

**Then** system displays complete chronological lifecycle timeline

**Example:**
```
Jan 10 → Loan Created (branch: Fatmawati, staff: Budi)
Feb 01 → SO Verified (session: SO-4421)
Feb 14 → Branch Transfer (to: Klender)
Mar 01 → Missing During SO (session: SO-4890)
Mar 03 → IA Investigation Opened
```

---

### US-14 — Ghost Collateral Detection

**As** IA,
**I want** detection of collateral never verified across multiple SO cycles,
**So that** ghost collateral risk can be identified early.

#### Scenario — Multi-Cycle Missing Verification

**Given**
- Collateral is active in system
- Collateral has not been scanned for X consecutive SO sessions

**Then**
- System flags: `"Potential Ghost Collateral"`
- System sends alert to IA
- System increases branch risk score

---

### US-15 — Photo Evidence Attachment

**As an** IA officer,
**I want** photo evidence attached to audit findings,
**So that** evidence is traceable and reviewable without manual documentation.

**Mandatory Photo Required For:**
- Missing collateral
- Substituted collateral
- Broken or tampered seal
- Damaged collateral
- Unexpected collateral found

**System Stores:**
- Photo file
- Uploader (IA officer)
- Timestamp
- Linked audit session ID
- Device/GPS metadata (optional)

---

### US-16 — Surprise Audit Mode

**As** IA,
**I want** a surprise audit mode with hidden sample generation,
**So that** branches cannot prepare or manipulate collateral beforehand.

#### Scenario — Hidden Sample Generation

**Given** IA opens surprise audit session

**When** session starts

**Then**
- Sample list is generated in realtime
- Branch cannot access the sample list before IA arrival

---

## Module 6 — Immutable Audit Trail

### US-17 — Immutable Scan Audit Log

**As** IA and Risk Team,
**I want** immutable scan audit logs,
**So that** all verification activity can be historically traced.

**System Stores Per Scan Event:**

| Field | Description |
|---|---|
| SBG ID | Collateral identifier |
| Session ID | SO or audit session reference |
| Branch | Branch where scan occurred |
| User | Staff who performed scan |
| Timestamp | Exact date and time |
| Action Type | Verified / Rejected / Flagged |
| Audit Type | Branch SO / IA Sampling / IA End-to-End |
| Anomaly Result | None / Duplicate / Wrong Branch / etc. |

---

## KPI Summary

### Branch SO KPIs

| KPI | Purpose |
|---|---|
| % collateral verified by scan | SO trust level |
| Missing collateral rate | Operational risk indicator |
| Duplicate scan rate | Fraud indicator |
| SO completion SLA | Operational discipline |

### IA Sampling KPIs

| KPI | Purpose |
|---|---|
| Discrepancy rate | Branch quality |
| Sample coverage | Audit confidence |
| Repeat mismatch branch count | Risk trend |

### IA End-to-End KPIs

| KPI | Purpose |
|---|---|
| Full verification rate | Inventory trust |
| Missing collateral count | Fraud indicator |
| Unresolved discrepancy aging | Operational health |

### Anomaly & Risk KPIs

| KPI | Purpose |
|---|---|
| IA discrepancy rate | Branch quality signal |
| Repeat anomaly branch | Risk escalation trigger |
| SO confidence score average | Overall SO integrity |

---

## Strategic Transformation Summary

| Dimension | Before | After |
|---|---|---|
| Process | Manual quantity counting | Scan-based collateral verification |
| IA Role | Manual checker / Excel reconciliation | Risk-based investigator |
| Audit Method | Random physical counting | Data-driven, risk-prioritized |
| Evidence | Chat history / paper trail | Immutable digital audit trail |
| Branch Treatment | All branches equal | Risk-scored and tiered |
| SO Purpose | Operational administration | Collateral observability & fraud risk infrastructure |
